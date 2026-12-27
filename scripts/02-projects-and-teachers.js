/* ============================================================
   Quiz Craft — Bản nháp, tự lưu, quản lý dự án, kết nối và thống kê giáo viên
   Phần 02 / 12. Nạp theo đúng thứ tự trong README.md.
   ============================================================ */

/* ---- Draft + automatic question saving ---- */
let draftTimer=0,editorDirty=false,draftRevision=0,saveRevision=0,saveWriteQueue=Promise.resolve(),qcSaveInFlight=0;
let editorBankRefreshTimer=0,editorAutoSaveTimer=0,editorAutoSaveIdleId=0,editorAutoSaveGeneration=0;
const editorPendingDraftClears=[];
function draftSnapshot(){
  return{projectId:activeProjectId,editingId,prompt:el.questionText.value,type:el.questionType.value,
    level:el.questionLevel.value,custom:el.questionLevelCustom.value,answer:el.textAnswer.value,
    explanation:el.explanation.value,explanationMedia:readMediaList(el.explanationMediaFiles),media:el.questionMediaFile.dataset.mediaUrl||'',mediaItems:questionMediaList(),
    options:optionSlots(),statements:tfSlots(),savedAt:Date.now(),revision:draftRevision};
}
function persistDraftSync(){
  try{const raw=JSON.stringify(draftSnapshot());qcStoreWriteLocalNow(DKEY,raw);return raw;}catch(e){return '';}
}
async function persistDraft(){
  try{const raw=persistDraftSync();if(raw)await store.setItem(DKEY,raw);}catch(e){}
}
async function clearDraft(){try{await store.removeItem(DKEY);}catch(e){}}
async function clearDraftFor(id,revisionAtSave){
  try{
    const raw=await store.getItem(DKEY);if(!raw)return;
    const draft=JSON.parse(raw);
    if(draft.projectId===activeProjectId&&String(draft.editingId||'')===String(id||'')&&Number(draft.revision||0)<=Number(revisionAtSave||0))await store.removeItem(DKEY);
  }catch(e){}
}
function buildEditorQuestion(id){
  const prompt=el.questionText.value.trim(),type=el.questionType.value,
        level=el.questionLevel.value==='custom'?el.questionLevelCustom.value.trim():el.questionLevel.value;
  const mediaItems=questionMediaList(),primary=mediaItems[0]||{type:'none',url:''};
  const existing=questions.find(item=>item.id===id)||{};
  const pendingGeo=window.__qcPendingGeo3D?{...window.__qcPendingGeo3D}:(window.QCGeo?.Persistence?.getGeo3DForQuestion?.(existing)||null);
  if(pendingGeo?._manual)pendingGeo.rawText=prompt;
  const data={...existing,id,type,level,prompt,
    media:{type:primary.type||'none',url:primary.url||''},mediaItems,
    explanation:el.explanation.value,explanationMedia:readMediaList(el.explanationMediaFiles)};
  if(pendingGeo)data.geo3d=pendingGeo;
  if(type==='multiple'){
    const slots=optionSlots();
    const filled=slots.map((slot,index)=>({...slot,originalIndex:index})).filter(slot=>hasChoice(slot.text,slot.media));
    const selected=filled.findIndex(slot=>slot.originalIndex===Number(el.correctAnswer.value));
    Object.assign(data,{options:filled.map(slot=>slot.text),optionMedia:filled.map(slot=>slot.media),
      explanations:filled.map(slot=>slot.explanation),answer:selected>=0?selected:0});
  }else if(type==='truefalse'){
    Object.assign(data,{statements:tfSlots(),answer:''});
  }else{
    Object.assign(data,{answer:el.textAnswer.value.trim()});
  }
  return normalize(data);
}
function scheduleEditorBankRefresh(delay=280){
  clearTimeout(editorBankRefreshTimer);
  editorBankRefreshTimer=setTimeout(()=>{
    editorBankRefreshTimer=0;
    // Rebuild the bank once after rapid question switching settles, not inside each click.
    renderBank();
    syncNavigator();
    window.__qcRefreshEditorLiveMirror?.();
  },delay);
}
function scheduleEditorProjectSave(){
  editorAutoSaveGeneration++;
  const generation=editorAutoSaveGeneration;
  if(editorAutoSaveTimer){clearTimeout(editorAutoSaveTimer);editorAutoSaveTimer=0;}
  if(editorAutoSaveIdleId&&typeof window.cancelIdleCallback==='function'){
    window.cancelIdleCallback(editorAutoSaveIdleId);editorAutoSaveIdleId=0;
  }
  const run=()=>{
    editorAutoSaveTimer=0;editorAutoSaveIdleId=0;
    if(generation!==editorAutoSaveGeneration)return;
    const clears=editorPendingDraftClears.splice(0,editorPendingDraftClears.length);
    void save().then(async saved=>{
      if(saved){for(const item of clears)await clearDraftFor(item.id,item.revision);}
      else editorPendingDraftClears.unshift(...clears);
    });
  };
  if(typeof window.requestIdleCallback==='function') editorAutoSaveIdleId=window.requestIdleCallback(run,{timeout:1600});
  else editorAutoSaveTimer=setTimeout(run,220);
}
function autosaveEditorQuestion(){
  if(!editorDirty)return true;
  const previousId=editingId;
  const id=previousId||(window.__qcLiveEditorDraftId||('q-'+Date.now()+'-'+Math.random().toString(36).slice(2,7)));
  window.__qcLiveEditorDraftId=id;
  let question;
  try{question=buildEditorQuestion(id);}catch(error){editorDirty=false;persistDraft();return false;}
  if(!valid(question)){editorDirty=false;persistDraft();window.__qcRefreshEditorLiveMirror?.();if(el.saveStatus)el.saveStatus.textContent=t('status.saved');return false;}
  const activeField=document.activeElement;
  const selStart=activeField&&typeof activeField.selectionStart==='number'?activeField.selectionStart:null;
  const selEnd=activeField&&typeof activeField.selectionEnd==='number'?activeField.selectionEnd:null;
  const index=questions.findIndex(item=>item.id===id);
  if(index>=0)questions[index]=question;
  else{
    questions.push(question);
    navigatorQuestionIdsDirty=true;
    editingId=id;
    el.formTitle.textContent=t('editor.editTitle');
    el.cancelEditBtn.hidden=false;
  }
  if(question.geo3d&&window.QCGeo?.Persistence?.saveQuestionGeo3D){
    window.QCGeo.Persistence.saveQuestionGeo3D(question,question.geo3d);
  }
  touchRecentQuestion(id);
  editorDirty=false;
  // Keep the editor responsive: reflect the draft immediately, then refresh the
  // full bank and serialize the project during the next idle window.
  editorPendingDraftClears.push({id:previousId,revision:draftRevision});
  scheduleEditorBankRefresh(320);
  window.__qcRefreshEditorLiveMirror?.();
  if(activeField&&activeField.isConnected&&document.activeElement!==activeField){
    activeField.focus({preventScroll:true});
    if(selStart!==null&&typeof activeField.setSelectionRange==='function'){
      try{activeField.setSelectionRange(selStart,selEnd);}catch(e){}
    }
  }
  // Chỉ xóa bản nháp sau khi dự án đã ghi thành công; nếu lỗi thì giữ bản phục hồi.
  scheduleEditorProjectSave();
  return true;
}
function flushEditorAutosave(){
  clearTimeout(draftTimer);draftTimer=0;
  if(editorDirty){persistDraftSync();autosaveEditorQuestion();}
}
let qcImeComposing=false;
document.addEventListener('compositionstart',e=>{
  qcImeComposing=true;
  clearTimeout(draftTimer);
  const tNode=e.target;
  if(tNode&&(tNode.tagName==='TEXTAREA'||tNode.tagName==='INPUT')&&!tNode.dataset.qcImeGuard){
    tNode.dataset.qcImeGuard='1';
    const desc=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(tNode),'value');
    if(desc&&desc.set){
      Object.defineProperty(tNode,'value',{
        configurable:true,
        get(){return desc.get.call(this);},
        set(v){if(!qcImeComposing)desc.set.call(this,v);}
      });
    }
  }
},true);
document.addEventListener('compositionend',()=>{
  qcImeComposing=false;
  if(editorDirty)scheduleDraftSave();
},true);
function scheduleDraftSave(){
  editorDirty=true;draftRevision++;
  if(qcImeComposing)return;
  persistDraftSync();
  if(el.saveStatus)el.saveStatus.textContent='Đang tự lưu…';
  window.__qcRefreshEditorLiveMirror?.();
  window.__qcRefreshSingleFigureUI?.();
  clearTimeout(draftTimer);
  draftTimer=setTimeout(()=>{if(!qcImeComposing){draftTimer=0;autosaveEditorQuestion();}},650);
}
async function restoreDraft(){
  try{const raw=await store.getItem(DKEY);if(!raw)return;const draft=JSON.parse(raw);
    if(draft.projectId!==activeProjectId)return;
    const q=questions.find(item=>item.id===draft.editingId);
    if(q)fill(q);editingId=q?draft.editingId:null;
    el.questionText.value=draft.prompt||'';el.questionType.value=TYPES.includes(draft.type)?draft.type:'multiple';
    el.questionLevel.value=draft.level||'';el.questionLevelCustom.value=draft.custom||'';
    el.textAnswer.value=draft.answer||'';el.explanation.value=draft.explanation||'';
    el.questionMediaFile.dataset.mediaUrl=draft.media||'';writeMediaList(el.questionMediaFile,draft.mediaItems||[]);preview(el.questionMediaPreview,draft.media||'',el.clearQuestionMediaBtn);renderQuestionMediaPreview();
    updateLevel();updateType();
    if(el.questionType.value==='multiple'&&Array.isArray(draft.options))
      renderOptions(draft.options.map(x=>x.text||''),draft.options.map(x=>x.media||{}),draft.options.map(x=>x.explanation||''));
    if(el.questionType.value==='truefalse'&&Array.isArray(draft.statements))renderTFStatements(draft.statements);
    syncNavigator();
    // Khôi phục trạng thái dirty để câu đã chỉnh sửa được tự cập nhật vào danh sách.
    editorDirty=true;
    scheduleDraftSave();
  }catch(e){}
}
async function save(){
  qcSaveInFlight++;
  try{
    qcPersistActiveProjectId(activeProjectId);
    const snap=projectSnapshot(),idx=projects.findIndex(p=>p.id===activeProjectId);
    if(snap.questions.length>0||snap.settings?.assignmentId){
      if(idx>=0)projects[idx]=snap;else projects.push(snap);
    }else if(idx>=0){
      projects.splice(idx,1);
    }
    const projectsRaw=JSON.stringify(projects),questionsRaw=JSON.stringify(questions),revision=++saveRevision,draftRevisionAtSave=draftRevision;
    if(projectsRaw.length<500000){qcStoreWriteLocalNow(PRKEY,projectsRaw);qcStoreWriteLocalNow(QKEY,questionsRaw);}
    const previous=saveWriteQueue;
    const write=previous.catch(()=>{}).then(async()=>{
      await store.setItem(PRKEY,projectsRaw);
      await store.setItem(QKEY,questionsRaw);
    });
    saveWriteQueue=write.then(()=>undefined,()=>undefined);
    await write;
    if(revision===saveRevision&&draftRevisionAtSave===draftRevision&&!editorDirty&&el.saveStatus)el.saveStatus.textContent=t('status.saved');
    if(typeof window.__qcScheduleDriveAutoDraft==='function')window.__qcScheduleDriveAutoDraft();
    qcSaveInFlight=Math.max(0,qcSaveInFlight-1);
    return true;
  }catch(e){
    if(el.saveStatus)el.saveStatus.textContent=t('status.saveFailed');
    toast('Không lưu được trên trình duyệt: '+(e&&e.message||'hãy kiểm tra dung lượng bộ nhớ.'));
    qcSaveInFlight=Math.max(0,qcSaveInFlight-1);
    return false;
  }
}
async function load(){
  try{const stored=await store.getItem(PRKEY);
    if(stored){const parsed=JSON.parse(stored);if(Array.isArray(parsed)&&parsed.length){projects=parsed;let preferredId='';try{preferredId=localStorage.getItem(ACTIVE_PROJECT_KEY)||'';}catch(error){}if(!preferredId)preferredId=String(settings.projectKey||'');let preferred=projects.find(project=>String(project.id)===String(preferredId));if(!preferred&&settings.assignmentId)preferred=projects.find(project=>String(project.settings?.assignmentId||'')===String(settings.assignmentId));hydrateProject(preferred||projects[0]);renderProjects();return;}}
    const raw=await store.getItem(QKEY);const parsed=raw?JSON.parse(raw):null;
    activeProjectId=createProjectId();qcPersistActiveProjectId(activeProjectId);projectName='Bộ câu hỏi đầu tiên';
    questions=Array.isArray(parsed)?parsed.map(normalize).filter(valid):seed.map(normalize);
    projects=[projectSnapshot()];await save();renderProjects();
  }catch(e){activeProjectId=createProjectId();qcPersistActiveProjectId(activeProjectId);projectName='Bộ câu hỏi mẫu';questions=seed.map(normalize);projects=[projectSnapshot()];renderProjects();toast(t('errors.loadFailed'));}
}
async function createProject(){
  flushEditorAutosave();
  const name=await prompt(t('project.prompt'),t('project.defaultName'));if(!name?.trim())return;
  await save();activeProjectId=createProjectId();qcPersistActiveProjectId(activeProjectId);projectName=name.trim();questions=[];editingId=null;editorDirty=false;
  meta={title:projectName,description:'Tạo câu hỏi và tổ chức bài quiz của bạn.'};
  applyMeta();
  settings={duration:0,maxScore:10,studentView:'single',answerReveal:'submit',allowRetake:true,shuffle:false,lockMode:'UNLOCKED',lockAt:'',classCode:'',assignmentId:'',projectKey:'',accessMode:'PUBLIC',antiCheat:false,strictBan4Enabled:false,antiCopy:false,antiScreenshot:false,antiScreenshotWatermark:false,antiScreenshotSpotlight:false,tfBreakdownMode:'bgd',points:{multiple:.25,truefalse:.5,short:1,essay:2}};
  projects.push(projectSnapshot());await save();renderProjects();renderBank();resetForm();await clearDraft();
  await clearProgress();loadTeacherIntegrationState();toast(t('project.created'));
}
function resetToBlankProject(name){
  activeProjectId=createProjectId();qcPersistActiveProjectId(activeProjectId);projectName=name||'Bộ câu hỏi mới';questions=[];editingId=null;editorIndex=-1;
  meta={title:projectName,description:'Tạo câu hỏi và tổ chức bài quiz của bạn.'};
  settings={duration:0,maxScore:10,studentView:'single',answerReveal:'submit',allowRetake:true,shuffle:false,lockMode:'UNLOCKED',lockAt:'',classCode:'',assignmentId:'',projectKey:'',accessMode:'PUBLIC',antiCheat:false,strictBan4Enabled:false,antiCopy:false,antiScreenshot:false,antiScreenshotWatermark:false,antiScreenshotSpotlight:false,tfBreakdownMode:'bgd',points:{multiple:.25,truefalse:.5,short:1,essay:2}};
}

async function removeProjectsLocally(removedIds){
  const oldActiveId=activeProjectId;
  projects=projects.filter(project=>!removedIds.includes(String(project.id)));
  const activeWasRemoved=removedIds.includes(String(oldActiveId));
  if(!projects.length){
    resetToBlankProject('Bộ câu hỏi mới');
    projects=[projectSnapshot()];
  }else if(activeWasRemoved){
    hydrateProject(projects[0]);
  }
  await save();
  renderProjects();
  if(activeWasRemoved){
    applyMeta();renderBank();resetForm();await clearDraft();await clearProgress();loadTeacherIntegrationState();
  }
}

async function deleteProjectsByIds(ids, allEntries){
  const entries=(allEntries||[]).filter(e=>ids.has(String(e.key)));
  if(!entries.length)return {deleted:0,failed:[]};
  const teacher=currentTeacherSession();
  const removedLocalIds=[],failed=[];
  const driveEntries=entries.filter(e=>e.isDrive&&e.driveFileId);
  const otherEntries=entries.filter(e=>!(e.isDrive&&e.driveFileId));

  // 1. Xóa song song toàn bộ tệp Google Drive & thu hồi luôn Link/QR trên Supabase
  if(driveEntries.length&&typeof window.__qcDeleteDriveFileById==='function'){
    const sb2=window.__QC_SB2||{},tid=String(teacher?.teacherId||TEACHER_CODE);
    const BATCH=6;
    for(let i=0;i<driveEntries.length;i+=BATCH){
      const chunk=driveEntries.slice(i,i+BATCH);
      await Promise.all(chunk.map(async(entry)=>{
        try{
          await window.__qcDeleteDriveFileById(entry.driveFileId);
          if(sb2.url&&entry.projectKey){
            fetch(sb2.url+'/rest/v1/rpc/qc_delete_stored_exam',{
              method:'POST',
              headers:{'apikey':sb2.key,'Authorization':'Bearer '+sb2.key,'Content-Type':'application/json'},
              body:JSON.stringify({p_teacher_id:tid,p_exam_id:String(entry.examId||''),p_project_key:String(entry.projectKey)})
            }).catch(()=>{});
          }
        }catch(error){
          failed.push({name:entry.name||'Tệp Drive',message:error.message||'Lỗi xóa trên Google Drive.'});
        }
      }));
    }
  }

  // 2. Xóa các dự án trên máy & Supabase song song theo lô 5 đề
  const REMOTE_BATCH=5;
  for(let i=0;i<otherEntries.length;i+=REMOTE_BATCH){
    const chunk=otherEntries.slice(i,i+REMOTE_BATCH);
    await Promise.all(chunk.map(async(entry)=>{
      if(teacher&&(entry.isRemote||entry.examId)){
        try{
          const remote=await appsScriptJsonpDirect(teacherApiParams({
            action:'deleteProject',
            projectKey:String(entry.projectKey||''),
            examId:String(entry.examId||'')
          }));
          if(!remote||!remote.ok)throw new Error(remote&&remote.error||'Không xóa được đề trên Supabase.');
        }catch(error){
          failed.push({name:entry.name||'Dự án không tên',message:error.message||'Lỗi đồng bộ xóa.'});
          return;
        }
      }
      if(entry.localId)removedLocalIds.push(String(entry.localId));
    }));
  }

  if(removedLocalIds.length)await removeProjectsLocally(removedLocalIds);
  const okCount=entries.length-failed.length;
  if(failed.length){
    toast((okCount>0?`Đã xóa ${okCount}/${entries.length} mục. `:'Không xóa được mục nào. ')+`${failed[0].name}: ${failed[0].message}`);
  }else{toast(`Đã xóa ${okCount} mục đã chọn.`);}
  return {deleted:okCount,failed};
}

async function deleteCurrentProject(){
  // Lưu trạng thái dự án đang mở trước khi dựng danh sách để không mất nội dung mới sửa.
  await save();
  const old=document.getElementById('projectDeleteModal');if(old)old.remove();
  const overlay=document.createElement('div');overlay.id='projectDeleteModal';overlay.className='modal';overlay.setAttribute('role','presentation');
  const backdrop=document.createElement('div');backdrop.className='modal-backdrop';
  const card=document.createElement('section');card.className='settings-card project-delete-card';card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-labelledby','projectDeleteTitle');
  const closeButton=document.createElement('button');closeButton.type='button';closeButton.className='modal-close';closeButton.setAttribute('aria-label','Đóng');closeButton.textContent='×';
  const heading=document.createElement('h2');heading.id='projectDeleteTitle';heading.textContent='Xóa dự án';
  const intro=document.createElement('p');intro.className='project-delete-intro';intro.textContent='Chọn một hoặc nhiều dự án cần xóa. Dự án sau khi xóa sẽ không thể khôi phục.';

  const selectPanel=document.createElement('div');
  const selectAllLabel=document.createElement('div');selectAllLabel.className='project-delete-select-all';
  selectAllLabel.style.cssText='justify-content:space-between;gap:10px;flex-wrap:wrap';
  const selectAllLeft=document.createElement('label');
  selectAllLeft.style.cssText='display:inline-flex;align-items:center;gap:11px;margin:0;cursor:pointer;flex:1;min-width:160px';
  const selectAll=document.createElement('input');selectAll.type='checkbox';selectAll.setAttribute('aria-label','Chọn tất cả dự án');
  const selectAllText=document.createElement('span');selectAllText.textContent='Chọn tất cả dự án ('+projects.length+')';
  selectAllLeft.append(selectAll,selectAllText);
  const dupSelectBtn=document.createElement('button');
  dupSelectBtn.type='button';dupSelectBtn.className='button button-ghost';
  dupSelectBtn.style.cssText='min-height:32px;padding:0 12px;font-size:11.5px;font-weight:800;border-color:rgba(251,191,36,.45);color:#fde047;white-space:nowrap';
  dupSelectBtn.textContent='🪞 Chọn đề trùng tên';
  dupSelectBtn.title='Giữ lại 1 bản gốc và tự động tích chọn các đề bị trùng tên để xóa nhanh';
  selectAllLabel.append(selectAllLeft,dupSelectBtn);
  const list=document.createElement('div');list.className='project-delete-list';
  const count=document.createElement('p');count.className='project-delete-count';
  const actions=document.createElement('div');actions.className='project-delete-actions';
  const cancelButton=document.createElement('button');cancelButton.type='button';cancelButton.className='button button-ghost';cancelButton.textContent='Hủy';
  const nextButton=document.createElement('button');nextButton.type='button';nextButton.className='button button-primary';nextButton.textContent='Tiếp tục';nextButton.disabled=true;
  actions.append(cancelButton,nextButton);selectPanel.append(selectAllLabel,list,count,actions);

  const confirmPanel=document.createElement('div');confirmPanel.hidden=true;
  const confirmIntro=document.createElement('p');confirmIntro.className='project-delete-intro';
  const confirmList=document.createElement('div');confirmList.className='project-delete-confirm-list';
  const warning=document.createElement('p');warning.className='project-delete-warning';warning.textContent='Thao tác này không thể hoàn tác.';
  const confirmActions=document.createElement('div');confirmActions.className='project-delete-actions';
  const backButton=document.createElement('button');backButton.type='button';backButton.className='button button-ghost';backButton.textContent='Quay lại';
  const confirmButton=document.createElement('button');confirmButton.type='button';confirmButton.className='button button-primary';confirmButton.textContent='Xác nhận xóa (5s)';
  confirmButton.style.cssText='background:#dc2626;border-color:#ef4444;color:#fff;box-shadow:0 6px 18px rgba(220,38,38,.32);transition:opacity .2s,background .2s';
  confirmActions.append(backButton,confirmButton);confirmPanel.append(confirmIntro,confirmList,warning,confirmActions);

  selectAllLabel.hidden=true;
  list.innerHTML='<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:38px 20px;margin:4px 0;border-radius:16px;border:1px dashed color-mix(in srgb,var(--primary) 32%,var(--line));background:color-mix(in srgb,var(--primary) 5%,var(--paper));text-align:center"><div style="width:54px;height:54px;border-radius:16px;display:grid;place-items:center;background:color-mix(in srgb,var(--primary) 12%,transparent);box-shadow:0 6px 20px rgba(0,0,0,.18)"><span class="qc-spinner" style="width:32px;height:32px;border-width:3px"></span></div><div style="display:grid;gap:4px"><strong style="font-size:13.5px;font-weight:800;color:var(--primary)">Đang tải và đồng bộ danh sách dự án...</strong><small style="font-size:11.5px;color:var(--muted)">Đang kiểm tra dữ liệu trên máy, máy chủ và Google Drive</small></div></div>';
  count.textContent='Đang kiểm tra dữ liệu...';
  card.append(closeButton,heading,intro,selectPanel,confirmPanel);overlay.append(backdrop,card);document.body.append(overlay);
  const allEntries=[],seenKeys=new Set(),seenExamIds=new Set(),catalogMetrics=new Map();
  projects.forEach(p=>{
    const qLen=Array.isArray(p.questions)?p.questions.length:0;
    const s=p.settings||{},pKey=String(s.projectKey||p.id||'').trim(),eId=String(s.assignmentId||'').trim();
    if(!qLen&&!eId)return;
    if(pKey)seenKeys.add(pKey);if(eId)seenExamIds.add(eId);
    allEntries.push({key:'local:'+p.id,localId:String(p.id),projectKey:pKey,examId:eId,name:p.name||p.meta?.title||'Dự án không tên',questionCount:qLen,isCurrent:String(p.id)===String(activeProjectId),isSynced:!!(eId||pKey),isRemote:false});
  });
  const teacher=currentTeacherSession();
  if(teacher){
    try{
      const catalog=await appsScriptJsonp(teacherApiParams({action:'catalog'}));
      if(catalog&&catalog.ok&&Array.isArray(catalog.exams)){
        catalog.exams.forEach(exam=>{
          const pKey=String(exam.projectKey||'').trim(),eIds=Array.isArray(exam.examIds)?exam.examIds.map(String):[String(exam.examId||'')].filter(Boolean);
          const metric={attemptCount:Number(exam.attemptCount)||0,studentCount:Number(exam.studentCount)||0,attemptDataAvailable:exam.attemptDataAvailable===true};
          if(pKey)catalogMetrics.set('P:'+pKey,metric);
          eIds.forEach(id=>catalogMetrics.set('E:'+id,metric));
          // Bổ sung thống kê máy chủ cho dự án đã có bản cục bộ.
          allEntries.forEach(entry=>{
            if((pKey&&entry.projectKey===pKey)||eIds.includes(String(entry.examId||'')))Object.assign(entry,metric);
          });
          if((pKey&&seenKeys.has(pKey))||eIds.some(id=>seenExamIds.has(id)))return;
          allEntries.push({key:'remote:'+(pKey||eIds[0]||Math.random()),localId:'',projectKey:pKey,examId:eIds[0]||'',name:exam.title||'Đề trên máy chủ',questionCount:null,isCurrent:false,isSynced:true,isRemote:true,classCode:exam.classCode||'',...metric});
        });
      }
    }catch(e){}
  }
  let driveMeta={};
  try{driveMeta=JSON.parse(localStorage.getItem('qc-gdrive-state-v1')||'{}')||{};}catch(e){}
  const sharedFileMap={...(driveMeta.sharedFileMap||{})};
  const sharedPkMap={...(driveMeta.sharedPkMap||{})};
  if(teacher&&window.__QC_SB2?.url){
    try{
      const sbRes=await fetch(window.__QC_SB2.url+'/rest/v1/rpc/qc_list_teacher_stored_exams',{
        method:'POST',
        headers:{'apikey':window.__QC_SB2.key,'Authorization':'Bearer '+window.__QC_SB2.key,'Content-Type':'application/json'},
        body:JSON.stringify({p_teacher_id:String(teacher.teacherId)})
      });
      if(sbRes.ok){
        const sbData=await sbRes.json();
        (Array.isArray(sbData?.items)?sbData.items:[]).forEach(r=>{
          const p=r.payload;
          if(p?.gd)sharedFileMap[String(p.gd)]=r.short_id;
          if(p?.pk)sharedPkMap[String(p.pk)]=r.short_id;
        });
      }
    }catch(e){}
  }
  const driveEntries=[],sharedEntries=[],seenDriveFileIds=new Set();
  if(typeof window.__qcFetchExamsFromDrive==='function'){
    try{
      const gdList=await window.__qcFetchExamsFromDrive(false);
      gdList.forEach(item=>{
        const fId=String(item.driveFileId||'');
        if(!fId||seenDriveFileIds.has(fId))return;
        seenDriveFileIds.add(fId);
        const pKey=String(item.pk||'');
        const shareCode=sharedFileMap[fId]||sharedPkMap[pKey]||'';
        const isShared=!item.isBackup&&!!shareCode;
        const metric=catalogMetrics.get('P:'+pKey)||{attemptDataAvailable:false,attemptCount:0,studentCount:0};
        const entry={key:'drive:'+fId,driveFileId:fId,localId:'',projectKey:pKey,examId:'',name:item.n||'Tệp trên Google Drive',questionCount:Array.isArray(item.q)?item.q.length:null,isCurrent:false,isSynced:false,isRemote:false,isDrive:true,isShared:isShared,shareCode:shareCode,isBackup:!!item.isBackup,classCode:item.c||'',...metric};
        if(isShared)sharedEntries.push(entry);
        else driveEntries.push(entry);
        allEntries.push(entry);
      });
    }catch(e){}
  }
  const localEntries=allEntries.filter(e=>!e.isDrive);
  list.replaceChildren();
  list.style.display='block';
  selectAllLabel.hidden=false;
  selectAllText.textContent='Chọn tất cả ('+allEntries.length+' mục)';
  const checkboxes=[],groupSyncFns=[],deleteRows=[];
  const filterWrap=document.createElement('div');
  filterWrap.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:0 0 10px;padding:6px 10px;border:1px solid var(--line);border-radius:11px;background:var(--paper)';
  const searchInput=document.createElement('input');
  searchInput.type='search';
  searchInput.placeholder='🔍 Tìm nhanh tên đề hoặc mã lớp...';
  searchInput.style.cssText='flex:1 1 200px;min-width:160px;height:32px;min-height:32px;margin:0;padding:0 10px;border-radius:8px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font:inherit;font-size:11.5px';
  const filterRight=document.createElement('div');
  filterRight.style.cssText='display:flex;align-items:center;gap:8px;flex:none';
  const filterLabel=document.createElement('label');filterLabel.textContent='Lọc theo lượt thi:';filterLabel.style.cssText='margin:0;font-size:11.5px;font-weight:750;color:var(--muted);white-space:nowrap';
  const attemptFilter=document.createElement('select');attemptFilter.style.cssText='width:auto;min-width:175px;height:32px;min-height:32px;margin:0;padding:0 28px 0 10px;border-radius:8px;border:1px solid var(--line);background-color:var(--surface);color:var(--ink);font:inherit;font-size:11.5px;font-weight:700';
  [['all','Tất cả đề'],['none','Chưa có ai thi (0 lượt)'],['taken','Đã có người thi'],['unknown','Chưa có dữ liệu']].forEach(([value,label])=>{const opt=document.createElement('option');opt.value=value;opt.textContent=label;attemptFilter.append(opt);});
  filterRight.append(filterLabel,attemptFilter);
  filterWrap.append(searchInput,filterRight);
  selectPanel.insertBefore(filterWrap,list);

  const renderDeleteGroup=(groupTitle,subtitleText,entries,accentColor,isDriveGroup)=>{
    if(!entries.length&&!isDriveGroup)return;
    const sec=document.createElement('div');
    sec.className='qc-cloud-sec is-collapsed';
    sec.style.setProperty('--sec-accent',accentColor);
    sec.style.setProperty('--sec-bg','color-mix(in srgb,'+accentColor+' 6%,var(--paper))');
    sec.style.setProperty('--sec-glow','color-mix(in srgb,'+accentColor+' 12%,transparent)');
    sec.style.setProperty('--sec-glow-hover','color-mix(in srgb,'+accentColor+' 24%,transparent)');

    const head=document.createElement('div');
    head.className='qc-cloud-head';
    head.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:14px;padding:12px 14px;text-align:left;cursor:pointer';
    const leftBox=document.createElement('div');
    leftBox.style.cssText='display:flex;align-items:center;gap:12px;flex:1;min-width:0;text-align:left';
    const grpChk=document.createElement('input');
    grpChk.type='checkbox';
    grpChk.disabled=!entries.length;
    grpChk.style.cssText='width:18px;height:18px;margin:0;accent-color:'+accentColor+';cursor:pointer;flex:none';
    grpChk.addEventListener('click',e=>e.stopPropagation());
    const titleWrap=document.createElement('div');
    titleWrap.style.cssText='min-width:0;flex:1;text-align:left;line-height:1.4';
    titleWrap.innerHTML='<strong style="display:block;font-size:14px;color:'+accentColor+'">'+groupTitle+' ('+entries.length+')</strong><small style="display:block;margin-top:2px;font-size:11.5px;color:var(--muted)">'+subtitleText+'</small>';
    leftBox.append(grpChk,titleWrap);
    head.append(leftBox);

    if(isDriveGroup&&!entries.length&&typeof window.__qcFetchExamsFromDrive==='function'){
      const connBtn=document.createElement('button');
      connBtn.type='button';connBtn.className='button button-ghost';
      connBtn.style.cssText='min-height:30px;padding:0 10px;font-size:11px;border-color:'+accentColor+';color:'+accentColor;
      connBtn.textContent='🔄 Tải danh sách Drive';
      connBtn.onclick=async(e)=>{
        e.stopPropagation();
        connBtn.disabled=true;connBtn.textContent='⏳ Đang quét...';
        try{
          await window.__qcFetchExamsFromDrive(true);
          close();setTimeout(()=>deleteCurrentProject(),120);
        }catch(err){toast(err.message||'Chưa kết nối Google Drive.');connBtn.disabled=false;connBtn.textContent='🔄 Tải danh sách Drive';}
      };
      head.append(connBtn);
    }else if(entries.length){
      const toggleBadge=document.createElement('button');
      toggleBadge.type='button';
      toggleBadge.className='qc-cloud-toggle';
      toggleBadge.style.cssText='flex:none;margin-left:auto;white-space:nowrap;display:inline-flex;align-items:center;gap:5px;padding:5px 10px;border-radius:8px;background:rgba(255,255,255,.06);border:1px solid var(--line);color:inherit;font-size:11.5px;font-weight:750;cursor:pointer';
      toggleBadge.innerHTML='<span class="qc-cloud-toggle-txt">Mở rộng</span><span class="qc-cloud-arrow">▾</span>';
      toggleBadge.addEventListener('click',e=>{
        e.stopPropagation();
        const collapsed=sec.classList.toggle('is-collapsed');
        const txtEl=toggleBadge.querySelector('.qc-cloud-toggle-txt');
        if(txtEl)txtEl.textContent=collapsed?'Mở rộng':'Thu gọn';
      });
      head.append(toggleBadge);
      head.addEventListener('click',()=>{
        if(grpChk.disabled)return;
        grpChk.checked=!grpChk.checked;
        grpChk.dispatchEvent(new Event('change'));
      });
    }
    sec.append(head);

    if(!entries.length){
      const emptyNote=document.createElement('p');
      emptyNote.className='field-help';
      emptyNote.style.cssText='margin:6px 14px 12px;font-size:11.5px;text-align:left';
      emptyNote.textContent='Chưa có tệp nào hoặc chưa kết nối Google Drive.';
      sec.append(emptyNote);
      list.append(sec);
      return;
    }

    const collapseWrap=document.createElement('div');
    collapseWrap.className='qc-cloud-collapse-wrap';
    const body=document.createElement('div');
    body.className='qc-cloud-body';
    const bodyInner=document.createElement('div');
    bodyInner.className='qc-cloud-body-inner';

    const grid=document.createElement('div');
    grid.className='project-delete-list';
    grid.style.cssText='max-height:none;overflow:visible;padding:10px 14px 14px;border-top:1px solid var(--line)';
    const grpBoxes=[];
    entries.forEach(entry=>{
      const label=document.createElement('label');label.className='project-delete-row'+(entry.isCurrent?' is-current':'');
      const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.value=entry.key;checkbox.checked=false;
      const copy=document.createElement('div');copy.className='project-delete-row-copy';
      const name=document.createElement('strong');name.textContent=entry.name;
      const tags=document.createElement('div');tags.className='project-delete-tags';
      const addTag=(txt,cls='')=>{const s=document.createElement('span');s.className='project-delete-tag'+(cls?' '+cls:'');s.textContent=txt;tags.append(s);};
      if(entry.isCurrent)addTag('Đang mở','is-active');
      if(entry.questionCount!==null)addTag(entry.questionCount+' câu hỏi');
      if(entry.attemptDataAvailable===true){
        if(Number(entry.attemptCount)>0)addTag((Number(entry.studentCount)||0)+' học sinh · '+Number(entry.attemptCount)+' lượt thi','is-cloud');
        else addTag('Chưa có ai thi','is-active');
      }else addTag('Chưa có dữ liệu lượt thi');
      if(entry.classCode)addTag('Lớp '+entry.classCode);
      if(entry.isShared)addTag('Link/QR: '+entry.shareCode,'is-cloud');
      else if(entry.isDrive)addTag(entry.isBackup?'Backup Drive':'Bản nháp Drive','is-cloud');
      else if(entry.isRemote)addTag('Trên đám mây','is-cloud');
      else if(entry.isSynced)addTag('Đã đồng bộ','is-cloud');
      copy.append(name,tags);label.append(checkbox,copy);grid.append(label);
      checkboxes.push(checkbox);grpBoxes.push(checkbox);deleteRows.push({label,entry,section:sec});
    });
    grpChk.addEventListener('change',()=>{
      grpBoxes.forEach(b=>b.checked=grpChk.checked);
      updateSelection();
    });
    groupSyncFns.push(()=>{
      const c=grpBoxes.filter(b=>b.checked).length;
      grpChk.checked=grpBoxes.length>0&&c===grpBoxes.length;
      grpChk.indeterminate=false;
    });
    bodyInner.append(grid);
    body.append(bodyInner);
    collapseWrap.append(body);
    sec.append(collapseWrap);
    list.append(sec);
  };

  renderDeleteGroup('💻 Dự án hiện tại','Xóa trên máy và dữ liệu đồng bộ máy chủ',localEntries,'#f87171',false);
  renderDeleteGroup('📁 Dự án trên Google Drive','Bản nháp & Backup trên Drive cá nhân (giữ nguyên trên máy)',driveEntries,'#38bdf8',true);
  renderDeleteGroup('🌐 Dự án đã chia sẻ','⚠️ Xóa mục này sẽ làm Link và mã QR đã gửi cho học sinh ngừng hoạt động',sharedEntries,'#fbbf24',false);
  const applyAttemptFilter=()=>{
    const mode=attemptFilter.value;
    const kw=String(searchInput.value||'').trim().toLocaleLowerCase();
    deleteRows.forEach(({label,entry})=>{
      if(entry.isShared&&mode!=='all'){
        label.hidden=true;
        return;
      }
      const known=entry.attemptDataAvailable===true,attempts=Number(entry.attemptCount)||0;
      const matchMode=mode==='all'||(mode==='unknown'&&!known)||(mode==='none'&&known&&attempts===0)||(mode==='taken'&&known&&attempts>0);
      const matchKw=!kw||String(entry.name+' '+(entry.classCode||'')+' '+(entry.shareCode||'')).toLocaleLowerCase().includes(kw);
      label.hidden=!(matchMode&&matchKw);
    });
    list.querySelectorAll('.qc-cloud-sec').forEach(sec=>{
      const rows=Array.from(sec.querySelectorAll('.project-delete-row'));
      if(rows.length)sec.hidden=rows.every(row=>row.hidden);
    });
  };
  attemptFilter.addEventListener('change',applyAttemptFilter);
  searchInput.addEventListener('input',applyAttemptFilter);
  applyAttemptFilter();
  const sharedKeys=new Set(sharedEntries.map(s=>s.key));
  const selectableAllBoxes=checkboxes.filter(cb=>!sharedKeys.has(cb.value));
  const selectedIds=()=>new Set(checkboxes.filter(checkbox=>checkbox.checked).map(checkbox=>checkbox.value));
  const updateSelection=()=>{
    const selected=checkboxes.filter(checkbox=>checkbox.checked).length;
    const selectedNonShared=selectableAllBoxes.filter(cb=>cb.checked).length;
    selectAll.checked=selectableAllBoxes.length>0&&selectedNonShared===selectableAllBoxes.length;
    selectAll.indeterminate=false;
    groupSyncFns.forEach(fn=>fn());
    count.textContent='Đã chọn '+selected+' / '+checkboxes.length+' mục';
    nextButton.disabled=selected===0;
    nextButton.textContent=selected?'🗑️ Xóa dự án ('+selected+')':'🗑️ Xóa dự án';
    nextButton.style.background=selected?'linear-gradient(135deg,#ef4444,#dc2626)':'';
    nextButton.style.borderColor=selected?'#f87171':'';
    nextButton.style.color=selected?'#fff':'';
    nextButton.style.boxShadow=selected?'0 8px 20px rgba(239,68,68,.35)':'';
  };
  checkboxes.forEach(checkbox=>checkbox.addEventListener('change',updateSelection));
  selectAll.addEventListener('change',()=>{
    checkboxes.forEach(checkbox=>{
      checkbox.checked=sharedKeys.has(checkbox.value)?false:selectAll.checked;
    });
    updateSelection();
  });
  selectAllLabel.style.cursor='pointer';
  selectAllLabel.addEventListener('click',e=>{
    if(e.target.closest('button,input,label'))return;
    selectAll.checked=!selectAll.checked;
    selectAll.dispatchEvent(new Event('change'));
  });
  const normDupName=raw=>String(raw||'').replace(/\s*\[Backup[^\]]*\]\s*$/i,'').normalize('NFC').trim().replace(/\s+/g,' ').toLocaleLowerCase();
  const findDupKeys=()=>{
    const seen=new Set(),dupKeys=new Set();
    // Ưu tiên giữ lại bản đang mở hoặc bản chính (không phải Backup) trước
    const ordered=[...allEntries].sort((a,b)=>Number(!!b.isCurrent)-Number(!!a.isCurrent)||Number(!!a.isBackup)-Number(!!b.isBackup));
    ordered.forEach(entry=>{
      const k=normDupName(entry.name);
      if(!k)return;
      if(seen.has(k))dupKeys.add(entry.key);
      else seen.add(k);
    });
    return dupKeys;
  };
  const dupKeysInitial=findDupKeys();
  dupSelectBtn.textContent=dupKeysInitial.size?`🪞 Chọn đề trùng tên (${dupKeysInitial.size})`:'🪞 Không có đề trùng';
  dupSelectBtn.disabled=!dupKeysInitial.size;
  dupSelectBtn.style.opacity=dupKeysInitial.size?'1':'0.45';
  dupSelectBtn.addEventListener('click',(e)=>{
    e.preventDefault();e.stopPropagation();
    const dupKeys=findDupKeys();
    if(!dupKeys.size)return toast('Không có đề nào bị trùng tên.');
    const allDupsChecked=checkboxes.filter(cb=>dupKeys.has(cb.value)).every(cb=>cb.checked);
    checkboxes.forEach(cb=>{cb.checked=allDupsChecked?false:dupKeys.has(cb.value);});
    updateSelection();
    if(!allDupsChecked){
      list.querySelectorAll('.qc-cloud-sec').forEach(sec=>{
        if(sec.querySelector('input[type="checkbox"]:checked')){
          sec.classList.remove('is-collapsed');
          const txtEl=sec.querySelector('.qc-cloud-toggle-txt');
          if(txtEl)txtEl.textContent='Thu gọn';
        }
      });
      toast(`Đã giữ lại 1 bản gốc và tích chọn ${dupKeys.size} bản trùng tên!`);
    }
  });
  updateSelection();

  let closed=false,stopCountdownFn=()=>{};
  const stopCountdown=()=>{stopCountdownFn();stopCountdownFn=()=>{};};
  const startDeleteCountdown=()=>{
    stopCountdown();
    stopCountdownFn=window.__qcRunConfirmCountdown(confirmButton,'Xác nhận xóa',confirmActions);
  };
  const close=()=>{if(closed)return;closed=true;stopCountdown();document.removeEventListener('keydown',onKey);overlay.classList.add('is-closing');setTimeout(()=>overlay.remove(),220);};
  const onKey=event=>{if(event.key==='Escape'){close();}};
  document.addEventListener('keydown',onKey);
  closeButton.addEventListener('click',()=>{
    close();
    if(confirmButton.textContent==='Đang xóa...'){
      toast('Đang xóa các dự án ở chế độ nền, vui lòng chờ thông báo hoàn tất...');
    }
  });
cancelButton.addEventListener('click',close);backdrop.addEventListener('click',close);
  warning.textContent='⚠️ Thao tác này sẽ xóa vĩnh viễn dữ liệu và không thể hoàn tác.';
  nextButton.addEventListener('click',()=>{
    const ids=selectedIds();if(!ids.size)return;
    const selected=allEntries.filter(entry=>ids.has(entry.key));
    intro.hidden=true;
    confirmIntro.innerHTML='Bạn sắp xóa <b style="color:var(--danger)">'+selected.length+' dự án</b> sau:';
    confirmList.replaceChildren();
    selected.forEach(entry=>{
      const item=document.createElement('div');item.className='project-delete-confirm-item';
      const title=document.createElement('strong');title.textContent=entry.name;
      const badge=document.createElement('span');badge.className='project-delete-tag'+((entry.isRemote||entry.isDrive)?' is-cloud':'');
      badge.textContent=entry.isDrive?'Google Drive':(entry.isRemote?'Trên đám mây':(entry.isCurrent?'Đang mở':'Trên máy'));
      item.append(title,badge);confirmList.append(item);
    });
    selectPanel.hidden=true;confirmPanel.hidden=false;heading.textContent='⚠️ Xác nhận xóa dự án';
    startDeleteCountdown();
  });
  backButton.addEventListener('click',()=>{stopCountdown();intro.hidden=false;confirmPanel.hidden=true;selectPanel.hidden=false;heading.textContent='Xóa dự án';nextButton.focus();});
  confirmButton.addEventListener('click',async()=>{
    if(confirmButton.disabled)return;
    const ids=selectedIds();if(!ids.size)return;
    stopCountdown();
    confirmButton.disabled=true;backButton.disabled=true;closeButton.disabled=true;confirmButton.textContent='Đang xóa...';
    const result=await deleteProjectsByIds(ids,allEntries);
    if(result.deleted||!result.failed.length){teacherCatalogOwner='';loadTeacherIntegrationState();close();return;}
    confirmButton.disabled=false;backButton.disabled=false;closeButton.disabled=false;confirmButton.textContent='Thử xóa lại';
    warning.textContent='Chưa xóa được dự án nào. Hãy kiểm tra trạng thái đăng nhập hoặc kết nối rồi thử lại.';
  });
  const firstCheckbox=checkboxes.find(checkbox=>checkbox.checked)||checkboxes[0];if(firstCheckbox)firstCheckbox.focus();else closeButton.focus();
}

async function switchProject(id){
  if(!id||id===activeProjectId)return;
  flushEditorAutosave();
  await save();
  const p=projects.find(x=>x.id===id);if(!p)return;hydrateProject(p);renderProjects();renderBank();resetForm();
  applyMeta();loadTeacherIntegrationState();await savePrefs();await clearProgress();toast(t('project.opened',{name:p.name}));
}
async function savePrefs(){try{await store.setItem(PKEY,JSON.stringify({settings,soundOn,theme:qcThemeMode||document.body.dataset.theme||'dark',meta}));}catch(e){toast(t('errors.saveFailed'));}}
async function loadPrefs(){
  try{const raw=await store.getItem(PKEY);if(raw){const d=JSON.parse(raw);
    settings={...settings,...d.settings,points:{...settings.points,...d.settings?.points}};
    meta={...meta,...d.meta};soundOn=d.soundOn!==false;applyTheme(d.theme||'dark');return;}}catch(e){}
  applyTheme('dark');
}
let teacherStatsAutoLoadOwner='';
function loadTeacherIntegrationState(){
  const teacher=currentTeacherSession();
  if(el.teacherCodeLabel)el.teacherCodeLabel.textContent='Mã GV: '+(teacher?window.quizCraftSession.teacherId:'Chưa đăng nhập');
  if(!teacher){teacherExamCatalog=[];teacherSelectedExamIds=null;teacherCatalogOwner='';teacherClassSelectionInitialized=false;if(el.teacherExamMulti)el.teacherExamMulti.replaceChildren();if(el.teacherClassMulti)el.teacherClassMulti.replaceChildren();if(el.teacherExamCatalogCount)el.teacherExamCatalogCount.textContent='Đăng nhập giáo viên để tải danh sách đề của tài khoản.';}
  if(el.sheetConnectionStatus)el.sheetConnectionStatus.textContent=teacher?'Đã kết nối. Tài khoản giáo viên đã xác thực.':'';
  if(teacher&&teacherStatsAutoLoadOwner!==window.quizCraftSession.teacherId){teacherStatsAutoLoadOwner=window.quizCraftSession.teacherId;setTeacherStatsLoading('Vui lòng chờ, đang tải danh sách đề...');setTimeout(()=>loadTeacherStats(),0);}else if(!teacher)teacherStatsAutoLoadOwner='';
}
function appsScriptJsonpDirect(params){if(window.__qcSupabaseBridge){const sb=window.__qcSupabaseBridge(params);if(sb)return sb;}
  return new Promise((resolve,reject)=>{
    let endpoint;try{endpoint=new URL(appsScriptUrl);}catch(e){return reject(new Error('URL Apps Script không hợp lệ.'));}
    const callback='quizCraftCallback_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7);
    const script=document.createElement('script');let settled=false;
    const cleanup=()=>{if(settled)return;settled=true;clearTimeout(timer);delete window[callback];script.remove();};
    const timer=setTimeout(()=>{cleanup();reject(new Error('Apps Script không phản hồi. Hãy kiểm tra quyền triển khai Web App.'));},15000);
    window[callback]=data=>{cleanup();resolve(data);};
    Object.entries({...params,callback}).forEach(([key,value])=>endpoint.searchParams.set(key,String(value??'')));
    script.onerror=()=>{cleanup();reject(new Error('Không tải được Apps Script.'));};
    script.src=endpoint.toString();document.head.append(script);
  });
}
function qcIsGitHubPages(){return /(^|\.)github\.io$/i.test(String(location.hostname||''));}
function qcAppUrl(path){return new URL(String(path||'').replace(/^\/+/,''),document.baseURI).toString();}
async function appsScriptJsonp(params){
  if(params && ['requestOtp','verifyOtp','registerExam','deleteProject'].includes(params.action)) return appsScriptJsonpDirect(params);
  // GitHub Pages không có Netlify Function /api/quizcraft; gọi Apps Script/Supabase trực tiếp.
  if(!qcIsGitHubPages()&&(location.protocol==='http:'||location.protocol==='https:')){
    try{
      const response=await fetch(qcAppUrl('api/quizcraft'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(params)});
      if(response.ok)return await response.json();
    }catch(error){}
  }
  return appsScriptJsonpDirect(params);
}
async function qcApiPost(params){
  if(qcIsGitHubPages()){
    throw new Error('GitHub Pages không hỗ trợ API /api/quizcraft để xuất link trực tuyến. Hãy dùng “Tải file học sinh” để tạo HTML độc lập; link sẽ dùng đường dẫn tương đối của repository.');
  }
  const response=await fetch(qcAppUrl('api/quizcraft'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(params)});
  let data;try{data=await response.json();}catch(e){throw new Error('API hosting trả về dữ liệu không hợp lệ.');}
  if(!response.ok)throw new Error(data&&data.error||'Không kết nối được API hosting.');
  return data;
}
function currentTeacherSession(){const s=window.quizCraftSession;if(!s)return null;if(!s.teacherId)s.teacherId=TEACHER_CODE;if(!s.sessionToken)s.sessionToken='SB-SESS-'+(s.uuid||Date.now());s.role='GIAOVIEN';return s;}
function teacherApiParams(extra){const s=currentTeacherSession();if(!s)throw new Error('Hãy đăng nhập bằng tài khoản giáo viên.');return {...extra,teacherId:s.teacherId,sessionToken:s.sessionToken,guestId:s.guestId};}

function selectedMultiValues(node){
  if(!node)return[];
  if(node.matches&&node.matches('.multi-check-list'))return Array.from(node.querySelectorAll('input[type="checkbox"]:checked')).map(input=>input.value).filter(Boolean);
  return[].slice.call(node.selectedOptions||[]).map(o=>o.value).filter(Boolean);
}
function fillMultiSelect(node,items,key,label,previous){
  if(!node)return;
  node.replaceChildren();
  (items||[]).forEach(item=>{
    const value=String(item[key]??'');if(!value)return;
    const wrapper=document.createElement('label');wrapper.className='multi-check-item';
    const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.value=value;
    checkbox.checked=previous===null?true:(previous||[]).includes(value);
    const text=document.createElement('span');text.textContent=label(item);
    wrapper.append(checkbox,text);node.append(wrapper);
  });
  if(!node.children.length){const empty=document.createElement('p');empty.className='field-help';empty.textContent='Chưa có dữ liệu phù hợp.';node.append(empty);}
}
function renderTeacherExamOptions(){
  const node=el.teacherExamMulti;if(!node)return;
  const all=Array.isArray(teacherExamCatalog)?teacherExamCatalog:[];
  const classFilter=String(el.teacherExamClassFilter&&el.teacherExamClassFilter.value||'');
  const sort=String(el.teacherExamSort&&el.teacherExamSort.value||'date');
  const keyword=String(document.getElementById('teacherExamQuickSearch')?.value||'').trim().toLocaleLowerCase();
  const idsOf=x=>Array.isArray(x.examIds)&&x.examIds.length?x.examIds.map(String):[String(x.examId||'')].filter(Boolean);
  const classesOf=x=>Array.from(new Set([x.classCode,...(Array.isArray(x.takenClasses)?x.takenClasses:[])].filter(Boolean).map(String)));
  const visible=all.filter(x=>{
    if(classFilter&&!classesOf(x).includes(classFilter))return false;
    if(keyword&&!(String(x.title||'')+' '+classesOf(x).join(' ')).toLocaleLowerCase().includes(keyword))return false;
    return true;
  });
  visible.sort((a,b)=>{
    if(sort==='class')return classesOf(a).join(',').localeCompare(classesOf(b).join(','),'vi')||String(a.title||'').localeCompare(String(b.title||''),'vi');
    if(sort==='name')return String(a.title||'').localeCompare(String(b.title||''),'vi');
    return String(b.createdAt||'').localeCompare(String(a.createdAt||''));
  });
  const selected=new Set(teacherSelectedExamIds||[]);node.replaceChildren();
  visible.forEach(x=>{
    const wrapper=document.createElement('label');wrapper.className='multi-check-item';
    const ids=idsOf(x),groupValue=String(x.groupKey||x.examId||ids[0]);
    const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.value=groupValue;checkbox.checked=ids.some(id=>selected.has(id));
    const text=document.createElement('span');text.textContent=String(x.title||'Đề chưa đặt tên').trim()+(x.classCode?' · Lớp '+x.classCode:'');
    wrapper.append(checkbox,text);node.append(wrapper);
  });
  if(!visible.length){const empty=document.createElement('p');empty.className='field-help';empty.textContent=keyword?'Không tìm thấy đề khớp từ khóa.':(classFilter?'Không có đề nào thuộc lớp này.':'Tài khoản này chưa tạo đề nào.');node.append(empty);}
  if(el.teacherExamCatalogCount)el.teacherExamCatalogCount.textContent='Có '+all.length+' dự án · đang hiển thị '+visible.length+' · đã chọn '+visible.filter(x=>idsOf(x).some(id=>selected.has(id))).length+'.';
}
function openExpandedExamPickerModal(){
  if(!currentTeacherSession())return toast('Hãy đăng nhập tài khoản giáo viên trước.');
  const all=Array.isArray(teacherExamCatalog)?teacherExamCatalog:[];
  if(!all.length)return toast('Chưa có danh sách đề. Hãy bấm Tải dữ liệu thống kê trước.');
  document.getElementById('qcExpandedExamPickerModal')?.remove();
  const idsOf=x=>Array.isArray(x.examIds)&&x.examIds.length?x.examIds.map(String):[String(x.examId||'')].filter(Boolean);
  const clsOf=x=>Array.from(new Set([x.classCode,...(Array.isArray(x.takenClasses)?x.takenClasses:[])].filter(Boolean).map(String)));
  const getExamGrade=x=>{for(const c of clsOf(x)){const m=c.match(/^(\d{1,2})/);if(m)return m[1];}const tm=String(x.title||'').match(/\b(10|11|12|[1-9])\b/);return tm?tm[1]:'';};
  const examGrades=[...new Set(all.map(getExamGrade).filter(Boolean))].sort((a,b)=>Number(a)-Number(b));
  const examGradeOpts='<option value="">Tất cả khối</option>'+examGrades.map(g=>`<option value="${g}">Khối ${g}</option>`).join('');

  const ov=document.createElement('div');ov.id='qcExpandedExamPickerModal';ov.className='modal';ov.style.zIndex='260000';
  ov.innerHTML='<div class="modal-backdrop"></div><section class="settings-card" role="dialog" aria-modal="true" style="width:min(100%,860px);max-height:88vh;display:flex;flex-direction:column"><button type="button" class="modal-close">×</button><h2 style="font-family:\'Be Vietnam Pro\',sans-serif;margin-bottom:4px">Chọn đề & lớp thống kê</h2><p class="auth-intro" style="margin-bottom:12px">Tìm kiếm, lọc và tích chọn nhiều đề trên không gian rộng rãi.</p><div style="display:grid;grid-template-columns:minmax(115px,0.7fr) minmax(0,1.4fr) repeat(2,minmax(125px,0.75fr));gap:8px;margin-bottom:10px"><select id="qcExpExamGrade" aria-label="Lọc theo khối" style="height:40px;margin:0;font-size:12px">'+examGradeOpts+'</select><input id="qcExpExamSearch" type="search" placeholder="🔍 Tìm tên đề, lớp..." style="height:40px;margin:0;padding:0 12px"/><select id="qcExpExamSort" style="height:40px;margin:0;font-size:12px"><option value="dateDesc">Mới nhất</option><option value="dateAsc">Cũ nhất</option><option value="nameAsc">Tên A → Z</option><option value="nameDesc">Tên Z → A</option><option value="classAsc">Theo lớp</option></select><select id="qcExpExamFilterState" style="height:40px;margin:0;font-size:12px"><option value="all">Tất cả</option><option value="checked">Đang chọn</option><option value="unchecked">Chưa chọn</option></select></div><div style="display:flex;gap:8px;justify-content:space-between;flex-wrap:wrap;margin-bottom:10px"><div style="display:flex;gap:6px;flex-wrap:wrap"><label class="button button-ghost" id="qcExpToggleAllWrap" style="min-height:32px;padding:0 11px;font-size:11.5px;display:inline-flex;align-items:center;gap:7px;margin:0;cursor:pointer;user-select:none"><input type="checkbox" id="qcExpToggleAll" style="width:15px;height:15px;margin:0;accent-color:var(--primary);cursor:pointer"/><span>Chọn tất cả</span></label><button type="button" class="button button-ghost" id="qcExpDelSel" style="min-height:32px;padding:0 11px;font-size:11.5px;border-color:rgba(239,68,68,.45);color:#fca5a5">🗑️ Xóa dự án đã chọn</button></div><span class="count-pill" id="qcExpPickedCount">Đã chọn: 0</span></div><div id="qcExpExamGrid" style="flex:1;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:9px;padding-right:4px"></div><div style="display:flex;justify-content:flex-end;margin-top:14px"><button type="button" class="button button-primary" id="qcExpApplyBtn">Áp dụng & Tải thống kê</button></div></section>';
  document.body.append(ov);
  const gExamSel=ov.querySelector('#qcExpExamGrade'),sInp=ov.querySelector('#qcExpExamSearch'),soSel=ov.querySelector('#qcExpExamSort'),stSel=ov.querySelector('#qcExpExamFilterState'),gHost=ov.querySelector('#qcExpExamGrid'),cPill=ov.querySelector('#qcExpPickedCount');
  const draft=new Set(teacherSelectedExamIds||[]);
  const getList=()=>{
    const kw=String(sInp.value||'').trim().toLocaleLowerCase(),st=stSel.value,so=soSel.value,gr=gExamSel?gExamSel.value:'';
    return all.filter(x=>{if(gr&&getExamGrade(x)!==gr)return false;const chk=idsOf(x).some(id=>draft.has(id));if(st==='checked'&&!chk)return false;if(st==='unchecked'&&chk)return false;return !kw||(String(x.title||'')+' '+clsOf(x).join(' ')).toLocaleLowerCase().includes(kw);}).sort((a,b)=>{
      if(so==='dateAsc')return String(a.createdAt||'').localeCompare(String(b.createdAt||''));
      if(so==='nameAsc')return String(a.title||'').localeCompare(String(b.title||''),'vi');
      if(so==='nameDesc')return String(b.title||'').localeCompare(String(a.title||''),'vi');
      if(so==='classAsc')return clsOf(a).join(',').localeCompare(clsOf(b).join(','),'vi');
      return String(b.createdAt||'').localeCompare(String(a.createdAt||''));
    });
  };
  const toggleBtn=ov.querySelector('#qcExpToggleAll'),delBtn=ov.querySelector('#qcExpDelSel');
  const render=()=>{
    const list=getList(),pickedProj=all.filter(x=>idsOf(x).some(id=>draft.has(id)));
    const visPickedCount=list.filter(x=>idsOf(x).some(id=>draft.has(id))).length;
    if(toggleBtn){
      toggleBtn.checked=list.length>0&&visPickedCount===list.length;
      toggleBtn.indeterminate=false;
    }
    if(delBtn){delBtn.disabled=!pickedProj.length;delBtn.style.opacity=pickedProj.length?'1':'0.45';}
    cPill.textContent='Đã chọn: '+pickedProj.length+' / '+all.length+' đề';
    gHost.replaceChildren();
    if(!list.length){gHost.innerHTML='<p class="field-help" style="grid-column:1/-1;text-align:center;padding:20px">Không tìm thấy đề phù hợp.</p>';return;}
    list.forEach(x=>{
      const ids=idsOf(x),chk=ids.some(id=>draft.has(id));
      const card=document.createElement('label');card.style.cssText='display:flex;align-items:flex-start;gap:10px;padding:12px 14px;border:1px solid '+(chk?'var(--primary)':'var(--line)')+';border-radius:13px;background:'+(chk?'color-mix(in srgb,var(--primary) 10%,var(--paper))':'var(--paper)')+';cursor:pointer';
      const cb=document.createElement('input');cb.type='checkbox';cb.checked=chk;cb.style.cssText='width:18px;height:18px;margin-top:2px;accent-color:var(--primary);flex:none';
      cb.onchange=()=>{ids.forEach(id=>cb.checked?draft.add(id):draft.delete(id));render();};
      const info=document.createElement('div');info.style.cssText='min-width:0;flex:1';
      info.innerHTML='<strong style="display:block;font-size:13px;line-height:1.4;color:var(--ink);overflow-wrap:anywhere">'+escapeHtml(String(x.title||'Đề chưa đặt tên').trim())+'</strong><small style="display:block;margin-top:4px;color:var(--muted);font-size:11px">'+escapeHtml([x.classCode?'Lớp '+x.classCode:'',x.createdAt?'Tạo: '+new Date(x.createdAt).toLocaleDateString('vi-VN'):''].filter(Boolean).join(' · ')||'Chưa gắn lớp')+'</small>';
      card.append(cb,info);gHost.append(card);
    });
  };
  render();[gExamSel,sInp,soSel,stSel].filter(Boolean).forEach(n=>n.addEventListener(n===sInp?'input':'change',render));
  if(toggleBtn)toggleBtn.onchange=()=>{const list=getList(),pick=toggleBtn.checked;list.forEach(x=>idsOf(x).forEach(id=>pick?draft.add(id):draft.delete(id)));render();};
  if(delBtn)delBtn.onclick=async()=>{
    const targets=all.filter(x=>idsOf(x).some(id=>draft.has(id)));
    if(!targets.length)return;
    const ok=await new Promise(resolve=>{
      const cOv=document.createElement('div');cOv.className='modal';cOv.style.zIndex='270000';
      const listHtml=targets.map(x=>'<p>• '+escapeHtml(String(x.title||'Đề chưa đặt tên').trim())+'</p>').join('');
      cOv.innerHTML='<div class="modal-backdrop"></div><section class="settings-card project-delete-card" role="dialog" aria-modal="true" style="max-width:460px"><button type="button" class="modal-close">×</button><h2>Xác nhận xóa dự án</h2><p class="project-delete-intro">Bạn đang chọn '+targets.length+' dự án để xóa:</p><div class="project-delete-confirm-list">'+listHtml+'</div><p class="project-delete-warning">Thao tác này không thể hoàn tác.</p><div class="project-delete-actions"><button type="button" class="button button-ghost" id="qcExpDelBack">Quay lại</button><button type="button" class="button button-primary" id="qcExpDelOk" disabled style="background:#dc2626;border-color:#ef4444;color:#fff;opacity:.45;cursor:not-allowed">Xác nhận xóa (5s)</button></div></section>';
      document.body.append(cOv);
      const okBtn=cOv.querySelector('#qcExpDelOk');let sec=5;
      const tId=setInterval(()=>{sec--;if(sec>0)okBtn.textContent='Xác nhận xóa ('+sec+'s)';else{clearInterval(tId);okBtn.disabled=false;okBtn.style.opacity='1';okBtn.style.cursor='pointer';okBtn.textContent='Xác nhận xóa';okBtn.focus();}},1000);
      const done=v=>{clearInterval(tId);cOv.remove();resolve(v);};
      cOv.querySelector('.modal-close').onclick=()=>done(false);cOv.querySelector('.modal-backdrop').onclick=()=>done(false);
      cOv.querySelector('#qcExpDelBack').onclick=()=>done(false);okBtn.onclick=()=>{if(!okBtn.disabled)done(true);};
    });
    if(!ok)return;
    delBtn.disabled=true;delBtn.textContent='Đang xóa...';
    const entries=targets.map((x,i)=>{const pKey=String(x.projectKey||''),eIds=idsOf(x);const loc=projects.find(p=>(pKey&&String(p.settings?.projectKey||p.id)===pKey)||eIds.includes(String(p.settings?.assignmentId||'')));return{key:'m:'+i,localId:loc?String(loc.id):'',projectKey:pKey,examId:eIds[0]||'',name:x.title,isRemote:!loc};});
    const res=await deleteProjectsByIds(new Set(entries.map(e=>e.key)),entries);
    if(res.deleted){targets.forEach(x=>{idsOf(x).forEach(id=>draft.delete(id));const idx=all.indexOf(x);if(idx>=0)all.splice(idx,1);});teacherSelectedExamIds=[...draft];renderTeacherExamOptions();}
    delBtn.textContent='🗑️ Xóa dự án đã chọn';render();
  };
  const cardEl=ov.querySelector('.settings-card');
  if(cardEl){cardEl.classList.add('qc-orbit-card');cardEl.style.isolation='isolate';qcAttachSmartBorderGlow(cardEl);}
  const applyBtn=ov.querySelector('#qcExpApplyBtn');
  const backBtn=document.createElement('button');
  backBtn.type='button';backBtn.className='button button-ghost';backBtn.textContent='← Trước';backBtn.hidden=true;
  applyBtn.parentElement.insertBefore(backBtn,applyBtn);
  if(applyBtn)applyBtn.textContent='Tiếp →';
  let step=1,classDraft=new Set(selectedMultiValues(el.teacherClassMulti));
  const close=()=>{
    if(ov.classList.contains('is-closing'))return;
    if((document.body.dataset.graphics||'high')==='low'){ov.remove();return;}
    ov.classList.add('is-closing');
    setTimeout(()=>ov.remove(),220);
  };
  ov.querySelector('.modal-close').onclick=close;ov.querySelector('.modal-backdrop').onclick=close;
  const switchStepWithMorph=(renderNewStep)=>{
    if(!cardEl||(document.body.dataset.graphics||'high')!=='high'){renderNewStep();return;}
    const startH=cardEl.getBoundingClientRect().height;
    cardEl.style.height=startH+'px';
    cardEl.classList.add('qc-smooth-resize');
    renderNewStep();
    gHost.classList.remove('qc-step-fade');
    void gHost.offsetWidth;
    gHost.classList.add('qc-step-fade');
    cardEl.style.height='auto';
    const endH=cardEl.getBoundingClientRect().height;
    cardEl.style.height=startH+'px';
    void cardEl.offsetWidth;
    cardEl.style.height=endH+'px';
    clearTimeout(cardEl._resizeTimer);
    cardEl._resizeTimer=setTimeout(()=>{
      cardEl.style.height='';
      cardEl.classList.remove('qc-smooth-resize');
    },440);
  };
  backBtn.onclick=()=>{
    switchStepWithMorph(()=>{
      step=1;backBtn.hidden=true;if(delBtn)delBtn.hidden=false;applyBtn.textContent='Tiếp →';
      ov.querySelector('h2').textContent='Chọn đề & lớp thống kê';
      ov.querySelector('.auth-intro').textContent='Tìm kiếm, lọc và tích chọn nhiều đề trên không gian rộng rãi.';
      render();
    });
  };
  applyBtn.onclick=async()=>{
    if(step===1){
      if(!draft.size)return toast('Hãy chọn ít nhất 1 đề trước.');
      step=2;applyBtn.disabled=true;applyBtn.textContent='Đang tải lớp...';
      try{
        const res=await appsScriptJsonp(teacherApiParams({action:'catalog',examIds:JSON.stringify([...draft])}));
        const clsList=Array.isArray(res?.classes)?res.classes:[];
        switchStepWithMorph(()=>{
          ov.querySelector('h2').textContent='Chọn lớp đã làm đề';
          ov.querySelector('.auth-intro').textContent='Tích chọn các lớp muốn thống kê (bỏ trống = xem tất cả lớp).';
          cPill.textContent='Đã chọn: '+draft.size+' đề · '+clsList.length+' lớp';
          gHost.replaceChildren();
          if(!clsList.length){gHost.innerHTML='<p class="field-help" style="grid-column:1/-1;text-align:center;padding:24px">Chưa có lớp nào nộp bài cho các đề đã chọn. Bấm Áp dụng để xem thống kê chung.</p>';}
          else clsList.forEach(c=>{
            const code=String(c.classCode||'');const chk=classDraft.has(code);
            const item=document.createElement('label');item.style.cssText='display:flex;align-items:center;gap:10px;padding:12px 14px;border:1px solid '+(chk?'var(--primary)':'var(--line)')+';border-radius:13px;background:var(--paper);cursor:pointer';
            const cb=document.createElement('input');cb.type='checkbox';cb.checked=chk;cb.style.cssText='width:18px;height:18px;accent-color:var(--primary)';
            cb.onchange=()=>{if(cb.checked)classDraft.add(code);else classDraft.delete(code);item.style.borderColor=cb.checked?'var(--primary)':'var(--line)';};
            item.append(cb,Object.assign(document.createElement('strong'),{textContent:(c.className||code)+' ('+(c.submissionCount||0)+' lượt)'}));
            gHost.append(item);
          });
          backBtn.hidden=false;applyBtn.textContent='Áp dụng & Tải thống kê';
        });
      }catch(e){step=1;backBtn.hidden=true;applyBtn.textContent='Tiếp →';toast('Không tải được danh sách lớp.');}
      finally{applyBtn.disabled=false;}
      return;
    }
    teacherSelectedExamIds=[...draft];renderTeacherExamOptions();
    if(el.teacherClassMulti){el.teacherClassMulti.querySelectorAll('input[type="checkbox"]').forEach(b=>b.checked=classDraft.has(b.value));}
    teacherClassSelectionInitialized=classDraft.size>0;close();loadTeacherStats();
  };
}
function captureTeacherExamSelection(){
  const node=el.teacherExamMulti;if(!node)return;
  const boxes=Array.from(node.querySelectorAll('input[type="checkbox"]'));
  const idsVisible=new Set();boxes.forEach(input=>{const group=teacherExamCatalog.find(x=>String(x.groupKey||x.examId)===input.value);(group&&Array.isArray(group.examIds)?group.examIds:[group&&group.examId].filter(Boolean)).forEach(id=>idsVisible.add(String(id)));});
  const chosen=new Set(selectedMultiValues(node));teacherSelectedExamIds=(teacherSelectedExamIds||[]).filter(id=>!idsVisible.has(String(id)));
  boxes.forEach(input=>{if(!chosen.has(input.value))return;const group=teacherExamCatalog.find(x=>String(x.groupKey||x.examId)===input.value);(group&&Array.isArray(group.examIds)?group.examIds:[group&&group.examId].filter(Boolean)).forEach(id=>teacherSelectedExamIds.push(String(id)));});
  teacherSelectedExamIds=[...new Set(teacherSelectedExamIds)];
}
function teacherStudentIdentity(row){
  const email=String(row&&(row.studentEmail||row.email_hs)||'').trim().toLocaleLowerCase();
  if(email)return 'email:'+email;
  const name=String(row&&row.studentName||'').normalize('NFC').trim().toLocaleLowerCase().replace(/\s+/g,' ');
  const klass=String(row&&row.classCode||'').normalize('NFC').trim().toLocaleLowerCase();
  return 'name:'+name+'|class:'+klass;
}
function buildTeacherRankingRows(rows){
  const grouped=new Map();
  (Array.isArray(rows)?rows:[]).forEach(row=>{
    const key=teacherStudentIdentity(row);
    const history=Array.isArray(row.attemptHistory)?row.attemptHistory.slice():[];
    if(!history.length&&row.submittedAt){
      history.push({score:Number(row.latestScore??row.score??0),maxScore:Number(row.maxScore)||10,durationSeconds:Number(row.elapsedSeconds)||0,submittedAt:row.submittedAt,examId:row.examId||'',examTitle:row.examTitle||''});
    }
    const count=Math.max(1,Number(row.attemptCount)||history.length||1);
    const average=Number(row.averageScore??row.latestScore??row.score??0)||0;
    const best=Number(row.highestScore??row.latestScore??row.score??0)||0;
    const worst=Number(row.lowestScore??row.latestScore??row.score??0)||0;
    let bestAttempt=null;
    history.forEach(attempt=>{
      if(!bestAttempt||Number(attempt.score||0)>Number(bestAttempt.score||0)||(
        Number(attempt.score||0)===Number(bestAttempt.score||0)&&Number(attempt.durationSeconds||0)<Number(bestAttempt.durationSeconds||0)
      ))bestAttempt=attempt;
    });
    if(!grouped.has(key))grouped.set(key,{
      studentId:String(row.studentId??row.studentKey??''),studentName:row.studentName||'Học sinh',
      classCodes:new Set(),examIds:new Set(),examTitles:new Set(),attemptCount:0,weightedTotal:0,
      highestScore:best,lowestScore:worst,maxScore:Number(row.maxScore)||10,
      fastestTimeSeconds:Number(row.fastestTimeSeconds??row.elapsedSeconds)||0,
      slowestTimeSeconds:Number(row.slowestTimeSeconds??row.elapsedSeconds)||0,
      bestAttemptDurationSeconds:Number(bestAttempt?.durationSeconds??row.elapsedSeconds)||0,
      submittedAt:row.submittedAt||'',attemptHistory:[],historyKeys:new Set()
    });
    const item=grouped.get(key);
    if(row.classCode)item.classCodes.add(String(row.classCode));
    if(row.examId)item.examIds.add(String(row.examId));
    if(row.examTitle)item.examTitles.add(String(row.examTitle));
    item.attemptCount+=count;
    item.weightedTotal+=average*count;
    item.maxScore=Math.max(item.maxScore,Number(row.maxScore)||10);
    const previousBestScore=item.highestScore;
    item.highestScore=Math.max(item.highestScore,best);
    item.lowestScore=Math.min(item.lowestScore,worst);
    const fast=Number(row.fastestTimeSeconds??row.elapsedSeconds)||0;
    const slow=Number(row.slowestTimeSeconds??row.elapsedSeconds)||0;
    if(item.fastestTimeSeconds===0||fast>0&&fast<item.fastestTimeSeconds)item.fastestTimeSeconds=fast;
    item.slowestTimeSeconds=Math.max(item.slowestTimeSeconds,slow);
    const rowBestDuration=Number(bestAttempt?.durationSeconds??row.elapsedSeconds)||0;
    if(best>previousBestScore||(best===previousBestScore&&rowBestDuration>0&&(!item.bestAttemptDurationSeconds||rowBestDuration<item.bestAttemptDurationSeconds)))item.bestAttemptDurationSeconds=rowBestDuration;
    const submitted=String(row.submittedAt||'');
    if(submitted&&(!item.submittedAt||new Date(submitted).getTime()>new Date(item.submittedAt).getTime()))item.submittedAt=submitted;
    history.forEach((attempt,index)=>{
      const attemptKey=String(attempt.attemptId||'')||[
        attempt.submittedAt||'',attempt.examId||row.examId||'',attempt.score??'',attempt.durationSeconds??'',index
      ].join('|');
      if(item.historyKeys.has(attemptKey))return;
      item.historyKeys.add(attemptKey);
      item.attemptHistory.push({...attempt,examId:attempt.examId||row.examId||'',examTitle:attempt.examTitle||row.examTitle||''});
    });
  });
  return Array.from(grouped.values()).map(item=>{
    const classes=Array.from(item.classCodes);
    const exams=Array.from(item.examTitles);
    item.attemptHistory.sort((a,b)=>new Date(a.submittedAt||0)-new Date(b.submittedAt||0));
    return {
      studentId:item.studentId,studentName:item.studentName,
      classCode:classes.join(', ')||'—',examId:item.examIds.size===1?Array.from(item.examIds)[0]:'',
      examTitle:exams.length===1?exams[0]:(exams.length+' đề thi'),
      score:item.highestScore,latestScore:item.highestScore,highestScore:item.highestScore,
      lowestScore:item.lowestScore,averageScore:item.attemptCount?item.weightedTotal/item.attemptCount:0,
      maxScore:item.maxScore,attemptCount:item.attemptCount,
      elapsedSeconds:item.bestAttemptDurationSeconds,fastestTimeSeconds:item.fastestTimeSeconds,
      slowestTimeSeconds:item.slowestTimeSeconds,submittedAt:item.submittedAt,
      attemptHistory:item.attemptHistory
    };
  });
}
function buildTeacherComparisonGroups(rows,mode){
  const source=Array.isArray(rows)?rows:[];
  const buckets=new Map();
  source.forEach(row=>{
    const rawKey=mode==='exam'?(row.examId??row.examTitle??''):(row.classCode??'');
    const key=String(rawKey|| (mode==='exam'?'Chưa xác định đề':'Chưa phân lớp')).trim();
    if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push(row);
  });
  return Array.from(buckets.entries()).map(([key,items])=>{
    // Một học sinh chỉ đóng góp một điểm trong mỗi nhóm; lấy điểm cao nhất
    // của học sinh đó qua các đề/lượt thi đã chọn để tránh đếm lặp.
    const uniqueStudents=new Map();
    items.forEach(item=>{
      const identity=teacherStudentIdentity(item);
      const score=Number(item.highestScore??item.latestScore??item.score??0)||0;
      const current=uniqueStudents.get(identity);
      if(!current||score>current.bestScore){
        uniqueStudents.set(identity,{bestScore:score,submittedAt:item.submittedAt||current?.submittedAt||''});
      }else if(item.submittedAt&&(!current.submittedAt||new Date(item.submittedAt).getTime()>new Date(current.submittedAt).getTime())){
        current.submittedAt=item.submittedAt;
      }
    });
    const students=Array.from(uniqueStudents.values());
    const scores=students.map(item=>item.bestScore);
    const validDates=students.map(item=>{
      const stamp=item.submittedAt?new Date(item.submittedAt).getTime():0;
      return Number.isFinite(stamp)?stamp:0;
    });
    const first=items[0]||{};
    return {
      key,
      name:mode==='exam'?String(first.examTitle||key):String(first.className||first.classCode||key),
      studentCount:students.length,
      average:scores.length?scores.reduce((sum,value)=>sum+value,0)/scores.length:0,
      highest:scores.length?Math.max(...scores):0,
      lowest:scores.length?Math.min(...scores):0,
      lastSubmission:validDates.length?Math.max(...validDates):0
    };
  });
}
function buildTeacherGradeBands(rows){
  const bands=[
    {name:'Yếu',min:0,max:5},
    {name:'Trung bình',min:5,max:6.5},
    {name:'Khá',min:6.5,max:8},
    {name:'Giỏi',min:8,max:9},
    {name:'Xuất sắc',min:9,max:10.1}
  ];
  const scores=(Array.isArray(rows)?rows:[]).map(row=>Number(row.latestScore??row.score??row.averageScore)).filter(Number.isFinite);
  return bands.map(band=>{
    const count=scores.filter(score=>score>=band.min&&score<band.max).length;
    return {...band,count,percent:scores.length?count/scores.length*100:0};
  });
}
function renderTeacherAnalytics(response){
  const rows=Array.isArray(response.rows)?response.rows:[];
  const summary=response.summary||{};
  // Older API responses (including the Supabase bridge) may return empty
  // comparison arrays even though the student result rows are present.
  const suppliedBands=Array.isArray(summary.gradeBands)?summary.gradeBands:[];
  const bands=rows.length?buildTeacherGradeBands(rows):suppliedBands;
  const byClass=buildTeacherComparisonGroups(rows,'class');
  const byExam=buildTeacherComparisonGroups(rows,'exam');
  const rankingRows=buildTeacherRankingRows(rows);
  el.classAverage.textContent=Number(summary.average||0).toFixed(2);
  el.classStudentCount.textContent=String(summary.studentCount||0);
  const bandIds={'Yếu':'classWeakPct','Trung bình':'classAveragePct','Khá':'classGoodPct','Giỏi':'classVeryGoodPct','Xuất sắc':'classExcellentPct'};
  Object.keys(bandIds).forEach(name=>{const b=bands.find(x=>x.name===name);$(bandIds[name]).textContent=(b?Number(b.percent||0):0).toFixed(1)+'%';});
  el.classStatsSummary.hidden=false;
  el.classGradeBars.replaceChildren();
  bands.forEach(b=>{
    const row=document.createElement('div');row.className='sheet-grade-row';
    const label=document.createElement('span');label.textContent=b.name;
    const track=document.createElement('span');track.className='sheet-grade-track';
    const fill=document.createElement('i');fill.className='sheet-grade-fill';fill.style.width=Math.max(0,Math.min(100,Number(b.percent)||0))+'%';track.append(fill);
    const value=document.createElement('strong');value.textContent=(Number(b.percent)||0).toFixed(1)+'%';row.append(label,track,value);el.classGradeBars.append(row);
  });
  el.classGradeBars.hidden=!bands.length;

  const compareBy=el.teacherCompareBy?el.teacherCompareBy.value:'class';
  let groups=(compareBy==='exam'?byExam:byClass).slice();
  const sort=el.teacherSortSelect?el.teacherSortSelect.value:'latest';
  if(sort==='count')groups.sort((a,b)=>Number(b.studentCount)-Number(a.studentCount));
  else if(sort==='avgHigh')groups.sort((a,b)=>Number(b.average)-Number(a.average));
  else if(sort==='scoreHigh')groups.sort((a,b)=>Number(b.highest)-Number(a.highest));
  else if(sort==='scoreLow')groups.sort((a,b)=>Number(a.lowest)-Number(b.lowest));
  else groups.sort((a,b)=>Number(b.lastSubmission)-Number(a.lastSubmission));
  const chartKind=el.teacherChartSelect?el.teacherChartSelect.value:'bar';
  if(el.teacherCompareTitle)el.teacherCompareTitle.textContent=chartKind==='ranking'?'🏆 Bảng xếp hạng học sinh':(compareBy==='exam'?'So sánh giữa các đề':'So sánh giữa các lớp');
  renderTeacherChart(groups,summary,bands,rankingRows);

  const examRows=byExam;
  if(el.teacherExamBreakdownBody){el.teacherExamBreakdownBody.replaceChildren();examRows.forEach(g=>{const tr=document.createElement('tr');[g.name,g.studentCount,Number(g.average||0).toFixed(2),Number(g.highest||0).toFixed(2),Number(g.lowest||0).toFixed(2)].forEach(v=>{const td=document.createElement('td');td.textContent=String(v);tr.append(td);});el.teacherExamBreakdownBody.append(tr);});}
  if(el.teacherExamBreakdownWrap)el.teacherExamBreakdownWrap.hidden=!examRows.length;

  el.classResultsBody.replaceChildren();
  rows.forEach(result=>{
    const tr=document.createElement('tr');
    [result.studentName,result.classCode,result.examTitle||result.examId,Number(result.latestScore??result.score??0).toFixed(2),Number(result.averageScore||0).toFixed(2),String(result.attemptCount||0)+' lần thi',formatDurationSeconds(result.elapsedSeconds),formatSheetDate(result.submittedAt)].forEach(value=>{
      const td=document.createElement('td');td.textContent=String(value==null?'':value);tr.append(td);
    });
    el.classResultsBody.append(tr);
  });
  el.classResultsWrap.hidden=!rows.length;
}
function formatSheetDate(value){if(!value)return '—';const d=new Date(value);return isNaN(d.getTime())?String(value):d.toLocaleString('vi-VN');}
function formatDurationSeconds(value){const n=Math.max(0,Math.floor(Number(value)||0));const minutes=Math.floor(n/60),seconds=n%60;return minutes>0?minutes+' phút '+String(seconds).padStart(2,'0')+' giây':seconds+' giây';}
function showTeacherRankingDetail(item){
  const old=document.getElementById('teacherRankingDetail');if(old)old.remove();
  const overlay=document.createElement('div');overlay.className='teacher-ranking-detail';overlay.id='teacherRankingDetail';
  const card=document.createElement('section');card.className='teacher-ranking-detail-card';
  const head=document.createElement('div');head.className='teacher-ranking-detail-head';
  let escapeHandler=null;
  const closeDetail=()=>{
    overlay.remove();
    if(escapeHandler)document.removeEventListener('keydown',escapeHandler);
  };
  const title=document.createElement('h2');title.textContent='Thống kê học sinh: '+(item.studentName||'Học sinh');title.style.margin='0';
  const close=document.createElement('button');close.type='button';close.className='icon-button';close.textContent='×';close.setAttribute('aria-label','Đóng');
  close.addEventListener('click',closeDetail);head.append(title,close);
  const subtitle=document.createElement('p');subtitle.className='field-help';subtitle.textContent='Lớp '+(item.classCode||'—')+' · '+(item.examTitle||item.examId||'Đề thi');

  const history=(Array.isArray(item.attemptHistory)?item.attemptHistory:[]).slice();
  if(!history.length&&item.submittedAt){
    history.push({score:Number(item.latestScore??item.score??0),maxScore:Number(item.maxScore)||10,durationSeconds:Number(item.elapsedSeconds)||0,submittedAt:item.submittedAt});
  }
  const sortedHistory=history.slice().sort((a,b)=>new Date(a.submittedAt||0)-new Date(b.submittedAt||0));
  const validDates=sortedHistory.map(a=>new Date(a.submittedAt)).filter(d=>!isNaN(d.getTime()));
  const firstDate=validDates.length?validDates[0]:null;
  const lastDate=validDates.length?validDates[validDates.length-1]:null;
  const dateText=d=>d?d.toLocaleDateString('vi-VN'):'Chưa có dữ liệu';
  const durationText=value=>{
    const n=Math.max(0,Math.floor(Number(value)||0)),m=Math.floor(n/60),s=n%60;
    return m>0?m+' phút '+s+' giây':s+' giây';
  };
  const durations=history.map(a=>Math.max(0,Math.floor(Number(a.durationSeconds)||0)));
  const totalDuration=durations.reduce((sum,value)=>sum+value,0);
  const fastest=durations.length?Math.min(...durations):Number(item.fastestTimeSeconds)||0;
  const slowest=durations.length?Math.max(...durations):Number(item.slowestTimeSeconds)||0;
  const latestDuration=Number(item.elapsedSeconds)||0;
  const averageScore=Number(item.averageScore??item.score??0);
  const highestScore=item.highestScore!=null?Number(item.highestScore):averageScore;
  const lowestScore=item.lowestScore!=null?Number(item.lowestScore):averageScore;
  const attemptCount=Number(item.attemptCount)||history.length||1;
  const maxScore=Math.max(1,Number(item.maxScore)||10);

  const actions=document.createElement('div');actions.className='teacher-ranking-detail-actions';
  const moreBtn=document.createElement('button');moreBtn.type='button';moreBtn.className='bank-collapse-btn';moreBtn.textContent='Thống kê kĩ hơn';
  const captureBtn=document.createElement('button');captureBtn.type='button';captureBtn.className='bank-collapse-btn';captureBtn.textContent='Chụp ảnh';
  actions.append(moreBtn,captureBtn);

  const content=document.createElement('div');content.className='teacher-ranking-detail-content';
  const grid=document.createElement('div');grid.className='teacher-ranking-detail-grid';
  const statDefinitions=[
    {key:'attempts',value:attemptCount+' lần thi',label:'Số lần thi',detail:'Đã ghi nhận '+attemptCount+' lượt thi trong các đề đang được chọn.'},
    {key:'firstDate',value:dateText(firstDate),label:'Ngày thi đầu',detail:firstDate?'Lượt thi đầu tiên được ghi nhận vào '+firstDate.toLocaleString('vi-VN')+'.':'Chưa có ngày thi đầu trong dữ liệu lịch sử.'},
    {key:'lastDate',value:dateText(lastDate),label:'Ngày thi cuối',detail:lastDate?'Lượt thi gần nhất được ghi nhận vào '+lastDate.toLocaleString('vi-VN')+'.':'Chưa có ngày thi cuối trong dữ liệu lịch sử.'},
    {key:'fastest',value:durationText(fastest),label:'Thời gian thi thấp nhất',detail:'Lượt làm nhanh nhất có thời lượng '+durationText(fastest)+'.'},
    {key:'slowest',value:durationText(slowest),label:'Thời gian thi cao nhất',detail:'Lượt làm lâu nhất có thời lượng '+durationText(slowest)+'.'},
    {key:'totalTime',value:durationText(totalDuration),label:'Tổng thời gian thi',detail:'Tổng thời lượng của '+history.length+' lượt thi có dữ liệu thời gian là '+durationText(totalDuration)+'.'},
    {key:'highest',value:highestScore.toFixed(2)+'/10',label:'Điểm cao nhất',detail:'Điểm cao nhất trong các lượt thi là '+highestScore.toFixed(2)+'/10.'},
    {key:'lowest',value:lowestScore.toFixed(2)+'/10',label:'Điểm thấp nhất',detail:'Điểm thấp nhất trong các lượt thi là '+lowestScore.toFixed(2)+'/10.'},
    {key:'average',value:averageScore.toFixed(2)+'/10',label:'Điểm trung bình',detail:'Điểm trung bình của học sinh là '+averageScore.toFixed(2)+'/10.'}
  ];
  const statButtons=[];
  statDefinitions.forEach(def=>{
    const button=document.createElement('button');button.type='button';button.className='teacher-ranking-detail-stat';button.dataset.statKey=def.key;button.setAttribute('aria-expanded','false');
    const strong=document.createElement('strong');strong.textContent=def.value;
    const span=document.createElement('span');span.textContent=def.label;
    const expanded=document.createElement('small');expanded.className='teacher-stat-expanded';expanded.textContent=def.detail;
    button.append(strong,span,expanded);grid.append(button);statButtons.push(button);
  });
  const setExpandedStat=selected=>{
    const active=selected&&selected.classList.contains('is-expanded')?null:selected;
    statButtons.forEach(button=>{
      const isActive=button===active;
      button.classList.toggle('is-expanded',isActive);
      button.classList.toggle('is-shrunk',!!active&&button!==active);
      button.setAttribute('aria-expanded',String(isActive));
    });
  };
  statButtons.forEach(button=>button.addEventListener('click',()=>setExpandedStat(button)));

  const detail=document.createElement('section');detail.className='teacher-ranking-extra';detail.hidden=true;
  const chartTools=document.createElement('div');chartTools.className='teacher-chart-tools';
  const chartLabel=document.createElement('label');chartLabel.textContent='Kiểu thống kê';
  const chartSelect=document.createElement('select');chartSelect.id='teacherStudentChartType';
  [['table','Thống kê bảng'],['column','Biểu đồ cột (X–Y)'],['line','Biểu đồ đường'],['pie','Biểu đồ tròn']].forEach(([value,label])=>{const option=document.createElement('option');option.value=value;option.textContent=label;chartSelect.append(option);});
  chartLabel.append(chartSelect);chartTools.append(chartLabel);
  const chartCard=document.createElement('div');chartCard.className='teacher-ranking-extra-card teacher-student-chart-card';
  const chartHeading=document.createElement('h3');chartHeading.textContent='Kết quả qua từng lượt thi';
  const chartHost=document.createElement('div');chartHost.className='teacher-student-chart-host';
  chartCard.append(chartHeading,chartHost);
  const historyCard=document.createElement('div');historyCard.className='teacher-ranking-extra-card teacher-history-card';
  const historyHeading=document.createElement('h3');historyHeading.textContent='Lịch sử từng lần thi';
  historyCard.append(historyHeading);
  if(history.length){
    const wrap=document.createElement('div');wrap.className='teacher-history-table-wrap';
    const table=document.createElement('table');table.className='teacher-history-table';
    const thead=document.createElement('thead'),headRow=document.createElement('tr');
    const historyHasExam=new Set(history.map(a=>String(a.examId||a.examTitle||'')).filter(Boolean)).size>1;
    (historyHasExam?['Lần','Đề thi','Ngày thi','Điểm','Thời lượng']:['Lần','Ngày thi','Điểm','Thời lượng']).forEach(label=>{const th=document.createElement('th');th.textContent=label;headRow.append(th);});
    thead.append(headRow);table.append(thead);
    const tbody=document.createElement('tbody');
    sortedHistory.slice().reverse().forEach((attempt,index)=>{
      const tr=document.createElement('tr');
      const attemptDate=attempt.submittedAt?new Date(attempt.submittedAt):null;
      const values=[
        String(history.length-index),
        ...(historyHasExam?[String(attempt.examTitle||attempt.examId||'—')]:[]),
        attemptDate&&!isNaN(attemptDate.getTime())?attemptDate.toLocaleString('vi-VN'):'—',
        Number(attempt.score||0).toFixed(2)+'/'+(Number(attempt.maxScore)||maxScore),
        durationText(attempt.durationSeconds)
      ];
      values.forEach(value=>{const td=document.createElement('td');td.textContent=value;tr.append(td);});
      tbody.append(tr);
    });
    table.append(tbody);wrap.append(table);historyCard.append(wrap);
  }else{
    const note=document.createElement('p');note.className='field-help';note.textContent='API hiện chỉ trả về số liệu tổng hợp, chưa cung cấp danh sách từng lượt thi.';historyCard.append(note);
  }
  detail.append(chartTools,chartCard,historyCard);

  const bottomControls=document.createElement('div');bottomControls.className='teacher-ranking-detail-bottom';
  const closeBottomBtn=document.createElement('button');closeBottomBtn.type='button';closeBottomBtn.className='bank-collapse-btn';closeBottomBtn.textContent='Đóng bảng';
  closeBottomBtn.addEventListener('click',closeDetail);
  bottomControls.append(closeBottomBtn);

  content.append(grid,detail);
  card.append(head,subtitle,actions,content,bottomControls);overlay.append(card);

  const renderStudentChart=()=>{
    chartHost.replaceChildren();
    const mode=chartSelect.value;
    const points=sortedHistory.map((a,index)=>({
      label:'Lần '+(index+1),
      score:Number(a.score)||0,
      max:Math.max(1,Number(a.maxScore)||maxScore),
      date:a.submittedAt||'',
      duration:Math.max(0,Number(a.durationSeconds)||0)
    }));
    if(!points.length){
      const note=document.createElement('p');note.className='field-help';note.textContent='Chưa có dữ liệu từng lượt thi để vẽ biểu đồ.';chartHost.append(note);return;
    }
    if(mode==='table'){
      const wrap=document.createElement('div');wrap.className='teacher-history-table-wrap';
      const table=document.createElement('table');table.className='teacher-history-table';
      const thead=document.createElement('thead'),trh=document.createElement('tr');
      ['Trục X · Lượt thi','Ngày thi','Trục Y · Điểm','Thời lượng'].forEach(label=>{const th=document.createElement('th');th.textContent=label;trh.append(th);});
      thead.append(trh);table.append(thead);const tbody=document.createElement('tbody');
      points.slice().reverse().forEach(p=>{
        const tr=document.createElement('tr');
        const date=p.date?new Date(p.date):null;
        [p.label,date&&!isNaN(date.getTime())?date.toLocaleString('vi-VN'):'—',p.score.toFixed(2)+'/'+p.max,durationText(p.duration)].forEach(value=>{const td=document.createElement('td');td.textContent=value;tr.append(td);});
        tbody.append(tr);
      });
      table.append(tbody);wrap.append(table);chartHost.append(wrap);return;
    }
    if(mode==='pie'){
      const bands=[
        {name:'Dưới 5',min:0,max:5,count:0,color:'#ef4444'},
        {name:'5 đến dưới 6,5',min:5,max:6.5,count:0,color:'#f59e0b'},
        {name:'6,5 đến dưới 8',min:6.5,max:8,count:0,color:'#eab308'},
        {name:'8 đến dưới 9',min:8,max:9,count:0,color:'#22c55e'},
        {name:'Từ 9 trở lên',min:9,max:Infinity,count:0,color:'#3b82f6'}
      ];
      points.forEach(p=>{const score10=p.score/p.max*10;const band=bands.find(b=>score10>=b.min&&score10<b.max);if(band)band.count++;});
      const total=bands.reduce((sum,b)=>sum+b.count,0);let offset=0;const stops=[];
      bands.forEach(b=>{if(!b.count)return;const start=offset/total*100;offset+=b.count;stops.push(b.color+' '+start+'% '+(offset/total*100)+'%');});
      const row=document.createElement('div');row.className='teacher-student-pie-layout';
      const pie=document.createElement('div');pie.className='teacher-student-pie';pie.style.background=stops.length?'conic-gradient('+stops.join(',')+')':'var(--line)';
      const legend=document.createElement('div');legend.className='teacher-student-pie-legend';
      bands.filter(b=>b.count).forEach(b=>{const line=document.createElement('div');line.className='teacher-student-pie-legend-row';const sw=document.createElement('i');sw.style.background=b.color;const label=document.createElement('span');label.textContent=b.name;const count=document.createElement('strong');count.textContent=b.count+' lượt ('+(b.count/total*100).toFixed(1)+'%)';line.append(sw,label,count);legend.append(line);});
      row.append(pie,legend);chartHost.append(row);return;
    }
    // SVG plot: X = attempt number, Y = score.
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox','0 0 760 340');svg.setAttribute('class','teacher-student-xy-chart');svg.setAttribute('role','img');svg.setAttribute('aria-label',mode==='column'?'Biểu đồ cột điểm theo lượt thi':'Biểu đồ đường điểm theo lượt thi');
    const left=58,right=730,top=24,bottom=278,span=Math.max(1,points.length);
    const yMax=Math.max(10,...points.map(p=>p.max));
    const ticks=[0,.25,.5,.75,1];
    ticks.forEach(tick=>{
      const y=bottom-(bottom-top)*tick,line=document.createElementNS(ns,'line');
      line.setAttribute('x1',left);line.setAttribute('x2',right);line.setAttribute('y1',y);line.setAttribute('y2',y);line.setAttribute('stroke','var(--line)');line.setAttribute('stroke-dasharray','4 4');svg.append(line);
      const label=document.createElementNS(ns,'text');label.setAttribute('x',8);label.setAttribute('y',y+4);label.setAttribute('class','teacher-line-label');label.textContent=(yMax*tick).toFixed(tick===0?0:1);svg.append(label);
    });
    const xFor=i=>left+(right-left)*(points.length===1?.5:i/(points.length-1));
    const yFor=p=>bottom-Math.max(0,Math.min(yMax,p.score/p.max*yMax))/yMax*(bottom-top);
    if(mode==='column'){
      const slot=(right-left)/Math.max(1,points.length),barWidth=Math.max(8,Math.min(46,slot*.58));
      points.forEach((p,i)=>{
        const x=xFor(i)-barWidth/2,y=yFor(p),rect=document.createElementNS(ns,'rect');
        rect.setAttribute('x',x);rect.setAttribute('y',y);rect.setAttribute('width',barWidth);rect.setAttribute('height',bottom-y);rect.setAttribute('rx','5');rect.setAttribute('fill','var(--primary)');svg.append(rect);
        const val=document.createElementNS(ns,'text');val.setAttribute('x',x+barWidth/2);val.setAttribute('y',y-8);val.setAttribute('text-anchor','middle');val.setAttribute('class','teacher-line-label');val.textContent=p.score.toFixed(1);svg.append(val);
        const xLabel=document.createElementNS(ns,'text');xLabel.setAttribute('x',x+barWidth/2);xLabel.setAttribute('y',bottom+22);xLabel.setAttribute('text-anchor','middle');xLabel.setAttribute('class','teacher-line-label');xLabel.textContent=String(i+1);svg.append(xLabel);
      });
    }else{
      const poly=document.createElementNS(ns,'polyline');poly.setAttribute('points',points.map((p,i)=>xFor(i)+','+yFor(p)).join(' '));poly.setAttribute('fill','none');poly.setAttribute('stroke','var(--primary)');poly.setAttribute('stroke-width','4');poly.setAttribute('stroke-linecap','round');poly.setAttribute('stroke-linejoin','round');svg.append(poly);
      points.forEach((p,i)=>{
        const circle=document.createElementNS(ns,'circle');circle.setAttribute('cx',xFor(i));circle.setAttribute('cy',yFor(p));circle.setAttribute('r','6');circle.setAttribute('fill','var(--accent)');svg.append(circle);
        const val=document.createElementNS(ns,'text');val.setAttribute('x',xFor(i));val.setAttribute('y',yFor(p)-12);val.setAttribute('text-anchor','middle');val.setAttribute('class','teacher-line-label');val.textContent=p.score.toFixed(1);svg.append(val);
        const xLabel=document.createElementNS(ns,'text');xLabel.setAttribute('x',xFor(i));xLabel.setAttribute('y',bottom+22);xLabel.setAttribute('text-anchor','middle');xLabel.setAttribute('class','teacher-line-label');xLabel.textContent=String(i+1);svg.append(xLabel);
      });
    }
    const xAxis=document.createElementNS(ns,'text');xAxis.setAttribute('x',(left+right)/2);xAxis.setAttribute('y','326');xAxis.setAttribute('text-anchor','middle');xAxis.setAttribute('class','teacher-line-label');xAxis.textContent='X · Lượt thi';svg.append(xAxis);
    const yAxis=document.createElementNS(ns,'text');yAxis.setAttribute('x','15');yAxis.setAttribute('y','15');yAxis.setAttribute('class','teacher-line-label');yAxis.textContent='Y · Điểm';svg.append(yAxis);
    chartHost.append(svg);
  };
  chartSelect.addEventListener('change',renderStudentChart);
  moreBtn.addEventListener('click',()=>{
    detail.hidden=!detail.hidden;
    moreBtn.textContent=detail.hidden?'Thống kê kĩ hơn':'Thu gọn chi tiết';
    if(!detail.hidden){renderStudentChart();detail.scrollIntoView({behavior:'smooth',block:'nearest'});}
  });

  captureBtn.addEventListener('click',async()=>{
    const originalMax=card.style.maxHeight,originalOverflow=card.style.overflow,originalHeight=card.style.height;
    const wasContentHidden=content.hidden,wasDetailHidden=detail.hidden;
    try{
      if(typeof window.html2canvas!=='function'){
        await new Promise((resolve,reject)=>{
          const script=document.createElement('script');script.src='https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';script.onload=resolve;script.onerror=()=>reject(new Error('Không tải được thư viện chụp ảnh.'));document.head.append(script);
        });
      }
      content.hidden=false;detail.hidden=false;renderStudentChart();
      card.style.maxHeight='none';card.style.height='auto';card.style.overflow='visible';
      const canvas=await window.html2canvas(card,{backgroundColor:getComputedStyle(document.body).getPropertyValue('--surface')||'#151a27',scale:2,useCORS:true,windowWidth:Math.max(card.scrollWidth,window.innerWidth),windowHeight:Math.max(card.scrollHeight,window.innerHeight)});
      const link=document.createElement('a');const safeName=String(item.studentName||'hoc-sinh').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_-]+/g,'-').replace(/^-|-$/g,'')||'hoc-sinh';
      link.download='Quiz-Craft-thong-ke-'+safeName+'.png';link.href=canvas.toDataURL('image/png');link.click();toast('Đã chụp bảng thống kê học sinh.');
    }catch(error){toast(error.message||'Không thể chụp ảnh thống kê.');}
    finally{content.hidden=wasContentHidden;detail.hidden=wasDetailHidden;card.style.maxHeight=originalMax;card.style.overflow=originalOverflow;card.style.height=originalHeight;}
  });
  overlay.addEventListener('click',e=>{if(e.target===overlay)closeDetail();});
  escapeHandler=e=>{if(e.key==='Escape')closeDetail();};
  document.addEventListener('keydown',escapeHandler);
  document.body.append(overlay);
}

function renderTeacherChart(groups,summary,bands,rows){
  const wrap=el.teacherCompareWrap,host=el.teacherCompareChart,kind=el.teacherChartSelect?el.teacherChartSelect.value:'bar';
  if(!wrap||!host)return;host.replaceChildren();wrap.hidden=false;
  if(kind==='ranking'){
    const ranked=(Array.isArray(rows)?rows:[]).slice().sort((a,b)=>Number(b.highestScore??b.latestScore??b.score??0)-Number(a.highestScore??a.latestScore??a.score??0)||Number(a.elapsedSeconds||0)-Number(b.elapsedSeconds||0)||Number(b.averageScore||0)-Number(a.averageScore||0)||String(a.studentName||'').localeCompare(String(b.studentName||''),'vi'));
    if(!ranked.length){host.textContent='Chưa có học sinh nộp bài để xếp hạng.';return;}
    const avatar=(name)=>{const v=String(name||'HS').trim(),parts=v.split(/\s+/).filter(Boolean),initial=(parts.length>1?parts[0][0]+parts[parts.length-1][0]:v.slice(0,2)).toLocaleUpperCase(),hash=Array.from(v).reduce((h,c)=>(h*31+c.charCodeAt(0))|0,0),colors=['#245c77','#5b4b8a','#28735c','#8a583e','#8a4265','#52617d'],bg=colors[Math.abs(hash)%colors.length],svg='<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect width="96" height="96" rx="48" fill="'+bg+'"/><text x="48" y="58" text-anchor="middle" font-family="Arial" font-size="31" font-weight="700" fill="#fff">'+initial.replace(/[&<>"']/g,'')+'</text></svg>';return 'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svg);};
    const formatTime=(v)=>{const n=Math.max(0,Math.floor(Number(v)||0));return Math.floor(n/60)+' phút '+String(n%60).padStart(2,'0')+' giây';};
    const makeCard=(item,rank)=>{const card=document.createElement('article');card.className='qc-ranking-podium-card rank-'+rank;card.tabIndex=0;card.setAttribute('role','button');card.setAttribute('aria-label','Xem thống kê '+(item.studentName||'học sinh'));card.addEventListener('click',()=>showTeacherRankingDetail(item));card.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();showTeacherRankingDetail(item);}});const medal=document.createElement('span');medal.className='qc-ranking-medal';medal.textContent=['🥇','🥈','🥉'][rank-1];const img=document.createElement('img');img.className='qc-ranking-avatar';img.alt='Avatar '+(item.studentName||'học sinh');img.src=avatar(item.studentName);const name=document.createElement('strong');name.className='qc-ranking-name';name.textContent=item.studentName||'Học sinh';const klass=document.createElement('span');klass.className='qc-ranking-meta';klass.textContent='Lớp '+(item.classCode||'—');const score=document.createElement('b');score.className='qc-ranking-score';score.textContent=Number(item.highestScore??item.latestScore??item.score??0).toFixed(2)+'/10';const info=document.createElement('small');info.textContent=(Number(item.attemptCount||0)>1?Number(item.attemptCount)+' lần thi · ':'TB '+Number(item.averageScore||0).toFixed(2)+' · ')+(Number(item.attemptCount||0)>1?'TB '+Number(item.averageScore||0).toFixed(2):formatTime(item.elapsedSeconds));card.append(medal,img,name,klass,score,info);return card;};
    const podium=document.createElement('div');podium.className='qc-ranking-podium';[ranked[1],ranked[0],ranked[2]].forEach((item)=>{if(item)podium.append(makeCard(item,ranked.indexOf(item)+1));});host.append(podium);
    if(ranked.length>3){const rest=document.createElement('div');rest.className='qc-ranking-rest';ranked.slice(3).forEach((item,index)=>{const row=document.createElement('div');row.className='qc-ranking-row';row.tabIndex=0;row.setAttribute('role','button');row.setAttribute('aria-label','Xem thống kê '+(item.studentName||'học sinh'));row.addEventListener('click',()=>showTeacherRankingDetail(item));row.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();showTeacherRankingDetail(item);}});const rank=document.createElement('strong');rank.textContent='#'+(index+4);const img=document.createElement('img');img.className='qc-ranking-avatar small';img.alt='Avatar '+(item.studentName||'học sinh');img.src=avatar(item.studentName);const name=document.createElement('strong');name.className='qc-ranking-name';name.textContent=item.studentName||'Học sinh';const klass=document.createElement('span');klass.textContent='Lớp '+(item.classCode||'—');const score=document.createElement('b');score.className='qc-ranking-score';score.textContent=Number(item.highestScore??item.latestScore??item.score??0).toFixed(2)+'/10';const time=document.createElement('small');time.textContent=(Number(item.attemptCount||0)>1?Number(item.attemptCount)+' lần thi · ':'')+'TB '+Number(item.averageScore||0).toFixed(2);row.append(rank,img,name,klass,score,time);rest.append(row);});host.append(rest);}return;
  }
  if(kind==='pie'){
    const total=(bands||[]).reduce((a,b)=>a+(Number(b.count)||0),0);
    const colors=['#ef4444','#f59e0b','#facc15','#22c55e','#3b82f6'];let offset=0,stops=[];
    (bands||[]).forEach((b,i)=>{const pct=total?(Number(b.count)||0)/total*100:0;stops.push(colors[i%colors.length]+' '+offset+'% '+(offset+pct)+'%');offset+=pct;});
    const pie=document.createElement('div');pie.className='teacher-pie';pie.style.background=stops.length?'conic-gradient('+stops.join(',')+')':'var(--line)';host.append(pie);
    const legend=document.createElement('div');legend.className='teacher-pie-legend';
    (bands||[]).forEach((b,i)=>{const row=document.createElement('div');row.className='teacher-pie-legend-row';const sw=document.createElement('i');sw.className='teacher-pie-swatch';sw.style.background=colors[i%colors.length];const name=document.createElement('span');name.textContent=b.name;const value=document.createElement('strong');value.textContent=(Number(b.percent)||0).toFixed(1)+'% ('+(Number(b.count)||0)+')';row.append(sw,name,value);legend.append(row);});host.append(legend);return;
  }
  if(kind==='line'){
    if(!groups.length){host.textContent='Chưa có dữ liệu để vẽ biểu đồ.';return;}
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 720 250');svg.setAttribute('class','teacher-line-svg');
    const left=42,right=690,top=22,bottom=190,span=Math.max(1,groups.length-1);
    [0,2.5,5,7.5,10].forEach(v=>{const y=bottom-v/10*(bottom-top),line=document.createElementNS(ns,'line');line.setAttribute('x1',left);line.setAttribute('x2',right);line.setAttribute('y1',y);line.setAttribute('y2',y);line.setAttribute('stroke','var(--line)');line.setAttribute('stroke-dasharray','3 4');svg.append(line);const t=document.createElementNS(ns,'text');t.setAttribute('x',4);t.setAttribute('y',y+4);t.setAttribute('class','teacher-line-label');t.textContent=String(v);svg.append(t);});
    const points=groups.map((g,i)=>{const x=left+(right-left)*(groups.length===1?.5:i/span),y=bottom-Math.max(0,Math.min(10,Number(g.average)||0))/10*(bottom-top);return {x,y,g};});
    const poly=document.createElementNS(ns,'polyline');poly.setAttribute('points',points.map(p=>p.x+','+p.y).join(' '));poly.setAttribute('fill','none');poly.setAttribute('stroke','var(--primary)');poly.setAttribute('stroke-width','4');poly.setAttribute('stroke-linecap','round');poly.setAttribute('stroke-linejoin','round');svg.append(poly);
    points.forEach((p,i)=>{const c=document.createElementNS(ns,'circle');c.setAttribute('cx',p.x);c.setAttribute('cy',p.y);c.setAttribute('r','6');c.setAttribute('fill','var(--accent)');svg.append(c);const t=document.createElementNS(ns,'text');t.setAttribute('x',p.x);t.setAttribute('y',Math.min(232,bottom+22));t.setAttribute('text-anchor','middle');t.setAttribute('class','teacher-line-label');t.textContent=String(p.g.name).slice(0,16);svg.append(t);const v=document.createElementNS(ns,'text');v.setAttribute('x',p.x);v.setAttribute('y',p.y-11);v.setAttribute('text-anchor','middle');v.setAttribute('class','teacher-line-label');v.textContent=Number(p.g.average||0).toFixed(2);svg.append(v);});host.append(svg);return;
  }
  if(kind==='table'){
    const table=document.createElement('table');table.className='sheet-results-table';const thead=document.createElement('thead'),hr=document.createElement('tr');['Nhóm','Số học sinh','Điểm TB','Cao nhất','Thấp nhất'].forEach(x=>{const th=document.createElement('th');th.textContent=x;hr.append(th);});thead.append(hr);const tbody=document.createElement('tbody');
    groups.forEach(g=>{const tr=document.createElement('tr');[g.name,g.studentCount,Number(g.average||0).toFixed(2),Number(g.highest||0).toFixed(2),Number(g.lowest||0).toFixed(2)].forEach(x=>{const td=document.createElement('td');td.textContent=String(x);tr.append(td);});tbody.append(tr);});table.append(thead,tbody);host.append(table);return;
  }
  if(!groups.length){host.textContent='Chưa có dữ liệu để so sánh.';return;}
  groups.forEach(g=>{
    const row=document.createElement('div');row.className='teacher-compare-row';
    const label=document.createElement('span');label.className='teacher-compare-label';label.textContent=g.name;
    const track=document.createElement('span');track.className='teacher-compare-track';
    const fill=document.createElement('i');fill.className='teacher-compare-fill';fill.style.width=Math.max(0,Math.min(100,(Number(g.average)||0)*10))+'%';track.append(fill);
    const value=document.createElement('strong');value.className='teacher-compare-value';value.textContent=Number(g.average||0).toFixed(2)+' / 10';row.append(label,track,value);
    const note=document.createElement('small');note.style.gridColumn='2 / 4';note.style.color='var(--muted)';note.textContent=(Number(g.studentCount)||0)+' học sinh · cao nhất '+Number(g.highest||0).toFixed(2)+' · thấp nhất '+Number(g.lowest||0).toFixed(2);row.append(note);host.append(row);
  });
}
function setTeacherStatsLoading(message){
  const status=el.classStatsStatus;
  if(!status)return;
  status.replaceChildren();
  status.setAttribute('role','status');
  status.setAttribute('aria-live','polite');
  const wrap=document.createElement('span');wrap.className='qc-loading-status';
  const spinner=document.createElement('span');spinner.className='qc-spinner';
  spinner.setAttribute('aria-hidden','true');
  const label=document.createElement('span');label.textContent=message||'Vui lòng chờ, đang tải dữ liệu...';
  wrap.append(spinner,label);status.append(wrap);
}
async function loadTeacherStats(){
  const session=currentTeacherSession();
  if(!session){toast('Hãy đăng nhập bằng tài khoản giáo viên để xem thống kê.');return;}
  setTeacherStatsLoading('Vui lòng chờ, đang tải danh sách đề và kết quả...');el.loadExamStatsBtn.disabled=true;
  try{
    const oldClasses=selectedMultiValues(el.teacherClassMulti);
    if(teacherCatalogOwner!==session.teacherId){teacherCatalogOwner=session.teacherId;teacherExamCatalog=[];teacherSelectedExamIds=null;teacherClassSelectionInitialized=false;}
    const catalog=await appsScriptJsonp(teacherApiParams({action:'catalog'}));
    if(!catalog||!catalog.ok)throw new Error(catalog&&catalog.error||'Không tải được danh sách đề.');
    teacherExamCatalog=Array.isArray(catalog.exams)?catalog.exams:[];
    const validExamIds=new Set(teacherExamCatalog.flatMap(x=>Array.isArray(x.examIds)&&x.examIds.length?x.examIds:[x.examId]).filter(Boolean).map(String));
    if(teacherSelectedExamIds===null)teacherSelectedExamIds=[];
    else teacherSelectedExamIds=teacherSelectedExamIds.filter(id=>validExamIds.has(id));
    renderTeacherExamOptions();
    const examIds=teacherSelectedExamIds.slice();
    const toggleDependentControls=(hasPicked)=>{
      const ctrlPanel=document.querySelector('.sheet-analytics-controls-panel');
      if(!ctrlPanel)return;
      [el.teacherClassMulti,el.teacherCompareBy,el.teacherSortSelect,el.teacherChartSelect].forEach(node=>{
        const wrap=node?.closest('.multi-field,label,.sheet-config-grid');
        if(wrap)wrap.hidden=!hasPicked;
      });
      if(el.loadExamStatsBtn)el.loadExamStatsBtn.hidden=!hasPicked;
    };
    if(!examIds.length){
      teacherClassSelectionInitialized=false;
      toggleDependentControls(false);
      if(el.teacherClassMulti)el.teacherClassMulti.replaceChildren();
      if(el.teacherExamClassFilter){el.teacherExamClassFilter.replaceChildren();const allOpt=document.createElement('option');allOpt.value='';allOpt.textContent='Tất cả lớp';el.teacherExamClassFilter.append(allOpt);}
      el.classStatsSummary.hidden=true;el.classGradeBars.hidden=true;el.classResultsWrap.hidden=true;
      if(el.teacherCompareWrap)el.teacherCompareWrap.hidden=true;
      if(el.teacherExamBreakdownWrap)el.teacherExamBreakdownWrap.hidden=true;
      el.classStatsStatus.innerHTML='<div class="qc-stats-empty-card"><span>📊</span><strong>Chưa có đề nào được chọn</strong><small>Hãy tích chọn ít nhất 1 đề ở cột bên trái để hệ thống tự động tải lớp và phân tích điểm.</small></div>';
      return;
    }
    toggleDependentControls(true);
    const selectedCatalog=await appsScriptJsonp(teacherApiParams({action:'catalog',examIds:JSON.stringify(examIds)}));
    if(!selectedCatalog||!selectedCatalog.ok)throw new Error(selectedCatalog&&selectedCatalog.error||'Không tải được danh sách lớp của các đề đã chọn.');
    const classes=Array.isArray(selectedCatalog.classes)?selectedCatalog.classes:[];
    const classOptions=classes.map(x=>({classCode:x.classCode,className:x.className||x.classCode,submissionCount:x.submissionCount||0}));
    if(el.teacherExamClassFilter){
      const oldFilter=el.teacherExamClassFilter.value;el.teacherExamClassFilter.replaceChildren();
      const allOpt=document.createElement('option');allOpt.value='';allOpt.textContent='Tất cả lớp';el.teacherExamClassFilter.append(allOpt);
      classOptions.forEach(x=>{const o=document.createElement('option');o.value=x.classCode;o.textContent=x.className+' · '+x.classCode;el.teacherExamClassFilter.append(o);});
      el.teacherExamClassFilter.value=[...el.teacherExamClassFilter.options].some(o=>o.value===oldFilter)?oldFilter:'';
      renderTeacherExamOptions();
    }
    fillMultiSelect(el.teacherClassMulti,classOptions,'classCode',x=>x.className+' ('+x.submissionCount+' lượt)',teacherClassSelectionInitialized?oldClasses:null);teacherClassSelectionInitialized=true;
    const classCodes=selectedMultiValues(el.teacherClassMulti);
    setTeacherStatsLoading('Vui lòng chờ, đang tổng hợp thống kê...');
    const response=await appsScriptJsonp(teacherApiParams({action:'stats',examIds:JSON.stringify(examIds),classCodes:JSON.stringify(classCodes),sortBy:el.teacherSortSelect.value}));
    if(!response||!response.ok)throw new Error(response&&response.error||'Không đọc được thống kê.');
    teacherExamRows=Array.isArray(response.rows)?response.rows:[];
    renderTeacherAnalytics(response);
    el.classStatsStatus.textContent='Đã tải '+(catalog.examCount==null?teacherExamCatalog.length:catalog.examCount)+' đề thuộc giáo viên '+session.teacherId+'.';
  }catch(error){el.classStatsSummary.hidden=true;el.classGradeBars.hidden=true;el.classResultsWrap.hidden=true;if(el.teacherCompareWrap)el.teacherCompareWrap.hidden=true;el.classStatsStatus.textContent=error.message||'Không thể tải dữ liệu.';toast('Lỗi thống kê: '+(error.message||'không thể kết nối.'));}
  finally{el.loadExamStatsBtn.disabled=false;}
}
