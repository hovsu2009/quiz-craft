/* ============================================================
   Quiz Craft — Chất lượng đồ họa, khởi động ứng dụng và tiện ích dự án
   Phần 10 / 12. Nạp theo đúng thứ tự trong README.md.
   ============================================================ */

function initGraphicsQuality(){
  const sel=document.getElementById('graphicsSelect');
  const KEY='qc-graphics-quality-v1';
  const applyGfx=(mode)=>{
    const valid=['high','medium','low'].includes(mode)?mode:'high';
    document.body.dataset.graphics=valid;
    if(sel)sel.value=valid;
  };
  let saved='';
  try{saved=localStorage.getItem(KEY)||'';}catch(e){}
  if(['high','medium','low'].includes(saved)){
    applyGfx(saved);
  }else{
    const cores=Number(navigator.hardwareConcurrency)||4;
    const ram=Number(navigator.deviceMemory)||4;
    const reduceMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const autoMode=(reduceMotion||cores<=2||ram<=2)?'low':((cores<=4||ram<=4)?'medium':'high');
    applyGfx(autoMode);
    if(autoMode!=='high')setTimeout(()=>toast('Đã tự động chỉnh Đồ họa: '+(autoMode==='low'?'Thấp':'Trung bình')+' cho mượt máy. Bạn có thể đổi lại ở góc trái.'),1200);
  }
  sel?.addEventListener('change',()=>{
    applyGfx(sel.value);
    try{localStorage.setItem(KEY,sel.value);}catch(e){}
    toast('Đã chuyển chất lượng đồ họa: '+(sel.value==='high'?'Cao':sel.value==='medium'?'Trung bình':'Thấp'));
  });
}
async function boot(){
  initGraphicsQuality();
  cache();
  const lockAutoBtnLabel=()=>{if(el.autoModeBtn&&el.autoModeBtn.textContent!=='✨ Nhập đề tự động')el.autoModeBtn.textContent='✨ Nhập đề tự động';};
  lockAutoBtnLabel();
  setTimeout(lockAutoBtnLabel,120);
  setTimeout(lockAutoBtnLabel,500);
  if(el.saveStatus)el.saveStatus.textContent='Đang tải...';
  try{
    const rawSess=sessionStorage.getItem(SKEY)||localStorage.getItem(SKEY);
    const cachedSess=rawSess?JSON.parse(rawSess):null;
    if(cachedSess&&cachedSess.name){window.quizCraftSession=cachedSess;authButton(cachedSess);}
  }catch(e){}
  events();qcInstallNoticeHandlers();
  setupEditorLayoutRefinements();setupQuestionAnalyticsActions();
  await loadPrefs();await load();applyMeta();
  if(el.saveStatus)el.saveStatus.textContent=t('status.saved');
  loadSession().then(()=>loadTeacherIntegrationState()).catch(()=>{});
  const handleBankFilterChange=()=>{
    const bank=document.querySelector('.bank-panel');
    const collapseButton=document.getElementById('bankCollapseBtn');
    if(bank?.classList.contains('is-collapsed')){
      bank.classList.remove('is-collapsed');
      if(collapseButton){
        collapseButton.textContent='Thu gọn';
        collapseButton.setAttribute('aria-expanded','true');
      }
    }
    [...(el.questionList?.children||[])].forEach(node=>node.classList.remove('is-recent-visible'));
    renderBank();
  };
  ['bankGroupMode','bankLevelFilter','bankTypeFilter','bankDupAnswerFilter','bankSort'].forEach(id=>document.getElementById(id)?.addEventListener('change',handleBankFilterChange));
  renderBank();resetForm();await restoreDraft();authModeSet('login');soundLabel();initGoogleTeacherAuth();bindAccountSettingsEvents();
  // Không ép đăng nhập khi vừa mở web; chỉ yêu cầu khi người dùng chọn Xuất bài tập.
  el.authModal.hidden=true;el.closeAuthBtn.hidden=false;
  window.addEventListener('beforeunload',()=>{flushEditorAutosave();if(!el.quizView.hidden)saveProgress();});
  window.addEventListener('pagehide',()=>{flushEditorAutosave();});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){flushEditorAutosave();void save();if(!el.quizView.hidden)saveProgress();}});
}
window.__qcSkipCountdownKey='qc-skip-confirm-countdown-v1';
window.__qcIsCountdownSkipped=()=>{try{return localStorage.getItem(window.__qcSkipCountdownKey)==='1';}catch(e){return false;}};
window.__qcRunConfirmCountdown=(btn,baseLabel,hostEl,onReadyStyle)=>{
  if(!btn)return ()=>{};
  let timer=0;
  const stop=()=>{if(timer){clearInterval(timer);timer=0;}};
  const unlock=()=>{
    stop();
    btn.disabled=false;
    btn.style.opacity='1';
    btn.style.cursor='pointer';
    btn.textContent=baseLabel;
    if(typeof onReadyStyle==='function')onReadyStyle(btn);
    btn.focus();
  };
  const start=()=>{
    stop();
    if(window.__qcIsCountdownSkipped()){unlock();return;}
    let sec=5;
    btn.disabled=true;
    btn.style.opacity='0.48';
    btn.style.cursor='not-allowed';
    btn.textContent=`${baseLabel} (${sec}s)`;
    timer=setInterval(()=>{
      sec--;
      if(sec>0)btn.textContent=`${baseLabel} (${sec}s)`;
      else unlock();
    },1000);
  };
  if(hostEl&&!hostEl.querySelector('.qc-skip-cd-wrap')){
    const wrap=document.createElement('label');
    wrap.className='qc-skip-cd-wrap';
    const cb=document.createElement('input');
    cb.type='checkbox';
    cb.checked=window.__qcIsCountdownSkipped();
    cb.style.cssText='width:16px;height:16px;margin:0;accent-color:#facc15;cursor:pointer;flex:none';
    const sp=document.createElement('span');
    sp.textContent='⚡ Bỏ qua đếm ngược 5s';
    hostEl.style.cssText+=';display:flex;align-items:center;justify-content:flex-end;gap:8px;flex-wrap:wrap';
    const syncWrapStyle=()=>{
      if(cb.checked){
        wrap.style.cssText='display:inline-flex;align-items:center;gap:7px;margin-right:auto;min-height:42px;padding:0 12px;border-radius:11px;border:1.5px solid #facc15;background:rgba(250,204,21,0.14);color:#fef08a;font-size:12px;font-weight:800;white-space:nowrap;cursor:pointer;user-select:none;box-shadow:0 0 12px rgba(250,204,21,0.22);transition:all .18s ease';
      }else{
        wrap.style.cssText='display:inline-flex;align-items:center;gap:7px;margin-right:auto;min-height:42px;padding:0 12px;border-radius:11px;border:1.5px solid rgba(56,189,248,0.45);background:rgba(56,189,248,0.1);color:#7dd3fc;font-size:12px;font-weight:800;white-space:nowrap;cursor:pointer;user-select:none;box-shadow:0 0 10px rgba(56,189,248,0.16);transition:all .18s ease';
      }
    };
    syncWrapStyle();
    cb.addEventListener('change',()=>{
      try{localStorage.setItem(window.__qcSkipCountdownKey,cb.checked?'1':'0');}catch(e){}
      syncWrapStyle();
      if(cb.checked)unlock();
      else start();
    });
    wrap.append(cb,sp);
    hostEl.prepend(wrap);
  }
  start();
  return stop;
};

function qcCloseModalSmooth(modal){
  if(!modal||modal.hidden||modal.classList.contains('is-closing'))return;
  modal.classList.add('is-closing');
  setTimeout(()=>{modal.hidden=true;modal.classList.remove('is-closing');},210);
}
new MutationObserver(records=>{
  records.forEach(r=>{
    const m=r.target;
    if(m.classList?.contains('modal')&&m.hidden&&!m.dataset.qcClosingDone){
      m.hidden=false;m.dataset.qcClosingDone='1';
      qcCloseModalSmooth(m);
      setTimeout(()=>{delete m.dataset.qcClosingDone;},230);
    }
  });
}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['hidden']});
function qcShuffleSingleQuestion(q){
  const rand=arr=>{for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}return arr;};
  if(q.type==='multiple'){
    const pairs=q.options.map((text,i)=>({text,media:q.optionMedia?.[i]||{type:'none',url:''},exp:q.explanations?.[i]||'',isCorrect:i===q.answer}));
    rand(pairs);
    q.options=pairs.map(p=>p.text);q.optionMedia=pairs.map(p=>p.media);q.explanations=pairs.map(p=>p.exp);
    q.answer=Math.max(0,pairs.findIndex(p=>p.isCorrect));
  }else if(q.type==='truefalse'){
    const filled=rand(q.statements.filter(s=>s.text));
    q.statements=[...filled,...Array.from({length:4-filled.length},()=>({text:'',correct:false,media:[]}))];
  }
}

async function qcSplitQuestionsToNewProject(listToSplit){
  if(!listToSplit?.length)return;
  const newName=await prompt('Nhập tên cho dự án mới được tách ra:',projectName+' (Tách)');
  if(!newName?.trim())return;
  const mode=await new Promise(resolve=>{
    const ov=document.createElement('div');ov.className='modal';ov.style.zIndex='999999';
    ov.innerHTML=`<div class="modal-backdrop"></div><section class="settings-card" role="dialog" aria-modal="true" style="max-width:440px">
      <button type="button" class="modal-close" aria-label="Đóng">×</button>
      <h2 style="font-family:Georgia,serif">Tách ${listToSplit.length} câu hỏi</h2>
      <p class="auth-intro">Bạn muốn xử lý ${listToSplit.length} câu hỏi này ở dự án hiện tại như thế nào sau khi tách sang <strong>${escapeHtml(newName.trim())}</strong>?</p>
      <div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:20px;justify-content:flex-end">
        <button type="button" class="button button-ghost" id="qcSplitAbortBtn">Hủy bỏ</button>
        <button type="button" class="button" id="qcSplitMoveBtn" style="background:var(--danger);color:#fff;border:0">Xóa khỏi đề cũ</button>
        <button type="button" class="button button-primary" id="qcSplitKeepBtn">Giữ lại bản gốc</button>
      </div>
    </section>`;
    document.body.append(ov);
    const done=v=>{ov.remove();resolve(v);};
    ov.querySelector('.modal-close').onclick=()=>done('cancel');
    ov.querySelector('.modal-backdrop').onclick=()=>done('cancel');
    ov.querySelector('#qcSplitAbortBtn').onclick=()=>done('cancel');
    ov.querySelector('#qcSplitKeepBtn').onclick=()=>done('keep');
    ov.querySelector('#qcSplitMoveBtn').onclick=()=>done('move');
  });
  if(mode==='cancel')return;
  const removeAfter=mode==='move';
  const cloned=JSON.parse(JSON.stringify(listToSplit)).map((q,i)=>{q.id='q-'+Date.now()+'-'+i+'-'+Math.random().toString(36).slice(2,6);return q;});
  if(removeAfter){
    const ids=new Set(listToSplit.map(x=>x.id));
    questions=questions.filter(q=>!ids.has(q.id));
    if(editingId&&ids.has(editingId))resetForm();
  }
  await save();
  const prevId=activeProjectId;
  activeProjectId=createProjectId();projectName=newName.trim();questions=cloned;
  meta={title:projectName,description:'Dự án được tách từ bộ đề trước.'};
  settings={...settings,assignmentId:'',assignmentOwnerId:'',projectKey:''};
  projects.push(projectSnapshot());
  await save();renderProjects();applyMeta();renderBank();resetForm();
  if(window.__qcBankAdvState){window.__qcBankAdvState.selectMode=false;window.__qcBankAdvState.selectedIds.clear();}
  toast('Đã tách '+cloned.length+' câu sang dự án mới: '+projectName);
}

function openImportFromOtherProjectModal(){
  const others=projects.filter(p=>p.id!==activeProjectId&&Array.isArray(p.questions)&&p.questions.length>0);
  if(!others.length)return toast('Chưa có dự án khác nào có câu hỏi để nhập.');
  document.getElementById('qcImportProjectModal')?.remove();
  const ov=document.createElement('div');ov.id='qcImportProjectModal';ov.className='modal';ov.style.zIndex='250000';
  const isNarrow=window.innerWidth<900;
  ov.innerHTML=`<div class="modal-backdrop"></div>
  <section class="settings-card qc-orbit-card" role="dialog" aria-modal="true" style="width:min(100%,980px);max-width:calc(100vw - 24px);max-height:90vh;padding:0;display:flex;flex-direction:column;border:1px solid color-mix(in srgb,var(--primary) 45%,var(--line));box-shadow:0 28px 80px rgba(0,0,0,.72);overflow:${isNarrow?'auto':'hidden'}">
    <button type="button" class="modal-close" aria-label="Đóng" style="z-index:10">×</button>
    <div style="display:grid;grid-template-columns:${isNarrow?'minmax(0,1fr)':'minmax(0,0.88fr) minmax(0,1.32fr)'};flex:1;min-height:0">
      <div style="min-width:0;${isNarrow?'':'max-height:90vh;'}display:flex;flex-direction:column;padding:22px">
        <h2 style="font-family:'Be Vietnam Pro',sans-serif;font-size:20px;margin-bottom:4px;padding-right:26px;color:var(--ink)">📥 Nhập từ dự án khác</h2>
        <p class="auth-intro" style="margin-bottom:12px;font-size:12px">Ghép vào cuối đề <strong style="color:var(--primary)">${escapeHtml(projectName)}</strong>.</p>
        <label for="qcSourceProjectSel" style="font-size:12px;margin-bottom:5px">Dự án nguồn</label>
        <select id="qcSourceProjectSel" style="height:40px;margin:0 0 9px;font-size:12.5px;font-weight:750"></select>
        <input id="qcImpSearchInput" type="search" placeholder="🔍 Tìm nội dung câu hỏi..." style="height:40px;margin:0 0 10px;padding:0 12px;font-size:12.5px"/>
        <div id="qcImpLeftSelectAllBar" role="checkbox" tabindex="0" aria-checked="false" style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:9px;padding:9px 12px;border-radius:12px;background:var(--paper);border:1.5px solid var(--line);cursor:pointer;user-select:none;transition:all .15s ease">
          <span style="display:inline-flex;align-items:center;gap:9px">
            <input type="checkbox" id="qcImpSelectAllChk" hidden/>
            <span id="qcImpLeftAllPill" style="width:22px;height:22px;border-radius:7px;border:1.5px solid var(--line);background:var(--surface);display:grid;place-items:center;font-size:12.5px;font-weight:900;color:transparent;transition:all .15s ease">✓</span>
            <span style="font-size:12.5px;font-weight:800;color:var(--ink)">Chọn tất cả</span>
          </span>
          <span class="count-pill" id="qcImpPickedPill" style="font-size:11.5px">Đã chọn: 0</span>
        </div>
        <div style="font-size:11.5px;font-weight:800;color:var(--muted);margin-bottom:6px">Thư mục dạng câu (bấm để lọc)</div>
        <div id="qcSourceFolders" style="flex:1;overflow-y:auto;padding-right:2px;display:grid;gap:7px;align-content:start"></div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;padding-top:12px;border-top:1px solid var(--line)">
          <button type="button" class="button button-ghost" id="qcImpProjCancel" style="min-height:40px;padding:0 14px">Hủy</button>
          <button type="button" class="button button-primary" id="qcImpProjConfirm" style="min-height:40px;padding:0 16px" disabled>Thêm (0 câu)</button>
        </div>
      </div>
      <aside id="qcImpPreviewPane" style="min-width:0;${isNarrow?'border-top:1px solid var(--line);':'max-height:90vh;border-left:1px solid var(--line);'}display:flex;flex-direction:column;padding:22px;background:color-mix(in srgb,var(--paper) 68%,var(--surface))">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding-right:42px;margin-bottom:4px">
          <h3 id="qcImpRightTitle" style="font-family:'Be Vietnam Pro',sans-serif;font-size:17px;margin:0;color:var(--primary)">📋 Danh sách câu hỏi</h3>
          <span id="qcImpRightCount" style="font-size:11.5px;font-weight:750;color:var(--muted)"></span>
        </div>
        <p class="auth-intro" style="margin-bottom:10px;font-size:12px">Bấm trực tiếp vào từng câu hỏi bên dưới để tick chọn nhanh.</p>
        <div id="qcImpRightSelectAllBar" role="checkbox" tabindex="0" aria-checked="false" style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;padding:9px 13px;border-radius:11px;border:1.5px solid var(--line);background:var(--surface);cursor:pointer;user-select:none;transition:all .15s ease">
          <span style="display:inline-flex;align-items:center;gap:10px">
            <span id="qcImpRightAllPill" style="width:22px;height:22px;border-radius:7px;border:1.5px solid var(--line);background:var(--paper);display:grid;place-items:center;font-size:12.5px;font-weight:900;color:transparent;transition:all .15s ease">✓</span>
            <strong id="qcImpRightAllLabel" style="font-size:12.5px;color:var(--ink)">Chọn tất cả câu hỏi đang hiển thị</strong>
          </span>
          <span id="qcImpRightPickedSub" style="font-size:11.5px;font-weight:800;color:var(--primary)">0 / 0</span>
        </div>
        <div id="qcImpPreviewBody" style="flex:1;min-height:220px;${isNarrow?'max-height:46vh;':''}overflow-y:auto;padding-right:4px;display:grid;gap:8px;align-content:start"></div>
      </aside>
    </div>
  </section>`;
  document.body.append(ov);
  const cardEl=ov.querySelector('.settings-card');
  if(cardEl&&typeof qcAttachSmartBorderGlow==='function')qcAttachSmartBorderGlow(cardEl);
  qcInitImportProjectModalBody(ov,others);
}

function qcInitImportProjectModalBody(ov,others){
  const sel=ov.querySelector('#qcSourceProjectSel'),searchInp=ov.querySelector('#qcImpSearchInput'),selectAllChk=ov.querySelector('#qcImpSelectAllChk');
  const leftAllBar=ov.querySelector('#qcImpLeftSelectAllBar'),leftAllPill=ov.querySelector('#qcImpLeftAllPill');
  const pickedPill=ov.querySelector('#qcImpPickedPill'),foldersHost=ov.querySelector('#qcSourceFolders'),confirmBtn=ov.querySelector('#qcImpProjConfirm');
  const rightList=ov.querySelector('#qcImpPreviewBody'),rightTitle=ov.querySelector('#qcImpRightTitle'),rightCount=ov.querySelector('#qcImpRightCount');
  const rightAllBar=ov.querySelector('#qcImpRightSelectAllBar'),rightAllPill=ov.querySelector('#qcImpRightAllPill'),rightAllLabel=ov.querySelector('#qcImpRightAllLabel'),rightPickedSub=ov.querySelector('#qcImpRightPickedSub');
  others.forEach(p=>{const o=document.createElement('option');o.value=p.id;o.textContent='📁 '+(p.name||p.meta?.title||'Dự án không tên')+' ('+p.questions.length+' câu)';sel.append(o);});
  const pickedKeys=new Set(),keyOf=(pid,idx)=>pid+'::'+idx;
  let activeTypeFilter='all';
  const getItems=(proj,tp='all')=>{
    const kw=String(searchInp.value||'').trim().toLocaleLowerCase();
    return (proj.questions||[]).map((q,idx)=>({q:normalize(q),idx})).filter(x=>(tp==='all'||typeOf(x.q)===tp)&&(!kw||cleanQuestionPrompt(x.q.prompt).toLocaleLowerCase().includes(kw)));
  };
  const paintCheckBox=(bar,pill,isAll,isPartial)=>{
    if(!bar||!pill)return;
    bar.setAttribute('aria-checked',String(isAll));
    bar.style.borderColor=isAll?'var(--primary)':(isPartial?'color-mix(in srgb,var(--primary) 50%,var(--line))':'var(--line)');
    bar.style.background=isAll?'color-mix(in srgb,var(--primary) 14%,var(--surface))':'var(--surface)';
    pill.style.background=isAll?'var(--primary)':(isPartial?'color-mix(in srgb,var(--primary) 30%,var(--paper))':'var(--paper)');
    pill.style.borderColor=(isAll||isPartial)?'var(--primary)':'var(--line)';
    pill.style.color=isAll?'#07111c':(isPartial?'var(--primary)':'transparent');
    pill.textContent=isAll?'✓':(isPartial?'–':'✓');
  };
  const syncState=()=>{
    const proj=others.find(p=>p.id===sel.value)||others[0];
    const allProjItems=getItems(proj,'all');
    const allProjPicked=allProjItems.length>0&&allProjItems.every(x=>pickedKeys.has(keyOf(proj.id,x.idx)));
    const partProjPicked=!allProjPicked&&allProjItems.some(x=>pickedKeys.has(keyOf(proj.id,x.idx)));
    selectAllChk.checked=allProjPicked;selectAllChk.indeterminate=partProjPicked;
    paintCheckBox(leftAllBar,leftAllPill,allProjPicked,partProjPicked);

    const vis=[...rightList.querySelectorAll('.qc-imp-q-chk')],cnt=vis.filter(b=>b.checked).length,allOn=vis.length>0&&cnt===vis.length,partOn=cnt>0&&cnt<vis.length;
    paintCheckBox(rightAllBar,rightAllPill,allOn,partOn);
    if(rightPickedSub)rightPickedSub.textContent=cnt+' / '+vis.length;
    pickedPill.textContent='Đã chọn: '+pickedKeys.size+' câu';confirmBtn.textContent='Thêm ('+pickedKeys.size+' câu)';confirmBtn.disabled=pickedKeys.size===0;

    foldersHost.querySelectorAll('[data-folder-type]').forEach(r=>{
      const items=getItems(proj,r.dataset.folderType),fPill=r.querySelector('.qc-imp-folder-pill');
      if(fPill&&items.length){
        const c=items.filter(x=>pickedKeys.has(keyOf(proj.id,x.idx))).length;
        const fAll=c===items.length,fPart=c>0&&c<items.length;
        r.style.borderColor=fAll?'var(--primary)':(fPart?'color-mix(in srgb,var(--primary) 55%,var(--line))':'var(--line)');
        r.style.background=fAll?'color-mix(in srgb,var(--primary) 15%,var(--paper))':(fPart?'color-mix(in srgb,var(--primary) 8%,var(--paper))':'var(--paper)');
        fPill.style.background=fAll?'var(--primary)':(fPart?'color-mix(in srgb,var(--primary) 30%,var(--surface))':'var(--surface)');
        fPill.style.borderColor=(fAll||fPart)?'var(--primary)':'var(--line)';
        fPill.style.color=fAll?'#07111c':(fPart?'var(--primary)':'transparent');
        fPill.textContent=fAll?'✓':(fPart?'–':'✓');
      }
    });
  };
  const renderAll=()=>{
    const proj=others.find(p=>p.id===sel.value)||others[0];
    const groups=[['multiple','Trắc nghiệm','🔘'],['truefalse','Đúng / Sai','⚖️'],['short','Trả lời ngắn','✏️'],['essay','Tự luận','📝']];
    if(activeTypeFilter!=='all'&&!getItems(proj,activeTypeFilter).length)activeTypeFilter='all';
    foldersHost.replaceChildren();
    groups.forEach(([tp,title,icon])=>{
      const list=getItems(proj,tp);if(!list.length)return;
      const row=document.createElement('div');
      row.dataset.folderType=tp;
      row.setAttribute('role','checkbox');
      row.tabIndex=0;
      row.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:12px;border:1.5px solid var(--line);background:var(--paper);cursor:pointer;user-select:none;transition:all .15s ease';
      const left=document.createElement('div');left.style.cssText='display:flex;align-items:center;gap:10px;min-width:0;flex:1';
      const fPill=document.createElement('span');
      fPill.className='qc-imp-folder-pill';
      fPill.style.cssText='width:22px;height:22px;border-radius:7px;border:1.5px solid var(--line);background:var(--surface);display:grid;place-items:center;font-size:12.5px;font-weight:900;color:transparent;flex:none;transition:all .15s ease';
      fPill.textContent='✓';
      const lbl=document.createElement('span');
      lbl.style.cssText='font-size:13px;font-weight:750;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
      lbl.textContent=icon+' '+title;
      left.append(fPill,lbl);
      const badge=document.createElement('span');badge.style.cssText='font-size:11.5px;font-weight:800;color:var(--muted);flex:none';badge.textContent=list.length+' câu';
      row.append(left,badge);
      const toggleFolder=()=>{
        const shouldPick=!list.every(x=>pickedKeys.has(keyOf(proj.id,x.idx)));
        list.forEach(x=>{if(shouldPick)pickedKeys.add(keyOf(proj.id,x.idx));else pickedKeys.delete(keyOf(proj.id,x.idx));});
        activeTypeFilter=tp;
        renderAll();
      };
      row.onclick=toggleFolder;
      row.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();toggleFolder();}};
      foldersHost.append(row);
    });
    rightList.replaceChildren();
    const visible=getItems(proj,activeTypeFilter),curGroup=groups.find(g=>g[0]===activeTypeFilter);
    if(rightTitle)rightTitle.textContent=(curGroup?curGroup[2]+' '+curGroup[1]:'📚 Tất cả câu hỏi');if(rightCount)rightCount.textContent=visible.length+' câu';
    if(!visible.length){rightList.innerHTML=`<p class="field-help" style="text-align:center;padding:32px 12px">Không tìm thấy câu hỏi nào khớp với từ khóa.</p>`;syncState();return;}
    const cntMap={multiple:0,truefalse:0,short:0,essay:0};
    visible.forEach(({q,idx})=>{
      const tp=typeOf(q);cntMap[tp]=(cntMap[tp]||0)+1;const k=keyOf(proj.id,idx);
      const row=document.createElement('div');
      row.setAttribute('role','checkbox');
      row.tabIndex=0;
      row.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 15px;margin:0;border-radius:13px;border:1.5px solid var(--line);background:var(--surface);cursor:pointer;user-select:none;transition:transform .12s ease,border-color .15s ease,background .15s ease';
      const cb=document.createElement('input');cb.type='checkbox';cb.className='qc-imp-q-chk';cb.checked=pickedKeys.has(k);cb.hidden=true;
      const checkPill=document.createElement('span');
      checkPill.style.cssText='width:24px;height:24px;border-radius:8px;display:grid;place-items:center;font-size:13px;font-weight:900;flex:none;transition:all .15s ease';
      const paint=()=>{
        const on=cb.checked;
        row.setAttribute('aria-checked',String(on));
        row.style.borderColor=on?'var(--primary)':'var(--line)';
        row.style.background=on?'color-mix(in srgb,var(--primary) 15%,var(--surface))':'var(--surface)';
        checkPill.style.background=on?'var(--primary)':'var(--paper)';
        checkPill.style.border=on?'1.5px solid var(--primary)':'1.5px solid var(--line)';
        checkPill.style.color=on?'#07111c':'transparent';
        checkPill.textContent='✓';
      };
      const togglePick=()=>{
        cb.checked=!cb.checked;
        if(cb.checked)pickedKeys.add(k);else pickedKeys.delete(k);
        paint();syncState();
      };
      cb.onchange=()=>{if(cb.checked)pickedKeys.add(k);else pickedKeys.delete(k);paint();syncState();};
      row.onclick=togglePick;
      row.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();togglePick();}};
      paint();

      const txt=document.createElement('span');txt.style.cssText='min-width:0;flex:1;font-size:13.5px;font-weight:600;line-height:1.5;color:var(--ink)';
      const st=tp==='multiple'?'🔘 TN':tp==='truefalse'?'⚖️ Đ/S':tp==='short'?'✏️ TLN':'📝 TL';
      txt.innerHTML=`<strong style="color:var(--primary)">[${st} · Câu ${cntMap[tp]}]</strong> ${renderRichText(cleanQuestionPrompt(q.prompt)||'Câu hỏi bằng hình ảnh')}`;

      const badges=document.createElement('span');badges.style.cssText='display:inline-flex;gap:5px;flex:none;align-items:center';
      const lv=levelMark(q);if(lv)badges.innerHTML+=`<span style="padding:3px 7px;border-radius:7px;background:var(--soft);color:var(--primary);font-size:10.5px;font-weight:800">${escapeHtml(lv)}</span>`;
      if(questionHasImage(q))badges.innerHTML+=`<span title="Có hình ảnh" style="font-size:13px">🖼️</span>`;
      row.append(cb,checkPill,txt,badges);rightList.append(row);
    });
    syncState();
  };
  const toggleLeftAll=()=>{
    const proj=others.find(p=>p.id===sel.value)||others[0];
    const items=getItems(proj,'all');
    const shouldPick=!items.every(x=>pickedKeys.has(keyOf(proj.id,x.idx)));
    items.forEach(x=>{if(shouldPick)pickedKeys.add(keyOf(proj.id,x.idx));else pickedKeys.delete(keyOf(proj.id,x.idx));});
    activeTypeFilter='all';
    renderAll();
  };
  const toggleRightAll=()=>{
    const proj=others.find(p=>p.id===sel.value)||others[0];
    const items=getItems(proj,activeTypeFilter);
    const shouldPick=!items.every(x=>pickedKeys.has(keyOf(proj.id,x.idx)));
    items.forEach(x=>{if(shouldPick)pickedKeys.add(keyOf(proj.id,x.idx));else pickedKeys.delete(keyOf(proj.id,x.idx));});
    renderAll();
  };
  selectAllChk.onchange=toggleLeftAll;
  if(leftAllBar){leftAllBar.onclick=toggleLeftAll;leftAllBar.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();toggleLeftAll();}};}
  if(rightAllBar){rightAllBar.onclick=toggleRightAll;rightAllBar.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();toggleRightAll();}};}
  sel.onchange=()=>{activeTypeFilter='all';renderAll();};searchInp.oninput=renderAll;renderAll();
  const close=()=>{if(ov.classList.contains('is-closing'))return;document.removeEventListener('keydown',onKey);if((document.body.dataset.graphics||'high')==='low'){ov.remove();return;}ov.classList.add('is-closing');setTimeout(()=>ov.remove(),210);};
  const onKey=e=>{if(e.key==='Escape')close();};document.addEventListener('keydown',onKey);
  ov.querySelector('.modal-close').onclick=close;ov.querySelector('#qcImpProjCancel').onclick=close;ov.querySelector('.modal-backdrop').onclick=close;
  confirmBtn.onclick=async()=>{
    if(!pickedKeys.size)return;const picked=[];let seq=0;
    others.forEach(p=>(p.questions||[]).forEach((rawQ,idx)=>{if(pickedKeys.has(keyOf(p.id,idx))){const c=JSON.parse(JSON.stringify(normalize(rawQ)));c.id='q-'+Date.now()+'-'+(seq++)+'-'+Math.random().toString(36).slice(2,6);picked.push(c);}}));
    if(!picked.length)return;
    const bank=document.querySelector('.bank-panel'),colBtn=document.getElementById('bankCollapseBtn');
    if(bank?.classList.contains('is-collapsed')){bank.classList.remove('is-collapsed');if(colBtn){colBtn.textContent='Thu gọn';colBtn.setAttribute('aria-expanded','true');}}
    recentQuestionIds=picked.slice(-2).reverse().map(q=>q.id);questions.push(...picked);await save();renderBank();syncNavigator();close();
    toast('📥 Đã nhập thêm '+picked.length+' câu hỏi vào đề hiện tại.');
  };
}

document.addEventListener('click',e=>{
  if(!e.target.closest('.q-dots-wrap'))document.querySelectorAll('.q-dots-menu').forEach(m=>m.hidden=true);
  if(e.target.closest('#importFromProjectBtn'))openImportFromOtherProjectModal();
  if(e.target.closest('#bulkSelectAllBtn')&&window.__qcBankAdvState){
    const adv=window.__qcBankAdvState;
    const bank=document.querySelector('.bank-panel'),colBtn=document.getElementById('bankCollapseBtn');
    const wasCollapsed=bank?.classList.contains('is-collapsed');
    if(wasCollapsed){bank.classList.remove('is-collapsed');if(colBtn){colBtn.textContent='Thu gọn';colBtn.setAttribute('aria-expanded','true');}}
    const visList=bankVisibleQuestions();
    const allSelected=visList.length>0&&visList.every(x=>adv.selectedIds.has(x.q.id));
    if(allSelected)visList.forEach(x=>adv.selectedIds.delete(x.q.id));
    else visList.forEach(x=>adv.selectedIds.add(x.q.id));
    if(wasCollapsed)renderBank();else qcSyncBulkSelectionUI(visList);
  }
  if(e.target.closest('#bulkCancelSelectBtn')&&window.__qcBankAdvState){window.__qcBankAdvState.selectMode=false;window.__qcBankAdvState.selectedIds.clear();renderBank();}
  if(e.target.closest('#bulkDuplicateBtn')&&window.__qcBankAdvState){
    const selected=questions.filter(q=>window.__qcBankAdvState.selectedIds.has(q.id));
    if(!selected.length)return;
    const copies=JSON.parse(JSON.stringify(selected)).map((q,i)=>{q.id='q-'+Date.now()+'-'+i;return q;});
    questions.push(...copies);window.__qcBankAdvState.selectMode=false;window.__qcBankAdvState.selectedIds.clear();
    save();renderBank();syncNavigator();toast('Đã nhân bản '+copies.length+' câu hỏi.');
  }
  if(e.target.closest('#bulkShuffleBtn')&&window.__qcBankAdvState){
    const ids=window.__qcBankAdvState.selectedIds;
    const selected=questions.filter(q=>ids.has(q.id));
    if(!selected.length)return;
    // 1. Đảo đáp án cho các câu Trắc nghiệm & Đúng/Sai được chọn (tạo bản sao mới để lưu lịch sử Ctrl+Z)
    questions=questions.map(q=>{
      if(!ids.has(q.id)||(q.type!=='multiple'&&q.type!=='truefalse'))return q;
      const copy=JSON.parse(JSON.stringify(q));
      qcShuffleSingleQuestion(copy);
      return copy;
    });
    // 2. Đảo ngẫu nhiên vị trí các câu được chọn trong từng nhóm cùng loại (TN với TN, Đ/S với Đ/S, TLN với TLN, TL với TL)
    const randArr=arr=>{for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}return arr;};
    TYPES.forEach(tKey=>{
      const slotIndices=[];
      const slotItems=[];
      questions.forEach((q,idx)=>{
        if(ids.has(q.id)&&typeOf(q)===tKey){slotIndices.push(idx);slotItems.push(q);}
      });
      if(slotIndices.length>=2){
        randArr(slotItems);
        slotIndices.forEach((origIdx,k)=>{questions[origIdx]=slotItems[k];});
      }
    });
    save();renderBank();syncNavigator();
    toast(selected.length===1?'Đã đảo ngẫu nhiên đáp án câu đã chọn.':'Đã đảo vị trí cùng loại và xáo trộn đáp án cho '+selected.length+' câu!');
  }
  if(e.target.closest('#bulkSplitProjectBtn')&&window.__qcBankAdvState){
    const selected=questions.filter(q=>window.__qcBankAdvState.selectedIds.has(q.id));
    if(selected.length)qcSplitQuestionsToNewProject(selected);
  }
  if(e.target.closest('#bulkDeleteBtn')&&window.__qcBankAdvState){
    const ids=window.__qcBankAdvState.selectedIds;if(!ids.size)return;
    confirm('Xóa '+ids.size+' câu hỏi đã chọn?').then(async ok=>{
      if(!ok)return;
      questions=questions.filter(q=>!ids.has(q.id));
      if(editingId&&ids.has(editingId))resetForm();
      ids.clear();window.__qcBankAdvState.selectMode=false;
      await save();renderBank();syncNavigator();toast('Đã xóa các câu hỏi đã chọn.');
    });
  }
});

// ==================== GIỚI HẠN 100 KÝ TỰ KHUNG ĐÁNH GIÁ & GÓP Ý ====================
(function initRating100Limit() {
  const MAX_RATING_LEN = 100;
  const ALLOWED = new Set(['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'Tab']);
  const bindRatingBox = (el) => {
    if (!el || el.dataset.qcLimit100) return;
    el.dataset.qcLimit100 = '1';
    el.maxLength = MAX_RATING_LEN;
    el.style.paddingRight = '54px';
    let lastValid = String(el.value || '').slice(0, MAX_RATING_LEN);
    el.value = lastValid;

    const wrap = document.createElement('div');
    wrap.style.cssText = 'position:relative;flex:1;min-width:0;display:grid';
    el.parentNode.insertBefore(wrap, el);
    wrap.append(el);

    const badge = document.createElement('span');
    badge.style.cssText = 'position:absolute;right:10px;top:50%;transform:translateY(-50%);font-size:10.5px;font-weight:750;pointer-events:none;font-variant-numeric:tabular-nums;color:var(--muted,#94a3b8)';
    const sync = () => {
      const len = el.value.length;
      badge.textContent = len + '/' + MAX_RATING_LEN;
      badge.style.color = len >= MAX_RATING_LEN ? '#f87171' : (len >= 85 ? '#fbbf24' : 'var(--muted,#94a3b8)');
    };
    el.addEventListener('keydown', (e) => {
      const selLen = (el.selectionEnd || 0) - (el.selectionStart || 0);
      if (el.value.length - selLen < MAX_RATING_LEN) return;
      if (ALLOWED.has(e.key) || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      if (e.isComposing || e.key === 'Process') {
        el.value = lastValid;
        el.blur();
        requestAnimationFrame(() => { el.focus(); el.setSelectionRange(lastValid.length, lastValid.length); });
      }
    });
    el.addEventListener('input', () => {
      if (el.value.length > MAX_RATING_LEN) {
        el.value = lastValid;
        el.blur();
        requestAnimationFrame(() => { el.focus(); el.setSelectionRange(lastValid.length, lastValid.length); });
      } else {
        lastValid = el.value;
      }
      sync();
    });
    wrap.append(badge);
    sync();
  };

  document.addEventListener('focusin', (e) => {
    const el = e.target;
    if (el && el.matches?.('input[id*="rating" i], textarea[id*="rating" i], input[placeholder*="lời nhắn" i], input[placeholder*="ý tưởng" i], textarea[placeholder*="góp ý" i]')) {
      bindRatingBox(el);
    }
  });
})();

