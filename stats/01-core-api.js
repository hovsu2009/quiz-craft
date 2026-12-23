/**
 * Quiz Craft Stats Module 1: Core API, Session & Storage
 * File: stats/01-core-api.js
 */
const QC_EXAM_NODES = [
  { url: 'https://' + 'txqwxixrwjjygmqptwdx' + '.supabase.co', key: 'sb_publishable_DnFpnLBXuLgPomrtBlpSVw_s4b0EALw' },
  { url: 'https://' + 'dcltyrzlvtmyvrqccnys' + '.supabase.co', key: 'sb_publishable_GO7Vr6Jf9RBi83796BgAQQ_H3GIPZvM' },
  { url: 'https://' + 'wfduvtnvgmklnwoqofgn' + '.supabase.co', key: 'sb_publishable_YaGmnSytCJj_a7jkWrivmQ_EZ8FjC_x' },
  { url: 'https://' + 'bxdeafjozovyzotckqnj' + '.supabase.co', key: 'sb_publishable_0TYrZE6yob5m33ISyT1LIw_bYDyGgfu' },
  { url: 'https://' + 'wtzwkrawvqtisegxypbs' + '.supabase.co', key: 'sb_publishable__I9TJl9tCy8hx4U_9hZbDA_8xkjQmwT' }
];

const SKEY = 'quiz-craft-session-v1';
const ROSTER_KEY = 'qc-teacher-class-rosters-v1';
const NOTES_KEY = 'qc-teacher-student-notes-v1';
const EXTRAS_KEY = 'qc-teacher-student-extras-v1';
const SAVED_CRED_KEY = 'qc-stats-saved-cred-v1';

const SB2_BAN_URL = 'https://' + 'hxcyjzjzkjxkaodrxlvm' + '.supabase.co';
const SB2_BAN_KEY = 'sb_publishable_Q6T4cyYP1S00zNjbU-5nEQ_kEePXGyC';

let session = null;
let allExams = [];
let allHistory = [];
let classRosters = {};
let lastExcelMatrix = null;
let studentNotes = {};
let extraColHeaders = [];
let studentExtras = {};
let activeBannedList = [];

const $ = id => document.getElementById(id);
let toastTimer = 0;

function toast(msg) {
  const t = $('toast');
  if (!t) return;
  clearTimeout(toastTimer);
  t.textContent = msg;
  t.hidden = false;
  toastTimer = setTimeout(() => { t.hidden = true; }, 3200);
}

const normName = s => String(s || '').normalize('NFC').trim().replace(/\s+/g, ' ');
const normKey = s => normName(s).toLocaleLowerCase();
const normClass = s => String(s || '').normalize('NFC').trim().toUpperCase();

function getStatsNode(body) {
  const k = String(body?.p_email || body?.p_id_gv || session?.teacherId || session?.email || 'default').toLowerCase().trim();
  let h = 0;
  for (let i = 0; i < k.length; i++) {
    h = ((h << 5) - h) + k.charCodeAt(i);
    h |= 0;
  }
  return QC_EXAM_NODES[Math.abs(h) % 5];
}

async function sbRpc(fnName, body = {}) {
  const primary = getStatsNode(body);
  const nodes = [primary, ...QC_EXAM_NODES.filter(n => n !== primary)];
  let lastErr = null;
  for (const node of nodes) {
    try {
      const res = await fetch(node.url + '/rest/v1/rpc/' + fnName, {
        method: 'POST',
        mode: 'cors',
        headers: {
          'apikey': node.key,
          'Authorization': 'Bearer ' + node.key,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });
      const txt = await res.text();
      if (res.status === 404 && txt.includes('PGRST202')) {
        lastErr = new Error('Lỗi Supabase (404): ' + txt);
        continue;
      }
      if (!res.ok) throw new Error('Lỗi Supabase (' + res.status + '): ' + txt);
      return txt ? JSON.parse(txt) : null;
    } catch (err) {
      if (!navigator.onLine) throw new Error('Thiết bị đang ngoại tuyến (không có Internet).');
      lastErr = err;
      if (!String(err?.message || '').includes('PGRST202')) break;
    }
  }
  throw new Error('Không kết nối được máy chủ Supabase (' + (lastErr?.message || 'CORS/Mạng') + '). Hãy mở web qua http/https hoặc kiểm tra mạng.');
}

async function readSavedSession() {
  try {
    const raw = localStorage.getItem(SKEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  try {
    const db = await new Promise((res, rej) => {
      const req = indexedDB.open('quiz-craft-browser-storage-v2', 1);
      req.onsuccess = () => res(req.result);
      req.onerror = () => rej();
    });
    const val = await new Promise(res => {
      const r = db.transaction('items', 'readonly').objectStore('items').get(SKEY);
      r.onsuccess = () => res(r.result || null);
      r.onerror = () => res(null);
    });
    if (val) return JSON.parse(val);
  } catch (e) {}
  return null;
}

function loadRosters() {
  try {
    const raw = localStorage.getItem(ROSTER_KEY + ':' + (session?.teacherId || 'default'));
    classRosters = raw ? JSON.parse(raw) : {};
  } catch (e) {
    classRosters = {};
  }
  updateRosterBadge();
}

function saveRosters() {
  try {
    localStorage.setItem(ROSTER_KEY + ':' + (session?.teacherId || 'default'), JSON.stringify(classRosters));
  } catch (e) {}
  updateRosterBadge();
  if (typeof scheduleCloudAutoSave === 'function') scheduleCloudAutoSave();
}

function updateRosterBadge() {
  const total = Object.values(classRosters).reduce((s, arr) => s + (Array.isArray(arr) ? arr.length : 0), 0);
  if ($('rosterCount')) $('rosterCount').textContent = String(total);
}

function loadNotes() {
  const owner = session?.teacherId || 'default';
  try {
    studentNotes = JSON.parse(localStorage.getItem(NOTES_KEY + ':' + owner) || '{}');
  } catch (e) {
    studentNotes = {};
  }
  try {
    const ex = JSON.parse(localStorage.getItem(EXTRAS_KEY + ':' + owner) || '{}');
    extraColHeaders = Array.isArray(ex.headers) ? ex.headers : [];
    studentExtras = ex.data && typeof ex.data === 'object' ? ex.data : {};
  } catch (e) {
    extraColHeaders = [];
    studentExtras = {};
  }
}

function saveNotes() {
  const owner = session?.teacherId || 'default';
  try {
    localStorage.setItem(NOTES_KEY + ':' + owner, JSON.stringify(studentNotes));
  } catch (e) {}
  try {
    localStorage.setItem(EXTRAS_KEY + ':' + owner, JSON.stringify({ headers: extraColHeaders, data: studentExtras }));
  } catch (e) {}
  if (typeof scheduleCloudAutoSave === 'function') scheduleCloudAutoSave();
}
