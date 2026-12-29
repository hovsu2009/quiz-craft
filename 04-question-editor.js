/* ============================================================
   Quiz Craft — Trình soạn câu hỏi, ảnh/phương tiện, ngân hàng câu hỏi
   Phần 04 / 12. Nạp theo đúng thứ tự trong README.md.
   ============================================================ */

/* ---- Multiple choice option editor ---- */
function optionSlots(){
  return [...el.optionFields.querySelectorAll('.option-row')].map(row=>({
    text:row.querySelector('.option-copy')?.value.trim()||'',
    media:{type:row.querySelector('.option-media-file')?.dataset.mediaUrl?'image':'none',url:row.querySelector('.option-media-file')?.dataset.mediaUrl||''},
    explanation:row.querySelector('.option-explanation')?.value.trim()||''}));
}
function syncCorrect(preferred){
  const old=preferred??el.correctAnswer.value;el.correctAnswer.replaceChildren();
  optionSlots().forEach((slot,i)=>{if(!hasChoice(slot.text,slot.media))return;
    const o=document.createElement('option');o.value=String(i);o.textContent=t('form.optionChoice',{letter:LETTERS[i]});el.correctAnswer.append(o);});
  if([...el.correctAnswer.options].some(x=>x.value===String(old)))el.correctAnswer.value=String(old);
  else if(el.correctAnswer.options.length)el.correctAnswer.value=el.correctAnswer.options[0].value;
}
function renderOptions(values=[],medias=[],exps=[]){
  el.optionFields.replaceChildren();
  Array.from({length:4},(_,i)=>({text:values[i]||'',media:validMedia(medias[i]),explanation:exps[i]||''})).forEach((slot,i)=>{
    const row=document.createElement('div');row.className='option-row';
    const core=document.createElement('div');core.className='option-core';
    const badge=document.createElement('span');badge.className='option-letter';badge.textContent=LETTERS[i];
    const input=document.createElement('textarea');input.className='option-copy';input.rows=1;input.value=slot.text;input.placeholder=t('form.optionPlaceholder',{letter:LETTERS[i]});
    const picker=document.createElement('label');picker.className='image-picker compact';
    const plabel=document.createElement('span');plabel.textContent=t('media.chooseImage');
    const file=document.createElement('input');file.type='file';file.className='option-media-file';file.accept='image/*';
    picker.append(plabel,file);
    const image=document.createElement('img');image.className='option-upload-preview';image.alt='';
    const remove=document.createElement('button');remove.className='remove-image';remove.type='button';remove.textContent='×';remove.title=t('media.remove');remove.setAttribute('aria-label',t('media.remove'));
    file.dataset.mediaUrl=slot.media.url;preview(image,slot.media.url,remove);
    const note=document.createElement('textarea');note.className='option-explanation';note.rows=1;note.value=slot.explanation;note.placeholder=t('form.answerExplanationPlaceholder',{letter:LETTERS[i]});
    const autoGrow=(elNode,minH)=>{if(!elNode||elNode.hidden)return;elNode.style.height=minH+'px';elNode.style.height=Math.max(minH,elNode.scrollHeight)+'px';};
    const syncNoteVisibility=()=>{note.hidden=!Boolean(input.value.trim()||note.value.trim());if(!note.hidden)autoGrow(note,36);};
    syncNoteVisibility();
    requestAnimationFrame(()=>{autoGrow(input,44);autoGrow(note,36);});
    note.addEventListener('input',()=>{syncNoteVisibility();autoGrow(note,36);scheduleDraftSave();});
    input.setAttribute('aria-label',t('form.optionChoice',{letter:LETTERS[i]}));
    const drag=document.createElement('span');drag.className='qc-drag-handle';drag.textContent='⋮⋮';drag.title='Kéo thả để đổi thứ tự đáp án';
    row.draggable=true;row.dataset.optIdx=String(i);
    row.addEventListener('dragstart',e=>{row.classList.add('is-dragging-row');e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(i));});
    row.addEventListener('dragend',()=>{row.classList.remove('is-dragging-row');el.optionFields.querySelectorAll('.option-row').forEach(r=>r.classList.remove('is-drag-over-top','is-drag-over-bottom'));});
    row.addEventListener('dragover',e=>{e.preventDefault();const rect=row.getBoundingClientRect();row.classList.toggle('is-drag-over-top',e.clientY<rect.top+rect.height/2);row.classList.toggle('is-drag-over-bottom',e.clientY>=rect.top+rect.height/2);});
    row.addEventListener('dragleave',()=>row.classList.remove('is-drag-over-top','is-drag-over-bottom'));
    row.addEventListener('drop',e=>{
      e.preventDefault();const from=Number(e.dataTransfer.getData('text/plain')),to=i;
      if(Number.isNaN(from)||from===to)return;
      const slots=optionSlots(),oldAns=Number(el.correctAnswer.value);
      const ansSlot=slots[oldAns]||null;
      const [moved]=slots.splice(from,1);slots.splice(to,0,moved);
      const newAns=ansSlot?slots.indexOf(ansSlot):0;
      renderOptions(slots.map(x=>x.text),slots.map(x=>x.media),slots.map(x=>x.explanation));
      if(newAns>=0)el.correctAnswer.value=String(newAns);
      scheduleDraftSave();
    });
    core.append(drag,badge,input,picker,image,remove);row.append(core,note);el.optionFields.append(row);
    input.addEventListener('input',()=>{autoGrow(input,44);syncNoteVisibility();syncCorrect();scheduleDraftSave();});
    file.addEventListener('change',async()=>{const selected=file.files?.[0];if(!selected)return;try{file.dataset.mediaUrl=await fileData(selected);preview(image,file.dataset.mediaUrl,remove);syncCorrect();scheduleDraftSave();}catch(e){toast(t('media.fileFailed'));}});
    remove.addEventListener('click',()=>{file.value='';file.dataset.mediaUrl='';image.style.display='';remove.style.display='';preview(image,'',remove);syncCorrect();scheduleDraftSave();});
  });
  syncCorrect();
}

/* ---- True/False 4-statement editor ---- */
function questionMediaList(){const items=readMediaList(el.questionMediaFile);if(items.length)return items;const legacy=validMedia({type:'image',url:el.questionMediaFile.dataset.mediaUrl||''});return legacy.url?[legacy]:[];}
function syncPromptRequiredByMedia(){if(!el.questionText)return;const hasMedia=questionMediaList().length>0||Boolean(window.__qcPendingGeo3D)||Boolean(document.getElementById('qcEditor3dPreview'))||Boolean(document.getElementById('qcStandaloneGeoCard'));el.questionText.required=!hasMedia;}
function renderQuestionMediaPreview(){syncPromptRequiredByMedia();renderMediaEditor(el.questionMediaListPreview,questionMediaList(),items=>{writeMediaList(el.questionMediaFile,items);el.questionMediaFile.dataset.mediaUrl=items[0]?.url||'';preview(el.questionMediaPreview,items[0]?.type==='image'?items[0]?.url||'':'',el.clearQuestionMediaBtn);renderQuestionMediaPreview();scheduleDraftSave();});}
function readMediaList(input){try{return JSON.parse(input?.dataset.mediaList||'[]').map(validMedia).filter(x=>x.url);}catch(e){return [];}}
function writeMediaList(input,items){input.dataset.mediaList=JSON.stringify(items);}
function renderMediaEditor(container,items,onChange){
  container.replaceChildren();items.forEach((raw,index)=>{const item=validMedia(raw);if(!item.url)return;const wrap=document.createElement('span');wrap.style.display='inline-flex';wrap.style.flexDirection='column';wrap.style.alignItems='flex-start';wrap.style.gap='3px';const holder=document.createElement('span');holder.style.maxWidth='180px';appendMedia(holder,item,'media-editor-preview');const del=document.createElement('button');del.type='button';del.textContent='×';del.title='Xóa tệp';del.addEventListener('click',()=>{items.splice(index,1);onChange(items);});wrap.append(holder,del);container.append(wrap);});
}
function tfSlots(){
  return [...el.tfFields.querySelectorAll('.tf-row')].map(row=>({
    text:row.querySelector('.tf-st-input')?.value.trim()||'',
    correct:row.querySelector('.tf-st-correct')?.value==='true',
    media:readMediaList(row.querySelector('.tf-st-media'))
  }));
}

function renderTFStatements(values=[]){
  el.tfFields.replaceChildren();
  Array.from({length:4},(_,i)=>{
    const v=values[i]||{};let media=Array.isArray(v.media)?v.media.map(validMedia).filter(x=>x.url):[];
    const row=document.createElement('div');row.className='tf-row';
    const badge=document.createElement('span');badge.className='option-letter';badge.textContent=TF_LETTERS[i];
    const input=document.createElement('textarea');input.className='tf-st-input';input.rows=1;input.value=v.text||'';input.placeholder=t('form.tfPlaceholder',{letter:TF_LETTERS[i]});
    const wrap=document.createElement('div');const lab=document.createElement('div');lab.className='tf-correct-label';lab.textContent=t('form.tfCorrectLabel');
    const sel=document.createElement('select');sel.className='tf-st-correct';[['true',t('form.trueChoice')],['false',t('form.falseChoice')]].forEach(([val,txt])=>{const o=document.createElement('option');o.value=val;o.textContent=txt;sel.append(o);});sel.value=v.correct===false?'false':'true';wrap.append(lab,sel);
    const mediaWrap=document.createElement('div');mediaWrap.className='tf-media-editor';const picker=document.createElement('label');picker.className='image-picker compact';picker.textContent='Thêm nhiều ảnh';const file=document.createElement('input');file.type='file';file.accept='image/*';file.multiple=true;file.className='tf-st-media';writeMediaList(file,media);picker.append(file);const previewBox=document.createElement('div');previewBox.className='media-list-editor';
    const update=items=>{media=items;writeMediaList(file,media);renderMediaEditor(previewBox,media,update);scheduleDraftSave();};
    // Expose the same updater to the shared Ctrl+V / drag-drop handler.
    file._updateMedia=update;
    renderMediaEditor(previewBox,media,update);file.addEventListener('change',async()=>{for(const f of Array.from(file.files||[])){try{media.push({type:'image',url:await fileData(f)});}catch(e){toast(t('media.fileFailed'));}}update(media);file.value='';});mediaWrap.append(picker,previewBox);
    const drag=document.createElement('span');drag.className='qc-drag-handle';drag.textContent='⋮⋮';drag.title='Kéo thả để đổi thứ tự phát biểu';
    row.draggable=true;
    row.addEventListener('dragstart',e=>{row.classList.add('is-dragging-row');e.dataTransfer.setData('text/plain',String(i));});
    row.addEventListener('dragend',()=>{row.classList.remove('is-dragging-row');el.tfFields.querySelectorAll('.tf-row').forEach(r=>r.classList.remove('is-drag-over-top','is-drag-over-bottom'));});
    row.addEventListener('dragover',e=>{e.preventDefault();const rect=row.getBoundingClientRect();row.classList.toggle('is-drag-over-top',e.clientY<rect.top+rect.height/2);row.classList.toggle('is-drag-over-bottom',e.clientY>=rect.top+rect.height/2);});
    row.addEventListener('dragleave',()=>row.classList.remove('is-drag-over-top','is-drag-over-bottom'));
    row.addEventListener('drop',e=>{
      e.preventDefault();const from=Number(e.dataTransfer.getData('text/plain')),to=i;
      if(Number.isNaN(from)||from===to)return;
      const list=tfSlots(),[moved]=list.splice(from,1);list.splice(to,0,moved);
      renderTFStatements(list);scheduleDraftSave();
    });
    const autoGrowTf=()=>{input.style.height='44px';input.style.height=Math.max(44,input.scrollHeight)+'px';};
    requestAnimationFrame(autoGrowTf);
    input.addEventListener('input',()=>{autoGrowTf();scheduleDraftSave();});sel.addEventListener('change',scheduleDraftSave);
    row.append(drag,badge,input,wrap,mediaWrap);el.tfFields.append(row);
  });
}


function renderExplanationMediaPreview(){renderMediaEditor(el.explanationMediaPreview,readMediaList(el.explanationMediaFiles),items=>{writeMediaList(el.explanationMediaFiles,items);renderExplanationMediaPreview();scheduleDraftSave();});}
el.explanationMediaFiles?.addEventListener('change',async()=>{const items=readMediaList(el.explanationMediaFiles);for(const f of Array.from(el.explanationMediaFiles.files||[])){try{items.push({type:'image',url:await fileData(f)});}catch(e){toast(t('media.fileFailed'));}}writeMediaList(el.explanationMediaFiles,items);el.explanationMediaFiles.value='';renderExplanationMediaPreview();scheduleDraftSave();});
function updateType(){
  const type=el.questionType.value, multi=type==='multiple', tf=type==='truefalse', text=type==='short'||type==='essay';
  el.choiceEditor.hidden=!multi;el.tfEditor.hidden=!tf;
  el.correctChoiceEditor.hidden=!multi;
  el.answerEditor.hidden=!text;el.textAnswer.required=type==='short';
  if(multi){renderOptions(optionSlots().map(x=>x.text),optionSlots().map(x=>x.media),optionSlots().map(x=>x.explanation));}
  if(tf){renderTFStatements();}
  el.textAnswerLabel.textContent=t(type==='essay'?'form.referenceLabel':'form.answerLabel');
  el.textAnswer.placeholder=t(type==='essay'?'form.referencePlaceholder':'form.answerPlaceholder');
  el.answerHelpText.textContent=t(type==='essay'?'form.referenceHelp':'form.answerHelp');
}
function updateLevel(){const custom=el.questionLevel.value==='custom';el.questionLevelCustom.hidden=!custom;el.questionLevelCustom.required=custom;if(!custom)el.questionLevelCustom.value='';}
function resetForm(){
  document.querySelectorAll('.qc-rich-input-overlay').forEach(n=>n.remove());
  flushEditorAutosave();
  if(el.questionMediaFile)el.questionMediaFile._qcChangeToken=(el.questionMediaFile._qcChangeToken||0)+1;
  window.QCGeo?.Media?.clearStandaloneCard?.({removeFile:true});
  window.__qcResetAutoSubject?.();
  editingId=null;editorIndex=-1;window.__qcLiveEditorDraftId=null;el.questionForm.reset();
  window.__qcPendingGeo3D=null;
  try{localStorage.removeItem('qc_pending_geo3d');}catch(e){}
  document.getElementById('qcStandaloneGeoCard')?.remove();
  document.getElementById('qcEditor3dPreview')?.remove();
  const geoBar=document.getElementById('qcAutoGeoBar');if(geoBar)geoBar.style.display='none';
  editorDirty=false;
  window.__qcRefreshEditorLiveMirror?.();
  el.formTitle.textContent=t('editor.title');el.cancelEditBtn.hidden=true;
  el.questionType.value='multiple';el.questionLevel.value='';el.questionLevelCustom.value='';
  writeMediaList(el.explanationMediaFiles,[]);el.explanationMediaFiles.value='';el.explanationMediaPreview.replaceChildren();
  updateLevel();syncBankCurrentItem();el.questionMediaFile.value='';el.questionMediaFile.dataset.mediaUrl='';writeMediaList(el.questionMediaFile,[]);el.questionMediaListPreview.replaceChildren();
  preview(el.questionMediaPreview,'',el.clearQuestionMediaBtn);
  renderOptions();renderTFStatements();updateType();syncNavigator();
  window.dispatchEvent(new CustomEvent('qc:editor-question-changed',{detail:{source:'reset'}}));
}
function touchRecentQuestion(id){
  if(!id)return;
  recentQuestionIds=[id,...recentQuestionIds.filter(x=>x!==id)].slice(0,5);
}
function fill(q){
  if(!q)return;
  const targetId=q.id;
  flushEditorAutosave();
  const cachedIndex=navigatorIndexById.get(String(targetId));
  q=(Number.isInteger(cachedIndex)&&questions[cachedIndex]?.id===targetId?questions[cachedIndex]:questions.find(item=>item.id===targetId))||q;
  window.QCGeo?.Media?.clearStandaloneCard?.();
  touchRecentQuestion(q.id);
  const bank=document.querySelector('.bank-panel'),collapseButton=document.getElementById('bankCollapseBtn');
  const bankWasCollapsed=!!(bank&&bank.classList.contains('is-collapsed'));
  if(bankWasCollapsed){
    bank.classList.remove('is-collapsed');
    if(collapseButton){collapseButton.textContent='Thu gọn';collapseButton.setAttribute('aria-expanded','true');}
  }
  editingId=q.id;window.__qcLiveEditorDraftId=null;el.formTitle.textContent=t('editor.editTitle');
  // Never carry a pending model from the previously edited question into this one.
  window.__qcPendingGeo3D=window.QCGeo?.Persistence?.getGeo3DForQuestion?.(q)||null;
  el.questionText.value=q.prompt;
  window.__qcSetAutoSubjectFromQuestion?.(q.prompt);
  el.questionType.value=q.type;
  const known=levelKey(q.level);el.questionLevel.value=known||(q.level?'custom':'');
  el.questionLevelCustom.value=known?'':String(q.level||'');updateLevel();
  el.explanation.value=q.explanation||'';el.cancelEditBtn.hidden=false;
  writeMediaList(el.explanationMediaFiles,Array.isArray(q.explanationMedia)?q.explanationMedia:[]);renderExplanationMediaPreview();
  const media=validMedia(q.media);el.questionMediaFile.value='';el.questionMediaFile.dataset.mediaUrl=media.url;writeMediaList(el.questionMediaFile,q.mediaItems?.length?q.mediaItems:(media.url?[media]:[]));
  preview(el.questionMediaPreview,media.type==='image'?media.url:'',el.clearQuestionMediaBtn);renderQuestionMediaPreview();
  if(q.type==='short'||q.type==='essay')el.textAnswer.value=q.answer||'';
  updateType();
  if(q.type==='multiple'){
    renderOptions(q.options,q.optionMedia,q.explanations);
    el.correctAnswer.value=String(q.answer);
  }
  if(q.type==='truefalse')renderTFStatements(q.statements);
  syncNavigator();
  // Rebuild the bank only when expanding its collapsed mode; otherwise update the selected row in place.
  if(bankWasCollapsed) renderBank(); else syncBankCurrentItem();
  el.questionText.focus();
  window.dispatchEvent(new CustomEvent('qc:editor-question-changed',{detail:{source:'fill',questionId:q.id}}));
}
const bankNodeByQuestionId=new Map();
let currentBankEditingNode=null;
function syncBankCurrentItem(){
  const bank=document.querySelector('.bank-panel');
  if(!bank)return;
  if(currentBankEditingNode?.isConnected&&currentBankEditingNode.dataset.questionId!==String(editingId||''))currentBankEditingNode.classList.remove('is-current-edit');
  currentBankEditingNode=null;
  if(editingId){
    const next=bankNodeByQuestionId.get(String(editingId));
    if(next?.isConnected){next.classList.add('is-current-edit');currentBankEditingNode=next;}
  }
  const note=bank.querySelector('.bank-collapsed-note');
  if(note)note.textContent=editingId?'Đang hiển thị câu hỏi bạn đang chỉnh sửa.':'Đang thu gọn danh sách. Nhấn “Mở rộng” để xem toàn bộ câu hỏi.';
}
function label(type){return t({multiple:'form.typeMultiple',truefalse:'form.typeTrueFalse',short:'form.typeShort',essay:'form.typeEssay'}[type]);}
function levelKey(v){
  const key=String(v??'').trim().toLowerCase();
  const aliases={b:'nb',nb:'nb',h:'th',th:'th',vd:'vd'};
  return aliases[key]||'';
}
function levelMark(q){const v=String(q?.level||'').trim();return v?levelKey(v)?t('levels.short'+v.toUpperCase()):v:'';}
function levelName(v){const k=levelKey(v);return k?t('levels.'+k):String(v||'');}
let navigatorQuestionIdsKey='',navigatorQuestionIdsDirty=true;
const navigatorIndexById=new Map();
function syncNavigator(){
  if(!el.questionJump)return;
  const keep=editingId||'';
  // Do not scan the entire question array on every selection. Collection-changing
  // paths invalidate this cache through renderBank() or the insertion path.
  if(navigatorQuestionIdsDirty||el.questionJump.options.length!==questions.length+1){
    const fragment=document.createDocumentFragment();
    const fresh=document.createElement('option');fresh.value='';fresh.textContent=t('navigator.newQuestion');fragment.append(fresh);
    const counts=Object.create(null);
    navigatorIndexById.clear();
    questions.forEach((q,index)=>{
      const type=typeOf(q);const pNum=counts[type]=(counts[type]||0)+1;
      const o=document.createElement('option');o.value=q.id;
      o.textContent=t('bank.questionNumber',{number:pNum})+' ('+label(q.type)+')'+(levelMark(q)?' ['+levelMark(q)+']':'')+': '+(q.prompt||'Câu hỏi bằng hình ảnh').slice(0,35);
      fragment.append(o);
      navigatorIndexById.set(String(q.id),index);
    });
    el.questionJump.replaceChildren(fragment);
    navigatorQuestionIdsKey=String(questions.length);
    navigatorQuestionIdsDirty=false;
  }
  el.questionJump.value=keep;
  const cachedIndex=navigatorIndexById.get(String(editingId||''));
  const index=Number.isInteger(cachedIndex)&&questions[cachedIndex]?.id===editingId?cachedIndex:-1;
  editorIndex=index;
  el.editorPosition.textContent=(index>=0?index+1:0)+' / '+questions.length;
  if(el.prevQuestionBtn)el.prevQuestionBtn.disabled=index<=0;
  if(el.nextQuestionBtn)el.nextQuestionBtn.disabled=index>=questions.length-1&&index>=0;
}
function renderAnalytics(){
  const counts={};questions.forEach(q=>{const k=String(q.level||'').trim();if(k)counts[k]=(counts[k]||0)+1;});
  const entries=Object.entries(counts);
  el.analyticsEmpty.hidden=entries.length>0;el.analyticsContent.hidden=!entries.length;
  if(entries.length){
    const total=entries.reduce((s,e)=>s+e[1],0),palette=['var(--primary)','var(--accent)','var(--success)','var(--focus)'];
    let cursor=0;const stops=entries.map(([k,c],i)=>{const start=cursor/total*100;cursor+=c;return palette[i%palette.length]+' '+start+'% '+(cursor/total*100)+'%';});
    el.levelPie.style.background='conic-gradient('+stops.join(',')+')';
    el.levelPie.setAttribute('aria-label',t('analytics.title')+': '+entries.map(([k,c])=>levelName(k)+' '+c).join(', '));
    el.levelLegend.replaceChildren();el.levelBars.replaceChildren();
    const maxCount=Math.max(...entries.map(e=>e[1]));
    entries.forEach(([k,c],i)=>{
      const lg=document.createElement('div');lg.className='legend-item';const sw=document.createElement('span');sw.className='legend-swatch';sw.style.background=palette[i%palette.length];
      const tx=document.createElement('span');tx.textContent=levelName(k)+' · '+Math.round(c/total*100)+'%';lg.append(sw,tx);el.levelLegend.append(lg);
      const row=document.createElement('div');row.className='bar-row';const lb=document.createElement('span');lb.textContent=levelName(k);
      const track=document.createElement('div');track.className='bar-track';const fill=document.createElement('span');fill.className='bar-fill';fill.style.width=(c/maxCount*100)+'%';track.append(fill);
      const num=document.createElement('strong');num.textContent=String(c);row.append(lb,track,num);el.levelBars.append(row);
    });
  }
  const typeNames={multiple:'Trắc nghiệm',truefalse:'Đúng / Sai',short:'Trả lời ngắn',essay:'Tự luận'};
  const typeCounts={multiple:0,truefalse:0,short:0,essay:0};questions.forEach(q=>typeCounts[typeOf(q)]++);
  const total=questions.length,withLevel=questions.filter(q=>String(q.level||'').trim()).length;
  const setText=(id,value)=>{const node=document.getElementById(id);if(node)node.textContent=String(value);};
  setText('analyticsTotalQuestions',total);setText('analyticsWithLevel',withLevel);setText('analyticsWithoutLevel',total-withLevel);
  const drawBars=(id,items)=>{
    const host=document.getElementById(id);if(!host)return;host.replaceChildren();
    const max=Math.max(1,...items.map(x=>x[1]));
    items.forEach(([name,count])=>{const row=document.createElement('div');row.className='bar-row';const label=document.createElement('span');label.textContent=name;
      const track=document.createElement('div');track.className='bar-track';const fill=document.createElement('span');fill.className='bar-fill';fill.style.width=(count/max*100)+'%';track.append(fill);
      const number=document.createElement('strong');number.textContent=String(count);row.append(label,track,number);host.append(row);});
  };
  drawBars('analyticsDetailLevels',Object.entries(counts).map(([k,v])=>[levelName(k),v]));
  drawBars('analyticsDetailTypes',Object.entries(typeCounts).map(([k,v])=>[typeNames[k],v]));
}
function setupQuestionAnalyticsActions(){
  const panel=document.getElementById('questionAnalyticsPanel');
  const hide=document.getElementById('analyticsHideBtn'),detail=document.getElementById('analyticsDetailBtn'),capture=document.getElementById('analyticsCaptureBtn');
  if(!panel||panel.dataset.actionsBound)return;panel.dataset.actionsBound='1';
  hide?.addEventListener('click',()=>{const hidden=panel.classList.toggle('analytics-hidden');hide.textContent=hidden?'Hiện biểu đồ':'Ẩn biểu đồ';});
  detail?.addEventListener('click',()=>{const node=document.getElementById('analyticsDetail');node.hidden=!node.hidden;detail.textContent=node.hidden?'Thống kê kĩ hơn':'Thu gọn thống kê';});
  capture?.addEventListener('click',async()=>{
    try{
      if(typeof window.html2canvas!=='function'){
        await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';s.onload=resolve;s.onerror=()=>reject(new Error('Không tải được thư viện chụp ảnh.'));document.head.append(s);});
      }
      const canvas=await window.html2canvas(panel,{backgroundColor:getComputedStyle(document.body).getPropertyValue('--surface')||'#151a27',scale:2,useCORS:true});
      const link=document.createElement('a');link.download='Quiz-Craft-phan-tich-cau-hoi.png';link.href=canvas.toDataURL('image/png');link.click();toast('Đã tạo ảnh thống kê.');
    }catch(error){toast(error.message||'Không thể chụp ảnh bảng thống kê.');}
  });
}
function navigateEditor(delta){
  if(!questions.length)return;
  const index=questions.findIndex(q=>q.id===editingId);
  const next=Math.max(0,Math.min(questions.length-1,(index<0?0:index)+delta));
  fill(questions[next]);
}
function setupEditorLayoutRefinements(){
  const grid=document.querySelector('.workspace-grid');
  const leftColumn=document.querySelector('.workspace-left-column');
  const stats=document.querySelector('.sheet-results-panel');
  const bank=document.querySelector('.bank-panel');
  const collapse=document.getElementById('bankCollapseBtn');

  // Balance the right stack (question bank + student statistics) against
  // the full left stack (editor + question analysis).
  const syncBankHeight=()=>{
    if(!grid||!leftColumn||!bank)return;
    if(window.matchMedia('(max-width: 820px)').matches){
      grid.style.removeProperty('--bank-panel-height');
      return;
    }
    const leftHeight=leftColumn.getBoundingClientRect().height;
    const target=Math.max(360,Math.round(leftHeight));
    grid.style.setProperty('--bank-panel-height',target+'px');
  };
  syncBankHeight();
  if(typeof ResizeObserver!=='undefined'){
    const observer=new ResizeObserver(syncBankHeight);
    if(leftColumn)observer.observe(leftColumn);
    if(stats)observer.observe(stats);
  }
  window.addEventListener('resize',syncBankHeight,{passive:true});

  // Native nested scrolling is intentional: the question list scrolls first,
  // then the page continues when the list reaches its boundary. This avoids
  // manual wheel interception and keeps expanded/collapsed behavior consistent.

  if(bank&&collapse&&!collapse.dataset.bound){
    collapse.textContent='Thu gọn';
    collapse.setAttribute('aria-expanded','true');
    collapse.dataset.bound='1';
    collapse.addEventListener('click',()=>{
      const expanded=bank.classList.toggle('is-collapsed')===false;
      collapse.textContent=expanded?'Thu gọn':'Mở rộng';
      collapse.setAttribute('aria-expanded',String(expanded));
      if(expanded){
        [...el.questionList.children].forEach(node=>{node.classList.remove('is-recent-visible');});
        const current=bank.querySelector('.question-item.is-current-edit');
        if(current)current.scrollIntoView({block:'nearest'});
      }else renderBank();
    });
  }
}
function questionHasImage(q){
  const hasPromptImg=validMedia(q.media).type==='image'||(Array.isArray(q.mediaItems)&&q.mediaItems.some(m=>validMedia(m).type==='image'));
  const hasOptionImg=Array.isArray(q.optionMedia)&&q.optionMedia.some(m=>validMedia(m).type==='image');
  const hasTfImg=Array.isArray(q.statements)&&q.statements.some(s=>Array.isArray(s.media)&&s.media.some(m=>validMedia(m).type==='image'));
  return hasPromptImg||hasOptionImg||hasTfImg;
}
function bankVisibleQuestions(){
  const mode=document.getElementById('bankGroupMode')?.value||'none';
  const level=document.getElementById('bankLevelFilter')?.value||'all';
  const type=document.getElementById('bankTypeFilter')?.value||'all';
  const sort=document.getElementById('bankSort')?.value||'original';
  let list=questions.map((q,index)=>({q,index}));
  if(mode==='level'&&level!=='all')list=list.filter(x=>String(x.q.level||'').trim()===level);
  if(mode==='type'&&type!=='all')list=list.filter(x=>typeOf(x.q)===type);
  if(mode==='media')list=list.filter(x=>questionHasImage(x.q));
  if(mode==='needImage')list=list.filter(x=>!questionHasImage(x.q)&&(x.q.needImage===true||Boolean(String(x.q.imageSuggestion||x.q.image_suggestion||'').trim())||/(?:hình\s*(?:vẽ|bên|sau|dưới|trên|\d)|sơ\s*đồ|biểu\s*đồ|bản\s*đồ|đồ\s*thị|bảng\s*số\s*liệu)/i.test(String(x.q.prompt||''))));
  if(mode==='dupQuestion'){
    const normQ=q=>cleanQuestionPrompt(q.prompt).toLocaleLowerCase().replace(/\s+/g,' ').trim();
    const counts=new Map();
    list.forEach(x=>{const k=normQ(x.q);if(k)counts.set(k,(counts.get(k)||0)+1);});
    list=list.filter(x=>{const k=normQ(x.q);return k&&counts.get(k)>1;}).sort((a,b)=>normQ(a.q).localeCompare(normQ(b.q),'vi')||a.index-b.index);
  }
  const dupFilter=document.getElementById('bankDupAnswerFilter')?.value||'all';
  if(mode==='dupAnswer'){
    const ansSig=q=>{
      if(q.type==='multiple')return 'm:'+cleanOptionLabel(q.options?.[q.answer],q.answer).toLocaleLowerCase().replace(/\s+/g,' ').trim();
      if(q.type==='truefalse')return 'tf:'+(q.statements||[]).filter(s=>s.text).map(s=>s.correct?'1':'0').join('');
      if(q.type==='short')return 's:'+normalizeShortAnswer(q.answer);
      return q.answer?'e:'+String(q.answer).toLocaleLowerCase().trim():'';
    };
    if(dupFilter.startsWith('letter:')){
      const targetIdx=LETTERS.indexOf(dupFilter.slice(7));
      list=list.filter(x=>x.q.type==='multiple'&&Number(x.q.answer)===targetIdx);
    }else if(dupFilter!=='all'){
      list=list.filter(x=>ansSig(x.q)===dupFilter);
    }else{
      const counts=new Map();
      list.forEach(x=>{const k=ansSig(x.q);if(k&&!/^(m:|tf:|s:)$/.test(k))counts.set(k,(counts.get(k)||0)+1);});
      list=list.filter(x=>{const k=ansSig(x.q);return k&&counts.get(k)>1;}).sort((a,b)=>ansSig(a.q).localeCompare(ansSig(b.q),'vi')||a.index-b.index);
    }
  }
  if(sort==='az')list.sort((a,b)=>cleanQuestionPrompt(a.q.prompt).localeCompare(cleanQuestionPrompt(b.q.prompt),'vi'));
  else if(sort==='long')list.sort((a,b)=>cleanQuestionPrompt(b.q.prompt).length-cleanQuestionPrompt(a.q.prompt).length);
  else if(sort==='short')list.sort((a,b)=>cleanQuestionPrompt(a.q.prompt).length-cleanQuestionPrompt(b.q.prompt).length);
  else if(sort==='hasImage')list.sort((a,b)=>Number(questionHasImage(b.q))-Number(questionHasImage(a.q)));
  return list;
}
function refreshBankFilterOptions(){
  const mode=document.getElementById('bankGroupMode'),level=document.getElementById('bankLevelFilter');
  const type=document.getElementById('bankTypeFilter'),sort=document.getElementById('bankSort');
  const dupSel=document.getElementById('bankDupAnswerFilter');
  if(!mode||!level||!type||!sort)return;
  const selected=level.value;level.replaceChildren();
  const all=document.createElement('option');all.value='all';all.textContent='Tất cả mức độ';level.append(all);
  const levels=new Map();
  questions.forEach(q=>{const v=String(q.level||'').trim();if(v)levels.set(v,levelName(v));});
  [...levels.entries()].sort((a,b)=>a[1].localeCompare(b[1],'vi')).forEach(([value,name])=>{const o=document.createElement('option');o.value=value;o.textContent=name;level.append(o);});
  level.value=levels.has(selected)?selected:'all';
  level.hidden=mode.value!=='level'||levels.size===0;
  type.hidden=mode.value!=='type';
  if(dupSel){
    const prevDup=dupSel.value;dupSel.replaceChildren();
    const allDup=document.createElement('option');allDup.value='all';allDup.textContent='Tất cả đáp án giống nhau';dupSel.append(allDup);
    LETTERS.forEach((ltr,idx)=>{
      const cnt=questions.filter(q=>q.type==='multiple'&&Number(q.answer)===idx).length;
      const o=document.createElement('option');o.value='letter:'+ltr;o.textContent='Đáp án '+ltr+' ('+cnt+' câu)';dupSel.append(o);
    });
    const groups=new Map();
    questions.forEach(q=>{
      let k='',lbl='';
      if(q.type==='multiple'){
        const txt=cleanOptionLabel(q.options?.[q.answer],q.answer).replace(/\s+/g,' ').trim();
        k='m:'+txt.toLocaleLowerCase();lbl='Trùng nội dung: '+txt.slice(0,26);
      }else if(q.type==='truefalse'){
        const seq=(q.statements||[]).filter(s=>s.text).map(s=>s.correct?'1':'0').join('');
        k='tf:'+seq;lbl='Trùng Đ/S: '+seq.replace(/1/g,'Đ').replace(/0/g,'S');
      }else if(q.type==='short'){
        k='s:'+normalizeShortAnswer(q.answer);lbl='Trùng TLN: '+String(q.answer||'').trim().slice(0,26);
      }
      if(!k||/^(m:|tf:|s:)$/.test(k))return;
      if(!groups.has(k))groups.set(k,{label:lbl,count:0});
      groups.get(k).count++;
    });
    [...groups.entries()].filter(([,v])=>v.count>1).forEach(([k,v])=>{
      const o=document.createElement('option');o.value=k;o.textContent=v.label+' ('+v.count+' câu)';dupSel.append(o);
    });
    dupSel.value=[...dupSel.options].some(o=>o.value===prevDup)?prevDup:'all';
    dupSel.hidden=mode.value!=='dupAnswer';
  }
  sort.hidden=questions.length===0;
}
document.addEventListener('click',e=>{
  if(e.target.closest('#quickAnswerBtn')){
    if(!questions.length)return toast('Chưa có câu hỏi nào để xem đáp án.');
    const box=document.getElementById('quickAnswerTableContainer');
    box.replaceChildren();
    const COLS=10;
    const autoQuestions=questions.filter(q=>q.type!=='essay');
    for(let i=0;i<autoQuestions.length;i+=COLS){
      const chunk=autoQuestions.slice(i,i+COLS);
      const table=document.createElement('table');table.className='qa-grid-table';
      table.style.cssText='border-collapse:collapse;background:transparent';
      const trH=document.createElement('tr'),trB=document.createElement('tr');
      for(let c=0;c<COLS;c++){
        const th=document.createElement('th'),td=document.createElement('td'),q=chunk[c];
        if(q){
          th.textContent=String(i+c+1);
          td.textContent=q.missingAnswer?'—':q.type==='multiple'?(LETTERS[q.answer]||'—'):q.type==='truefalse'?((q.statements||[]).map(s=>s.text?(s.correct?'Đ':'S'):'').join('')||'—'):q.type==='short'?(q.answer||'—'):'Tự luận';
        }else{
          th.style.cssText='border:none!important;background:transparent!important;pointer-events:none';
          td.style.cssText='border:none!important;background:transparent!important;pointer-events:none';
        }
        trH.append(th);trB.append(td);
      }
      table.append(trH,trB);box.append(table);
    }
    document.getElementById('quickAnswerModal').hidden=false;
  }else if(e.target.closest('#closeQuickAnswerBtn')||e.target.dataset.closeQuickAnswer!==undefined){
    document.getElementById('quickAnswerModal').hidden=true;
  }
});
function qcAttachSmartBorderGlow(card){
  if(!card||card.dataset.qcOrbitBound)return;
  card.dataset.qcOrbitBound='1';
  let angle=0,hovered=false,targetAngle=0,lastTime=performance.now(),raf=0;
  const shortestDelta=(from,to)=>((to-from+540)%360)-180;
  const pointToAngle=(ev)=>{
    const r=card.getBoundingClientRect();
    const x=ev.clientX-r.left-r.width/2,y=ev.clientY-r.top-r.height/2;
    return (Math.atan2(y,x)*180/Math.PI+112+360)%360;
  };
  card.addEventListener('pointerenter',ev=>{hovered=true;targetAngle=pointToAngle(ev);});
  card.addEventListener('pointermove',ev=>{hovered=true;targetAngle=pointToAngle(ev);});
  card.addEventListener('pointerleave',()=>{hovered=false;});
  const tick=(now)=>{
    if(!card.isConnected&&card.dataset.qcMounted){cancelAnimationFrame(raf);return;}
    if(card.isConnected)card.dataset.qcMounted='1';
    const gfx=card.dataset.forceHighGfx==='1'?'high':(document.body.dataset.graphics||'high');
    if(gfx==='low'){
      card.style.removeProperty('--qc-orbit-angle');
      raf=requestAnimationFrame(tick);return;
    }
    const dt=Math.min(.05,(now-lastTime)/1000);lastTime=now;
    if(hovered){
      const diff=shortestDelta(angle,targetAngle);
      angle=(angle+diff*Math.min(1,dt*14)+360)%360;
    }else if(gfx==='high'||gfx==='ultra'){
      angle=(angle+dt*88)%360;
    }
    card.style.setProperty('--qc-orbit-angle',angle.toFixed(2)+'deg');
    raf=requestAnimationFrame(tick);
  };
  raf=requestAnimationFrame(tick);
}
function openDonateQrZoomModal(staticFullQrUrl){
  const old=document.getElementById('qcQrZoomModal');if(old)old.remove();
  const exportDoneModal=document.getElementById('qcExportSuccessModal');if(exportDoneModal)exportDoneModal.style.display='none';const overlay=document.createElement('div');overlay.id='qcQrZoomModal';overlay.className='modal';overlay.style.zIndex='300000';
  const backdrop=document.createElement('div');backdrop.className='modal-backdrop';
  const card=document.createElement('section');card.className='qc-qr-zoom-card';card.style.cssText='width:min(100%,510px);padding:22px';card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-label','Mã QR ủng hộ tác giả');
  qcAttachSmartBorderGlow(card);

  const head=document.createElement('h3');head.textContent=t('donateModal.title');head.style.cssText='margin:0;font:700 19px "Be Vietnam Pro",system-ui,sans-serif;color:var(--primary)';

  // Giữ nguyên 1 mã QR trên thiết bị này cho tới khi chuyển khoản thành công mới đổi mã mới
  const DONATE_CODE_KEY='qc-device-donate-code-v1';
  let donateCode='';
  try{donateCode=localStorage.getItem(DONATE_CODE_KEY)||'';}catch(e){}
  if(!/^QC\d{6}$/.test(donateCode)){
    donateCode='QC'+Math.floor(100000+Math.random()*900000);
    try{localStorage.setItem(DONATE_CODE_KEY,donateCode);}catch(e){}
  }
  const BIDV_ACC='96247QUIZCRAFT';
  const buildDynamicQr=(noteText)=>{
    const cleanAscii=String(noteText||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').replace(/[^a-zA-Z0-9\s]/g,' ').replace(/\s+/g,' ').trim();
    const info=(donateCode+(cleanAscii?' '+cleanAscii:'')).slice(0,50);
    return 'https://img.'+'vietqr.io/image/BIDV-'+BIDV_ACC+'-compact2.png?addInfo='+encodeURIComponent(info)+'&accountName=HO%20VIET%20SU';
  };

  const qrLoader=document.createElement('div');
  qrLoader.style.cssText='display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;width:min(100%,320px);height:260px;margin:12px auto 0;border-radius:16px;border:1px dashed var(--line);background:var(--paper);color:var(--primary);font-size:13px;font-weight:750';
  qrLoader.innerHTML='<span class="qc-spinner" style="width:34px;height:34px;border-width:3.5px"></span><span>Đang khởi tạo mã QR...</span>';

  const img=document.createElement('img');img.alt='Mã QR VietQR Hồ Viết Sử BIDV';img.hidden=true;
  img.style.cssText='display:block;width:min(100%,360px);max-height:60vh;object-fit:contain;margin:12px auto 0;border-radius:16px;background:#fff;padding:8px;box-shadow:var(--small-shadow)';

  const codeBadge=document.createElement('div');
  codeBadge.style.cssText='margin-top:8px;font-size:12px;font-weight:800;color:var(--primary)';
  codeBadge.textContent='Đang kiểm tra kết nối...';

  const sub=document.createElement('p');sub.textContent=t('donateModal.desc');sub.style.cssText='margin:8px 0 0;font-size:12px;line-height:1.5;color:var(--muted)';

  // Khung thêm lời nhắn ủng hộ (ẩn hoàn toàn, chỉ hiện sau khi xác nhận đã chuyển tiền)
  const msgBox=document.createElement('div');msgBox.hidden=true;
  msgBox.style.cssText='margin-top:12px;padding:11px;border:1px solid var(--line);border-radius:14px;background:var(--paper);text-align:left';
  const msgLabel=document.createElement('label');
  msgLabel.textContent='💖 Thêm lời nhắn gửi tác giả (hiển thị trên bảng Góp ý)';
  msgLabel.style.cssText='display:block;margin:0 0 7px;font-size:11.5px;font-weight:800;color:var(--ink)';
  const msgRow=document.createElement('div');msgRow.style.cssText='display:flex;gap:7px';
  const msgInput=document.createElement('input');msgInput.type='text';msgInput.maxLength=250;
  msgInput.placeholder='Nhập lời chúc hoặc lời nhắn ủng hộ...';
  msgInput.style.cssText='flex:1;min-width:0;height:38px;margin:0;padding:0 11px;border-radius:10px;font-size:12px;background:var(--surface)';
  const sendMsgBtn=document.createElement('button');sendMsgBtn.type='button';
  sendMsgBtn.className='button button-primary';sendMsgBtn.textContent='Gửi lời nhắn';
  sendMsgBtn.style.cssText='min-height:38px;padding:0 13px;font-size:11.5px;white-space:nowrap';
  msgRow.append(msgInput,sendMsgBtn);
  msgBox.append(msgLabel,msgRow);

  let isPaid=false,paidAmount=0,pollTimer=0,isDynamicActive=false,fallbackLocked=false,qrNoteTimer=0;
  const sbHost='hxcyjzjzkjxkaodrxlvm'+'.supabase.co';
  const sbKey='sb_publishable_Q6T4cyYP1S00zNjbU-5nEQ_kEePXGyC';
  const switchToStaticQr=(badgeText)=>{
    if(fallbackLocked)return;
    fallbackLocked=true;isDynamicActive=false;img.onload=null;img.onerror=null;
    img.src=staticFullQrUrl;img.hidden=false;qrLoader.remove();
    codeBadge.textContent=badgeText||'Quét mã QR bên trên để ủng hộ';
  };
  msgInput.addEventListener('input',()=>{
    if(!isDynamicActive||isPaid||fallbackLocked)return;
    clearTimeout(qrNoteTimer);
    qrNoteTimer=setTimeout(()=>{img.src=buildDynamicQr(msgInput.value);},600);
  });

  (async function loadZoomDynamicQr(){
    const timeoutId=setTimeout(()=>switchToStaticQr('Tải chậm · Dùng mã QR mặc định'),10000);
    if(!navigator.onLine){clearTimeout(timeoutId);switchToStaticQr('Đang ngoại tuyến · Dùng mã QR mặc định');return;}
    try{
      const ctrl=new AbortController(),abortId=setTimeout(()=>ctrl.abort(),9500);
      const now=new Date(),firstDay=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),1)).toISOString();
      const countRes=await fetch(`https://${sbHost}/rest/v1/donate_logs?status=eq.PAID&created_at=gte.${firstDay}&select=order_code`,{
        headers:{'apikey':sbKey,'Authorization':'Bearer '+sbKey,'Prefer':'count=exact'},signal:ctrl.signal
      });
      clearTimeout(abortId);if(fallbackLocked)return;
      const range=countRes.headers.get('content-range')||'';
      const paidCount=parseInt(range.split('/')[1]||'0',10);
      if(paidCount>=50){clearTimeout(timeoutId);toggleOrigBtn.hidden=true;switchToStaticQr('Đã hết lượt QR động tháng này · Dùng mã QR gốc');return;}
      img.onload=()=>{if(fallbackLocked)return;clearTimeout(timeoutId);isDynamicActive=true;qrLoader.remove();img.hidden=false;};
      img.onerror=()=>{clearTimeout(timeoutId);switchToStaticQr('Quét mã QR bên trên để ủng hộ');};
      img.src=buildDynamicQr(msgInput.value);
      codeBadge.textContent='Nội dung chuyển khoản: '+donateCode;

      const onPaymentConfirmed=(row)=>{
        if(isPaid)return;
        clearInterval(pollTimer);isPaid=true;paidAmount=Number(row?.amount)||0;
        try{localStorage.removeItem(DONATE_CODE_KEY);}catch(e){}
        const moneyText=paidAmount>0?(' ('+paidAmount.toLocaleString('vi-VN')+'đ)'):'';
        codeBadge.innerHTML='<span style="color:#22c55e;font-size:14px">✅ Đã nhận thành công'+moneyText+'! Chân thành cảm ơn bạn!</span>';
        sub.textContent='Giao dịch '+donateCode+' đã được ghi nhận tự động. Hãy để lại lời nhắn bên dưới nhé!';
        msgBox.hidden=false;
        msgInput.placeholder='Quét QR thành công! Nhập lời nhắn của bạn và bấm Gửi...';
        msgInput.focus();toast('🎉 Đã nhận được ủng hộ'+moneyText+'! Cảm ơn bạn rất nhiều!');
      };
      pollTimer=setInterval(async()=>{
        if(!document.getElementById('qcQrZoomModal')){clearInterval(pollTimer);return;}
        try{
          const res=await fetch(`https://${sbHost}/rest/v1/donate_logs?order_code=ilike.*${donateCode}*&status=eq.PAID&order=created_at.desc&limit=1`,{
            headers:{'apikey':sbKey,'Authorization':'Bearer '+sbKey}
          });
          const rows=await res.json();
          if(Array.isArray(rows)&&rows.length>0)onPaymentConfirmed(rows[0]);
        }catch(e){}
      },2500);
    }catch(e){clearTimeout(timeoutId);switchToStaticQr('Quét mã QR bên trên để ủng hộ');}
  })();

  sendMsgBtn.addEventListener('click',async()=>{
    if(!isPaid)return toast('Bạn cần hoàn tất chuyển khoản trước khi gửi lời nhắn ủng hộ.');
    const clean=String(msgInput.value||'').replace(/[\s\u00A0\u200B-\u200D\uFEFF]+/g,' ').trim();
    if(!clean)return toast('Hãy nhập lời nhắn trước khi bấm Gửi nhé!');
    sendMsgBtn.disabled=true;sendMsgBtn.textContent='Đang gửi...';
    const sender=window.quizCraftSession?.name||window.quizCraftSession?.email||'Người ủng hộ ẩn danh';
    const safeClean=clean.replace(/\[?\s*đã\s*ủng\s*hộ[^\]]*\]?/gi,'').trim();
    try{
      const res=await fetch(`https://${sbHost}/rest/v1/gop_y`,{
        method:'POST',
        headers:{
          'apikey':sbKey,'Authorization':'Bearer '+sbKey,
          'Content-Type':'application/json','Prefer':'return=representation'
        },
        body:JSON.stringify({
          nguoi_gui:sender,
          user_id:String(window.quizCraftSession?.uuid||window.quizCraftSession?.email||'').trim().toLowerCase(),
          so_sao:5,
          noi_dung:safeClean||'Cảm ơn tác giả!',
          ten_de:'',
          da_ung_ho:true,
          donate_amount:Math.max(0,Number(paidAmount)||0)
        })
      });
      if(!res.ok)throw new Error('HTTP '+res.status);
      try{
        const created=await res.json();
        const row=Array.isArray(created)?created[0]:created;
        if(row&&row.id!=null){
          const mine=JSON.parse(localStorage.getItem('qc-my-feedback-posts-v1')||'{}');
          mine[String(row.id)]={createdAt:row.thoi_gian?new Date(row.thoi_gian).getTime():Date.now()};
          localStorage.setItem('qc-my-feedback-posts-v1',JSON.stringify(mine));
        }
      }catch(e){}
      msgInput.disabled=true;
      sendMsgBtn.textContent='Đã gửi ✓';
      toast('💖 Đã gửi lời nhắn ủng hộ lên bảng Góp ý! Cảm ơn bạn!');
    }catch(err){
      sendMsgBtn.disabled=false;sendMsgBtn.textContent='Gửi lời nhắn';
      toast('Không gửi được lời nhắn lúc này.');
    }
  });
  msgInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();sendMsgBtn.click();}});

  const btnWrap=document.createElement('div');btnWrap.style.cssText='display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:14px';
  const toggleOrigBtn=document.createElement('button');toggleOrigBtn.type='button';toggleOrigBtn.className='button button-ghost';toggleOrigBtn.textContent='Xem mã gốc';
  toggleOrigBtn.style.cssText='min-height:42px;padding:0 14px;font-size:12.5px';
  let showingStatic=false;
  const setStaticStyle=(isStatic)=>{
    img.style.width=isStatic?'min(100%,340px)':'min(100%,360px)';
    img.style.maxHeight=isStatic?'62vh':'60vh';
    img.style.padding=isStatic?'0':'8px';
    img.style.background=isStatic?'transparent':'#fff';
    img.style.boxShadow=isStatic?'none':'var(--small-shadow)';
  };
  toggleOrigBtn.addEventListener('click',()=>{
    showingStatic=!showingStatic;
    if(showingStatic){
      fallbackLocked=true;isDynamicActive=false;
      qrLoader.remove();img.hidden=false;img.src=staticFullQrUrl;
      setStaticStyle(true);
      codeBadge.textContent='Đang hiển thị mã QR gốc';
      toggleOrigBtn.textContent='Xem mã động';
    }else{
      fallbackLocked=false;isDynamicActive=true;
      qrLoader.remove();img.hidden=false;img.src=buildDynamicQr(msgInput.value);
      setStaticStyle(false);
      codeBadge.textContent='Nội dung chuyển khoản: '+donateCode;
      toggleOrigBtn.textContent='Xem mã gốc';
    }
  });

  const saveImgBtn=document.createElement('button');saveImgBtn.type='button';saveImgBtn.className='button button-ghost';saveImgBtn.textContent='Lưu ảnh';
  saveImgBtn.style.cssText='min-height:42px;padding:0 14px;font-size:12.5px';
  saveImgBtn.addEventListener('click',async()=>{
    saveImgBtn.disabled=true;saveImgBtn.textContent='Đang lưu...';
    try{
      const res=await fetch(staticFullQrUrl);
      const blob=await res.blob();
      const url=URL.createObjectURL(blob);
      const a=document.createElement('a');a.href=url;a.download='Quiz-Craft-QR-Ho-Viet-Su.jpg';
      document.body.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),1500);
      toast('Đã lưu ảnh mã QR gốc về thiết bị!');
    }catch(e){
      window.open(staticFullQrUrl,'_blank','noopener,noreferrer');
      toast('Đã mở ảnh gốc ở tab mới để bạn nhấn giữ / lưu ảnh.');
    }finally{
      saveImgBtn.disabled=false;saveImgBtn.textContent='Lưu ảnh';
    }
  });

  const closeZoom=document.createElement('button');closeZoom.type='button';closeZoom.className='button button-primary qc-export-close-btn';closeZoom.textContent=t('donateModal.closeBtn');
  const close=()=>{if(overlay.classList.contains('is-closing'))return;clearInterval(pollTimer);document.removeEventListener('keydown',onKey,true);const exportDoneModal=document.getElementById('qcExportSuccessModal');if(exportDoneModal)exportDoneModal.style.display='';overlay.classList.add('is-closing');setTimeout(()=>overlay.remove(),220);};
  const onKey=e=>{if(e.key==='Escape'){e.stopImmediatePropagation();close();}};
  closeZoom.addEventListener('click',close);backdrop.addEventListener('click',close);document.addEventListener('keydown',onKey,true);
  btnWrap.append(toggleOrigBtn,saveImgBtn,closeZoom);card.append(head,qrLoader,img,codeBadge,sub,msgBox,btnWrap);overlay.append(backdrop,card);document.body.append(overlay);
  closeZoom.focus();
}
function qcGetDailyRatingQuota(){
  const d=new Date(),day=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const uid=String(window.quizCraftSession?.uuid||window.quizCraftSession?.email||getGuestId()||'guest').trim().toLowerCase();
  const key='qc-rating-limit-'+uid+'-'+day;
  let count=0;try{count=Math.max(0,parseInt(localStorage.getItem(key)||'0',10)||0);}catch(e){}
  return{count,remaining:Math.max(0,3-count),increment(){count++;try{localStorage.setItem(key,String(count));}catch(e){}}};
}
function showExportSuccessModal(summaryText){
  window.__qcExportingLockGraphics=false;
  document.body.classList.remove('qc-export-eco-mode');
  window.__qcSuspendHeavyWatchers=false;
  const restoreGfx=window.__qcUserGraphicsBeforeExport||(()=>{try{return localStorage.getItem('qc-graphics-mode')||'';}catch(e){return '';}})()||'high';
  window.__qcUserGraphicsBeforeExport='';
  if(window.QCPerfBoost?.applyMode)window.QCPerfBoost.applyMode(restoreGfx,{persist:false});
  document.dispatchEvent(new Event('qc-export-eco-mode-change'));
  const old=document.getElementById('qcExportSuccessModal');if(old)old.remove();
  const quota=qcGetDailyRatingQuota();
  const qrBase='https://hxcyjzjzkjxkaodrxlvm.'+'supabase.co/storage/v1/object/sign/donate/';
  const staticCompactQr=qrBase+'donate1.jpg?token=eyJraWQiOiI5ODQzNTYyZi1iYTM2LTQyYTgtYmZhNi1hYzM3OTJmYzI1YzQiLCJhbGciOiJFUzI1NiJ9.'+'eyJ1cmwiOiJkb25hdGUvZG9uYXRlMS5qcGciLCJzY29wZSI6ImRvd25sb2FkIiwiaWF0IjoxNzk1OTQ4MjEyLCJleHAiOjMzMzMxOTQ4MjEyfQ.'+'nPys4igMbI2ipnS2fjYNGpfUsk9_HMiR1U9mV1fsJ8eaCANXORO2R7ZsoyXC9cw9z9qbAWBAksH_8R0zybUP0Q';
  const staticFullQr=qrBase+'donate.jpg?token=eyJraWQiOiI5ODQzNTYyZi1iYTM2LTQyYTgtYmZhNi1hYzM3OTJmYzI1YzQiLCJhbGciOiJFUzI1NiJ9.'+'eyJ1cmwiOiJkb25hdGUvZG9uYXRlLmpwZyIsInNjb3BlIjoiZG93bmxvYWQiLCJpYXQiOjE3OTYzOTkxMzcsImV4cCI6MzMzMzIzOTkxMzd9.'+'iiO9R-vRLVFl5wXsZCGpB_uThG1lMpKoIRrE4XTfaw3eFWyIZsuERPSLFQW93hBvi1Ur8eHN2DnUO0ijl-77LA';

  const overlay=document.createElement('div');overlay.id='qcExportSuccessModal';overlay.className='modal';overlay.style.zIndex='290000';
  const backdrop=document.createElement('div');backdrop.className='modal-backdrop';
  if(!document.getElementById('qcForceHighSuccessModalStyle')){
    const st=document.createElement('style');
    st.id='qcForceHighSuccessModalStyle';
    st.textContent=`
      #qcExportSuccessModal .modal-backdrop {
        backdrop-filter: blur(10px) !important;
        -webkit-backdrop-filter: blur(10px) !important;
        background: rgba(4, 9, 20, 0.76) !important;
      }
      #qcExportSuccessModal .qc-export-done-card {
        backdrop-filter: blur(16px) !important;
        box-shadow: 0 26px 75px rgba(0, 0, 0, 0.72), 0 0 36px rgba(56, 189, 248, 0.2) !important;
        animation: qcDoneModalIn 0.3s cubic-bezier(.16, 1, .3, 1) both !important;
      }
      #qcExportSuccessModal .qc-export-done-card::before {
        opacity: 1 !important;
        display: block !important;
      }
      @keyframes qcDoneModalIn {
        from { opacity: 0; transform: scale(.94) translateY(12px); }
        to { opacity: 1; transform: scale(1) translateY(0); }
      }
    `;
    document.head.appendChild(st);
  }
  const card=document.createElement('section');card.className='qc-export-done-card qc-orbit-card';card.dataset.forceHighGfx='1';card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-labelledby','qcExportDoneTitle');
  qcAttachSmartBorderGlow(card);
  const title=document.createElement('h2');title.id='qcExportDoneTitle';title.textContent=t('exportDone.title');title.style.cssText='margin:0;font:700 22px "Be Vietnam Pro",system-ui,sans-serif;color:var(--primary)';
  const body=document.createElement('div');body.className='qc-export-done-body';
  const copy=document.createElement('div');copy.className='qc-export-done-copy';
  copy.innerHTML='<p style="margin:0 0 8px"><strong>'+escapeHtml(t('exportDone.lead'))+'</strong>'+(summaryText?' ('+escapeHtml(summaryText)+')':'')+' '+escapeHtml(t('exportDone.body1'))+'</p><p style="margin:0">'+escapeHtml(t('exportDone.body2'))+'</p>';
  const qrBox=document.createElement('div');qrBox.className='qc-export-done-qr';qrBox.title=t('exportDone.qrZoom');qrBox.setAttribute('role','button');qrBox.tabIndex=0;
  const qrImg=document.createElement('img');qrImg.alt=t('exportDone.qrCaption');qrImg.title=t('exportDone.qrZoom');qrImg.src=staticCompactQr;
  const qrCap=document.createElement('small');qrCap.textContent=t('exportDone.qrCaption');
  qrBox.append(qrImg,qrCap);
  qrBox.addEventListener('click',()=>openDonateQrZoomModal(staticFullQr));
  qrBox.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openDonateQrZoomModal(staticFullQr);}});
  body.append(copy,qrBox);

  const feedbackWrap=document.createElement('div');feedbackWrap.className='qc-feedback-wrap';feedbackWrap.hidden=true;
  const feedbackRow=document.createElement('div');feedbackRow.className='qc-feedback-row';
  const noteInput=document.createElement('input');noteInput.type='text';noteInput.className='qc-export-feedback-input';noteInput.maxLength=300;
  const sendFeedbackBtn=document.createElement('button');sendFeedbackBtn.type='button';sendFeedbackBtn.className='qc-feedback-send-btn';sendFeedbackBtn.textContent=t('exportDone.sendBtn');
feedbackRow.append(noteInput,sendFeedbackBtn);
const feedbackMeta=document.createElement('div');feedbackMeta.className='qc-feedback-meta';
const hideNameLabel=document.createElement('label');hideNameLabel.className='qc-hide-name-label';
const hideNameCheck=document.createElement('input');hideNameCheck.type='checkbox';
const hideNameText=document.createElement('span');hideNameText.textContent=t('exportDone.hideName');
hideNameLabel.append(hideNameCheck,hideNameText);
const feedbackPageLink=document.createElement('a');
feedbackPageLink.className='qc-feedback-page-link';
feedbackPageLink.href='feedback.html';
feedbackPageLink.target='_blank';
feedbackPageLink.rel='noopener noreferrer';
feedbackPageLink.textContent=t('exportDone.feedbackLink');
  feedbackMeta.append(hideNameLabel,feedbackPageLink);
  feedbackWrap.append(feedbackRow,feedbackMeta);
  const maskSenderName=(raw)=>{
    const clean=String(raw||'Người dùng ẩn danh').trim();
    if(!hideNameCheck.checked)return clean;
    const base=clean.includes('@')?clean.split('@')[0]:clean;
    if(base.length<=1)return '*';
    if(base.length===2)return base[0]+'*';
    return base[0]+'***'+base.slice(-1);
  };
  const actions=document.createElement('div');actions.className='qc-export-footer';
  const starGroup=document.createElement('div');starGroup.className='qc-star-group';starGroup.setAttribute('aria-label','Đánh giá trải nghiệm');
  let selectedRating=0,userClickedStar=false,feedbackSent=false;
  const starMessages={
    1:'Rất tiếc vì trải nghiệm chưa tốt 😢 Hãy để lại góp ý giúp mình cải thiện nhé!',
    2:'Cảm ơn phản hồi của bạn! Mình sẽ cố gắng nâng cấp tốt hơn 🙏',
    3:'Cảm ơn bạn đã đánh giá 3 sao! Nếu có ý tưởng gì cứ nhắn bên trên nhé ✨',
    4:'Cảm ơn bạn rất nhiều vì 4 sao! Chúc thầy cô và các bạn dạy tốt học tốt 💙',
    5:'Tuyệt vời! Cảm ơn bạn đã tặng 5 sao cho Quiz Craft! 🌟💚'
  };
  const starPlaceholders={
    1:'Bạn gặp lỗi hay điều gì chưa hài lòng? Kể cho tác giả biết nhé (không bắt buộc)...',
    2:'Điểm nào còn bất tiện khiến bạn chưa ưng ý? Góp ý giúp mình nhé (không bắt buộc)...',
    3:'Bạn muốn Quiz Craft cải thiện thêm tính năng gì? (không bắt buộc)...',
    4:'Cảm ơn 4 sao! Bạn có gợi ý nhỏ nào để web đạt điểm 10 không? (không bắt buộc)...',
    5:'Cảm ơn 5 sao! Để lại lời nhắn hoặc ý tưởng mới cho tác giả nhé (không bắt buộc)...'
  };
  const cleanFeedbackText=(raw)=>String(raw||'').replace(/\[?\s*đã\s*ủng\s*hộ[^\]]*\]?/gi,'').replace(/[\s\u00A0\u200B-\u200D\uFEFF]+/g,' ').trim();
  const sendFeedbackToCreator=async(rating,comment)=>{
    const cleanComment=cleanFeedbackText(comment);
    // Nếu chỉ toàn dấu cách/khoảng trắng vô hình: coi như trống, không gửi SQL và không trừ lượt
    if(feedbackSent||!cleanComment)return false;
    if(qcGetDailyRatingQuota().remaining<=0){
      toast('Mỗi tài khoản chỉ được gửi lời nhắn góp ý tối đa 3 lần trong 1 ngày.');
      return false;
    }
    feedbackSent=true;
    const rawSender=window.quizCraftSession?.name||window.quizCraftSession?.email||'Người dùng ẩn danh';
    const sender=maskSenderName(rawSender);
    const sbHost='hxcyjzjzkjxkaodrxlvm'+'.supabase.co';
    const res=await fetch('https://'+sbHost+'/rest/v1/gop_y',{
      method:'POST',
      headers:{
        'apikey':'sb_publishable_Q6T4cyYP1S00zNjbU-5nEQ_kEePXGyC',
        'Authorization':'Bearer sb_publishable_Q6T4cyYP1S00zNjbU-5nEQ_kEePXGyC',
        'Content-Type':'application/json',
        'Prefer':'return=representation'
      },
      body:JSON.stringify({
        nguoi_gui:sender,
        user_id:String(window.quizCraftSession?.uuid||window.quizCraftSession?.email||'').trim().toLowerCase(),
        so_sao:Number(rating)||5,
        noi_dung:cleanComment,
        ten_de:'',
        donate_amount:0
      })
    });
    if(!res.ok){const msg=await res.text().catch(()=>'');feedbackSent=false;throw new Error('Lỗi '+res.status+': '+msg);}
    try{
      const created=await res.json();
      const row=Array.isArray(created)?created[0]:created;
      if(row&&row.id!=null){
        const mine=JSON.parse(localStorage.getItem('qc-my-feedback-posts-v1')||'{}');
        mine[String(row.id)]={createdAt:row.thoi_gian?new Date(row.thoi_gian).getTime():Date.now()};
        localStorage.setItem('qc-my-feedback-posts-v1',JSON.stringify(mine));
      }
    }catch(e){}
    quota.increment();
    return true;
  };
  const triggerSendFeedback=async()=>{
    if(feedbackSent)return;
    const comment=cleanFeedbackText(noteInput.value);
    const rating=selectedRating||5;
    // Trường hợp 1: Để trống ô góp ý -> Cảm ơn trên màn hình, không lưu SQL, không trừ lượt
    if(!comment){
      feedbackSent=true;
      sendFeedbackBtn.disabled=true;
      sendFeedbackBtn.textContent='Đã ghi nhận ✓';
      noteInput.disabled=true;
      toast('Cảm ơn bạn đã đánh giá '+rating+' sao cho Quiz Craft! 💚');
      return;
    }
    // Trường hợp 2: Có nhập lời nhắn -> Kiểm tra giới hạn 3 lần/ngày rồi gửi lên SQL
    if(qcGetDailyRatingQuota().remaining<=0){
      toast('Bạn đã dùng hết 3 lượt gửi lời nhắn góp ý trong hôm nay.');
      return;
    }
    sendFeedbackBtn.disabled=true;
    sendFeedbackBtn.textContent='Đang gửi...';
    try{
      await sendFeedbackToCreator(rating,comment);
      sendFeedbackBtn.textContent='Đã gửi ✓';
      noteInput.disabled=true;
      toast('Đã gửi góp ý '+rating+' sao thành công! (Còn '+qcGetDailyRatingQuota().remaining+'/3 lượt hôm nay) 💚');
    }catch(e){
      sendFeedbackBtn.disabled=false;
      sendFeedbackBtn.textContent='Gửi đi';
      toast(e.message||'Không gửi được góp ý.');
    }
  };
  sendFeedbackBtn.addEventListener('click',triggerSendFeedback);
  noteInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();triggerSendFeedback();}});
  const starColors={1:'#ef4444',2:'#f97316',3:'#eab308',4:'#84cc16',5:'#facc15'};
  const starFaces={0:'🙂',1:'😞',2:'🙁',3:'😐',4:'🙂',5:'🤩'};
  const playMoodSound=(level)=>{
    if(!soundOn)return;
    try{
      const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
      const ctx=new C(),now=ctx.currentTime;
      const presets={
        1:{type:'sawtooth',notes:[310,255,195],step:.13,dur:.22,vol:.11},
        2:{type:'triangle',notes:[330,277],step:.12,dur:.18,vol:.13},
        3:{type:'sine',notes:[440,440],step:.11,dur:.14,vol:.12},
        4:{type:'triangle',notes:[523.25,659.25,783.99],step:.085,dur:.17,vol:.14},
        5:{type:'sine',notes:[587.33,739.99,880,1174.66],step:.07,dur:.22,vol:.16}
      };
      const cfg=presets[level]||presets[4];
      cfg.notes.forEach((freq,idx)=>{
        const at=now+idx*cfg.step,o=ctx.createOscillator(),g=ctx.createGain();
        o.type=cfg.type;
        o.frequency.setValueAtTime(freq,at);
        if(level===1)o.frequency.exponentialRampToValueAtTime(Math.max(110,freq*0.82),at+cfg.dur);
        g.gain.setValueAtTime(.0001,at);
        g.gain.exponentialRampToValueAtTime(cfg.vol,at+.015);
        g.gain.exponentialRampToValueAtTime(.0001,at+cfg.dur);
        o.connect(g);g.connect(ctx.destination);
        o.start(at);o.stop(at+cfg.dur+.02);
      });
      setTimeout(()=>{try{ctx.close();}catch(e){}},1200);
    }catch(e){}
  };
  const faceBadge=document.createElement('button');faceBadge.type='button';faceBadge.className='qc-rating-face';faceBadge.textContent=starFaces[0];faceBadge.title='Nhấn để nghe biểu cảm';faceBadge.setAttribute('aria-label','Biểu cảm đánh giá');
  faceBadge.addEventListener('click',()=>{
    const mood=selectedRating||4;
    faceBadge.classList.remove('is-bounce');void faceBadge.offsetWidth;faceBadge.classList.add('is-bounce');
    playMoodSound(mood);
  });
  const starBtns=[];
  const paintStars=(count,animate=false)=>{
    const color=starColors[count]||'#facc15';
    starGroup.style.setProperty('--star-color',color);
    starBtns.forEach((b,idx)=>{
      const active=idx<count;
      b.classList.toggle('is-active',active);
      if(animate&&active){
        b.style.setProperty('--star-delay',(idx*0.045)+'s');
        b.classList.remove('is-pop');void b.offsetWidth;b.classList.add('is-pop');
      }
    });
    faceBadge.textContent=starFaces[count]||starFaces[0];
    faceBadge.classList.toggle('is-active',count>0);
    if(animate){faceBadge.classList.remove('is-bounce');void faceBadge.offsetWidth;faceBadge.classList.add('is-bounce');}
  };
  for(let i=1;i<=5;i++){
    const sb=document.createElement('button');sb.type='button';sb.className='qc-star-btn';sb.textContent='★';sb.title='Đánh giá '+i+' sao';sb.setAttribute('aria-label','Đánh giá '+i+' sao');
    sb.addEventListener('mouseenter',()=>paintStars(i,false));
    sb.addEventListener('mouseleave',()=>paintStars(selectedRating,false));
    sb.addEventListener('click',()=>{
      if(qcGetDailyRatingQuota().remaining<=0){
        toast('Bạn đã đạt giới hạn 3 lần đánh giá trong hôm nay (0/3 lượt còn lại).');
        feedbackWrap.hidden=false;
        noteInput.disabled=true;
        sendFeedbackBtn.disabled=true;
        noteInput.placeholder='Bạn đã hết 3 lượt đánh giá hôm nay — bấm "Đưa tới góp ý ↗" để xem trang góp ý.';
        return;
      }
      selectedRating=i;userClickedStar=true;paintStars(i,true);playMoodSound(i);
      feedbackWrap.hidden=false;
      noteInput.placeholder=starPlaceholders[i];
      toast(starMessages[i]+' (Còn '+qcGetDailyRatingQuota().remaining+'/3 lượt hôm nay)');
    });
    starBtns.push(sb);starGroup.append(sb);
  }
  starGroup.append(faceBadge);
  const closeBtn=document.createElement('button');closeBtn.type='button';closeBtn.className='button button-primary qc-export-close-btn';closeBtn.textContent=t('donateModal.closeBtn');
  const close=()=>{
    if(document.getElementById('qcQrZoomModal')||overlay.classList.contains('is-closing'))return;
    document.removeEventListener('keydown',onKey);
    const comment=cleanFeedbackText(noteInput.value);
    if(!userClickedStar){
      selectedRating=5;
      toast('Cảm ơn bạn đã tin dùng Quiz Craft! ⭐⭐⭐⭐⭐');
    }else if(!feedbackSent&&comment){
      sendFeedbackToCreator(selectedRating,comment).catch(()=>{});
      toast('Đã gửi góp ý '+selectedRating+' sao tới tác giả. Cảm ơn bạn! 💚');
    }
    overlay.classList.add('is-closing');
    setTimeout(()=>overlay.remove(),220);
  };
  const onKey=e=>{if(e.key==='Escape'&&!document.getElementById('qcQrZoomModal'))close();};
  closeBtn.addEventListener('click',close);backdrop.addEventListener('click',close);document.addEventListener('keydown',onKey);
  actions.append(starGroup,closeBtn);
  card.append(title,body,feedbackWrap,actions);overlay.append(backdrop,card);document.body.append(overlay);
  if(typeof qcPlayUiSound==='function')qcPlayUiSound('success');
  if(!document.getElementById('qcExportDoneFxStyle')){
    const fxSt=document.createElement('style');
    fxSt.id='qcExportDoneFxStyle';
    fxSt.textContent='@keyframes qcExportBurst{0%{opacity:0;transform:translate(-50%,-50%) scale(.4) rotate(0deg)}14%{opacity:1}100%{opacity:0;transform:translate(calc(-50% + var(--fx-x)),calc(-50% + var(--fx-y))) scale(1) rotate(var(--fx-r))}}';
    document.head.append(fxSt);
  }
  const fireExportCelebration=()=>{
    if(!overlay.isConnected)return;
    const fxLayer=document.createElement('div');
    fxLayer.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:295000;overflow:hidden';
    const cols=['#38bdf8','#34d399','#facc15','#f472b6','#a78bfa','#fb923c','#ef4444','#ffffff'];
    for(let i=0;i<84;i++){
      const sp=document.createElement('span');
      const ang=(Math.PI*2*i/84)+(Math.random()*0.18-0.09);
      const dist=110+Math.random()*260;
      const dx=Math.cos(ang)*dist;
      const dy=Math.sin(ang)*dist+55;
      const delay=(Math.random()*0.22).toFixed(2);
      const col=cols[i%cols.length];
      sp.style.cssText=`position:absolute;left:50%;top:48%;width:${6+i%4}px;height:${11+i%5}px;border-radius:3px;background:${col};box-shadow:0 0 10px ${col};--fx-x:${dx.toFixed(0)}px;--fx-y:${dy.toFixed(0)}px;--fx-r:${240+(i%6)*120}deg;animation:qcExportBurst 1.85s cubic-bezier(.14,.74,.25,1) ${delay}s both`;
      fxLayer.append(sp);
    }
    overlay.append(fxLayer);
    setTimeout(()=>fxLayer.remove(),2200);
  };
  fireExportCelebration();
  setTimeout(fireExportCelebration,520);
  closeBtn.focus();
}
function qcSyncBulkSelectionUI(cachedVisList){
  if(!window.__qcBankAdvState)window.__qcBankAdvState={selectMode:false,selectedIds:new Set(),lastClickedIdx:-1};
  const adv=window.__qcBankAdvState;
  const bulkBar=document.getElementById('bulkActionBar');
  if(!bulkBar)return;
  bulkBar.hidden=!adv.selectMode;
  if(!adv.selectMode){
    el.questionList?.querySelectorAll('.question-item.is-multi-selected').forEach(n=>n.classList.remove('is-multi-selected'));
    el.questionList?.querySelectorAll('.q-select-check').forEach(c=>c.remove());
    return;
  }
  const cntEl=document.getElementById('bulkSelectedCount');if(cntEl)cntEl.textContent=t('bulk.selected',{count:adv.selectedIds.size});
  const selAllBtn=document.getElementById('bulkSelectAllBtn');
  const visList=cachedVisList||bankVisibleQuestions();
  if(selAllBtn){
    const allVisSelected=visList.length>0&&visList.every(x=>adv.selectedIds.has(x.q.id));
    selAllBtn.textContent=allVisSelected?'☑️ Bỏ chọn tất cả':'⬜ Chọn tất cả ('+visList.length+')';
  }
  const shufBtn=document.getElementById('bulkShuffleBtn');
  const selectedQs=questions.filter(q=>adv.selectedIds.has(q.id));
  if(shufBtn){
    const hasChoiceQ=selectedQs.some(q=>q.type==='multiple'||q.type==='truefalse');
    const canSwapOrder=selectedQs.length>=2;
    shufBtn.hidden=!(hasChoiceQ||canSwapOrder);
    shufBtn.textContent=selectedQs.length===1?'🔀 Đảo đáp án':'🔀 Đảo câu & đáp án';
  }
  el.questionList?.querySelectorAll('.question-item').forEach(card=>{
    const checked=adv.selectedIds.has(card.dataset.questionId);
    card.classList.toggle('is-multi-selected',checked);
    const chk=card.querySelector('.q-select-check');
    if(chk)chk.checked=checked;
  });
}

function renderBank(){
  navigatorQuestionIdsKey='';
  navigatorQuestionIdsDirty=true;
  bankNodeByQuestionId.clear();
  if(!window.__qcBankAdvState)window.__qcBankAdvState={selectMode:false,selectedIds:new Set(),lastClickedIdx:-1};
  const adv=window.__qcBankAdvState;
  const qIdSet=new Set(questions.map(q=>q.id));
  adv.selectedIds=new Set([...adv.selectedIds].filter(id=>qIdSet.has(id)));
  const prevCount=el.questionCount.textContent;
  el.questionCount.textContent=String(questions.length);el.bankCount.textContent=String(questions.length);
  if(prevCount!==String(questions.length)){const statCard=el.questionCount.closest('.stat-card');if(statCard){statCard.classList.remove('is-bumped');void statCard.offsetWidth;statCard.classList.add('is-bumped');}}
  refreshBankFilterOptions();
  el.questionList.replaceChildren();el.emptyBank.hidden=questions.length>0;
  el.startQuizBtnEmpty.hidden=!questions.length;
  const bankPanelCheck=document.querySelector('.bank-panel');
  const isCollapsedMode=!!(bankPanelCheck&&bankPanelCheck.classList.contains('is-collapsed'));
  let visible=bankVisibleQuestions();
  qcSyncBulkSelectionUI(visible);
  if(isCollapsedMode){
    recentQuestionIds=recentQuestionIds.filter(id=>questions.some(q=>q.id===id));
    if(!recentQuestionIds.length)recentQuestionIds=questions.slice(0,2).map(q=>q.id);
    const collapsedIds=[];
    if(editingId&&questions.some(q=>q.id===editingId))collapsedIds.push(editingId);
    for(const id of recentQuestionIds){if(!collapsedIds.includes(id))collapsedIds.push(id);if(collapsedIds.length>=2)break;}
    if(!collapsedIds.length&&questions.length)collapsedIds.push(questions[0].id);
    const recentSet=new Set(collapsedIds);
    visible=visible.filter(item=>recentSet.has(item.q.id));
  }

  const partNumberById=new Map();
  const partCounts=Object.create(null);
  questions.forEach(question=>{
    const kind=typeOf(question);
    partCounts[kind]=(partCounts[kind]||0)+1;
    partNumberById.set(question.id,partCounts[kind]);
  });
  visible.forEach(({q,index})=>{
    const promptPlain=cleanQuestionPrompt(q.prompt)||'';
    const isLongInCollapsed=isCollapsedMode&&(promptPlain.length>150||promptPlain.split('\n').length>3);
    const isMultiChecked=adv.selectMode&&adv.selectedIds.has(q.id);
    const item=document.createElement('article');item.className='question-item'+(editingId===q.id?' is-current-edit':'')+(isMultiChecked?' is-multi-selected':'')+(isLongInCollapsed?' is-long-collapsed':'');item.dataset.questionId=q.id;item.dataset.qIndex=String(index);item.tabIndex=0;item.setAttribute('role','button');item.setAttribute('aria-label','Mở câu hỏi '+(index+1)+' để chỉnh sửa');
    bankNodeByQuestionId.set(String(q.id),item);
    const canDragBank=(document.getElementById('bankGroupMode')?.value||'none')==='none'&&(document.getElementById('bankSort')?.value||'original')==='original'&&!adv.selectMode;
    if(canDragBank){
      item.draggable=true;
      item.addEventListener('dragstart',e=>{item.classList.add('is-dragging-row');e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/qc-q-id',q.id);e.dataTransfer.setData('text/qc-q-type',typeOf(q));});
      item.addEventListener('dragend',()=>{item.classList.remove('is-dragging-row');el.questionList.querySelectorAll('.question-item').forEach(x=>x.classList.remove('is-drag-over-top','is-drag-over-bottom'));});
      item.addEventListener('dragover',e=>{
        const dragType=e.dataTransfer.types.includes('text/qc-q-type')?window.__qcDraggingQType:'';
        if(dragType&&dragType!==typeOf(q))return;
        e.preventDefault();const rect=item.getBoundingClientRect();
        item.classList.toggle('is-drag-over-top',e.clientY<rect.top+rect.height/2);
        item.classList.toggle('is-drag-over-bottom',e.clientY>=rect.top+rect.height/2);
      });
      item.addEventListener('dragleave',()=>item.classList.remove('is-drag-over-top','is-drag-over-bottom'));
      item.addEventListener('drop',async e=>{
        e.preventDefault();const fromId=e.dataTransfer.getData('text/qc-q-id');
        if(!fromId||fromId===q.id)return;
        const fromIdx=questions.findIndex(x=>x.id===fromId),toIdx=questions.findIndex(x=>x.id===q.id);
        if(fromIdx<0||toIdx<0||typeOf(questions[fromIdx])!==typeOf(questions[toIdx]))return toast('Chỉ có thể đổi vị trí giữa các câu hỏi cùng loại!');
        const [moved]=questions.splice(fromIdx,1);questions.splice(toIdx,0,moved);
        await save();renderBank();syncNavigator();toast('Đã cập nhật thứ tự câu hỏi.');
      });
      item.addEventListener('mousedown',()=>{window.__qcDraggingQType=typeOf(q);});
    }
    const top=document.createElement('div');top.className='question-item-top';
    const n=document.createElement('span');n.className='question-number';
    if(adv.selectMode){
      const chk=document.createElement('input');chk.type='checkbox';chk.className='q-select-check';chk.checked=adv.selectedIds.has(q.id);
      chk.addEventListener('click',e=>{
        e.stopPropagation();
        if(e.shiftKey&&adv.lastClickedIdx>=0){
          const start=Math.min(adv.lastClickedIdx,index),end=Math.max(adv.lastClickedIdx,index);
          for(let k=start;k<=end;k++)if(questions[k])adv.selectedIds.add(questions[k].id);
        }else{
          if(chk.checked)adv.selectedIds.add(q.id);else adv.selectedIds.delete(q.id);
        }
        adv.lastClickedIdx=index;qcSyncBulkSelectionUI();
      });
      n.append(chk);
    }
    const partNum=partNumberById.get(q.id)||1;
    n.append(document.createTextNode(t('bank.questionNumber',{number:partNum})+(levelMark(q)?' ['+levelMark(q)+']':'')));
    const actions=document.createElement('div');actions.className='item-actions';
    const edit=document.createElement('button');edit.className='text-button';edit.type='button';edit.dataset.editId=q.id;edit.textContent=t('actions.edit');
    const del=document.createElement('button');del.className='text-button delete';del.type='button';del.dataset.deleteId=q.id;del.textContent=t('actions.delete');
    actions.append(edit,del);top.append(n,actions);
    const tag=document.createElement('span');tag.className='type-pill';tag.textContent=label(q.type);
    const prompt=document.createElement('p');prompt.className='question-prompt';prompt.innerHTML=renderRichText(cleanQuestionPrompt(q.prompt)||'Câu hỏi bằng hình ảnh');
    item.append(top,tag,prompt);appendMedia(item,q.media);
    if(q.imageSuggestion){const hint=document.createElement('p');hint.className='json-image-hint';hint.textContent='Gợi ý ảnh cần bổ sung: '+q.imageSuggestion;item.append(hint);}
    const answer=document.createElement('div');answer.className='answer-preview';
    const dot=document.createElement('span');dot.className='answer-dot';
    const text=document.createElement('span');
    if(q.missingAnswer){
      text.textContent=q.answerDetectionStatus==='error'?'Không thể xác định đáp án (lỗi phân tích)':q.answerDetectionStatus==='review'?'Các bộ phân tích chưa thống nhất':'Chưa tìm thấy đáp án';
      text.classList.add('answer-undetermined');
    }else if(q.type==='multiple')text.innerHTML=renderRichText(t('bank.correctAnswer',{letter:LETTERS[q.answer],text:choiceText(q,q.answer)}));
    else if(q.type==='truefalse'){
      const ok=q.statements.filter(s=>s.correct).length;text.textContent=t('bank.tfSummary',{ok});
      const mini=document.createElement('span');mini.className='tf-mini';
      q.statements.forEach((s,j)=>{if(!s.text)return;const sp=document.createElement('span');sp.className=s.correct?'ok':'no';sp.textContent=TF_LETTERS[j]+'. '+(s.correct?'Đ':'S');mini.append(sp);});
      answer.append(dot,text,mini);
    }else if(q.type==='short')text.innerHTML=renderRichText(t('bank.shortAnswer',{text:q.answer}));
    else text.textContent=q.answer?t('bank.referenceAnswer'):t('bank.selfGraded');
    answer.append(dot,text);item.append(answer);
    if(q.explanation||q.explanations?.some(Boolean)){const note=document.createElement('p');note.className='explanation-preview';note.textContent=t('bank.explanationLabel');item.append(note);}
    const footer=document.createElement('div');footer.className='q-item-footer';
    const dotsWrap=document.createElement('div');dotsWrap.className='q-dots-wrap';
    const dotsBtn=document.createElement('button');dotsBtn.type='button';dotsBtn.className='q-dots-btn';dotsBtn.dataset.dotsQid=q.id;dotsBtn.textContent='⋮';dotsBtn.title='Tùy chọn câu hỏi';
    dotsWrap.append(dotsBtn);footer.append(dotsWrap);item.append(footer);
    el.questionList.append(item);
  });
  const bankPanel=document.querySelector('.bank-panel');
  // The tutorial video belongs to the question list, so it always follows
  // the visible five recent questions and moves with the list.
  bankPanel?.querySelector('.bank-collapsed-video')?.remove();
  bankPanel?.querySelector('.bank-collapsed-note')?.remove();
  if(bankPanel&&bankPanel.classList.contains('is-collapsed')){
    recentQuestionIds=recentQuestionIds.filter(id=>questions.some(q=>q.id===id));
    if(!recentQuestionIds.length)recentQuestionIds=questions.slice(-2).reverse().map(q=>q.id);
    const orderedIds=[];
    if(editingId&&questions.some(q=>q.id===editingId))orderedIds.push(editingId);
    for(const id of recentQuestionIds){if(!orderedIds.includes(id))orderedIds.push(id);if(orderedIds.length>=2)break;}
    const recent=new Set(orderedIds);
    [...el.questionList.children].forEach(node=>node.classList.toggle('is-recent-visible',recent.has(node.dataset.questionId)));
    orderedIds.slice().reverse().forEach(id=>{
      const node=[...el.questionList.children].find(item=>item.dataset.questionId===id);
      if(node)el.questionList.prepend(node);
    });
    const video=document.createElement('div');
    video.className='bank-collapsed-video';
    video.innerHTML='<strong>Xem hướng dẫn sử dụng tại đây</strong><div class="video-frame"><iframe loading="lazy" src="https://www.youtube.com/embed/DpU0ALuCAcw" title="Video hướng dẫn Quiz Craft" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>';
    // With no questions this is the first item in the list; otherwise it
    // appears directly after the five visible question cards.
    el.questionList.append(video);
  }else{
    [...el.questionList.children].forEach(node=>node.classList.remove('is-recent-visible'));
  }
  renderAnalytics();
  currentBankEditingNode=bankNodeByQuestionId.get(String(editingId||''))||null;
  window.__qcRefreshEditorLiveMirror?.();
  window.__qcRefreshSingleFigureUI?.();
}
