/* Quiz Craft — Addon Giáo Viên Xuất Bản Lộ Trình Ôn Tập & Tạo Link Gửi Học Sinh */
(function initTeacherRoadmapAddon() {
  const ROADMAP_KEY = 'qc_teacher_study_roadmap_v1';
  const PROJECTS_KEY = 'quiz_craft_projects_v1';

  function encodeUrlSafeBase64(str) {
    const b64 = btoa(unescape(encodeURIComponent(str)));
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function openTeacherRoadmapModal() {
    let projs = [];
    try {
      projs = JSON.parse(localStorage.getItem(PROJECTS_KEY) || '[]');
    } catch (_) {}

    if (!projs.length) {
      alert('Bạn chưa có đề thi nào trong danh sách! Hãy tạo hoặc nhập ít nhất 1 đề trước khi giao lộ trình.');
      return;
    }

    const old = document.getElementById('qcTeacherRoadmapModal');
    if (old) old.remove();

    const modal = document.createElement('div');
    modal.id = 'qcTeacherRoadmapModal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(2,6,23,0.75);backdrop-filter:blur(8px);display:grid;place-items:center;padding:16px;';

    const listHtml = projs.map((p, idx) => {
      const qLen = Array.isArray(p.questions) ? p.questions.length : 0;
      const pName = p.name || p.meta?.title || ('Đề số ' + (idx + 1));
      return '<label style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 14px;border-radius:12px;border:1px solid rgba(148,163,184,0.28);background:rgba(15,23,42,0.55);cursor:pointer">' +
        '<div style="display:flex;align-items:center;gap:10px">' +
          '<input type="checkbox" class="qc-tr-chk" value="' + String(p.id) + '" checked style="width:17px;height:17px;accent-color:#38bdf8" />' +
          '<div><strong style="display:block;font-size:13.5px;color:#f8fafc">' + pName + '</strong><small style="color:#94a3b8;font-size:11.5px">' + qLen + ' câu hỏi</small></div>' +
        '</div>' +
        '<span style="font-size:11.5px;font-weight:700;color:#38bdf8">Thử thách ' + (idx + 1) + '</span>' +
      '</label>';
    }).join('');

    modal.innerHTML =
      '<div style="width:min(100%, 560px);padding:24px;border-radius:22px;background:#0f172a;color:#f8fafc;border:1px solid #334155;box-shadow:0 24px 60px rgba(0,0,0,0.65);display:grid;gap:15px;font-family:inherit">' +
        '<div style="display:flex;align-items:center;justify-content:space-between">' +
          '<div><small style="color:#38bdf8;font-weight:800;font-size:11px">GÓC HỌC TẬP DUOLINGO</small><h3 style="margin:2px 0 0;font-size:18px">🧭 Xuất bản lộ trình & Gửi link cho học sinh</h3></div>' +
          '<button type="button" id="qcTrClose" style="width:34px;height:34px;border-radius:10px;border:1px solid #334155;background:#1e293b;color:#cbd5e1;cursor:pointer;font-weight:800">✕</button>' +
        '</div>' +
        '<label style="display:grid;gap:5px;font-size:12px;font-weight:700;color:#cbd5e1">' +
          'Tên giáo viên / Lớp học hiển thị cho học sinh' +
          '<input id="qcTrTeacherName" placeholder="Ví dụ: Thầy Trung · Lớp 12A4" style="height:40px;padding:0 12px;border-radius:11px;border:1px solid #334155;background:#1e293b;color:#fff;font-size:13px" />' +
        '</label>' +
        '<div style="display:grid;gap:8px;max-height:240px;overflow-y:auto">' + listHtml + '</div>' +
        '<div id="qcTrLinkBox" hidden style="display:grid;gap:6px;padding:12px;border-radius:13px;background:#1e293b;border:1px solid #0284c7">' +
          '<strong style="font-size:12px;color:#38bdf8">🔗 Link ôn tập dành cho học sinh (Gửi qua Zalo / Nhóm lớp):</strong>' +
          '<div style="display:flex;gap:8px">' +
            '<input id="qcTrLinkOut" readonly style="flex:1;height:36px;padding:0 10px;border-radius:9px;border:1px solid #334155;background:#0f172a;color:#e2e8f0;font-size:12px" />' +
            '<button type="button" id="qcTrCopyBtn" style="height:36px;padding:0 14px;border-radius:9px;border:none;background:#0284c7;color:#fff;font-weight:800;font-size:12px;cursor:pointer">📋 Copy</button>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;justify-content:flex-end;gap:10px">' +
          '<button type="button" id="qcTrGenBtn" style="height:42px;padding:0 20px;border-radius:12px;border:none;background:linear-gradient(135deg,#38bdf8,#0284c7);color:#041322;font-weight:900;font-size:13px;cursor:pointer">🚀 Lưu & Tạo Link Gửi Học Sinh</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(modal);
    modal.querySelector('#qcTrClose')?.addEventListener('click', () => modal.remove());

    modal.querySelector('#qcTrGenBtn')?.addEventListener('click', () => {
      const checkedIds = Array.from(modal.querySelectorAll('.qc-tr-chk:checked')).map(c => String(c.value));
      const selectedProjs = projs.filter(p => checkedIds.includes(String(p.id)));
      if (!selectedProjs.length) {
        alert('Hãy chọn ít nhất 1 đề thi để giao cho học sinh!');
        return;
      }

      const teacherName = (modal.querySelector('#qcTrTeacherName')?.value || '').trim() || 'Giáo viên Quiz Craft';
      const stages = selectedProjs.map((p, idx) => ({
        id: String(p.id),
        step: idx + 1,
        title: 'Thử thách ' + (idx + 1) + ': ' + (p.name || p.meta?.title || ('Bài ' + (idx + 1))),
        minScore: Math.min(8, Number((5 + idx * 0.5).toFixed(1))),
        xpReward: 50 + idx * 20,
        questionCount: Array.isArray(p.questions) ? p.questions.length : 0
      }));

      // Lưu cục bộ cho cùng máy
      localStorage.setItem(ROADMAP_KEY, JSON.stringify(stages));

      // Đóng gói dữ liệu đề gọn nhẹ vào URL để học sinh máy khác mở là có đề ngay
      const compactProjects = selectedProjs.map(p => ({
        id: p.id,
        name: p.name || p.meta?.title || 'Bài luyện tập',
        questions: p.questions || []
      }));
      const payload = encodeUrlSafeBase64(JSON.stringify({ teacherName, stages, projects: compactProjects }));
      const baseStudyUrl = new URL('./study.html', window.location.href).href;
      const shareUrl = baseStudyUrl + '?roadmap=' + payload;

      const linkBox = modal.querySelector('#qcTrLinkBox');
      const linkOut = modal.querySelector('#qcTrLinkOut');
      if (linkBox && linkOut) {
        linkBox.hidden = false;
        linkOut.value = shareUrl;
      }
    });

    modal.querySelector('#qcTrCopyBtn')?.addEventListener('click', async () => {
      const val = modal.querySelector('#qcTrLinkOut')?.value || '';
      if (!val) return;
      await navigator.clipboard.writeText(val).catch(() => {});
      alert('✅ Đã sao chép đường link ôn tập! Bạn hãy gửi link này vào nhóm lớp cho học sinh nhé.');
    });
  }

  function injectTeacherButton() {
    const targetBar = document.querySelector('.header-actions, .toolbar, header .actions, .top-actions') || document.body;
    const buttonStyle = 'height:38px;padding:0 14px;border-radius:11px;border:1px solid rgba(56,189,248,0.45);background:linear-gradient(135deg,rgba(56,189,248,0.18),rgba(16,185,129,0.18));color:inherit;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer;margin:6px;';

    // Nút dành cho giáo viên: mở hộp thoại tạo và giao lộ trình.
    if (!document.getElementById('qcOpenTeacherRoadmapBtn')) {
      const teacherBtn = document.createElement('button');
      teacherBtn.id = 'qcOpenTeacherRoadmapBtn';
      teacherBtn.type = 'button';
      teacherBtn.textContent = '🧭 Giao lộ trình học';
      teacherBtn.style.cssText = buttonStyle;
      teacherBtn.addEventListener('click', openTeacherRoadmapModal);
      targetBar.appendChild(teacherBtn);
    }

    // Nút dành cho học sinh: mở trực tiếp trang student/study.html.
    if (!document.getElementById('qcOpenStudentRoadmapBtn')) {
      const studentBtn = document.createElement('button');
      studentBtn.id = 'qcOpenStudentRoadmapBtn';
      studentBtn.type = 'button';
      studentBtn.textContent = '📚 Mở lộ trình học tập';
      studentBtn.title = 'Mở trang lộ trình học tập dành cho học sinh';
      studentBtn.style.cssText = buttonStyle;
      studentBtn.addEventListener('click', () => {
        window.location.href = new URL('./study.html', window.location.href).href;
      });
      targetBar.appendChild(studentBtn);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectTeacherButton);
  } else {
    injectTeacherButton();
  }
})();
