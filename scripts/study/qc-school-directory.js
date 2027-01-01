/* Quiz Craft — Bộ Chọn Trường Học 4 Cấp Tuần Tự (Tỉnh -> Huyện -> Xã -> Trường) */
(function initCascadingSchoolDirectory() {
  const META_KEY = 'qc_student_school_meta_v1';
  const LEVEL_LABELS = {
    primary: 'Tiểu học',
    lower_secondary: 'THCS',
    upper_secondary: 'THPT',
    university: 'Đại học / CĐ'
  };

  const PROVINCE_INDEX_URL = './schools/provinces/index.json';
  const JSON_CANDIDATE_PATHS = [
    ['./schools/north_school.json', './schools/central_school.json', './schools/south_school.json'],
    ['./data/north_school.json', './data/central_school.json', './data/south_school.json'],
    ['./north_school.json', './central_school.json', './south_school.json']
  ];

  let cachedAllSchools = null;
  let cachedProvinces = [];
  let loadingPromise = null;

  function injectStyles() {
    if (document.getElementById('qcCascadeSchoolStyle')) return;
    const st = document.createElement('style');
    st.id = 'qcCascadeSchoolStyle';
    st.textContent = `
      @keyframes qcStepSlideIn {
        from { opacity: 0; transform: translateY(-6px) scale(0.98); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      .qc-school-cascade { display: grid; gap: 8px; margin-top: 2px; }
      .qc-cascade-step { display: grid; gap: 4px; animation: qcStepSlideIn 0.22s cubic-bezier(0.16, 1, 0.3, 1); }
      .qc-cascade-step[hidden] { display: none !important; }
      .qc-cascade-step small { font-size: 11px; font-weight: 700; color: var(--muted); }
      .qc-cascade-select { width: 100%; cursor: pointer; }
    `;
    document.head.appendChild(st);
  }

  function cleanSchoolName(raw) {
    return String(raw || '').replace(/\d{10,13}(-\d{3})?$/, '').trim();
  }

  function formatLevelName(levelsArr) {
    if (!Array.isArray(levelsArr) || !levelsArr.length) return '';
    return levelsArr.map(code => LEVEL_LABELS[code] || code).join(' & ');
  }

  async function ensureSchoolDataLoaded() {
    if (cachedAllSchools) return cachedAllSchools;
    if (loadingPromise) return loadingPromise;

    loadingPromise = (async () => {
      for (const pathGroup of JSON_CANDIDATE_PATHS) {
        try {
          const responses = await Promise.all(
            pathGroup.map(url => fetch(url).then(res => (res.ok ? res.json() : null)).catch(() => null))
          );
          const validJsons = responses.filter(Boolean);
          if (validJsons.length > 0) {
            const schoolMap = new Map();
            const provinceSet = new Set();

            validJsons.forEach(doc => {
              // Hỗ trợ schema v1 (provinces) & v2 (filters.provinces)
              if (Array.isArray(doc.provinces)) {
                doc.provinces.forEach(p => { if (p) provinceSet.add(p); });
              }
              if (Array.isArray(doc.filters?.provinces)) {
                doc.filters.provinces.forEach(p => {
                  const pName = typeof p === 'string' ? p : p?.name;
                  if (pName) provinceSet.add(pName);
                });
              }

              // Hỗ trợ cả doc.schools (v1) và doc.institutions (v2)
              const rawItems = Array.isArray(doc.institutions)
                ? doc.institutions
                : (Array.isArray(doc.schools) ? doc.schools : []);

              rawItems.forEach(s => {
                const name = cleanSchoolName(s?.name);
                if (!name) return;
                const prov = String(s.province || '').trim();
                const dist = String(s.district || '').trim();
                const comm = String(s.commune || s.ward || '').trim();
                if (prov) provinceSet.add(prov);

                const levels = Array.isArray(s.levels) ? s.levels : (s.level ? [s.level] : []);
                const key = s.id || `${name}|${prov}|${dist}|${comm}`;
                schoolMap.set(key, {
                  id: s.id || key,
                  name,
                  province: prov,
                  district: dist,
                  commune: comm,
                  address: String(s.address || '').trim(),
                  levels,
                  levelLabel: formatLevelName(levels)
                });
              });
            });

            cachedAllSchools = Array.from(schoolMap.values());
            cachedProvinces = Array.from(provinceSet).sort((a, b) => a.localeCompare(b, 'vi'));
            return cachedAllSchools;
          }
        } catch (_) {}
      }

      cachedAllSchools = [];
      cachedProvinces = [];
      return cachedAllSchools;
    })();

    return loadingPromise;
  }
  function loadSavedMeta() {
    try {
      return JSON.parse(localStorage.getItem(META_KEY) || 'null') || {};
    } catch (_) {
      return {};
    }
  }

  function saveMeta(meta) {
    try {
      localStorage.setItem(META_KEY, JSON.stringify(meta));
    } catch (_) {}
  }

  async function mountSidebarCascadeSelector() {
    injectStyles();
    const schoolInp = document.getElementById('stSchoolInput');
    if (!schoolInp || document.getElementById('qcSchoolCascadeWrap')) return;

    // Ẩn datalist mẫu 4 trường cũ & ẩn ô input gốc (vẫn giữ value để qc-study-hub.js đọc khi bấm Lưu)
    schoolInp.removeAttribute('list');
    schoolInp.type = 'hidden';

    const wrap = document.createElement('div');
    wrap.id = 'qcSchoolCascadeWrap';
    wrap.className = 'qc-school-cascade';
    wrap.innerHTML = `
      <div class="qc-cascade-step" id="qcStepProvince">
        <select id="qcSelProvince" class="st-inp qc-cascade-select">
          <option value="">⏳ Đang tải danh sách Tỉnh / Thành...</option>
        </select>
      </div>
      <div class="qc-cascade-step" id="qcStepDistrict" hidden>
        <select id="qcSelDistrict" class="st-inp qc-cascade-select"></select>
      </div>
      <div class="qc-cascade-step" id="qcStepCommune" hidden>
        <select id="qcSelCommune" class="st-inp qc-cascade-select"></select>
      </div>
      <div class="qc-cascade-step" id="qcStepSchool" hidden>
        <select id="qcSelSchool" class="st-inp qc-cascade-select"></select>
      </div>
      <div class="qc-cascade-step" id="qcStepCustom" hidden>
        <input id="qcCustomSchoolText" class="st-inp" placeholder="Nhập tên trường của bạn..." />
      </div>
    `;
    schoolInp.parentNode.insertBefore(wrap, schoolInp.nextSibling);

    const stepDist = wrap.querySelector('#qcStepDistrict');
    const stepComm = wrap.querySelector('#qcStepCommune');
    const stepSch = wrap.querySelector('#qcStepSchool');
    const stepCustom = wrap.querySelector('#qcStepCustom');

    const selProv = wrap.querySelector('#qcSelProvince');
    const selDist = wrap.querySelector('#qcSelDistrict');
    const selComm = wrap.querySelector('#qcSelCommune');
    const selSch = wrap.querySelector('#qcSelSchool');
    const customInp = wrap.querySelector('#qcCustomSchoolText');

    await ensureSchoolDataLoaded();
    const all = cachedAllSchools || [];
    const saved = loadSavedMeta();

    let curProv = saved.province || '';
    let curDist = saved.district || '';
    let curComm = saved.commune || '';
    let curSchool = schoolInp.value || saved.school || '';

    // Nếu đã có sẵn tên trường lưu trước đó mà chưa có meta tỉnh/huyện/xã -> tự dò ngược lại
    if (curSchool && !curProv) {
      const found = all.find(s => s.name.toLowerCase() === curSchool.trim().toLowerCase());
      if (found) {
        curProv = found.province;
        curDist = found.district;
        curComm = found.commune;
      }
    }

    function syncHiddenInput(val) {
      schoolInp.value = String(val || '').trim();
      saveMeta({
        province: curProv,
        district: curDist,
        commune: curComm,
        school: schoolInp.value
      });
    }

    function renderCascade() {
      // 1. Tỉnh / Thành phố
      selProv.innerHTML =
        `<option value="">Chọn Tỉnh / Thành phố</option>` +        cachedProvinces.map(p => `<option value="${p}"${p === curProv ? ' selected' : ''}>${p}</option>`).join('');

      if (!curProv) {
        stepDist.hidden = true;
        stepComm.hidden = true;
        stepSch.hidden = true;
        stepCustom.hidden = true;
        return;
      }

      const byProv = all.filter(s => s.province === curProv);
      const districts = Array.from(new Set(byProv.map(s => s.district).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'vi'));

      // 2. Quận / Huyện (chỉ hiện sau khi chọn Tỉnh; nếu tỉnh có dữ liệu huyện)
      let byDist = byProv;
      if (districts.length > 0) {
        stepDist.hidden = false;
        selDist.innerHTML =
          `<option value="">Chọn Quận / Huyện</option>` +
          districts.map(d => `<option value="${d}"${d === curDist ? ' selected' : ''}>${d}</option>`).join('');

        if (!curDist) {
          stepComm.hidden = true;
          stepSch.hidden = true;
          stepCustom.hidden = true;
          return;
        }
        byDist = byProv.filter(s => s.district === curDist);
      } else {
        curDist = '';
        stepDist.hidden = true;
      }

      // 3. Phường / Xã (chỉ hiện sau khi chọn Huyện; nếu huyện có dữ liệu xã)
      const communes = Array.from(new Set(byDist.map(s => s.commune).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'vi'));
      let byComm = byDist;
      if (communes.length > 0) {
        stepComm.hidden = false;
        selComm.innerHTML =
          `<option value="">Chọn Phường / Xã</option>` +
          communes.map(c => `<option value="${c}"${c === curComm ? ' selected' : ''}>${c}</option>`).join('');

        if (!curComm) {
          stepSch.hidden = true;
          stepCustom.hidden = true;
          return;
        }
        byComm = byDist.filter(s => s.commune === curComm);
      } else {
        curComm = '';
        stepComm.hidden = true;
      }

      // 4. Trường học (chỉ hiện sau khi đã hoàn tất các bước địa bàn phía trên)
      const schools = byComm.slice().sort((a, b) => a.name.localeCompare(b.name, 'vi'));
      const isCustom = curSchool === '__OTHER__' || (curSchool && !schools.some(s => s.name === curSchool));

      stepSch.hidden = false;
      selSch.innerHTML =
        `<option value="">Chọn Trường học</option>` +
        schools.map(s => `<option value="${s.name.replace(/"/g, '&quot;')}"${s.name === curSchool ? ' selected' : ''}>${s.name}</option>`).join('') +
        `<option value="__OTHER__"${isCustom ? ' selected' : ''}>✏️ Nhập tên trường khác...</option>`;

      if (isCustom) {
        stepCustom.hidden = false;
        if (curSchool !== '__OTHER__') customInp.value = curSchool;
      } else {
        stepCustom.hidden = true;
      }
    }

    selProv.addEventListener('change', () => {
      curProv = selProv.value;
      curDist = '';
      curComm = '';
      curSchool = '';
      syncHiddenInput('');
      renderCascade();
    });

    selDist.addEventListener('change', () => {
      curDist = selDist.value;
      curComm = '';
      curSchool = '';
      syncHiddenInput('');
      renderCascade();
    });

    selComm.addEventListener('change', () => {
      curComm = selComm.value;
      curSchool = '';
      syncHiddenInput('');
      renderCascade();
    });

    selSch.addEventListener('change', () => {
      curSchool = selSch.value;
      if (curSchool === '__OTHER__') {
        stepCustom.hidden = false;
        customInp.value = '';
        syncHiddenInput('');
        customInp.focus();
      } else {
        stepCustom.hidden = true;
        syncHiddenInput(curSchool);
      }
    });

    customInp.addEventListener('input', () => {
      curSchool = customInp.value;
      syncHiddenInput(curSchool);
    });

    renderCascade();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountSidebarCascadeSelector);
  } else {
    mountSidebarCascadeSelector();
  }

  window.__qcSchoolDirectory = {
    load: ensureSchoolDataLoaded
  };
})();
