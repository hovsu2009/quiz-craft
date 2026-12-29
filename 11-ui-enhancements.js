/* ============================================================
   Quiz Craft — Hoàn tác/làm lại, menu câu hỏi và tiện ích giao diện bổ sung
   Phần 11 / 12. Nạp theo đúng thứ tự trong README.md.
   ============================================================ */

/* ==================== Undo (Ctrl+Z) & Redo (Ctrl+Y / Ctrl+Shift+Z) — Siêu nhẹ ==================== */
(function setupHistoryUndoRedo(){
  const undoMap=new Map(),redoMap=new Map(),lastStateByProj=new Map();
  const mediaPool=new Map(),urlToRef=new Map();
  let mediaSeq=0,isRestoringHistory=false;

  const packUrl=u=>{
    if(!u||typeof u!=='string'||!u.startsWith('data:'))return u;
    let ref=urlToRef.get(u);
    if(!ref){ref='@m'+(++mediaSeq);urlToRef.set(u,ref);mediaPool.set(ref,u);}
    return ref;
  };
  const unpackUrl=r=>(typeof r==='string'&&r.startsWith('@m'))?(mediaPool.get(r)||''):r;
  const packMedia=m=>m&&m.url?{type:m.type,url:packUrl(m.url)}:m;
  const unpackMedia=m=>m&&m.url?{type:m.type,url:unpackUrl(m.url)}:m;

  // Lưu snapshot nhẹ: tách ảnh base64 thành tham chiếu @m1, @m2 -> tốn < 50KB cho 30 bước
  const cloneLight=list=>(Array.isArray(list)?list:[]).map(q=>({
    ...q,
    media:packMedia(q.media),
    mediaItems:(q.mediaItems||[]).map(packMedia),
    optionMedia:(q.optionMedia||[]).map(packMedia),
    explanationMedia:(q.explanationMedia||[]).map(packMedia),
    options:q.options?[...q.options]:[],
    explanations:q.explanations?[...q.explanations]:[],
    statements:(q.statements||[]).map(s=>({...s,media:(s.media||[]).map(packMedia)}))
  }));
  const restoreLight=list=>(Array.isArray(list)?list:[]).map(q=>({
    ...q,
    media:unpackMedia(q.media),
    mediaItems:(q.mediaItems||[]).map(unpackMedia),
    optionMedia:(q.optionMedia||[]).map(unpackMedia),
    explanationMedia:(q.explanationMedia||[]).map(unpackMedia),
    options:q.options?[...q.options]:[],
    explanations:q.explanations?[...q.explanations]:[],
    statements:(q.statements||[]).map(s=>({...s,media:(s.media||[]).map(unpackMedia)}))
  }));
  const quickSig=list=>JSON.stringify(cloneLight(list));
  const getStacks=()=>({
    u:undoMap.get(activeProjectId)||undoMap.set(activeProjectId,[]).get(activeProjectId),
    r:redoMap.get(activeProjectId)||redoMap.set(activeProjectId,[]).get(activeProjectId)
  });
  const syncUndoRedoButtons=()=>{
    const uBtn=document.getElementById('bankUndoBtn'),rBtn=document.getElementById('bankRedoBtn');
    if(!uBtn||!rBtn||!activeProjectId)return;
    const {u,r}=getStacks();
    uBtn.disabled=u.length===0;uBtn.style.opacity=u.length?'1':'0.45';
    rBtn.disabled=r.length===0;rBtn.style.opacity=r.length?'1':'0.45';
  };
  const recordCurrent=()=>{
    if(!activeProjectId||isRestoringHistory)return;
    const sig=quickSig(questions),snap=cloneLight(questions);
    const prev=lastStateByProj.get(activeProjectId);
    if(!prev){lastStateByProj.set(activeProjectId,{sig,snap});syncUndoRedoButtons();return;}
    if(prev.sig!==sig){
      const {u,r}=getStacks();
      u.push(prev.snap);if(u.length>30)u.shift();
      r.length=0;
      lastStateByProj.set(activeProjectId,{sig,snap});
    }
    syncUndoRedoButtons();
  };
  const origHydrate=hydrateProject;
  hydrateProject=function(...args){
    const res=origHydrate.apply(this,args);
    if(activeProjectId&&!lastStateByProj.has(activeProjectId)){
      lastStateByProj.set(activeProjectId,{sig:quickSig(questions),snap:cloneLight(questions)});
    }
    syncUndoRedoButtons();
    return res;
  };
  const origSave=save;
  save=async function(...args){
    recordCurrent();
    return origSave.apply(this,args);
  };
  const applyHistoryState=async(snapList,label)=>{
    isRestoringHistory=true;
    clearTimeout(draftTimer);draftTimer=0;editorDirty=false;
    try{
      const prevIds=new Set(questions.map(q=>q.id));
      questions=cloneLight(snapList);
      const restored=questions.filter(q=>!prevIds.has(q.id));
      if(restored.length)recentQuestionIds=restored.slice(-2).reverse().map(q=>q.id);
      lastStateByProj.set(activeProjectId,{sig:quickSig(questions),snap:cloneLight(questions)});
      const bankEl=document.querySelector('.bank-panel'),colBtn=document.getElementById('bankCollapseBtn');
      if(bankEl?.classList.contains('is-collapsed')){bankEl.classList.remove('is-collapsed');if(colBtn){colBtn.textContent='Thu gọn';colBtn.setAttribute('aria-expanded','true');}}
      if(editingId){
        const cur=questions.find(x=>x.id===editingId);
        if(cur)fill(cur);else resetForm();
      }
      await origSave();
      renderBank();syncNavigator();syncUndoRedoButtons();
      toast(label);
    }finally{isRestoringHistory=false;}
  };
  const doUndo=async()=>{
    if(!activeProjectId)return;
    const {u,r}=getStacks();
    if(!u.length)return toast('Không còn thao tác nào để hoàn tác.');
    r.push(cloneLight(questions));
    await applyHistoryState(u.pop(),'↩️ Đã hoàn tác ('+u.length+' bước còn lại)');
  };
  const doRedo=async()=>{
    if(!activeProjectId)return;
    const {u,r}=getStacks();
    if(!r.length)return toast('Không còn thao tác nào để làm lại.');
    u.push(cloneLight(questions));
    await applyHistoryState(r.pop(),'↪️ Đã làm lại thao tác ('+r.length+' bước còn lại)');
  };
  document.addEventListener('click',e=>{
    if(e.target.closest('#bankUndoBtn'))doUndo();
    else if(e.target.closest('#bankRedoBtn'))doRedo();
  });
  document.addEventListener('keydown',async e=>{
    if(!(e.ctrlKey||e.metaKey)||e.altKey)return;
    const active=document.activeElement;
    if(active&&(active.matches('input,textarea,select')||active.isContentEditable))return;
    if(!el.editorView||el.editorView.hidden)return;
    const key=e.key.toLowerCase();
    if(key==='z'&&!e.shiftKey){e.preventDefault();await doUndo();}
    else if(key==='y'||(key==='z'&&e.shiftKey)){e.preventDefault();await doRedo();}
  });
  window.__qcSyncHistoryBtns=syncUndoRedoButtons;
})();

/* ==================== Global Floating Question Menu + RichText Cache ==================== */
(function(){
  // 1. Cache tự chứa bên trong renderRichText (để .toString() xuất ra file học sinh vẫn chạy độc lập 100%)
  const origRich=renderRichText;
  renderRichText=window.renderRichText=function(input){
    const cache=renderRichText.__c||(renderRichText.__c=new Map());
    const key=String(input??'');
    if(key.length>400)return origRich(key);
    let hit=cache.get(key);
    if(hit===undefined){
      hit=origRich(key);
      if(cache.size>600)cache.clear();
      cache.set(key,hit);
    }
    return hit;
  };
  renderRichText.toString=()=>origRich.toString();

  // 2. Menu nổi duy nhất gắn vào body -> 100% không bao giờ bị thẻ khác đè hay lệch tọa độ
  let gMenu=null,activeMenuQid='';
  const hideGlobalQMenu=()=>{if(gMenu)gMenu.hidden=true;activeMenuQid='';};
  const showGlobalQMenu=(qId,anchorX,anchorY,alignRight=false)=>{
    const idx=questions.findIndex(x=>x.id===qId);
    if(idx<0)return;
    const q=questions[idx];
    if(!gMenu){
      gMenu=document.createElement('div');
      gMenu.id='qcGlobalQuestionMenu';
      gMenu.className='qc-global-qmenu';
      document.body.append(gMenu);
    }
    if(!gMenu.hidden&&activeMenuQid===qId){hideGlobalQMenu();return;}
    activeMenuQid=qId;
    gMenu.replaceChildren();
    const addBtn=(label,fn)=>{
      const b=document.createElement('button');b.type='button';b.textContent=label;
      b.addEventListener('click',ev=>{ev.stopPropagation();hideGlobalQMenu();fn();});
      gMenu.append(b);
    };
    addBtn('📋 Nhân bản câu hỏi',async()=>{
      const copy=JSON.parse(JSON.stringify(q));
      copy.id='q-'+Date.now()+'-'+Math.random().toString(36).slice(2,6);
      questions.splice(idx+1,0,copy);
      await save();renderBank();syncNavigator();toast('Đã nhân bản câu hỏi.');
    });
    if(q.type==='multiple'||q.type==='truefalse'){
      addBtn('🔀 Đảo đáp án ngẫu nhiên',async()=>{
        const copy=JSON.parse(JSON.stringify(q));
        qcShuffleSingleQuestion(copy);
        questions[idx]=copy;
        await save();renderBank();if(editingId===copy.id)fill(copy);
        toast('Đã đảo ngẫu nhiên đáp án (giữ nguyên đáp án đúng).');
      });
    }
    addBtn('☑️ Chọn nhiều câu (Shift)',()=>{
      if(!window.__qcBankAdvState)window.__qcBankAdvState={selectMode:false,selectedIds:new Set(),lastClickedIdx:-1};
      window.__qcBankAdvState.selectMode=true;
      window.__qcBankAdvState.selectedIds.add(q.id);
      window.__qcBankAdvState.lastClickedIdx=idx;
      renderBank();
    });
    addBtn('📤 Tách sang dự án mới',()=>qcSplitQuestionsToNewProject([q]));

    gMenu.hidden=false;
    const mw=gMenu.offsetWidth||210,mh=gMenu.offsetHeight||165;
    const x=Math.max(10,Math.min(window.innerWidth-mw-10,alignRight?(anchorX-mw):anchorX));
    const y=(anchorY+mh+12<=window.innerHeight)?anchorY:Math.max(10,anchorY-mh-8);
    gMenu.style.left=x+'px';
    gMenu.style.top=y+'px';
  };

  document.addEventListener('click',e=>{
    const dotsBtn=e.target.closest('[data-dots-qid]');
    if(dotsBtn){
      e.preventDefault();e.stopPropagation();
      const r=dotsBtn.getBoundingClientRect();
      showGlobalQMenu(dotsBtn.dataset.dotsQid,r.right,r.bottom+6,true);
      return;
    }
    if(!e.target.closest('#qcGlobalQuestionMenu'))hideGlobalQMenu();
  },true);

  document.addEventListener('contextmenu',e=>{
    const item=e.target.closest('#questionList .question-item');
    if(!item)return;
    e.preventDefault();
    showGlobalQMenu(item.dataset.questionId,e.clientX,e.clientY,false);
  });

  window.addEventListener('scroll',hideGlobalQMenu,{passive:true,capture:true});
})();

(function setupAntiCheatVisualTips() {
  const box = document.getElementById('antiCheatTipsBox');
  const inlineImg = document.getElementById('antiCheatInlineImg');
  const inlineCap = document.getElementById('antiCheatInlineCaption');
  const modal = document.getElementById('antiCheatGuideModal');
  const acInput = document.getElementById('antiCheatInput');
  const emailInput = document.getElementById('requireStudentEmailInput');
  const modalImg = document.getElementById('antiCheatTipImg');
  const heading = document.getElementById('antiCheatTipHeading');
  const caption = document.getElementById('antiCheatTipCaption');
  const prevBtn = document.getElementById('acPrevStepBtn');
  const nextBtn = document.getElementById('acNextStepBtn');
  const indicator = document.getElementById('acStepIndicator');
  if (!box || !inlineImg || !modal || !acInput || !modalImg) return;

  let currentStep = 1;

  const tr = (key, fb, vars) => {
    const val = typeof t === 'function' ? t(key, vars) : key;
    return val === key ? fb : val;
  };

  const getStepData = () => {
    const steps = {
      1: {
        src: 'tips/P1.png',
        badge: 'Mức 1 · Khóa 10 giây',
        color: '#facc15',
        short: 'Cảnh báo vi phạm lần đầu và tạm khóa thao tác làm bài trong 10 giây.',
        title: 'Lần vi phạm 1 — Cảnh báo & Khóa 10 giây',
        desc: 'Khi học sinh rời tab hoặc chuyển sang ứng dụng khác quá 1 giây, màn hình đề bị che mờ và buộc chờ hết 10 giây mới được làm tiếp.'
      },
      2: {
        src: 'tips/P2.png',
        badge: 'Mức 2 · Khóa 30 giây',
        color: '#fb923c',
        short: 'Tăng thời gian phạt lên 30 giây; tải lại trang (F5) vẫn không thể lách bộ đếm.',
        title: 'Lần vi phạm 2 — Tăng thời gian phạt lên 30 giây',
        desc: 'Nếu tiếp tục tái phạm lần thứ 2, thời gian khóa màn hình tăng gấp 3 lần (30 giây). Nếu tải lại trang (F5), bộ đếm phạt vẫn được giữ nguyên.'
      },
      3: {
        src: 'tips/P3.png',
        badge: 'Mức 3 · Khóa 60 giây',
        color: '#f87171',
        short: 'Cảnh cáo cuối cùng & khóa thao tác trọn vẹn 60 giây trước khi hủy bài.',
        title: 'Lần vi phạm 3 — Cảnh cáo cuối cùng & Khóa 60 giây',
        desc: 'Học sinh bị khóa thao tác trong trọn vẹn 1 phút (60 giây) kèm thông báo lần vi phạm tiếp theo sẽ hủy toàn bộ bài làm.'
      },
      4: {
        src: 'tips/P4.png',
        badge: 'Mức 4 · Hủy bài làm',
        color: '#ef4444',
        short: 'Xóa sạch đáp án đã chọn, đưa về màn hình vào thi và buộc nhập lại Họ tên & Lớp.',
        title: 'Lần vi phạm 4 — Hủy bài & Thi lại từ đầu',
        desc: 'Hệ thống lập tức xóa toàn bộ bài làm hiện tại, đưa học sinh về màn hình cổng vào và yêu cầu nhập lại Họ tên + Lớp để làm lại từ đầu.'
      }
    };
    return steps[currentStep] || steps[1];
  };

  const origParent = box.parentElement;
  if (origParent && !origParent.id) origParent.id = 'qcAntiCheatBoxOrigParent';

  const FEATURE_PREVIEWS = {
    afkWarnEnableInput: {
      img: 'tips/P6.png',
      title: 'Cảnh báo dừng quá lâu ở một câu',
      desc: 'Khi học sinh đứng yên ở một câu hỏi vượt quá số giây quy định (mặc định 45s), hệ thống sẽ bật cảnh báo nhắc tập trung cho tới khi có tương tác trở lại.'
    },
    strictBan4Input: {
      img: 'tips/P7.png',
      title: 'Cấm thi ngay lần 4 & Chờ giáo viên mở khóa',
      desc: 'Thay vì tự làm lại từ đầu, ở lần vi phạm thứ 4 màn hình học sinh sẽ bị khóa cứng với thông báo CẤM THI và gửi tín hiệu về máy giáo viên cho tới khi được duyệt mở khóa.'
    },
    antiCopyInput: {
      img: 'tips/P8.png',
      title: 'Hạn chế sao chép nội dung câu hỏi',
      desc: 'Khóa thao tác bôi đen văn bản, chuột phải và các phím tắt sao chép (Ctrl+C, Ctrl+A, Ctrl+U) giúp ngăn học sinh copy nhanh nội dung đề sang công cụ khác.'
    },
    antiScreenshotInput: {
      img: '',
      title: 'Hạn chế chụp màn hình (Đang phát triển)',
      desc: '⚠️ Lưu ý: Do hạn chế bảo mật của trình duyệt web, việc chặn chụp màn hình hoàn toàn bằng phím cứng hoặc thiết bị ngoài là rất khó và không thể đảm bảo 100%. Tính năng này hiện đang được phát triển thêm, tạm thời hỗ trợ che màn hình khi mất tiêu điểm, nhấn PrintScreen hoặc in trang, có thể dùng 2 biện pháp bổ sung là chèn watermark chìm và spotlight soi từng vùng để thay thế.'
    },
    antiScreenshotWatermarkInput: {
      img: 'tips/P10.png',
      title: 'Phủ mờ tên/lớp định danh học sinh (Thử nghiệm)',
      desc: 'Chèn lưới chữ chìm chứa Họ tên, Lớp và giờ làm bài đè chéo lên đề thi để hỗ trợ truy vết nếu học sinh chụp lại màn hình.'
    },
    antiScreenshotSpotlightInput: {
      img: 'tips/P11.png',
      title: 'Chế độ đèn pin soi từng vùng (Thử nghiệm)',
      desc: 'Che tối toàn bộ thẻ câu hỏi, chỉ mở sáng một vùng tròn nhỏ quanh con trỏ chuột hoặc ngón tay chạm giữ — hạn chế việc chụp trọn cả câu hỏi cùng lúc.'
    },

    disallowRetakeInput: {
      img: 'tips/P12.png',
      title: 'Chỉ cho phép học sinh làm bài 1 lần duy nhất',
      desc: 'Sau khi học sinh bấm Nộp bài, nút "Làm lại bài" sẽ bị ẩn hoàn toàn và hệ thống chốt kết quả ngay lập tức.'
    },
    perQuestionTimerEnableInput: {
      img: 'tips/P13.png',
      title: 'Giới hạn thời gian riêng cho từng câu hỏi',
      desc: 'Mặc định 0s (không giới hạn riêng từng câu). Khi đặt số giây > 0, bài thi tự khóa ở chế độ xem Từng câu; hết giờ của câu nào hệ thống tự chốt và chuyển sang câu tiếp theo, không cho quay lại.'
    },
    trackQuestionSpeedInput: {
      img: 'tips/P14.png',
      title: 'Chống khoanh bừa siêu tốc (Khựng 5s nếu chọn dưới 1,5s)',
      desc: 'Nếu học sinh đã chọn đáp án khi ở câu hỏi chưa tới 1,5 giây, khi bấm Sau / Trước / chuyển câu sẽ bị giữ phạt 5 giây (đếm ngược 5 → 1) mới được lướt tiếp; chưa chọn đáp án thì lướt tự do.'
    },
    shuffleExamInput: {
      img: 'tips/P15.png',
      title: 'Đảo đề & Đảo thứ tự đáp án A, B, C, D',
      desc: 'Tự động xáo trộn thứ tự các câu hỏi và đảo vị trí các đáp án A, B, C, D của từng học sinh khi mở đề.'
    },
    useExcelRosterInput: {
      img: 'tips/P16.png',
      title: 'Dùng danh sách lớp từ file Excel',
      desc: 'Học sinh chỉ được vào thi khi nhập đúng Họ tên có trong danh sách lớp Excel đã tải lên tại Sổ điểm. Nếu lớp có học sinh trùng tên, hệ thống tự hiện bảng chọn đúng STT & Ngày sinh.'
    }
  };

  const syncAll = () => {
    const strict4 = !!document.getElementById('strictBan4Input')?.checked;
    const info = getStepData();
    const isStrict4 = currentStep === 4 && strict4;
    const finalSrc = isStrict4 ? 'tips/P7.png' : info.src;
    inlineImg.src = finalSrc;
    if (inlineCap) inlineCap.textContent = info.short;
    modalImg.src = finalSrc;
    heading.textContent = isStrict4 ? 'Lần vi phạm 4 — Cấm thi & Chờ giáo viên mở khóa' : info.title;
    caption.textContent = isStrict4
      ? 'Thay vì hủy bài để học sinh tự làm lại, ở lần vi phạm thứ 4 màn hình sẽ khóa cứng với thông báo CẤM THI và gửi cảnh báo về máy giáo viên cho tới khi được mở khóa trên Sổ điểm Excel.'
      : info.desc;
    indicator.textContent = tr('antiCheatGuide.stepIndicator', `Bước ${currentStep} / 4`, { current: currentStep });
    prevBtn.disabled = currentStep <= 1;
    prevBtn.textContent = tr('actions.prevArrow', '← Trước');
    nextBtn.textContent = currentStep >= 4 ? tr('antiCheatGuide.doneBtn', 'Hoàn tất ✓') : tr('actions.nextArrow', 'Sau →');

    document.querySelectorAll('#antiCheatTipsBox .ac-tip-tab, #antiCheatGuideModal .ac-tip-tab').forEach(btn => {
      btn.classList.toggle('is-active', Number(btn.dataset.step) === currentStep);
    });
  };
  window.__qcSyncAntiCheatGuide = syncAll;

  const renderAntiCheatSummarySidePanel = () => {
    const rules = [
      { id: 'disallowRetakeInput', icon: '🔒', label: 'Chỉ làm 1 lần duy nhất' },
      { id: 'perQuestionTimerEnableInput', icon: '⏳', label: 'Giới hạn thời gian từng câu' },
      { id: 'trackQuestionSpeedInput', icon: '⚡', label: 'Chống khoanh bừa siêu tốc (khựng 5s)' },
      { id: 'shuffleExamInput', icon: '🔀', label: 'Đảo đề & đảo đáp án A/B/C/D' },
      { id: 'antiCheatInput', icon: '🛡️', label: 'Chống gian lận rời tab / ứng dụng' },
      { id: 'afkWarnEnableInput', icon: '👀', label: 'Cảnh báo dừng quá lâu ở một câu' },
      { id: 'strictBan4Input', icon: '🚫', label: 'Cấm thi lần 4 & chờ GV mở khóa' },
      { id: 'antiCopyInput', icon: '📋', label: 'Khóa sao chép & chuột phải' },
      { id: 'antiScreenshotInput', icon: '🖥️', label: 'Che màn hình khi chụp / rời cửa sổ' },
      { id: 'antiScreenshotWatermarkInput', icon: '💧', label: 'Phủ chữ chìm định danh học sinh' },
      { id: 'antiScreenshotSpotlightInput', icon: '🔦', label: 'Đèn pin soi từng vùng đề' }
    ];
    const itemsState = rules.map(r => ({ ...r, active: !!document.getElementById(r.id)?.checked }));
    const activeCount = itemsState.filter(x => x.active).length;

    const paintSummaryContent = (drawerEl) => {
      const freshState = rules.map(r => ({ ...r, active: !!document.getElementById(r.id)?.checked }));
      const count = freshState.filter(x => x.active).length;
      const allActive = count === freshState.length;
      const introEl = drawerEl.querySelector('.auth-intro');
      if (introEl) introEl.textContent = `Đang kích hoạt ${count} / ${freshState.length} lớp bảo vệ. Bấm vào từng dòng để bật / tắt nhanh.`;
      const body = drawerEl.querySelector('.qc-drawer-body');
      if (!body) return;
      body.innerHTML = `
        <div style="display:grid;gap:7px">
          <div style="padding:10px 12px;border-radius:12px;background:color-mix(in srgb,var(--primary) 12%,var(--surface));border:1px solid color-mix(in srgb,var(--primary) 35%,var(--line));display:flex;justify-content:space-between;align-items:center;gap:8px">
            <span style="font-size:12.5px;font-weight:750;color:var(--ink)">Đã bật:</span>
            <strong style="font-size:15px;color:${count > 0 ? '#34d399' : 'var(--muted)'}">${count} / ${freshState.length}</strong>
          </div>
          ${freshState.map(it => `
            <button type="button" data-quick-toggle-rule="${it.id}" style="width:100%;text-align:left;cursor:pointer;padding:8px 11px;border-radius:10px;background:var(--surface);border:1px solid ${it.active ? 'color-mix(in srgb,#34d399 45%,var(--line))' : 'var(--line)'};display:flex;justify-content:space-between;align-items:center;gap:8px;opacity:${it.active ? '1' : '0.72'};transition:transform .14s ease,border-color .18s ease">
              <span style="font-size:12px;font-weight:650;color:var(--ink)">${it.icon} ${escapeHtml(it.label)}</span>
              <span style="padding:3px 9px;border-radius:99px;font-size:10.5px;font-weight:800;white-space:nowrap;border:1px solid ${it.active ? 'rgba(52,211,153,.4)' : 'var(--line)'};background:${it.active ? 'var(--success-soft)' : 'var(--soft)'};color:${it.active ? '#34d399' : 'var(--muted)'}">${it.active ? 'Đang bật' : 'Tắt'}</span>
            </button>
          `).join('')}
        </div>
      `;
      const leftAllBtn = document.getElementById('qcLeftSelectAllAcBtn');
      if (leftAllBtn) {
        leftAllBtn.textContent = allActive ? '✕ Bỏ chọn tất cả' : '✓ Chọn tất cả';
        leftAllBtn.onclick = () => {
          const nextVal = !allActive;
          rules.forEach(r => {
            const inp = document.getElementById(r.id);
            if (inp && inp.checked !== nextVal) {
              inp.checked = nextVal;
              inp.dispatchEvent(new Event('change', { bubbles: true }));
            }
          });
          if (typeof persistExportModalDraft === 'function') persistExportModalDraft();
          paintSummaryContent(drawerEl);
          if (typeof toast === 'function') toast(nextVal ? '✓ Đã chọn toàn bộ 11 lớp bảo vệ.' : '✕ Đã bỏ chọn toàn bộ.');
        };
      }
      body.querySelectorAll('[data-quick-toggle-rule]').forEach(btn => {
        btn.addEventListener('click', () => {
          const targetInp = document.getElementById(btn.dataset.quickToggleRule);
          if (!targetInp) return;
          const willEnable = !targetInp.checked;
          if (willEnable) {
            if (targetInp.id === 'strictBan4Input') {
              const parentAc = document.getElementById('antiCheatInput');
              if (parentAc && !parentAc.checked) parentAc.checked = true;
            }
            if (targetInp.id === 'antiScreenshotWatermarkInput' || targetInp.id === 'antiScreenshotSpotlightInput') {
              const parentSs = document.getElementById('antiScreenshotInput');
              if (parentSs && !parentSs.checked) parentSs.checked = true;
            }
          }
          targetInp.checked = willEnable;
          el.exportModal?.dispatchEvent(new Event('change', { bubbles: true }));
          persistExportModalDraft();
          paintSummaryContent(drawerEl);
        });
      });
    };

    const existingHost = document.getElementById('qcExportSideDrawerHost');
    if (existingHost?.dataset.sourceId === 'antiCheatStatusSummary') {
      paintSummaryContent(existingHost);
      return;
    }

    window.__qcOpenExportSideDrawer?.(
      'antiCheatStatusSummary',
      '🛡️ Trạng thái Thi & Chống gian lận',
      `Đang kích hoạt ${activeCount} / ${itemsState.length} lớp bảo vệ. Bấm vào từng dòng để bật / tắt nhanh.`,
      (body, drawer) => paintSummaryContent(drawer)
    );
  };
  window.__qcRenderAntiCheatSummarySidePanel = renderAntiCheatSummarySidePanel;

  const openFeaturePreview = (key) => {
    const item = FEATURE_PREVIEWS[key];
    if (!item) return;
    const host = document.getElementById('qcExportSideDrawerHost');
    if (host?.dataset.sourceId === 'featurePreview:' + key) return;
    const imgBlock = item.img ? `
      <div style="border-radius:14px;border:1px solid var(--line);background:#0b0f19;padding:8px;text-align:center">
        <img src="${item.img}" alt="${escapeHtml(item.title)}" style="display:block;width:100%;max-height:255px;object-fit:contain;border-radius:10px" onerror="this.style.display='none';this.nextElementSibling.hidden=false">
        <div hidden style="padding:36px 14px;color:var(--muted);font-size:12.5px">🖼️ Chưa có ảnh <b>${item.img}</b> trong thư mục <code>tips/</code></div>
      </div>` : '';
    window.__qcOpenExportSideDrawer?.(
      'featurePreview:' + key,
      item.title,
      item.img ? 'Minh họa trực quan hiển thị trên giao diện học sinh.' : 'Thông tin chi tiết về chế độ bảo vệ.',
      (body) => {
        body.innerHTML = `
          <div style="display:flex;flex-direction:column;gap:12px">
            ${imgBlock}
            <p style="margin:0;padding:11px 13px;border-radius:11px;background:color-mix(in srgb,var(--primary) 10%,var(--paper));border:1px solid color-mix(in srgb,var(--primary) 28%,var(--line));color:var(--ink);font-size:12.5px;line-height:1.55">${escapeHtml(item.desc)}</p>
          </div>
        `;
      }
    );
  };
  window.__qcOpenFeaturePreview = openFeaturePreview;

  const buildSmoothGuideHtml = (info) => {
    const imgPart = info.img ? `
      <div style="border-radius:10px;border:1px solid var(--line);background:#0b0f19;padding:6px;text-align:center">
        <img src="${info.img}" alt="${escapeHtml(info.title)}" style="display:block;width:100%;max-height:190px;object-fit:contain;border-radius:8px" onerror="this.style.display='none';this.nextElementSibling.hidden=false">
        <div hidden style="padding:22px 10px;color:var(--muted);font-size:11.5px">🖼️ Chưa có ảnh <b>${info.img}</b></div>
      </div>` : '';
    return `
      <div class="qc-smooth-drawer-card-inner">
        <div style="padding:9px;border-radius:12px;border:1px solid color-mix(in srgb,var(--primary) 38%,var(--line));background:var(--paper);display:flex;flex-direction:column;gap:7px">
          ${imgPart}
          <p style="margin:0;padding:8px 10px;border-radius:9px;background:color-mix(in srgb,var(--primary) 10%,var(--surface));border:1px solid color-mix(in srgb,var(--primary) 26%,var(--line));color:var(--ink);font-size:11.5px;line-height:1.45">${escapeHtml(info.desc)}</p>
        </div>
      </div>
    `;
  };
  const animateRemoveCard = (card) => {
    if (!card || card.dataset.closing) return;
    card.dataset.closing = '1';
    card.style.margin = '0';
    card.classList.remove('is-open');
    setTimeout(() => card.remove(), 310);
  };

  const ensureLeftAcSubPanel = () => {
    let leftSub = document.getElementById('qcLeftAntiCheatSubPanel');
    if (!leftSub) {
      const acRow = acInput.closest('.export-check-row') || acInput.parentElement;
      if (!acRow) return null;
      let anchor = acRow;
      while (anchor?.nextElementSibling && anchor.nextElementSibling.tagName === 'P') {
        anchor = anchor.nextElementSibling;
      }
      leftSub = document.createElement('div');
      leftSub.id = 'qcLeftAntiCheatSubPanel';
      leftSub.hidden = !acInput.checked;
      leftSub.style.cssText = 'margin:4px 0 10px 14px;padding:10px 12px;border-left:2.5px solid var(--primary,#38bdf8);border-radius:12px;background:color-mix(in srgb,var(--primary,#38bdf8) 7%,var(--paper,#0f172a));display:grid;gap:6px';
      const nodesToMove = [];
      ['strictBan4Input'].forEach(subId => {
        const subInp = document.getElementById(subId);
        const row = subInp?.closest('.export-check-row') || subInp?.parentElement;
        if (!row || !box.contains(row)) return;
        nodesToMove.push(row);
        let cur = row.nextElementSibling;
        while (cur && box.contains(cur) && cur.tagName === 'P') {
          nodesToMove.push(cur);
          cur = cur.nextElementSibling;
        }
      });
      if (nodesToMove.length) {
        nodesToMove.forEach(n => leftSub.append(n));
        anchor.insertAdjacentElement('afterend', leftSub);
      }
    }
    leftSub.hidden = !acInput.checked;
    return leftSub;
  };
  ensureLeftAcSubPanel();

  // Đưa phần chọn lớp Excel + ảnh P13.png sang bảng phụ bên phải khi tick chọn Excel
  const openExcelSideDrawer = () => {
    if (typeof qcRenderExportExcelChecklist === 'function') qcRenderExportExcelChecklist();
    const reloadBtn = document.getElementById('reloadLocalRosterBtn');
    if (reloadBtn && !reloadBtn.dataset.bound) {
      reloadBtn.dataset.bound = '1';
      reloadBtn.addEventListener('click', () => {
        if (typeof qcRenderExportExcelChecklist === 'function') qcRenderExportExcelChecklist();
        if (typeof toast === 'function') toast('🔄 Đã tải lại danh sách lớp từ Sổ điểm Excel!');
      });
    }
    const host = document.getElementById('qcExportSideDrawerHost');
    if (host?.dataset.sourceId === 'excelRosterDrawer') return;
    const exBox = document.getElementById('excelRosterExpandBox');
    const item = FEATURE_PREVIEWS.useExcelRosterInput;
    if (!exBox) { openFeaturePreview('useExcelRosterInput'); return; }
    const exOrigParent = exBox.parentElement;
    if (exOrigParent && !exOrigParent.id) exOrigParent.id = 'qcExcelBoxOrigParent';
    window.__qcOpenExportSideDrawer?.(
      'excelRosterDrawer',
      item.title,
      'Chọn danh sách lớp áp dụng & xem trước kiểm tra tên học sinh.',
      (body, drawer) => {
        drawer.dataset.returnParentId = exOrigParent.id;
        exBox.hidden = false;
        exBox.style.marginTop = '0';
        if (typeof qcRenderExportExcelChecklist === 'function') qcRenderExportExcelChecklist();
        let guideWrap = exBox.querySelector('#qcExcelP13Guide');
        if (!guideWrap) {
          guideWrap = document.createElement('div');
          guideWrap.id = 'qcExcelP13Guide';
          guideWrap.style.cssText = 'margin-top:10px;padding:12px;border-radius:14px;border:1px solid color-mix(in srgb,var(--primary) 26%,var(--line));background:color-mix(in srgb,var(--primary) 6%,var(--paper));display:grid;gap:10px';
          guideWrap.innerHTML = `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
              <span style="font-size:11.5px;font-weight:800;color:var(--primary)">👁️ Minh họa màn hình học sinh</span>
              <span style="font-size:10.5px;color:var(--muted)">Bấm ảnh để phóng to</span>
            </div>
            <div style="border-radius:10px;border:1px solid var(--line);background:#090d16;padding:6px;text-align:center">
              <img src="${item.img}" alt="${escapeHtml(item.title)}" style="display:block;width:100%;max-height:175px;object-fit:contain;border-radius:7px" onerror="this.style.display='none';this.nextElementSibling.hidden=false">
              <div hidden style="padding:20px 10px;color:var(--muted);font-size:11.5px">🖼️ Chưa có ảnh <b>${item.img}</b></div>
            </div>
            <p style="margin:0;color:var(--muted);font-size:12px;line-height:1.5">${escapeHtml(item.desc)}</p>
          `;
          exBox.append(guideWrap);
        }
        body.append(exBox);
      }
    );
  };

  const openAcSideDrawer = (keepIfOpen = true) => {
    const paintAcDrawer = (body) => {
      if (!body) return;
      const strict4 = !!document.getElementById('strictBan4Input')?.checked;
      const info = getStepData();
      const isStrictStep4 = currentStep === 4 && strict4;
      const imgSrc = isStrictStep4 ? 'tips/P7.png' : info.src;
      const badgeText = isStrictStep4 ? 'Mức 4 · Cấm thi & Chờ GV mở khóa' : info.badge;
      const accent = isStrictStep4 ? '#f43f5e' : info.color;
      const capText = isStrictStep4
        ? 'Khóa cứng bài thi ngay lập tức với thông báo CẤM THI. Học sinh không thể tự làm lại cho tới khi giáo viên bấm mở khóa trên Sổ điểm Excel.'
        : info.short;
      body.innerHTML = `
        <div style="display:grid;gap:8px;padding:2px">
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:5px;padding:4px;border-radius:11px;background:var(--paper);border:1px solid var(--line)">
            ${[1, 2, 3, 4].map(s => `<button type="button" data-ac-drawer-step="${s}" class="button ${s === currentStep ? 'button-primary' : 'button-ghost'}" style="min-height:29px;padding:0 6px;border-radius:8px;font-size:11.5px;font-weight:800;border:${s === currentStep ? '' : '0'}">Lần ${s}</button>`).join('')}
          </div>
          <div id="qcAcDrawerImgCard" style="border-radius:12px;border:1px solid color-mix(in srgb,${accent} 38%,var(--line));background:#090d16;padding:8px;text-align:center;cursor:pointer">
            <img id="qcAcDrawerPreviewImg" src="${imgSrc}" alt="Minh họa chống gian lận" style="display:block;width:100%;max-height:170px;object-fit:contain;border-radius:8px;cursor:zoom-in">
            <span style="display:inline-block;margin-top:5px;font-size:10.5px;color:var(--muted)">🔍 Bấm vào ảnh để xem phóng to &amp; mô tả chi tiết</span>
          </div>
          <div style="padding:9px 11px;border-radius:11px;background:color-mix(in srgb,${accent} 10%,var(--paper));border:1px solid color-mix(in srgb,${accent} 35%,var(--line));display:grid;gap:4px">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
              <span style="font-size:11.5px;font-weight:850;color:${accent}">● ${escapeHtml(badgeText)}</span>
              <span style="font-size:11px;font-weight:700;color:var(--muted)">Bước ${currentStep} / 4</span>
            </div>
            <p style="margin:0;color:var(--ink);font-size:12px;line-height:1.45">${escapeHtml(capText)}</p>
          </div>
        </div>`;
      body.querySelector('#qcAcDrawerImgCard')?.addEventListener('click', () => {
        syncAll();
        modal.style.zIndex = '290000';
        modal.hidden = false;
      });
      body.querySelectorAll('[data-ac-drawer-step]').forEach(btn => {
        btn.onclick = () => { currentStep = Number(btn.dataset.acDrawerStep) || 1; syncAll(); paintAcDrawer(body); };
      });
    };
    const currentDrawer = document.getElementById('qcExportSideDrawerHost');
    if (keepIfOpen && currentDrawer?.dataset.sourceId === 'antiCheatGuide') {
      syncAll(); paintAcDrawer(currentDrawer.querySelector('.qc-drawer-body')); return;
    }
    syncAll();
    window.__qcOpenExportSideDrawer?.('antiCheatGuide', 'Minh họa chống gian lận', 'Màn hình cảnh báo hiển thị phía học sinh qua từng lần vi phạm.', (body) => paintAcDrawer(body));
  };
  window.__qcOpenAcSideDrawer = openAcSideDrawer;

  // Hàm dùng chung: đưa hộp mở rộng con + ảnh minh họa sang bảng phụ bên phải
  const openExpandableWithPreview = (sourceId, checkboxEl, featureKey, explicitBoxId = '') => {
    const host = document.getElementById('qcExportSideDrawerHost');
    if (host?.dataset.sourceId === sourceId) return;
    let targetBox = explicitBoxId ? document.getElementById(explicitBoxId) : null;
    if (!targetBox && explicitBoxId === 'afkWarnBox') {
      targetBox = document.createElement('div');
      targetBox.id = 'afkWarnBox';
      targetBox.style.cssText = 'margin:6px 0 12px;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--paper)';
      targetBox.innerHTML = '<label for="afkWarnSecondsInput" style="margin:0;font-size:12px">Thời gian đứng yên tối đa trên 1 câu (giây)<input id="afkWarnSecondsInput" min="10" max="600" step="5" type="number" value="' + (settings?.afkWarnSeconds || 45) + '" style="height:38px;margin-top:5px;padding:0 10px"/></label>';
      checkboxEl?.closest('.export-check-row')?.insertAdjacentElement('afterend', targetBox);
    }
    if (!targetBox && explicitBoxId === 'antiScreenshotExpandBox') {
      const wmInp = document.getElementById('antiScreenshotWatermarkInput');
      const spInp = document.getElementById('antiScreenshotSpotlightInput');
      if (wmInp || spInp) {
        targetBox = document.createElement('div');
        targetBox.id = 'antiScreenshotExpandBox';
        targetBox.style.cssText = 'margin:6px 0 12px;padding:10px;border:1px solid var(--line);border-radius:12px;background:var(--paper);display:grid;gap:6px';
        const anchorRow = checkboxEl?.closest('.export-check-row') || checkboxEl?.parentElement;
        anchorRow?.insertAdjacentElement('afterend', targetBox);
        [
          wmInp?.closest('.export-check-row') || wmInp?.parentElement,
          document.getElementById('antiScreenshotWatermarkHelp'),
          spInp?.closest('.export-check-row') || spInp?.parentElement,
          document.getElementById('antiScreenshotSpotlightHelp')
        ].filter(Boolean).forEach(node => targetBox.append(node));
      }
    }
    if (!targetBox) {
      const rowEl = checkboxEl?.closest('.export-check-row') || checkboxEl?.parentElement;
      let cursor = rowEl?.nextElementSibling;
      while (cursor && cursor.tagName === 'P') cursor = cursor.nextElementSibling;
      if (cursor && cursor.tagName === 'DIV' && !cursor.classList.contains('export-step-footer')) targetBox = cursor;
    }
    const item = FEATURE_PREVIEWS[featureKey];
    if (!targetBox || !item) { openFeaturePreview(featureKey); return; }
    const origBoxParent = targetBox.parentElement;
    if (origBoxParent && !origBoxParent.id) origBoxParent.id = 'qcOrigParent_' + sourceId;
    window.__qcOpenExportSideDrawer?.(
      sourceId,
      item.title,
      'Thiết lập tùy chọn chi tiết & xem trước hiển thị.',
      (body, drawer) => {
        drawer.dataset.returnParentId = origBoxParent.id;
        targetBox.hidden = false;
        targetBox.classList.add('qc-moved-subbox');
        let guideWrap = targetBox.querySelector('.qc-drawer-inline-guide');
        if (!guideWrap) {
          guideWrap = document.createElement('div');
          guideWrap.className = 'qc-drawer-inline-guide';
          guideWrap.style.cssText = 'margin-top:8px;display:flex;flex-direction:column;gap:8px';
          targetBox.append(guideWrap);
        }
        const renderSubImg = () => {
          const subChks = [...targetBox.querySelectorAll('input[type="checkbox"]')].filter(c => FEATURE_PREVIEWS[c.id]);
          const checkedSubs = subChks.filter(c => c.checked);

          let mainCard = guideWrap.querySelector('.qc-main-guide-card');
          if (!checkedSubs.length) {
            if (!mainCard || mainCard.dataset.closing) {
              mainCard?.remove();
              mainCard = document.createElement('div');
              mainCard.className = 'qc-main-guide-card qc-smooth-drawer-card';
              mainCard.innerHTML = buildSmoothGuideHtml(item);
              guideWrap.append(mainCard);
              requestAnimationFrame(() => requestAnimationFrame(() => mainCard.classList.add('is-open')));
            }
          } else if (mainCard) {
            animateRemoveCard(mainCard);
          }

          subChks.forEach(chk => {
            const subInfo = FEATURE_PREVIEWS[chk.id];
            const existing = targetBox.querySelector(`.qc-inline-sub-card[data-for="${chk.id}"]`);
            if (chk.checked) {
              if (!existing || existing.dataset.closing) {
                existing?.remove();
                const row = chk.closest('.export-check-row') || chk.parentElement;
                let anchor = row;
                while (anchor?.nextElementSibling && anchor.nextElementSibling.tagName === 'P') {
                  anchor = anchor.nextElementSibling;
                }
                const card = document.createElement('div');
                card.className = 'qc-inline-sub-card qc-smooth-drawer-card';
                card.dataset.for = chk.id;
                card.style.margin = '4px 0 10px';
                card.innerHTML = buildSmoothGuideHtml(subInfo);
                anchor?.insertAdjacentElement('afterend', card);
                requestAnimationFrame(() => requestAnimationFrame(() => card.classList.add('is-open')));
              }
            } else if (existing) {
              animateRemoveCard(existing);
            }
          });
        };
        if (sourceId === 'antiSsDrawer' && typeof settings === 'object' && settings) {
          const wmEl = targetBox.querySelector('#antiScreenshotWatermarkInput');
          const spEl = targetBox.querySelector('#antiScreenshotSpotlightInput');
          if (wmEl) wmEl.checked = !!settings.antiScreenshotWatermark;
          if (spEl) spEl.checked = !!settings.antiScreenshotSpotlight;
        }
        renderSubImg();
        body.append(targetBox);

        targetBox.querySelectorAll('input[type="checkbox"]').forEach(subEl => {
          if (!subEl.dataset.subDrawerBound) {
            subEl.dataset.subDrawerBound = '1';
            subEl.addEventListener('change', () => {
              if (typeof settings === 'object' && settings) {
                if (subEl.id === 'antiScreenshotWatermarkInput') settings.antiScreenshotWatermark = !!subEl.checked;
                if (subEl.id === 'antiScreenshotSpotlightInput') settings.antiScreenshotSpotlight = !!subEl.checked;
              }
              renderSubImg();
              if (typeof persistExportModalDraft === 'function') persistExportModalDraft();
              if (typeof save === 'function') save();
            });
          }
        });
      }
    );
  };

  // Lưu thứ tự các ô đã tích để khi bỏ tích sẽ lùi về bảng phụ của ô đã tích trước đó
  const checkedHistory = [];
  const keepSsLabelText = () => {
    const ssInpLabel = document.getElementById('antiScreenshotInput')?.closest('.export-check-row');
    if (!ssInpLabel || ssInpLabel.textContent.trim() === 'Hạn chế chụp màn hình') return;
    const ssInpEl = ssInpLabel.querySelector('input');
    if (ssInpEl) ssInpLabel.replaceChildren(ssInpEl, document.createTextNode(' Hạn chế chụp màn hình'));
  };
  keepSsLabelText();
  const ssRowObserve = document.getElementById('antiScreenshotInput')?.closest('.export-check-row');
  if (ssRowObserve) new MutationObserver(keepSsLabelText).observe(ssRowObserve, { childList: true, characterData: true, subtree: true });

  const openDrawerForCheckboxId = (id) => {
    const inp = document.getElementById(id);
    if (!inp) return false;
    if (id === 'antiCheatInput') { openAcSideDrawer(true); return true; }
    if (id === 'strictBan4Input') {
      currentStep = 4;
      openAcSideDrawer(true);
      return true;
    }
    if (id === 'perQuestionTimerEnableInput') { openExpandableWithPreview('perQTimerDrawer', inp, 'perQuestionTimerEnableInput', 'perQuestionTimerBox'); return true; }
    if (id === 'afkWarnEnableInput') { openExpandableWithPreview('afkWarnDrawer', inp, 'afkWarnEnableInput', 'afkWarnBox'); return true; }
    if (FEATURE_PREVIEWS[id]) { openFeaturePreview(id); return true; }
    return false;
  };

  // Bắt sự kiện trên mọi checkbox trong #exportModal
  const exportModalEl = document.getElementById('exportModal');
  if (exportModalEl && !exportModalEl.dataset.previewClickBound) {
    exportModalEl.dataset.previewClickBound = '1';
    exportModalEl.addEventListener('change', (e) => {
      if (e.target.closest('#qcExportSideDrawerHost,[data-export-pane="3"]')) {
        return;
      }
      const inp = e.target;
      if (!inp?.matches?.('input[type="checkbox"]')) return;
      if (inp.id === 'useExcelRosterInput') {
        if (inp.checked) openExcelSideDrawer();
        else window.__qcRenderDefaultExportSidePanel?.();
        return;
      }
      const trackable = (inp.id === 'antiCheatInput' || inp.id === 'perQuestionTimerEnableInput' || inp.id === 'afkWarnEnableInput' || inp.id === 'antiScreenshotInput' || !!FEATURE_PREVIEWS[inp.id]);
      if (trackable) {
        const idx = checkedHistory.indexOf(inp.id);
        if (idx >= 0) checkedHistory.splice(idx, 1);
        if (inp.checked) checkedHistory.push(inp.id);
      }
      if (!inp.checked && trackable) {
        for (let i = checkedHistory.length - 1; i >= 0; i--) {
          const prevId = checkedHistory[i];
          const prevEl = document.getElementById(prevId);
          if (prevEl?.checked && openDrawerForCheckboxId(prevId)) return;
        }
        renderAntiCheatSummarySidePanel();
        return;
      }
      openDrawerForCheckboxId(inp.id);
    });
  }

  document.querySelectorAll('#antiCheatTipsBox .ac-tip-tab, #antiCheatGuideModal .ac-tip-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      currentStep = Number(btn.dataset.step) || 1;
      syncAll();
    });
  });

  inlineImg.addEventListener('click', () => {
    syncAll();
    modal.hidden = false;
  });

  document.getElementById('closeAcGuideBtn')?.addEventListener('click', () => { modal.hidden = true; });
  document.getElementById('closeAcGuideBackdrop')?.addEventListener('click', () => { modal.hidden = true; });
  prevBtn.addEventListener('click', () => { if (currentStep > 1) { currentStep--; syncAll(); } });
  nextBtn.addEventListener('click', () => { if (currentStep < 4) { currentStep++; syncAll(); } else { modal.hidden = true; } });

  document.addEventListener('keydown', e => {
    if (modal.hidden) return;
    if (e.key === 'Escape') { e.stopImmediatePropagation(); modal.hidden = true; }
    else if (e.key === 'ArrowLeft' && currentStep > 1) { currentStep--; syncAll(); }
    else if (e.key === 'ArrowRight' && currentStep < 4) { currentStep++; syncAll(); }
  }, true);

  acInput.addEventListener('change', () => {
    ensureLeftAcSubPanel();
    syncAll();
  });
  emailInput?.addEventListener('change', syncAll);
  document.getElementById('exportBtn')?.addEventListener('click', () => {
    box.hidden = true;
    setTimeout(() => { ensureLeftAcSubPanel(); syncAll(); }, 50);
  });
})();
(function bindTeacherImageZoom(){
  const st=document.createElement('style');
  st.textContent='.export-unified-shell{box-shadow:0 22px 54px rgba(0,0,0,.62)!important;overflow:hidden!important}.export-unified-shell .export-tabbed-card,.export-unified-shell .export-side-drawer{box-shadow:none!important}.media-preview,.option-upload-preview,.media-editor-preview,.quiz-media,.option-media,#qcExportSideDrawerHost img{cursor:zoom-in}#qcTeacherImgZoom{position:fixed;inset:0;z-index:9999999;display:grid;place-items:center;padding:18px;background:rgba(3,7,18,.88);backdrop-filter:blur(8px);cursor:zoom-out}#qcTeacherImgZoom img{max-width:95vw;max-height:92vh;border-radius:14px;box-shadow:0 24px 70px rgba(0,0,0,.75);object-fit:contain;cursor:default}#qcTeacherImgZoom button{position:fixed;top:16px;right:20px;width:42px;height:42px;border:1px solid rgba(255,255,255,.25);border-radius:50%;background:rgba(15,23,42,.85);color:#fff;font-size:24px;cursor:pointer;display:grid;place-items:center}';
  document.head.append(st);
  document.addEventListener('click',e=>{
    if(e.target.closest('#qcAcDrawerImgCard'))return;
    const img=e.target.closest('.media-preview,.option-upload-preview,.media-editor-preview,.quiz-media,.option-media,#qcExportSideDrawerHost img');
    if(!img||!img.src)return;
    e.preventDefault();e.stopPropagation();
    document.getElementById('qcTeacherImgZoom')?.remove();
    const ov=document.createElement('div');ov.id='qcTeacherImgZoom';
    const big=document.createElement('img');big.src=img.src;
    const close=document.createElement('button');close.type='button';close.textContent='×';
    const rm=()=>ov.remove();
    ov.onclick=ev=>{if(ev.target===ov||ev.target===close)rm();};
    document.addEventListener('keydown',function onK(ev){if(ev.key==='Escape'){rm();document.removeEventListener('keydown',onK);}});
    ov.append(big,close);document.body.append(ov);
  },true);
})();
// Mặc định thu gọn tầng 1 Header trên PC mỗi khi vào trang để tối ưu không gian soạn đề
(function defaultCollapseTopbar() {
  if (window.innerWidth <= 820) return;
  let tries = 0;
  const timer = setInterval(() => {
    tries++;
    const btn = document.getElementById('qcTopbarCollapseBtn');
    if (btn && btn.getAttribute('aria-expanded') !== 'false') {
      btn.click();
      clearInterval(timer);
    } else if (tries > 25) {
      clearInterval(timer);
    }
  }, 80);
})();

// ==================== NÂNG CẤP BẢNG ĐÁP ÁN NHANH (GOM NHÓM THEO DẠNG CÂU + VIỀN + NHẢY CÂU) ====================
(function enhanceQuickAnswerModal() {
  let isRenderingGrouped = false;

  const renderGroupedBoard = () => {
    if (isRenderingGrouped) return;
    const box = document.getElementById('quickAnswerTableContainer');
    const qArr = (typeof questions !== 'undefined' && Array.isArray(questions)) ? questions : [];
    if (!box || !qArr.length) return;

    const groups = [
      { key: 'multiple', title: 'Phần I · Trắc nghiệm nhiều lựa chọn', color: '#34d399', cls: 'qc-qa-mcq', cols: 10, items: [] },
      { key: 'truefalse', title: 'Phần II · Câu hỏi Đúng / Sai', color: '#38bdf8', cls: 'qc-qa-tf', cols: 5, items: [] },
      { key: 'short', title: 'Phần III · Trả lời ngắn', color: '#fbbf24', cls: 'qc-qa-short', cols: 5, items: [] },
      { key: 'essay', title: 'Phần IV · Tự luận / Khác', color: '#c084fc', cls: 'qc-qa-empty', cols: 5, items: [] }
    ];

    qArr.forEach((q, idx) => {
      const num = idx + 1;
      let ansText = '—', gKey = q.type || 'multiple';
      if (q.type === 'multiple') {
        const aIdx = Number(q.answer);
        ansText = (aIdx >= 0 && aIdx < 26) ? String.fromCharCode(65 + aIdx) : '—';
      } else if (q.type === 'truefalse') {
        const sts = Array.isArray(q.statements) ? q.statements : [];
        ansText = sts.length ? sts.map(s => s?.correct ? 'Đ' : 'S').join('') : '—';
      } else if (q.type === 'short') {
        ansText = String(q.answer ?? '').trim() || '—';
      } else {
        gKey = 'essay';
        ansText = String(q.answer ?? '').trim() ? 'Có gợi ý' : 'Tự luận';
      }
      const grp = groups.find(g => g.key === gKey) || groups[3];
      grp.items.push({ num, idx, ansText, q });
    });

    const activeGroups = groups.filter(g => g.items.length > 0);
    const allCopyPairs = [];

    isRenderingGrouped = true;
    try {
      box.innerHTML = '';
      activeGroups.forEach(grp => {
        const sec = document.createElement('div');
        sec.style.cssText = `padding:11px 12px;border-radius:14px;border:1px solid color-mix(in srgb,${grp.color} 38%,var(--line));background:color-mix(in srgb,${grp.color} 5%,var(--paper));display:grid;gap:8px`;

        const head = document.createElement('div');
        head.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px';
        head.innerHTML = `
          <strong style="font-size:12.5px;font-weight:850;color:${grp.color}">${grp.title} (${grp.items.length} câu)</strong>
          <button type="button" class="button button-ghost" style="min-height:26px;padding:0 9px;font-size:11px;font-weight:750;border-color:color-mix(in srgb,${grp.color} 45%,var(--line));color:${grp.color}">📋 Chép phần này</button>
        `;
        head.querySelector('button').onclick = async () => {
          const txt = grp.items.map((it, localIdx) => `${localIdx + 1}. ${it.ansText}`).join('  |  ');
          try {
            await navigator.clipboard.writeText(txt);
            if (typeof toast === 'function') toast(`✅ Đã sao chép đáp án ${grp.title}!`);
          } catch (e) {}
        };
        sec.append(head);

        for (let start = 0; start < grp.items.length; start += grp.cols) {
          const slice = grp.items.slice(start, start + grp.cols);
          const tbl = document.createElement('table');
          tbl.className = 'qa-grid-table';
          tbl.style.tableLayout = 'fixed';
          const trH = document.createElement('tr');
          const trB = document.createElement('tr');

          for (let c = 0; c < grp.cols; c++) {
            const it = slice[c];
            const localNum = start + c + 1;
            const th = document.createElement('th');
            const td = document.createElement('td');
            if (it) {
              allCopyPairs.push(`${localNum}. ${it.ansText}`);
              th.textContent = String(localNum);
              td.textContent = it.ansText;
              td.className = it.ansText === '—' ? 'qc-qa-empty' : grp.cls;
              td.style.cursor = 'pointer';
              td.title = `Bấm để mở chỉnh sửa Câu ${localNum} (Câu ${it.num} trong đề)`;
              td.onclick = () => {
                const modal = document.getElementById('quickAnswerModal');
                if (modal) modal.hidden = true;
                if (typeof fill === 'function') fill(it.q);
                if (typeof renderBank === 'function') renderBank();
                const qInp = document.getElementById('questionText');
                if (qInp) qInp.focus({ preventScroll: true });
                if (typeof toast === 'function') toast(`✏️ Đang chỉnh sửa Câu ${localNum} (${grp.title.split('·')[1].trim()})`);
              };
            } else {
              th.innerHTML = '&nbsp;';
              td.innerHTML = '&nbsp;';
              td.style.opacity = '0.25';
            }
            trH.append(th);
            trB.append(td);
          }
          tbl.append(trH, trB);
          sec.append(tbl);
        }
        box.append(sec);
      });

      let topBar = document.getElementById('qcQuickAnsTopBar');
      if (!topBar) {
        topBar = document.createElement('div');
        topBar.id = 'qcQuickAnsTopBar';
        topBar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:4px;padding:8px 11px;border-radius:11px;border:1px solid rgba(56,189,248,0.28);background:rgba(15,23,42,0.55)';
        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.id = 'qcCopyAllQuickAnsBtn';
        copyBtn.className = 'button button-ghost';
        copyBtn.style.cssText = 'min-height:32px;padding:0 12px;font-size:12px;font-weight:800;border-color:#34d399;color:#6ee7b7';
        copyBtn.textContent = '📋 Sao chép toàn bộ đáp án';
        const legend = document.createElement('div');
        legend.id = 'qcQuickAnsLegend';
        legend.style.cssText = 'display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:11.5px;font-weight:750';
        topBar.append(copyBtn, legend);
        box.before(topBar);
      }

      const copyAllEl = document.getElementById('qcCopyAllQuickAnsBtn');
      if (copyAllEl) {
        copyAllEl.onclick = async () => {
          if (!allCopyPairs.length) return;
          try {
            await navigator.clipboard.writeText(allCopyPairs.join('  |  '));
            if (typeof toast === 'function') toast('✅ Đã sao chép toàn bộ bảng đáp án!');
          } catch (e) {}
        };
      }

      const legendEl = document.getElementById('qcQuickAnsLegend');
      if (legendEl) {
        legendEl.innerHTML = activeGroups
          .map(g => `<span style="color:${g.color}">● ${g.title.split('·')[1].trim()}: ${g.items.length}</span>`)
          .join('');
      }

      if (!document.getElementById('qcQuickAnsFooterHint')) {
        const hint = document.createElement('p');
        hint.id = 'qcQuickAnsFooterHint';
        hint.style.cssText = 'margin:10px 0 0;font-size:11.5px;color:var(--muted,#94a3b8);text-align:right';
        hint.textContent = '💡 Mẹo: Bấm trực tiếp vào một ô đáp án bất kỳ để mở nhanh câu hỏi đó.';
        box.after(hint);
      }
    } finally {
      isRenderingGrouped = false;
    }
  };

  document.addEventListener('click', (e) => {
    if (e.target.closest('#quickAnswerBtn')) {
      setTimeout(renderGroupedBoard, 15);
    }
  });
})();

// ==================== MỞ RỘNG CHỌN LỚP EXCEL BẰNG MODAL ĐỘC LẬP (KHÔNG ÉP 3 CỘT) ====================
window.addEventListener('DOMContentLoaded', () => {
  const prevOpen = window.openExpandExcelRosterModal;
  window.openExpandExcelRosterModal = function () {
    document.getElementById('qcExpandExcelRosterModal')?.remove();
    const localData = typeof qcGetLinkedExcelData === 'function' ? qcGetLinkedExcelData() : { rosters: {}, extras: {} };
    const rosters = localData.rosters || {};
    const classes = Object.keys(rosters).filter(c => Array.isArray(rosters[c]) && rosters[c].length > 0);
    if (!classes.length) {
      if (typeof toast === 'function') toast('Chưa có danh sách lớp nào từ Excel. Hãy nhập ở Sổ điểm rồi bấm Tải lại.');
      return;
    }

    const domChecked = new Set([...document.querySelectorAll('#excelRosterClassChecklist input:checked')].map(i => i.value));
    const grades = [...new Set(classes.map(c => (String(c).match(/^\d{1,2}/) || ['Khác'])[0]))].sort();

    const ov = document.createElement('div');
    ov.id = 'qcExpandExcelRosterModal';
    ov.className = 'modal';
    ov.style.zIndex = '295000';
    ov.innerHTML = `
      <div class="modal-backdrop"></div>
      <section class="settings-card" role="dialog" aria-modal="true" style="width:min(100%,660px);max-height:85vh;display:flex;flex-direction:column">
        <button type="button" class="modal-close" aria-label="Đóng">×</button>
        <h2 style="font-family:'Be Vietnam Pro',sans-serif;font-size:20px;margin-bottom:4px">Chọn lớp từ danh sách Excel</h2>
        <p class="auth-intro" style="margin-bottom:12px;font-size:12.5px">Tích chọn 1 hoặc nhiều lớp tham gia làm bài thi này.</p>
        <div style="display:flex;gap:8px;align-items:center;margin-bottom:10px;flex-wrap:wrap">
          <select id="qcExpRosterGrade" style="width:auto;min-width:130px;height:38px;margin:0;padding:0 28px 0 11px;font-size:12.5px;font-weight:750">
            <option value="">Tất cả khối</option>
            ${grades.map(g => `<option value="${escapeHtml(g)}">${g === 'Khác' ? 'Khác' : 'Khối ' + escapeHtml(g)}</option>`).join('')}
          </select>
          <input id="qcExpRosterSearch" type="search" placeholder="🔍 Tìm tên lớp, học sinh..." style="flex:1;min-width:160px;height:38px;margin:0;padding:0 12px;font-size:12.5px"/>
        </div>
        <div style="display:flex;gap:8px;align-items:center;justify-content:space-between;margin-bottom:10px;flex-wrap:wrap">
          <label class="button button-ghost" style="min-height:36px;padding:0 12px;font-size:12px;display:inline-flex;align-items:center;gap:7px;margin:0;cursor:pointer">
            <input id="qcExpRosterAll" type="checkbox" style="width:16px;height:16px;margin:0;accent-color:var(--primary)"/><span>Chọn tất cả</span>
          </label>
          <span class="count-pill" id="qcExpRosterCount" style="font-size:12px">Đã chọn: ${domChecked.size}/${classes.length} lớp</span>
        </div>
        <div id="qcExpRosterGrid" style="flex:1;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:9px;padding-right:4px"></div>
        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:14px;padding-top:12px;border-top:1px solid var(--line)">
          <button type="button" class="button button-primary" id="qcExpRosterDoneBtn" style="min-height:40px;padding:0 20px;font-size:13px">Xác nhận</button>
        </div>
      </section>`;
    document.body.append(ov);

    const grid = ov.querySelector('#qcExpRosterGrid');
    const gradeSel = ov.querySelector('#qcExpRosterGrade');
    const searchInp = ov.querySelector('#qcExpRosterSearch');
    const allCb = ov.querySelector('#qcExpRosterAll');
    const countPill = ov.querySelector('#qcExpRosterCount');

    const syncToMainChecklist = () => {
      document.querySelectorAll('#excelRosterClassChecklist input[type="checkbox"]').forEach(cb => {
        const shouldCheck = domChecked.has(cb.value);
        if (cb.checked !== shouldCheck) {
          cb.checked = shouldCheck;
          cb.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });
      if (countPill) countPill.textContent = `Đã chọn: ${domChecked.size}/${classes.length} lớp`;
    };

    const renderGrid = () => {
      const gVal = gradeSel.value;
      const q = searchInp.value.trim().toLocaleLowerCase();
      const filtered = classes.filter(cls => {
        const g = (String(cls).match(/^\d{1,2}/) || ['Khác'])[0];
        if (gVal && g !== gVal) return false;
        if (!q) return true;
        if (cls.toLocaleLowerCase().includes(q)) return true;
        return (rosters[cls] || []).some(st => String(st || '').toLocaleLowerCase().includes(q));
      });
      grid.innerHTML = filtered.map(cls => {
        const checked = domChecked.has(cls);
        const cnt = (rosters[cls] || []).length;
        return `<label style="display:flex;align-items:center;gap:10px;padding:11px 13px;border-radius:12px;border:1px solid ${checked ? 'var(--primary)' : 'var(--line)'};background:${checked ? 'color-mix(in srgb,var(--primary) 12%,var(--paper))' : 'var(--paper)'};cursor:pointer">
          <input type="checkbox" value="${escapeHtml(cls)}" ${checked ? 'checked' : ''} style="width:17px;height:17px;margin:0;accent-color:var(--primary)"/>
          <span style="min-width:0"><strong style="display:block;font-size:13.5px;color:var(--ink)">Lớp ${escapeHtml(cls)}</strong><small style="font-size:11.5px;color:var(--muted)">${cnt} học sinh</small></span>
        </label>`;
      }).join('') || `<p class="field-help" style="grid-column:1/-1;text-align:center;padding:24px 0">Không tìm thấy lớp phù hợp.</p>`;
      allCb.checked = filtered.length > 0 && filtered.every(c => domChecked.has(c));
      grid.querySelectorAll('input[type="checkbox"]').forEach(cb => {
        cb.onchange = () => {
          if (cb.checked) domChecked.add(cb.value);
          else domChecked.delete(cb.value);
          syncToMainChecklist();
          renderGrid();
        };
      });
    };

    allCb.onchange = () => {
      const visible = [...grid.querySelectorAll('input[type="checkbox"]')].map(i => i.value);
      visible.forEach(c => allCb.checked ? domChecked.add(c) : domChecked.delete(c));
      syncToMainChecklist();
      renderGrid();
    };
    gradeSel.onchange = renderGrid;
    searchInp.oninput = renderGrid;
    renderGrid();

    const closeModal = () => ov.remove();
    ov.querySelector('.modal-backdrop').onclick = closeModal;
    ov.querySelector('.modal-close').onclick = closeModal;
    ov.querySelector('#qcExpRosterDoneBtn').onclick = () => {
      syncToMainChecklist();
      closeModal();
    };
  };
  document.getElementById('openExpandRosterModalBtn')?.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();
    window.openExpandExcelRosterModal();
  }, true);

  // 1. Khóa trần Thang điểm (cố định Thang điểm, chặn cả gõ tay lẫn lăn chuột vượt mức)
  let maxScoreLocked = false;
  let lockedCapValue = 10;
  const lockBtn = document.getElementById('qcLockMaxScoreBtn');
  const maxInp = document.getElementById('maxScoreInput');
  const ptInputs = ['pointMultiple', 'pointTruefalse', 'pointShort', 'pointEssay'].map(id => document.getElementById(id)).filter(Boolean);
  const mapIdToType = { pointMultiple: 'multiple', pointTruefalse: 'truefalse', pointShort: 'short', pointEssay: 'essay' };

  const countByType = () => {
    const qList = (typeof questions !== 'undefined' && Array.isArray(questions)) ? questions : [];
    const c = { multiple: 0, truefalse: 0, short: 0, essay: 0 };
    qList.forEach(q => { if (c[q.type] !== undefined) c[q.type]++; });
    return c;
  };

  const getAllowedMaxForInput = (targetInp) => {
    const cap = maxScoreLocked ? lockedCapValue : Math.max(0.1, Number(maxInp?.value) || 10);
    const c = countByType();
    const tp = mapIdToType[targetInp.id];
    const cnt = c[tp] || 0;
    if (cnt <= 0) return cap;
    const othersSum = ptInputs.reduce((sum, inp) => {
      if (inp === targetInp) return sum;
      return sum + (Math.max(0, Number(inp.value) || 0)) * (c[mapIdToType[inp.id]] || 0);
    }, 0);
    return Math.max(0, Math.floor(((cap - othersSum) / cnt) * 10000) / 10000);
  };

  const syncTfBreakdownFromMax = (eachVal) => {
    const tf1 = document.getElementById('tfPoint1'), tf2 = document.getElementById('tfPoint2'), tf3 = document.getElementById('tfPoint3'), tf4 = document.getElementById('tfPoint4');
    if (tf1) tf1.value = String(+(eachVal * 0.1).toFixed(4));
    if (tf2) tf2.value = String(+(eachVal * 0.25).toFixed(4));
    if (tf3) tf3.value = String(+(eachVal * 0.5).toFixed(4));
    if (tf4) tf4.value = String(eachVal);
  };

  const clampPointsToMax = (changedInput, silent = false) => {
    if (!maxScoreLocked || !maxInp) return;
    maxInp.value = String(lockedCapValue);
    if (!changedInput) return;
    const allowedEach = getAllowedMaxForInput(changedInput);
    changedInput.max = String(allowedEach);
    const val = Number(changedInput.value);
    if (!Number.isFinite(val)) return;
    if (val > allowedEach + 1e-6) {
      changedInput.value = String(allowedEach);
      if (changedInput.id === 'pointTruefalse') syncTfBreakdownFromMax(allowedEach);
      if (!silent && typeof toast === 'function') {
        toast(`🔒 Đã khóa trần ${lockedCapValue}đ — mức tối đa cho loại câu này là ${allowedEach}đ/câu.`);
      }
    }
  };

  const syncInputMaxAttributes = () => {
    ptInputs.forEach(inp => {
      if (maxScoreLocked) inp.max = String(getAllowedMaxForInput(inp));
      else inp.removeAttribute('max');
    });
  };

  if (maxInp) {
    maxInp.addEventListener('input', () => {
      if (maxScoreLocked) maxInp.value = String(lockedCapValue);
    });
    maxInp.addEventListener('wheel', (e) => {
      if (maxScoreLocked) e.preventDefault();
    }, { passive: false });
  }

  if (lockBtn) {
    lockBtn.addEventListener('click', () => {
      maxScoreLocked = !maxScoreLocked;
      lockBtn.textContent = maxScoreLocked ? '🔒 Đã khóa trần' : '🔓 Không khóa';
      lockBtn.style.borderColor = maxScoreLocked ? '#f59e0b' : 'var(--line)';
      lockBtn.style.background = maxScoreLocked ? 'rgba(245,158,11,.16)' : 'var(--soft)';
      lockBtn.style.color = maxScoreLocked ? '#fbbf24' : 'var(--muted)';
      if (maxInp) {
        maxInp.readOnly = maxScoreLocked;
        maxInp.style.opacity = maxScoreLocked ? '0.8' : '1';
      }
      if (maxScoreLocked) {
        lockedCapValue = Math.max(0.1, Number(maxInp?.value) || 10);
        if (maxInp) maxInp.value = String(lockedCapValue);
        const c = countByType();
        const curSum = ptInputs.reduce((s, i) => s + (Math.max(0, Number(i.value) || 0)) * (c[mapIdToType[i.id]] || 0), 0);
        if (curSum > lockedCapValue + 1e-6 && curSum > 0) {
          const ratio = lockedCapValue / curSum;
          ptInputs.forEach(i => {
            const nextV = Math.floor((Math.max(0, Number(i.value) || 0)) * ratio * 10000) / 10000;
            i.value = String(nextV);
            if (i.id === 'pointTruefalse') syncTfBreakdownFromMax(nextV);
          });
        }
        syncInputMaxAttributes();
        if (typeof toast === 'function') toast(`🔒 Đã khóa trần Thang điểm (${lockedCapValue}đ): tổng điểm các câu sẽ không bao giờ vượt quá mức này.`);
      } else {
        syncInputMaxAttributes();
      }
    });
  }

  ptInputs.forEach(inp => {
    inp.addEventListener('focus', syncInputMaxAttributes);
    inp.addEventListener('wheel', (e) => {
      if (!maxScoreLocked) return;
      if (document.activeElement !== inp) return;
      const allowedEach = getAllowedMaxForInput(inp);
      inp.max = String(allowedEach);
      if (e.deltaY < 0 && (Number(inp.value) || 0) >= allowedEach - 1e-6) {
        e.preventDefault();
        inp.value = String(allowedEach);
      }
    }, { passive: false });
    inp.addEventListener('input', () => {
      clampPointsToMax(inp, false);
      syncInputMaxAttributes();
    });
    inp.addEventListener('change', () => {
      clampPointsToMax(inp, true);
      syncInputMaxAttributes();
      if (typeof persistExportModalDraft === 'function') persistExportModalDraft();
    });
  });

  // 2. Tách nút "Tự chia điểm" thành 2 nút: "⚖️ Chia đều" và "🎓 Chia theo BGD"
  const replaceAutoSplitBtn = () => {
    const pane1 = document.querySelector('[data-export-pane="1"]');
    if (!pane1 || document.getElementById('qcSplitEqualPointsBtn')) return;
    const oldBtn = [...pane1.querySelectorAll('button')].find(b => /Tự chia điểm/i.test(b.textContent || ''));
    if (!oldBtn) return;

    const wrap = document.createElement('div');
    wrap.style.cssText = 'display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap';
    wrap.innerHTML = `
      <button type="button" id="qcSplitEqualPointsBtn" class="button button-ghost" style="min-height:32px;padding:0 11px;border-radius:9px;font-size:11.5px;font-weight:800;border-color:#38bdf8;color:#7dd3fc">⚖️ Chia đều</button>
      <button type="button" id="qcSplitBgdPointsBtn" class="button button-primary" style="min-height:32px;padding:0 11px;border-radius:9px;font-size:11.5px;font-weight:800">🎓 Chia theo BGD</button>
    `;
    oldBtn.replaceWith(wrap);

    const applyPointsSet = (mcq, tf, sh, es, tfArr, msg) => {
      const pM = document.getElementById('pointMultiple'), pT = document.getElementById('pointTruefalse'), pS = document.getElementById('pointShort'), pE = document.getElementById('pointEssay');
      if (pM) pM.value = String(mcq);
      if (pT) pT.value = String(tf);
      if (pS) pS.value = String(sh);
      if (pE) pE.value = String(es);
      const tf1 = document.getElementById('tfPoint1'), tf2 = document.getElementById('tfPoint2'), tf3 = document.getElementById('tfPoint3'), tf4 = document.getElementById('tfPoint4');
      if (tf1) tf1.value = String(tfArr[0]);
      if (tf2) tf2.value = String(tfArr[1]);
      if (tf3) tf3.value = String(tfArr[2]);
      if (tf4) tf4.value = String(tfArr[3]);
      if (typeof persistExportModalDraft === 'function') persistExportModalDraft();
      if (typeof toast === 'function') toast(msg);
    };

    wrap.querySelector('#qcSplitEqualPointsBtn').onclick = () => {
      const cap = Math.max(0.1, Number(maxInp?.value) || 10);
      const c = countByType();
      const totalQ = c.multiple + c.truefalse + c.short + c.essay;
      if (!totalQ) return typeof toast === 'function' && toast('Đề chưa có câu hỏi nào để chia điểm.');
      const each = +(cap / totalQ).toFixed(4);
      const mcq = c.multiple ? each : 0;
      const tf = c.truefalse ? each : 0;
      const short = c.short ? each : 0;
      const essay = c.essay ? each : 0;
      const tfArr = tf ? [+(tf * 0.1).toFixed(4), +(tf * 0.25).toFixed(4), +(tf * 0.5).toFixed(4), tf] : [0, 0, 0, 0];
      applyPointsSet(mcq, tf, short, essay, tfArr, `⚖️ Đã chia đều ${cap}đ cho ${totalQ} câu (${each}đ/câu). Các dạng không có câu hỏi được đặt 0đ.`);
    };

    wrap.querySelector('#qcSplitBgdPointsBtn').onclick = () => {
      const cap = Math.max(0.1, Number(maxInp?.value) || 10);
      const c = countByType();
      // Tỉ lệ chuẩn Bộ GD&ĐT (cấu trúc THPT 2025): Trắc nghiệm 0.25đ | Đúng/Sai 1.0đ (0.1 - 0.25 - 0.5 - 1.0) | Trả lời ngắn 0.5đ | Tự luận 1.0đ
      const rawWeight = c.multiple * 0.25 + c.truefalse * 1.0 + c.short * 0.5 + c.essay * 1.0;
      const scale = rawWeight > 0 ? (cap / rawWeight) : (cap / 10);
      const mcq = c.multiple ? +(0.25 * scale).toFixed(4) : 0;
      const tf = c.truefalse ? +(1.0 * scale).toFixed(4) : 0;
      const sh = c.short ? +(0.5 * scale).toFixed(4) : 0;
      const es = c.essay ? +(1.0 * scale).toFixed(4) : 0;
      const tfArr = tf ? [+(0.1 * scale).toFixed(4), +(0.25 * scale).toFixed(4), +(0.5 * scale).toFixed(4), tf] : [0, 0, 0, 0];
      applyPointsSet(mcq, tf, sh, es, tfArr, `🎓 Đã chia theo chuẩn Bộ GD&ĐT khớp thang ${cap}đ. Các dạng không có câu hỏi được đặt 0đ.`);
    };
  };

  replaceAutoSplitBtn();
  document.getElementById('exportBtn')?.addEventListener('click', () => setTimeout(replaceAutoSplitBtn, 40));
});
