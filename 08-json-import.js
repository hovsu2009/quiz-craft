/* ============================================================
   Quiz Craft — Nhập và chuẩn hóa đề thi từ JSON
   Phần 08 / 12. Nạp theo đúng thứ tự trong README.md.
   ============================================================ */

/* ==================== Automatic JSON import ==================== */
let pendingJsonQuestions=[];
let pendingJsonProject=null;
let pendingJsonProjectSets=[];
let pendingJsonSkipped=0;
let pendingJsonSkipDetails=[];
function setCreationMode(mode){
  const automatic=mode==='auto';
  if(el.autoModeBtn)el.autoModeBtn.textContent='✨ Nhập đề tự động';
  el.manualQuestionEditor.hidden=automatic;el.autoJsonPanel.hidden=!automatic;
  el.manualModeBtn.classList.toggle('button-primary',!automatic);el.manualModeBtn.classList.toggle('button-ghost',automatic);
  el.autoModeBtn.classList.toggle('button-primary',automatic);el.autoModeBtn.classList.toggle('button-ghost',!automatic);
  el.manualModeBtn.setAttribute('aria-pressed',String(!automatic));el.autoModeBtn.setAttribute('aria-pressed',String(automatic));
  if(automatic&&el.autoJsonPanel&&!el.autoJsonPanel.dataset.qcRemade){
    el.autoJsonPanel.dataset.qcRemade='1';
    let aiBox=el.autoJsonPanel.querySelector('.ai-prompt-box,#aiPromptBox,[data-ai-prompt]');
    if(!aiBox&&window.QC_AI_JSON_PROMPT){
      aiBox=document.createElement('div');
      aiBox.id='aiPromptBox';
      aiBox.className='ai-prompt-box qc-ai-prompt-card';
      aiBox.innerHTML=`
        <div class="qc-ai-prompt-top">
          <span class="qc-ai-prompt-title">🤖 Tạo JSON nhanh bằng AI ngoài</span>
          <span class="qc-ai-step-pill">Bước 1</span>
        </div>
        <p class="qc-ai-prompt-desc">Sao chép câu lệnh mẫu, mở ChatGPT hoặc Gemini rồi gửi kèm file đề (PDF, Word, ảnh) để nhận mã JSON.</p>
        <div class="qc-ai-prompt-btns">
          <a href="https://chatgpt.com" target="_blank" rel="noopener noreferrer" class="qc-ext-ai-link">Mở ChatGPT ↗</a>
          <a href="https://google.com" target="_blank" rel="noopener noreferrer" class="qc-ext-ai-link">Mở Gemini ↗</a>
          <button type="button" class="button qc-copy-prompt-btn" id="copyJsonPromptBtn">📋 Sao chép lệnh AI</button>
        </div>
        <pre id="jsonPromptText" hidden></pre>
      `;
      aiBox.querySelector('#jsonPromptText').textContent=window.QC_AI_JSON_PROMPT;
      const cpBtn=aiBox.querySelector('#copyJsonPromptBtn');
      let cpTimer=0;
      cpBtn?.addEventListener('click',async()=>{
        const txt=String(window.QC_AI_JSON_PROMPT||'').trim();
        let ok=false;
        try{await navigator.clipboard.writeText(txt);ok=true;}catch(e){
          const ta=document.createElement('textarea');ta.value=txt;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;opacity:0';document.body.append(ta);ta.select();ok=document.execCommand('copy');ta.remove();
        }
        if(ok){
          clearTimeout(cpTimer);
          cpBtn.textContent='✓ Đã sao chép lệnh AI';
          toast('Đã sao chép câu lệnh AI!');
          cpTimer=setTimeout(()=>{cpBtn.textContent='📋 Sao chép lệnh AI';},2500);
        }
      });
    }
    const restNodes=[...el.autoJsonPanel.children].filter(n=>n!==aiBox);
    if(restNodes.length){
      const bar=document.createElement('div');
      bar.className='qc-auto-mode-switch';
      bar.innerHTML=`<button type="button" class="qc-auto-mode-tab" data-sub="file">📄 Nhập bằng JSON</button>`;
      const filePane=document.createElement('div');
      filePane.style.cssText='display:flex;flex-direction:column;gap:10px';
      restNodes.forEach(n=>filePane.append(n));
      el.autoJsonPanel.prepend(bar);
      el.autoJsonPanel.append(filePane);
      if(aiBox)filePane.prepend(aiBox);
    }
  }
  if(automatic&&el.autoJsonPanel){
    const removeAiVideo=()=>{
      el.autoJsonPanel.querySelectorAll('.json-guide-card,iframe').forEach(n=>{
        const box=n.closest('.json-guide-card')||n.parentElement?.closest('div:not(#autoJsonPanel)')||n;
        if(box&&box!==el.autoJsonPanel)box.remove();
      });
      [...el.autoJsonPanel.querySelectorAll('div,section')].forEach(box=>{
        if(box!==el.autoJsonPanel&&!box.querySelector('textarea,input,#previewJsonBtn,#applyJsonImportBtn,#copyJsonPromptBtn')&&/Video hướng dẫn/i.test(box.textContent||''))box.remove();
      });
    };
    removeAiVideo();
    if(!el.autoJsonPanel.dataset.qcVideoObs){
      el.autoJsonPanel.dataset.qcVideoObs='1';
      new MutationObserver(removeAiVideo).observe(el.autoJsonPanel,{childList:true,subtree:true});
    }
  }
}
function normalizeImportedQuestion(raw,index){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new Error('Dữ liệu câu hỏi không hợp lệ.');
  // Hỗ trợ các cách ghi loại câu phổ biến mà AI đôi khi tự thay đổi.
  const typeKey=String(raw.type||raw.questionType||raw.question_type||raw.loai||raw.loaiCau||'').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
  const aliases={
    multiple:'multiple',multiplechoice:'multiple',mcq:'multiple',choice:'multiple',tracnghiem:'multiple',cauhoitracnghiem:'multiple',
    truefalse:'truefalse',trueorfalse:'truefalse',tf:'truefalse',dungsai:'truefalse',dungsa:'truefalse',
    short:'short',shortanswer:'short',shortresponse:'short',traloi:'short',traloingan:'short',
    essay:'essay',subjective:'essay',longanswer:'essay',tuluan:'essay'
  };
  let type=aliases[typeKey];
  if(!type){
    if(Array.isArray(raw.statements)||Array.isArray(raw.assertions))type='truefalse';
    else if(Array.isArray(raw.options)||Array.isArray(raw.choices)||Array.isArray(raw.answers))type='multiple';
  }
  if(!type)throw new Error('Không nhận diện được loại câu hỏi.');
  const prompt=String(raw.prompt??raw.question??raw.questionText??raw.question_text??raw.content??raw.stem??raw.text??'').trim();
  const explanation=String(raw.explanation??raw.solution??raw.rationale??raw.giaiThich??raw.giai_thich??'');
  const legacyMedia=validMedia(raw.media);
  const mediaItems=(Array.isArray(raw.mediaItems)?raw.mediaItems:Array.isArray(raw.media_items)?raw.media_items:[]).map(validMedia).filter(x=>x.url);
  if(!mediaItems.length&&legacyMedia.url)mediaItems.push(legacyMedia);
  const questionMedia=legacyMedia.url?legacyMedia:(mediaItems[0]||{type:'none',url:''});
  if(!prompt&&!questionMedia.url)throw new Error('Thiếu nội dung câu hỏi.');
  const q={id:'json-'+Date.now()+'-'+index+'-'+Math.random().toString(36).slice(2,7),type,prompt,level:String(raw.level??raw.difficulty??''),explanation,explanationMedia:(Array.isArray(raw.explanationMedia)?raw.explanationMedia:[]).map(validMedia).filter(x=>x.url),needImage:raw.needImage===true||raw.need_image===true,missingAnswer:raw.missingAnswer===true,imageSuggestion:String(raw.imageSuggestion??raw.image_suggestion??''),media:questionMedia,mediaItems};
  if(type==='multiple'){
    const sourceOptions=raw.options??raw.choices??raw.answers;
    if(!Array.isArray(sourceOptions)||sourceOptions.length<2||sourceOptions.length>4)throw new Error('Trắc nghiệm cần từ 2 đến 4 lựa chọn.');
    q.options=sourceOptions.map(x=>String(x&&typeof x==='object'?(x.text??x.label??x.content??x.value??''):x??'').trim());
    q.optionMedia=Array.from({length:q.options.length},(_,i)=>validMedia(raw.optionMedia?.[i]??raw.option_media?.[i]));
    q.explanations=Array.from({length:q.options.length},(_,i)=>String((raw.explanations??raw.optionExplanations??raw.option_explanations)?.[i]??''));
    if(q.options.some((x,i)=>!x&&!q.optionMedia[i].url))throw new Error('Có lựa chọn bị trống.');
    let answer=raw.answer??raw.correctAnswer??raw.correct_answer??raw.answerIndex??raw.answer_index??raw.correctOption??raw.correct_option??raw.key;
    if(answer&&typeof answer==='object')answer=answer.index??answer.value??answer.text??answer.option;
    if(typeof answer==='string'){
      const a=answer.trim();const letter=a.match(/(?:^|\b)([A-D])(?:\b|$)/i);
      if(letter)answer=letter[1].toUpperCase().charCodeAt(0)-65;
      else if(q.options.includes(a))answer=q.options.indexOf(a);
      else if(/^\d+$/.test(a))answer=Number(a);
    }
    if(answer===undefined||answer===null||answer===''){if(q.missingAnswer)q.answer=-1;else throw new Error('Câu trắc nghiệm chưa có đáp án hợp lệ; câu này được bỏ qua để tránh chấm sai.');}
    else {q.answer=Number(answer);if(!Number.isInteger(q.answer)||q.answer<0||q.answer>=q.options.length)throw new Error('Đáp án trắc nghiệm không hợp lệ; câu này được bỏ qua để tránh chấm sai.');}
  }else if(type==='truefalse'){
    const sourceStatements=raw.statements??raw.assertions;
    if(!Array.isArray(sourceStatements)||sourceStatements.length<2||sourceStatements.length>4)throw new Error('Đúng/sai cần từ 2 đến 4 phát biểu.');
    const toBoolean=value=>{
      if(typeof value==='boolean')return value;
      if(value===1||String(value).trim().toLowerCase()==='true'||String(value).trim().toLowerCase()==='đúng')return true;
      if(value===0||String(value).trim().toLowerCase()==='false'||String(value).trim().toLowerCase()==='sai')return false;
      return null;
    };
    q.statements=sourceStatements.map((st,j)=>{
      const text=String(st&&typeof st==='object'?(st.text??st.statement??st.content??st.prompt??''):st??'').trim();
      const correct=toBoolean(st&&typeof st==='object'?(st.correct??st.isCorrect??st.is_correct??st.answer):null);
      if(!text||(correct===null&&!q.missingAnswer))throw new Error('Phát biểu '+(j+1)+' thiếu nội dung hoặc đáp án đúng/sai; câu này được bỏ qua.');
      return{text,correct:correct===null?null:correct===true,media:(Array.isArray(st?.media)?st.media:[]).map(validMedia).filter(x=>x.url)};
    });
  }else{
    q.answer=String(raw.answer??raw.sampleAnswer??raw.sample_answer??raw.modelAnswer??raw.model_answer??'').trim();
    if(type==='short'&&!q.answer){q.answer='';q.missingAnswer=true;}
  }
  const normalized=normalize(q);if(!valid(normalized))throw new Error('Dữ liệu câu hỏi chưa đủ để tạo câu hỏi.');return normalized;
}
function extractJsonCandidate(source){
  let text=String(source||'').replace(/^\uFEFF/,'').trim();
  // Bỏ hàng rào Markdown nếu AI vẫn trả về ```json ... ```
  text=text.replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'').trim();
  // Nếu AI thêm lời dẫn, lấy vùng JSON đầu tiên có cân bằng ngoặc.
  const start=text.search(/[\[{]/);
  if(start>0)text=text.slice(start);
  if(start<0)throw new Error('Không tìm thấy object hoặc mảng JSON. Hãy yêu cầu AI chỉ xuất JSON.');
  let quote=false,escape=false,depth=0,end=-1;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quote){if(escape){escape=false;continue;}if(c==='\\'){escape=true;continue;}if(c==='"')quote=false;continue;}
    if(c==='"'){quote=true;continue;}
    if(c==='{'||c==='[')depth++;
    else if(c==='}'||c===']'){depth--;if(depth===0){end=i+1;break;}}
  }
  if(end>0)text=text.slice(0,end);
  return text.trim();
}
function repairCommonJsonTypos(source){
  let out='',inside=false,escape=false;
  for(let i=0;i<source.length;i++){
    const c=source[i];
    if(!inside){out+=c;if(c==='"')inside=true;continue;}
    if(escape){out+=c;escape=false;continue;}
    if(c==='\\'){out+=c;escape=true;continue;}
    if(c==='"'){
      // Một guillemet au milieu d'une phrase (ex. "un "mot" dans la phrase")
      // n'est pas un terminateur JSON si le prochain token ne peut pas suivre une valeur.
      let j=i+1;while(j<source.length&&/\s/.test(source[j]))j++;
      const next=source[j];
      if(next===','||next===':'||next==='}'||next===']'||next===undefined){out+=c;inside=false;}
      else out+='\\'+c;
      continue;
    }
    out+=c;
  }
  // Xóa dấu phẩy thừa ngay trước ] hoặc } nhưng không đụng vào nội dung chuỗi.
  let cleaned='',inString=false,esc=false;
  for(let i=0;i<out.length;i++){
    const c=out[i];
    if(inString){cleaned+=c;if(esc)esc=false;else if(c==='\\')esc=true;else if(c==='"')inString=false;continue;}
    if(c==='"'){inString=true;cleaned+=c;continue;}
    if(c===','){let j=i+1;while(j<out.length&&/\s/.test(out[j]))j++;if(out[j]===']'||out[j]==='}')continue;}
    cleaned+=c;
  }
  return cleaned;
}
function parseFlexibleJson(source){
  const candidate=extractJsonCandidate(source);
  try{return JSON.parse(candidate);}
  catch(firstError){
    const repaired=repairCommonJsonTypos(candidate);
    if(repaired!==candidate){try{return JSON.parse(repaired);}catch(secondError){}}
    // Nếu JSON tổng bị lỗi cú pháp ở một phần tử, thử tách từng object trong mảng questions.
    const salvaged=salvageQuestionObjects(repaired||candidate);
    if(salvaged.projects?.length)return {format:'quiz-craft-multi-project',projects:salvaged.projects,__salvaged:true,__salvagedSkipped:Math.max(0,salvaged.total-salvaged.validCount)};
    if(salvaged.items.length)return {questions:salvaged.items,__salvaged:true,__salvagedSkipped:Math.max(0,salvaged.total-salvaged.items.length)};
    throw firstError;
  }
}
function salvageQuestionObjects(source){
  const projectMatch=source.match(/"(?:projects|deThi|de_thi)"\s*:\s*\[/i);
  const questionPattern=/"(?:questions|cauHoi|cau_hoi|items)"\s*:\s*\[/ig;
  const matches=[...source.matchAll(questionPattern)];
  const extractObjects=(arrayStart)=>{
    let inString=false,escape=false,arrayDepth=1,objectDepth=0,itemStart=-1,total=0;
    const items=[];
    for(let i=arrayStart+1;i<source.length;i++){
      const c=source[i];
      if(inString){if(escape){escape=false;continue;}if(c==='\\'){escape=true;continue;}if(c==='"')inString=false;continue;}
      if(c==='"'){inString=true;continue;}
      if(c==='{'&&arrayDepth===1){if(objectDepth===0)itemStart=i;objectDepth++;continue;}
      if(c==='}'&&objectDepth>0){objectDepth--;if(objectDepth===0&&itemStart>=0){total++;const piece=source.slice(itemStart,i+1);try{const repaired=repairCommonJsonTypos(piece);const parsed=JSON.parse(repaired);if(parsed&&typeof parsed==='object'&&!Array.isArray(parsed))items.push(parsed);}catch(e){}itemStart=-1;}continue;}
      if(objectDepth===0){if(c==='[')arrayDepth++;else if(c===']'){arrayDepth--;if(arrayDepth===0)break;}}
    }
    return {items,total};
  };
  if(matches.length){
    const projects=[];let total=0,validCount=0;
    for(const match of matches){
      const keyEnd=match.index+match[0].length-1;const extracted=extractObjects(keyEnd);total+=extracted.total;validCount+=extracted.items.length;
      if(!extracted.items.length)continue;
      if(projectMatch&&match.index>projectMatch.index){
        const before=source.slice(projectMatch.index,match.index);
        const names=[...before.matchAll(/"(?:name|projectName|projectTitle|title)"\s*:\s*"((?:\\.|[^"\\])*)"/gi)];
        const codes=[...before.matchAll(/"(?:examCode|exam_code|formCode|form_code|maDe|ma_de|maDeThi|ma_de_thi|mã đề|Mã đề)"\s*:\s*"((?:\\.|[^"\\])*)"/gi)];
        const decode=value=>{try{return JSON.parse('"'+value+'"');}catch(e){return value;}};
        const name=names.length?decode(names[names.length-1][1]):'Đề được khôi phục';
        const code=codes.length?decode(codes[codes.length-1][1]):'';
        projects.push({name,examCode:code,questions:extracted.items});
      }else{
        projects.push(...[]);
      }
    }
    if(projectMatch&&projects.length)return {items:[],projects,total,validCount};
    const flat=matches.length?matches.reduce((all,match)=>all.concat(extractObjects(match.index+match[0].length-1).items),[]):[];
    return {items:flat,total,validCount:flat.length};
  }
  // Hỗ trợ trường hợp JSON gốc là một mảng câu hỏi, không có key questions.
  const first=source.search(/[\[]/);if(first>=0){const extracted=extractObjects(first);if(extracted.items.length)return {...extracted,validCount:extracted.items.length};}
  return {items:[],projects:[],total:0,validCount:0};
}
function importedExamCode(value){
  if(!value||typeof value!=='object')return '';
  const raw=value.examCode??value.exam_code??value.formCode??value.form_code??value.maDe??value.ma_de??value.maDeThi??value.ma_de_thi??value['mã đề']??value['Mã đề']??value['mã đề thi']??value.codeDe??value.code_de??'';
  return String(raw??'').trim();
}
function normalizeQuestionRows(rows,label){
  const accepted=[];const errors=[];
  rows.forEach((raw,index)=>{try{accepted.push(normalizeImportedQuestion(raw,index));}catch(error){errors.push((label?label+' · ':'')+'Câu '+(index+1)+': '+(error&&error.message||'dữ liệu không hợp lệ'));}});
  return {questions:accepted,errors};
}
function projectNameForImport(item,index,code,baseTitle){
  const explicit=String(item?.name||item?.projectName||item?.projectTitle||item?.title||'').trim();
  if(explicit){
    if(code&&!explicit.toLocaleLowerCase().includes(String(code).toLocaleLowerCase()))return explicit+' - Mã đề '+code;
    return explicit;
  }
  const base=String(baseTitle||'Đề được nhập').trim();
  return code?base+' - Mã đề '+code:(index===0?base:base+' - Phần '+(index+1));
}
function resetJsonImportPanel(){
  pendingJsonQuestions=[];pendingJsonProject=null;pendingJsonProjectSets=[];pendingJsonSkipped=0;pendingJsonSkipDetails=[];
  if(el.jsonImportText)el.jsonImportText.value='';
  if(el.jsonImportFile)el.jsonImportFile.value='';
  if(el.jsonImportPreview){el.jsonImportPreview.textContent='';el.jsonImportPreview.hidden=true;}
  if(el.jsonImportStatus){el.jsonImportStatus.textContent='';el.jsonImportStatus.hidden=true;el.jsonImportStatus.classList.remove('error');}
  if(el.applyJsonImportBtn){el.applyJsonImportBtn.disabled=true;el.applyJsonImportBtn.textContent='Nhập';}
  const pBtn=document.getElementById('previewJsonBtn'),rGrp=document.getElementById('jsonReadyActionGroup');
  if(pBtn)pBtn.hidden=false;
  if(rGrp)rGrp.hidden=true;
}
function askJsonImportActionModal(currentCount,incomingCount){
  return new Promise(resolve=>{
    const ov=document.createElement('div');ov.className='modal';ov.style.zIndex='260000';
    const title=currentCount>0?`Đề hiện tại đang có ${currentCount} câu hỏi`:`Xác nhận nhập ${incomingCount} câu hỏi`;
    const desc=currentCount>0?`Bạn muốn <strong>chắp (nối tiếp)</strong> ${incomingCount} câu mới vào sau đề hiện tại hay <strong>thay thế</strong> toàn bộ?`:`Bạn muốn <strong>chắp vào đề</strong> hiện tại hay <strong>thay thế</strong> toàn bộ?`;
    ov.innerHTML=`<div class="modal-backdrop"></div><section class="settings-card" role="dialog" aria-modal="true" style="max-width:450px"><h2 style="font-family:'Be Vietnam Pro',sans-serif">${title}</h2><p class="auth-intro">${desc}</p><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px"><button type="button" class="button button-ghost" id="qcJsonCancelBtn" style="flex:1">Hủy</button><button type="button" class="button button-ghost" id="qcJsonReplaceBtn" style="flex:1;border-color:var(--danger);color:var(--danger)">Thay thế toàn bộ</button><button type="button" class="button button-primary" id="qcJsonAppendBtn" style="flex:1">Chắp vào đề</button></div></section>`;
    document.body.append(ov);
    const done=v=>{ov.remove();resolve(v);};
    ov.querySelector('.modal-backdrop').onclick=()=>done(null);
    ov.querySelector('#qcJsonCancelBtn').onclick=()=>done(null);
    ov.querySelector('#qcJsonReplaceBtn').onclick=()=>done('replace');
    ov.querySelector('#qcJsonAppendBtn').onclick=()=>done('append');
  });
}
function askConfirmCancelJsonModal(){
  return new Promise(resolve=>{
    const ov=document.createElement('div');ov.className='modal';ov.style.zIndex='260000';
    ov.innerHTML=`<div class="modal-backdrop"></div><section class="settings-card" role="dialog" aria-modal="true" style="max-width:420px"><h2 style="font-family:'Be Vietnam Pro',sans-serif;color:var(--danger)">Xác nhận hủy bỏ?</h2><p class="auth-intro">Toàn bộ nội dung JSON đã dán, tệp đã chọn và bản xem trước đang chờ sẽ bị xóa sạch.</p><div style="display:flex;gap:8px;margin-top:16px"><button type="button" class="button button-ghost" id="qcConfirmClearNo" style="flex:1">Quay lại</button><button type="button" class="button" id="qcConfirmClearYes" style="flex:1;background:#dc2626;color:#fff;border:0">Xác nhận xóa</button></div></section>`;
    document.body.append(ov);
    const done=v=>{ov.remove();resolve(v);};
    ov.querySelector('.modal-backdrop').onclick=()=>done(false);
    ov.querySelector('#qcConfirmClearNo').onclick=()=>done(false);
    ov.querySelector('#qcConfirmClearYes').onclick=()=>done(true);
  });
}
document.addEventListener('DOMContentLoaded',()=>{
  const cancelBtn=document.getElementById('cancelJsonImportBtn');
  if(cancelBtn&&!cancelBtn.dataset.bound){
    cancelBtn.dataset.bound='1';
    cancelBtn.addEventListener('click',async()=>{
      const hasData=Boolean((el.jsonImportText&&el.jsonImportText.value.trim())||(el.jsonImportFile&&el.jsonImportFile.files?.length)||pendingJsonQuestions.length||pendingJsonProjectSets.length||(el.jsonImportPreview&&!el.jsonImportPreview.hidden));
      if(!hasData){toast('Chưa có nội dung nào để xóa.');return;}
      if(await askConfirmCancelJsonModal()){resetJsonImportPanel();toast('Đã hủy bỏ và xóa sạch dữ liệu.');}
    });
  }
});
function parseJsonImport(){
  const status=el.jsonImportStatus,preview=el.jsonImportPreview,apply=el.applyJsonImportBtn;
  const pBtn=document.getElementById('previewJsonBtn'),rGrp=document.getElementById('jsonReadyActionGroup');
  pendingJsonQuestions=[];pendingJsonProject=null;pendingJsonProjectSets=[];pendingJsonSkipped=0;pendingJsonSkipDetails=[];
  apply.disabled=true;apply.textContent='Nhập';if(pBtn)pBtn.hidden=false;if(rGrp)rGrp.hidden=true;preview.hidden=true;status.hidden=false;status.classList.remove('error');
  try{
    const parsed=parseFlexibleJson(el.jsonImportText.value);
    const rootCode=importedExamCode(parsed);
    const sourceTitle=String(parsed?.title||parsed?.name||parsed?.project?.name||'Đề được nhập').trim();
    let groups=[];
    const declaredProjects=Array.isArray(parsed?.projects)?parsed.projects:null;
    if(declaredProjects){
      declaredProjects.forEach((item,index)=>{
        if(!item||typeof item!=='object'||Array.isArray(item)){pendingJsonSkipped++;pendingJsonSkipDetails.push('Dự án '+(index+1)+': cấu trúc dự án không hợp lệ');return;}
        const rows=Array.isArray(item.questions)?item.questions:(Array.isArray(item.items)?item.items:[]);
        const code=importedExamCode(item)||String(item.examCode||'').trim();
        const normalized=normalizeQuestionRows(rows,String(item.name||item.title||code||('Dự án '+(index+1))));
        pendingJsonSkipped+=normalized.errors.length;pendingJsonSkipDetails.push(...normalized.errors);
        if(!normalized.questions.length){pendingJsonSkipped+=rows.length?0:1;pendingJsonSkipDetails.push('Dự án '+(index+1)+': không còn câu hỏi hợp lệ, đã bỏ qua dự án');return;}
        groups.push({name:projectNameForImport(item,index,code,sourceTitle),examCode:code,meta:item.meta&&typeof item.meta==='object'?item.meta:{},settings:item.settings&&typeof item.settings==='object'?item.settings:{},questions:normalized.questions});
      });
      pendingJsonProjectSets=groups;
    }else{
      const list=Array.isArray(parsed)?parsed:parsed?.questions;
      if(!Array.isArray(list)||!list.length)throw new Error('Không tìm thấy danh sách câu hỏi. Cần mảng câu hỏi hoặc object có thuộc tính "questions".');
      const singleProjectPackage=parsed&&parsed.format==='quiz-craft-project'&&parsed.project&&typeof parsed.project==='object'?parsed.project:null;
      const questionCodes=list.map(q=>importedExamCode(q));
      const hasQuestionCodes=questionCodes.some(Boolean);
      const effectiveCodes=questionCodes.map(code=>code||rootCode);
      const uniqueCodes=[...new Set(effectiveCodes.filter(Boolean))];
      if(hasQuestionCodes||rootCode){
        const buckets=new Map();
        list.forEach((raw,index)=>{const code=effectiveCodes[index]||'Chưa xác định mã đề';if(!buckets.has(code))buckets.set(code,[]);buckets.get(code).push({raw,index});});
        let groupIndex=0;
        for(const [code,entries] of buckets){
          const normalized=normalizeQuestionRows(entries.map(x=>x.raw),'Mã đề '+code);
          pendingJsonSkipped+=normalized.errors.length;pendingJsonSkipDetails.push(...normalized.errors);
          if(normalized.questions.length){
            groups.push({name:code==='Chưa xác định mã đề'?sourceTitle+' - Chưa xác định mã đề':projectNameForImport(parsed,groupIndex,code,sourceTitle),examCode:code==='Chưa xác định mã đề'?'':code,meta:{title:projectNameForImport(parsed,groupIndex,code,sourceTitle),description:''},settings:{},questions:normalized.questions});
            groupIndex++;
          }
        }
        pendingJsonProjectSets=groups;
      }else{
        const normalized=normalizeQuestionRows(list,'');
        pendingJsonSkipped+=normalized.errors.length;pendingJsonSkipDetails.push(...normalized.errors);
        pendingJsonQuestions=normalized.questions;
        pendingJsonProject=singleProjectPackage;
        if(pendingJsonProject&&pendingJsonQuestions.length)el.jsonImportMode.value='replace';
      }
    }
    if(parsed?.__salvaged){
      const syntaxSkipped=Number(parsed.__salvagedSkipped)||0;pendingJsonSkipped+=syntaxSkipped;
      if(syntaxSkipped)pendingJsonSkipDetails.unshift('Đã bỏ qua '+syntaxSkipped+' câu có lỗi cú pháp JSON; các câu đọc được vẫn được giữ lại.');
      else pendingJsonSkipDetails.unshift('JSON gốc có lỗi cú pháp; hệ thống đã khôi phục các câu đọc được.');
    }
    const validCount=pendingJsonProjectSets.reduce((sum,item)=>sum+item.questions.length,0)+pendingJsonQuestions.length;
    if(!validCount){
      status.textContent='Không tìm thấy câu hỏi hợp lệ để nhập. '+pendingJsonSkipped+' câu/dòng đã bị bỏ qua. Hãy kiểm tra nội dung JSON hoặc yêu cầu AI xuất lại.';
      preview.textContent=pendingJsonSkipDetails.slice(0,12).join('\n')||'Không phát hiện được object câu hỏi hợp lệ.';preview.hidden=false;return;
    }
    const previewLines=[];
    if(pendingJsonProjectSets.length){
      pendingJsonProjectSets.forEach((group,index)=>previewLines.push('Dự án '+(index+1)+': '+group.name+' · '+group.questions.length+' câu'+(group.examCode?' · Mã đề '+group.examCode:'')));
      status.textContent='Nhận diện được '+pendingJsonProjectSets.length+' mã đề/dự án riêng, tổng '+validCount+' câu hợp lệ.';
      apply.textContent='Nhập ('+validCount+' câu)';
    }else{
      previewLines.push('Sẽ nhập '+pendingJsonQuestions.length+' câu vào bộ đề.');
      status.textContent='Đọc được '+pendingJsonQuestions.length+' câu hợp lệ.';
      apply.textContent='Nhập ('+pendingJsonQuestions.length+' câu)';
    }
    if(pendingJsonSkipped){status.textContent+=' Đã tự động bỏ qua '+pendingJsonSkipped+' câu/dòng lỗi.';}
    if(pendingJsonProject){status.textContent+=' · Có thông tin dự án và media đính kèm. Đã chọn thay thế để chuyển dự án đầy đủ.';}
    if(pendingJsonSkipDetails.length)previewLines.push('Các mục đã bỏ qua (không làm hỏng phần còn lại):',...pendingJsonSkipDetails.slice(0,12));
    const listForPreview=pendingJsonProjectSets.length?pendingJsonProjectSets.flatMap(group=>group.questions.map(q=>({q,group:group.name}))):pendingJsonQuestions.map(q=>({q,group:''}));
    listForPreview.slice(0,80).forEach((entry,i)=>{const q=entry.q;previewLines.push((i+1)+'. '+(entry.group?'['+entry.group+'] ':'')+(q.type==='multiple'?'Trắc nghiệm':q.type==='truefalse'?'Đúng / Sai':q.type==='short'?'Trả lời ngắn':'Tự luận')+' — '+q.prompt+(q.imageSuggestion?' [Cần ảnh: '+q.imageSuggestion+']':''));});
    preview.textContent=previewLines.join('\n');preview.hidden=false;apply.disabled=false;if(pBtn)pBtn.hidden=true;if(rGrp)rGrp.hidden=false;
  }catch(error){
    status.classList.add('error');let detail=error.message||'Định dạng không hợp lệ.';
    if(error instanceof SyntaxError){const m=String(error.message).match(/position (\d+)/i);if(m){const pos=Number(m[1]),raw=el.jsonImportText.value,before=raw.slice(0,pos),line=before.split('\n').length,col=pos-(before.lastIndexOf('\n')+1)+1;detail+=' (gần dòng '+line+', cột '+col+').';}}
    status.textContent='Chưa đọc được cấu trúc JSON tổng thể: '+detail+' Nếu chỉ một vài câu bị sai dữ liệu, hãy thử lại sau khi hệ thống sửa JSON hoặc để AI xuất JSON chuẩn.';
  }
}
async function applyJsonImport(){
  if(!pendingJsonQuestions.length&&!pendingJsonProjectSets.length)return;
  const totalIncoming=pendingJsonProjectSets.length?pendingJsonProjectSets.reduce((s,g)=>s+g.questions.length,0):pendingJsonQuestions.length;
  const choice=await askJsonImportActionModal(questions.length,totalIncoming);
  if(!choice)return;
  if(el.jsonImportMode)el.jsonImportMode.value=choice;
  const applyBtn=el.applyJsonImportBtn,origApplyText=applyBtn.textContent;
  applyBtn.disabled=true;
  applyBtn.innerHTML='<span class="qc-spinner" style="width:15px;height:15px;border-width:2px;border-color:rgba(7,17,28,.25);border-top-color:#07111c;margin-right:8px;vertical-align:middle"></span>Đang tải bài thi...';
  el.jsonImportStatus.hidden=false;el.jsonImportStatus.classList.remove('error');
  el.jsonImportStatus.innerHTML='<span class="qc-loading-status"><span class="qc-spinner" aria-hidden="true"></span><span>Đang tải bài thi và đồng bộ dữ liệu, vui lòng chờ...</span></span>';
  await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,30)));
  try{
  el.jsonImportText.value='';el.jsonImportPreview.textContent='';
  if(pendingJsonProjectSets.length){
    const importedSets=pendingJsonProjectSets.slice();
    await save();
    const createdIds=[];const usedNames=new Set(projects.map(p=>String(p.name||'').trim().toLocaleLowerCase()));
    const defaultSettings=()=>({duration:0,maxScore:10,studentView:'single',answerReveal:'submit',allowRetake:true,shuffle:false,lockMode:'UNLOCKED',lockAt:'',classCode:'',assignmentId:'',projectKey:'',accessMode:'PUBLIC',antiCheat:false,strictBan4Enabled:false,antiCopy:false,antiScreenshot:false,antiScreenshotWatermark:false,antiScreenshotSpotlight:false,points:{multiple:.25,truefalse:.5,short:1,essay:2}});
    importedSets.forEach((group,index)=>{
      let name=String(group.name||'Đề nhập '+(index+1)).trim()||'Đề nhập '+(index+1),base=name,suffix=2;
      while(usedNames.has(name.toLocaleLowerCase()))name=base+' ('+(suffix++)+')';
      usedNames.add(name.toLocaleLowerCase());
      activeProjectId=createProjectId();createdIds.push(activeProjectId);projectName=name;
      questions=group.questions.slice();
      meta={title:name,description:'Dự án được tự động tạo từ JSON'+(group.examCode?' · Mã đề '+group.examCode:''),...(group.meta||{})};meta.title=name;
      settings={...defaultSettings(),...(group.settings||{}),subject:group.subject||'auto',assignmentId:'',assignmentOwnerId:'',projectKey:'',points:{...defaultSettings().points,...(group.settings?.points||{})}};
      projects.push(projectSnapshot());
    });
    const first=projects.find(project=>project.id===createdIds[0]);if(first)hydrateProject(first);
    await save();renderProjects();applyMeta();renderBank();resetForm();await clearDraft();await clearProgress();loadTeacherIntegrationState();
    const total=importedSets.reduce((sum,group)=>sum+group.questions.length,0);
    toast('Đã tự tạo '+importedSets.length+' dự án riêng với '+total+' câu hỏi'+(pendingJsonSkipped?' · Bỏ qua '+pendingJsonSkipped+' câu/dòng lỗi':'')+'.');
  }else{
    const imported=pendingJsonQuestions.slice(),projectPackage=pendingJsonProject;
    const missingQs=imported.filter(q=>q.missingAnswer===true&&!['error','review'].includes(String(q.answerDetectionStatus||'').toLowerCase()));
    // Kết quả xung đột/lỗi kỹ thuật cần kiểm tra, không được hỏi như thể tài liệu chắc chắn không có đáp án.
    // Cờ bỏ qua chỉ có hiệu lực cho lần nhập hiện tại; lần nhập kế tiếp vẫn phải hiện hộp thoại bình thường.
    const skipSecondMissingModal=Boolean(window.__qcSkipSecondMissingModal);
    window.__qcSkipSecondMissingModal=false;
    if(missingQs.length&&!skipSecondMissingModal){
      const ansDecision=await new Promise(resolve=>{
        const m=document.createElement('div');
        m.className='modal';
        m.style.zIndex='295000';
        m.innerHTML=`<div class="modal-backdrop"></div>
          <section class="settings-card" role="dialog" aria-modal="true" style="width:min(100%,540px);padding:24px;border-radius:20px;border:1px solid color-mix(in srgb,var(--primary) 38%,var(--line));box-shadow:0 24px 60px rgba(0,0,0,.52)">
            <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">
              <span style="width:36px;height:36px;border-radius:11px;display:grid;place-items:center;background:color-mix(in srgb,#f59e0b 18%,transparent);border:1px solid rgba(245,158,11,.45);font-size:18px;flex:none">⚠️</span>
              <div>
                <h3 style="margin:0;font-size:17px;color:var(--ink)">Đề chưa có đáp án (${missingQs.length} câu)</h3>
                <span style="font-size:12px;color:var(--muted)">Bổ sung bảng đáp án để hệ thống tự chấm chính xác</span>
              </div>
            </div>
            <label for="qcMissAnsFile" style="margin:12px 0 10px;padding:12px 14px;border-radius:13px;border:1.5px dashed color-mix(in srgb,var(--primary) 55%,var(--line));background:color-mix(in srgb,var(--primary) 8%,var(--paper));display:flex;align-items:center;justify-content:space-between;gap:10px;cursor:pointer;font-size:12.5px;font-weight:750;color:var(--primary)">
              <span id="qcMissAnsFileName">📄 Chọn tệp đáp án (.txt)</span>
              <span style="padding:4px 10px;border-radius:8px;background:var(--surface);border:1px solid var(--line);font-size:11.5px;color:var(--ink)">Duyệt tệp</span>
              <input type="file" id="qcMissAnsFile" accept=".txt" hidden>
            </label>
            <textarea id="qcMissAnsText" rows="4" placeholder="Dán bảng đáp án tại đây, ví dụ:&#10;1A 2B 3C 4D | 1. Đ-S-Đ-S | 1. 12,5" style="width:100%;box-sizing:border-box;padding:11px 12px;border-radius:12px;border:1px solid var(--line);background:var(--paper);color:var(--ink);font-size:12.5px;line-height:1.5;resize:vertical"></textarea>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:16px;flex-wrap:wrap">
              <button type="button" class="button button-ghost" id="qcMissCancel" style="border-color:rgba(239,68,68,.45);color:#fca5a5">Hủy bỏ</button>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button type="button" class="button button-ghost" id="qcMissSkip">Tiếp tục không đáp án</button>
                <button type="button" class="button button-primary" id="qcMissApply">Ghép &amp; tiếp tục</button>
              </div>
            </div>
          </section>`;
        document.body.append(m);
        const ta=m.querySelector('#qcMissAnsText');
        const fname=m.querySelector('#qcMissAnsFileName');
        m.querySelector('#qcMissAnsFile').onchange=async ev=>{
          const f=ev.target.files?.[0];
          if(!f)return;
          fname.textContent='📄 '+f.name;
          ta.value=await f.text();
        };
        m.querySelector('#qcMissCancel').onclick=()=>{m.remove();resolve({action:'cancel',text:''});};
        m.querySelector('#qcMissSkip').onclick=()=>{m.remove();resolve({action:'skip',text:''});};
        m.querySelector('#qcMissApply').onclick=()=>{const v=ta.value;m.remove();resolve({action:'apply',text:v});};
      });
      if(ansDecision.action==='cancel'){
        pendingJsonQuestions=[];pendingJsonProject=null;pendingJsonProjectSets=[];pendingJsonSkipped=0;pendingJsonSkipDetails=[];
        el.jsonImportText.value='';el.jsonImportFile.value='';el.jsonImportPreview.textContent='';el.jsonImportPreview.hidden=true;
        el.jsonImportStatus.hidden=true;el.applyJsonImportBtn.disabled=true;
        document.querySelectorAll('#autoJsonPanel input[type="checkbox"]').forEach(cb=>{cb.checked=false;});
        const clearBtn=[...document.querySelectorAll('#autoJsonPanel button')].find(b=>/Bỏ chọn|Xóa/i.test(b.textContent||''));
        if(clearBtn)clearBtn.click();
        toast('Đã hủy và xóa danh sách câu đang chờ.');
        return;
      }
      const rawAns=ansDecision.action==='apply'?ansDecision.text:'';
      if(rawAns&&rawAns.trim()){
        const txt=String(rawAns).replace(/\r/g,'');
        const mcq={},tf={},sh={};
        for(const x of txt.matchAll(/(?:^|[\s|;,])(?:Câu\s*)?(\d{1,4})\s*[:.=?\-–)]?\s*([A-D])(?=$|[\s|;,])/gi))mcq[Number(x[1])]=x[2].toUpperCase().charCodeAt(0)-65;
        for(const x of txt.matchAll(/(?:Câu\s*)?(\d{1,4})\s*[:.\-–)]?\s*([ĐđSsTtFf](?:[\s,;/|+\-–]*[ĐđSsTtFf]){3})(?![a-zA-ZÀ-ỹ0-9])/gi)){
          const marks=x[2].match(/[ĐđSsTtFf]/g)||[];
          if(marks.length===4)tf[Number(x[1])]=marks.map(c=>c.toUpperCase()==='Đ'||c.toUpperCase()==='T');
        }
        for(const x of txt.matchAll(/(?:^|\n)\s*(?:Câu\s*)?(\d{1,4})\s*[:.\-–]\s*([+\-−]?\d+(?:[.,/]\d+)?)\s*(?=$|\n)/g))sh[Number(x[1])]=x[2].replace('−','-').trim();
        let matched=0;
        imported.forEach((q,idx)=>{
          const n=idx+1;
          if(q.type==='multiple'&&Number.isInteger(mcq[n])&&mcq[n]<(q.options?.length||0)){q.answer=mcq[n];q.missingAnswer=false;matched++;}
          else if(q.type==='truefalse'&&Array.isArray(tf[n])&&Array.isArray(q.statements)){q.statements.forEach((st,si)=>{if(si<tf[n].length)st.correct=tf[n][si];});q.missingAnswer=false;matched++;}
          else if(q.type==='short'&&sh[n]){q.answer=sh[n];q.missingAnswer=false;matched++;}
        });
        toast('Đã ghép đáp án cho '+matched+' câu.');
      }
    }
    el.jsonImportMode.value=choice;
    if(el.jsonImportMode.value==='replace'||(!questions.length&&projectPackage)){
      if(!activeProjectId){activeProjectId=createProjectId();qcPersistActiveProjectId(activeProjectId);}
      questions=[];
      const importedMeta=projectPackage&&projectPackage.meta&&typeof projectPackage.meta==='object'?projectPackage.meta:{};
      const nextName=String(projectPackage?.name||importedMeta.title||projectName||'Đề nhập từ JSON').trim();
      projectName=nextName;
      meta={...meta,...importedMeta,title:nextName};
      const importedSettings=projectPackage&&projectPackage.settings&&typeof projectPackage.settings==='object'?projectPackage.settings:{};
      const safeKeys=['duration','maxScore','answerReveal','allowRetake','shuffle','points','antiCheat','antiCopy','antiScreenshot','requireStudentEmail'];
      const safeSettings=Object.fromEntries(safeKeys.filter(key=>Object.prototype.hasOwnProperty.call(importedSettings,key)).map(key=>[key,importedSettings[key]]));
      settings={...settings,...safeSettings};
      if(importedSettings.points&&typeof importedSettings.points==='object')settings.points={...settings.points,...importedSettings.points};
      const curIdx=projects.findIndex(p=>String(p.id)===String(activeProjectId));
      if(curIdx>=0)projects[curIdx]=projectSnapshot();
      else projects.push(projectSnapshot());
      applyMeta();renderProjects();
    }
    recentQuestionIds=imported.slice(-2).reverse().map(q=>q.id);
    questions.push(...imported);await save();renderProjects();await store.removeItem(DKEY).catch(()=>{});
    toast('Đã nhập '+imported.length+' câu hỏi hợp lệ.'+(pendingJsonSkipped?' · Bỏ qua '+pendingJsonSkipped+' câu lỗi.':'')+(imported.filter(q=>q.imageSuggestion).length?' · '+imported.filter(q=>q.imageSuggestion).length+' câu cần bổ sung ảnh.':''));
  }
  const bankAfterJson=document.querySelector('.bank-panel'),colBtnAfterJson=document.getElementById('bankCollapseBtn');
  if(bankAfterJson?.classList.contains('is-collapsed')){bankAfterJson.classList.remove('is-collapsed');if(colBtnAfterJson){colBtnAfterJson.textContent='Thu gọn';colBtnAfterJson.setAttribute('aria-expanded','true');}}
  renderBank();syncNavigator();
  resetJsonImportPanel();setCreationMode('manual');
  }finally{if(applyBtn.disabled===false)applyBtn.textContent=origApplyText;}
}

