/* ============================================================
   Quiz Craft — Lưu câu hỏi, xuất JSON và tạo tệp HTML độc lập cho học sinh
   Phần 06 / 12. Nạp theo đúng thứ tự trong README.md.
   ============================================================ */

/* ==================== Submit question (editor) ==================== */
async function submitQuestion(event){
  event.preventDefault();
  if(window.__qcQuestionSubmitBusy)return;
  window.__qcQuestionSubmitBusy=true;
  try{
    clearTimeout(draftTimer);draftTimer=0;
    const prompt=el.questionText.value.trim(),type=el.questionType.value,
          level=el.questionLevel.value==='custom'?el.questionLevelCustom.value.trim():el.questionLevel.value;
    // Capture the selected model and edited record before awaiting FileReader. A reset
    // or a delayed input event must not replace the model attached to this submission.
    const pendingGeo=window.__qcPendingGeo3D?{...window.__qcPendingGeo3D}:null;
    if(pendingGeo?._manual)pendingGeo.rawText=prompt;
    const originalQuestion=editingId?questions.find(item=>item&&item.id===editingId):null;
    const normalizePromptKey=value=>String(value||'').normalize('NFC').replace(/\s+/g,' ').trim().toLocaleLowerCase();
    const pendingRaw=String(pendingGeo?.rawText||'');
    const pendingMatches=!!pendingGeo&&(!pendingRaw||normalizePromptKey(pendingRaw)===normalizePromptKey(prompt));
    const originalPromptMatches=!!originalQuestion&&normalizePromptKey(originalQuestion.prompt)===normalizePromptKey(prompt);
    const existingGeo=originalQuestion?window.QCGeo?.Persistence?.getGeo3DForQuestion?.(originalQuestion):null;
    const geoToSave=pendingMatches?pendingGeo:existingGeo;

    // Wait for the normal file-input reader, otherwise a fast click on Save can race
    // the asynchronous change handler and persist an empty mediaItems array.
    const mediaInput=el.questionMediaFile;
    const pendingMediaRead=mediaInput?._qcMediaReadPromise;
    if(pendingMediaRead)try{await pendingMediaRead;}catch(error){console.warn('[QuizCraft] Lỗi chờ đọc media:',error);}
    const mediaItems=questionMediaList().slice();
    for(const file of Array.from(mediaInput?.files||[])){
      try{
        const mediaKind=mediaType(file),url=mediaKind!=='none'?await fileData(file):'';
        if(url&&!mediaItems.some(item=>item.url===url))mediaItems.push({type:mediaKind,url});
      }catch(error){console.warn('[QuizCraft] Không đọc được media trước khi lưu:',error);}
    }
    const generatedMedia=window.QCGeo?.Media?.getGeneratedMediaItems?.()||[];
    generatedMedia.forEach(item=>{if(item?.url&&!mediaItems.some(existing=>existing.url===item.url))mediaItems.push(item);});
    const primaryMedia=mediaItems[0]||{type:'none',url:''};
    if(!prompt&&!mediaItems.length&&!geoToSave)return toast(t('errors.completeForm'));

    let q;
    if(type==='multiple'){
      const slots=optionSlots(),filled=slots.filter(x=>hasChoice(x.text,x.media));
      if(filled.length<2||filled.length>4)return toast(t('errors.completeOptions'));
      const selected=Number(el.correctAnswer.value);
      const answer=filled.findIndex(x=>slots.indexOf(x)===selected);
      if(answer<0)return toast(t('errors.completeOptions'));
      q=normalize({id:editingId||'q-'+Date.now(),type,level,prompt,
        options:filled.map(x=>x.text),optionMedia:filled.map(x=>x.media),
        explanations:filled.map(x=>x.explanation),
        media:primaryMedia,mediaItems,
        answer,explanation:el.explanation.value,explanationMedia:readMediaList(el.explanationMediaFiles)});
    }else if(type==='truefalse'){
      const stmts=tfSlots();if(stmts.filter(s=>s.text).length<2)return toast(t('errors.completeTF'));
      q=normalize({id:editingId||'q-'+Date.now(),type,level,prompt,statements:stmts,
        media:primaryMedia,mediaItems,
        explanation:el.explanation.value,explanationMedia:readMediaList(el.explanationMediaFiles)});
    }else{
      const answer=el.textAnswer.value.trim();
      if(type==='short'&&!answer)return toast(t('errors.completeAnswer'));
      q=normalize({id:editingId||'q-'+Date.now(),type,level,prompt,answer,
        media:primaryMedia,mediaItems,
        explanation:el.explanation.value,explanationMedia:readMediaList(el.explanationMediaFiles)});
    }
    q.missingAnswer=false;
    if(geoToSave)q.geo3d=Object.assign({},geoToSave,prompt?{rawText:prompt}:{});
    if(editingId){const idx=questions.findIndex(x=>x.id===editingId);if(idx>=0)questions[idx]=q;toast(t('messages.updated'));}
    else{questions.push(q);toast(t('messages.added'));}
    if(originalQuestion&&!originalPromptMatches)window.QCGeo?.Persistence?.removeGeo3DItem?.(originalQuestion,originalQuestion.prompt);
    if(q.geo3d&&window.QCGeo?.Persistence?.saveQuestionGeo3D)window.QCGeo.Persistence.saveQuestionGeo3D(q,q.geo3d);
    touchRecentQuestion(q.id);
    clearTimeout(draftTimer);draftTimer=0;editorDirty=false;
    await save();await store.removeItem(DKEY).catch(()=>{});renderBank();resetForm();
  }finally{
    window.__qcQuestionSubmitBusy=false;
  }
}

/* ==================== Export project JSON (để chuyển dự án) ==================== */
function downloadProjectJson(){
  const multiMode=!!el.multiExportModeInput?.checked;
  const selected=multiMode?selectedMultiExportProjects():[];
  if(multiMode&&!selected.length)return toast('Hãy chọn ít nhất 1 đề hợp lệ trong danh sách trước khi xuất JSON.');
  if(!multiMode&&!questions.length)return toast(t('export.empty'));

  const title=String(el.exportTitleInput?.value||meta.title||projectName||'Bộ câu hỏi').trim()||'Bộ câu hỏi';
  const exportSettings={
    duration:Math.max(0,Math.min(600,Number(el.durationInput?.value??settings.duration)||0)),
    maxScore:Math.max(1,Number(el.maxScoreInput?.value??settings.maxScore)||10),
    answerReveal:['per-question','none'].includes(el.answerRevealMode?.value)?el.answerRevealMode.value:(settings.answerReveal||'submit'),
    allowRetake:$('disallowRetakeInput')?!$('disallowRetakeInput').checked:settings.allowRetake!==false,
    shuffle:$('shuffleExamInput')?!!$('shuffleExamInput').checked:!!settings.shuffle,
    points:el.pointMultiple?readExportPoints():{...settings.points},
    antiCheat:el.antiCheatInput?!!el.antiCheatInput.checked:!!settings.antiCheat,
    antiCopy:el.antiCopyInput?!!el.antiCopyInput.checked:!!settings.antiCopy,
    antiScreenshot:el.antiScreenshotInput?!!el.antiScreenshotInput.checked:!!settings.antiScreenshot,
    antiScreenshotWatermark:document.getElementById('antiScreenshotWatermarkInput')?!!document.getElementById('antiScreenshotWatermarkInput').checked:!!settings.antiScreenshotWatermark,
    antiScreenshotSpotlight:document.getElementById('antiScreenshotSpotlightInput')?!!document.getElementById('antiScreenshotSpotlightInput').checked:!!settings.antiScreenshotSpotlight
  };

  let packageData;
  let exportCount=questions.length;
  if(multiMode){
    const multiProjects=selected.map(({id,name,meta:projectMeta,settings:projectSettings,questions:projectQuestions},index)=>{
      const projectTitle=String(projectMeta?.title||name||('Đề '+(index+1))).trim()||('Đề '+(index+1));
      return {
        id:String(id||''),
        name:projectTitle,
        meta:{...(projectMeta&&typeof projectMeta==='object'?projectMeta:{}),title:projectTitle},
        settings:{...(projectSettings&&typeof projectSettings==='object'?projectSettings:{}),...exportSettings},
        questions:exportableQuestionList(projectQuestions)
      };
    }).filter(project=>project.questions.length>0);
    if(!multiProjects.length)return toast('Không có đề hợp lệ để xuất JSON.');
    exportCount=multiProjects.reduce((sum,project)=>sum+project.questions.length,0);
    packageData={
      format:'quiz-craft-multi-project',
      version:1,
      exportedAt:new Date().toISOString(),
      title:title,
      projects:multiProjects
    };
  }else{
    packageData={
      format:'quiz-craft-project',
      version:1,
      exportedAt:new Date().toISOString(),
      project:{name:title,meta:{title,description:String(meta.description||'')},settings:exportSettings},
      questions:questions.map(q=>normalize(q))
    };
  }

  try{
    const rawCheckList=multiMode?packageData.projects.flatMap(p=>p.questions):packageData.questions;
    const estBytes=rawCheckList.reduce((sum,q)=>sum+JSON.stringify(q).length,0);
    if(estBytes>145*1024*1024){toast('Dữ liệu media quá lớn (>145 MB), hãy giảm bớt video/ảnh trước khi xuất JSON.');return;}
    const json=JSON.stringify(packageData);
    const blob=new Blob([json],{type:'application/json;charset=utf-8'});
    if(blob.size>150*1024*1024){toast('JSON lớn hơn 150 MB nên không thể nhập lại trong Quiz Craft. Hãy giảm dung lượng media rồi xuất lại.');return;}
    const url=URL.createObjectURL(blob),link=document.createElement('a');
    const fileBase=title.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').toLowerCase()||'quiz-craft-project';
    link.href=url;link.download=(multiMode?fileBase+'-'+selected.length+'-de':fileBase)+'.json';document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
    const size=(blob.size/1024/1024).toFixed(2);
    toast(multiMode
      ?'Đã xuất JSON gồm '+selected.length+' đề · '+exportCount+' câu hỏi · '+size+' MB. Có thể nhập lại bằng mục “Nhập đề tự động (JSON)”.'
      :'Đã xuất JSON · '+questions.length+' câu hỏi · '+size+' MB. Có thể nhập bằng mục “Nhập đề tự động (JSON)”.');
  }catch(error){toast('Không thể xuất JSON: '+(error.message||'Lỗi dữ liệu.'));}
}

/* ==================== Export student file (HTML độc lập) ==================== */
function escapeHtml(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function renderRichText(input){
  const source=String(input??'');
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const elementSymbols='Ac Al Am Ar As At Au B Ba Be Bh Bi Bk Br C Ca Cd Ce Cf Cl Cm Cn Co Cr Cs Cu Db Ds Dy Er Es Eu F Fe Fl Fm Fr Ga Gd Ge H He Hf Hg Ho Hs I In Ir K Kr La Li Lr Lu Lv Mc Md Mg Mn Mo Mt N Na Nb Nd Ne Nh Ni No Np O Og Os P Pa Pb Pd Pm Po Pr Pt Pu Ra Rb Re Rf Rg Rh Rn Ru S Sb Sc Se Sg Si Sm Sn Sr Ta Tb Tc Te Th Ti Tl Tm Ts U V W Xe Y Yb Zn Zr'.split(' ').sort((a,b)=>b.length-a.length);
  const isLetter=ch=>!!ch&&/[A-Za-zÀ-ỹ]/u.test(ch);
  const isWord=ch=>!!ch&&/[A-Za-zÀ-ỹ0-9_]/u.test(ch);
  function balancedEnd(text,start){let depth=0;for(let k=start;k<text.length;k++){if(text[k]==='(')depth++;else if(text[k]===')'){depth--;if(depth===0)return k;}}return -1;}
  function formulaAt(start){
    if(source[start-1]&&/[A-Za-zÀ-ỹ_]/u.test(source[start-1]))return null;
    function sequence(pos,inGroup){
      let i=pos,html='',atoms=0,hasSub=false;
      while(i<source.length){
        if(source[i]===')'&&inGroup)break;
        if(source[i]==='('){
          const inner=sequence(i+1,true);
          if(!inner||!inner.atoms||source[inner.end]!==')')break;
          i=inner.end+1;
          let sub='';
          if(source[i]==='_'){
            const m=source.slice(i+1).match(/^(?:\{([^}]+)\}|([a-z]|[0-9]+))/);
            if(m){sub=m[1]||m[2];i+=m[0].length+1;}
          }else{
            const m=source.slice(i).match(/^\d+/);
            if(m){sub=m[0];i+=m[0].length;}
            else if(/[xyzmn]/.test(source[i]||'')&&(!source[i+1]||/[A-Z()\s+.,;:!?]/.test(source[i+1]))){sub=source[i];i++;}
          }
          html+='('+inner.html+')'+(sub?'<sub>'+esc(sub)+'</sub>':'');
          atoms+=inner.atoms;hasSub=hasSub||inner.hasSub||!!sub;
        }else{
          let symbol='';
          for(const candidate of elementSymbols){if(source.startsWith(candidate,i)){symbol=candidate;break;}}
          if(!symbol)break;
          i+=symbol.length;
          let sub='';
          if(source[i]==='_'){
            const m=source.slice(i+1).match(/^(?:\{([^}]+)\}|([a-z]|[0-9]+))/);
            if(m){sub=m[1]||m[2];i+=m[0].length+1;}
          }else{
            const m=source.slice(i).match(/^\d+/);
            if(m){sub=m[0];i+=m[0].length;}
            else if(/[xyzmn]/.test(source[i]||'')&&(/[A-Z(]/.test(source[i+1]||'')||(hasSub&&(!source[i+1]||/[\s+).,;:!?]/.test(source[i+1]))))){sub=source[i];i++;}
          }
          html+=esc(symbol)+(sub?'<sub>'+esc(sub)+'</sub>':'');
          atoms++;hasSub=hasSub||!!sub;
        }
        if(source[i]==='('||/[A-Z]/.test(source[i]||''))continue;
        break;
      }
      return {end:i,html,atoms,hasSub};
    }
    const parsed=sequence(start,false);if(!parsed||!parsed.atoms)return null;
    let end=parsed.end,charge='';
    if(source[end]==='^'){
      const m=source.slice(end).match(/^\^\s*(?:\{([^}]+)\}|(\d*[+-]|[+-]))/);
      if(m){charge=m[1]||m[2];end+=m[0].length;}
    }else if(source[end]==='+'||source[end]==='-'||source[end]==='−'){
      charge=source[end];end++;
    }
    if(charge&&/[A-Za-zÀ-ỹ0-9]/u.test(source[end]||'')){end--;charge='';}
    if(!(parsed.hasSub||charge))return null;
    if(isLetter(source[end]))return null;
    return {end,html:'<span class="rich-chem">'+parsed.html+(charge?'<sup>'+esc(charge)+'</sup>':'')+'</span>'};
  }
  function readOperand(pos){
    const start=pos;
    if(source[pos]==='('){const end=balancedEnd(source,pos);if(end<0)return null;const inner=source.slice(pos+1,end);if(!/[A-Za-z0-9²³⁴⁵⁶⁷⁸⁹⁰¹ⁿ]/.test(inner)||!/^[A-Za-z0-9²³⁴⁵⁶⁷⁸⁹⁰¹⁺⁻ⁿ₀₁₂₃₄₅₆₇₈₉+*/^().\-\s]+$/.test(inner))return null;return {start,end:end+1,text:source.slice(pos,end+1),inner};}
    const m=source.slice(pos).match(/^(?:[A-Za-z0-9²³⁴⁵⁶⁷⁸⁹⁰¹ⁿ]+)/);
    if(!m)return null;
    return {start,end:pos+m[0].length,text:m[0],inner:null};
  }
  function fractionAt(start){
    if(isWord(source[start-1])||source[start-1]==='/'||source[start-1]==='⁄')return null;
    const top=readOperand(start);if(!top)return null;
    let slash=top.end;while(source[slash]===' ')slash++;
    if(source[slash]!=='/'&&source[slash]!=='⁄')return null;
    let bottomStart=slash+1;while(source[bottomStart]===' ')bottomStart++;
    const bottom=readOperand(bottomStart);if(!bottom)return null;
    if(isWord(source[bottom.end])||source[bottom.end]==='/'||source[bottom.end]==='⁄')return null;
    if(/^\d+$/.test(top.text)&&/^\d+$/.test(bottom.text)){
      const d=Number(top.text),m=Number(bottom.text);
      const before=source.slice(Math.max(0,start-18),start).toLocaleLowerCase();
      if(d>=1&&d<=31&&m>=1&&m<=12&&/(?:ngày|mùng|tháng|hôm|sáng|chiều|tối|đêm|vào)\s*$/.test(before))return null;
    }
    if(top.inner===null&&bottom.inner===null&&/^[A-Za-z]{2,}$/.test(top.text)&&/^[A-Za-z]{2,}$/.test(bottom.text))return null;
    const topHtml=renderRichText(top.inner!==null?top.inner:top.text);
    const bottomHtml=renderRichText(bottom.inner!==null?bottom.inner:bottom.text);
    return {end:bottom.end,html:'<span class="rich-frac" role="math"><span class="rich-frac-num">'+topHtml+'</span><span class="rich-frac-den">'+bottomHtml+'</span></span>'};
  }
  function powerAt(start){
    const m=source.slice(start).match(/^(\([^()\r\n]+\)|[A-Za-z][A-Za-z0-9]*|\d+)\s*\^\s*(?:\{([^}]+)\}|([A-Za-z0-9+\-]+))/);
    if(!m)return null;
    const end=start+m[0].length;if(isLetter(source[end]))return null;
    const base=renderRichText(m[1]),power=esc(m[2]||m[3]);
    return {end,html:'<span class="rich-math">'+base+'<sup>'+power+'</sup></span>'};
  }
  function sqrtAt(start){
    const m=source.slice(start).match(/^(?:([3-9]\d*|n)\s*√|√|(?:căn|can|sqrt)(?:\s*bậc\s*(\d+|ba|hai|n)\s*(?:của)?)?(?![A-Za-zÀ-ỹ]))\s*/i);
    if(!m)return null;
    if(start>0&&/[A-Za-zÀ-ỹ_0-9]/u.test(source[start-1]))return null;
    let rootDeg=m[1]||m[2]||'';
    if(/^ba$/i.test(rootDeg))rootDeg='3';
    else if(/^hai$/i.test(rootDeg))rootDeg='';
    const bodyStart=start+m[0].length;
    if(bodyStart>=source.length)return null;
    let end=-1,inner='';
    if(source[bodyStart]==='('){
      end=balancedEnd(source,bodyStart);
      if(end<0)return null;
      inner=source.slice(bodyStart+1,end);
      end+=1;
    }else{
      const term=source.slice(bodyStart).match(/^(?:[A-Za-z0-9²³⁴⁵⁶⁷⁸⁹⁰¹ⁿ₀₁₂₃₄₅₆₇₈₉]+(?:\^[A-Za-z0-9+\-]+)?)/);
      if(!term)return null;
      inner=term[0];
      end=bodyStart+term[0].length;
      if(!/^√|^sqrt|√/i.test(m[0])&&(isLetter(source[end])||!(/\d/.test(inner)||/^[a-z]$/.test(inner))))return null;
      if(isLetter(source[end])&&/[^\x00-\x7F]/.test(source[end]))return null;
    }
    if(!inner)return null;
    const rootHtml=rootDeg&&rootDeg!=='2'?'<sup class="rich-sqrt-root">'+esc(rootDeg)+'</sup>':'';
    return {
      end,
      html:'<span class="rich-sqrt">'+rootHtml+'<span class="rich-sqrt-sign">√</span><span class="rich-sqrt-body">'+renderRichText(inner)+'</span></span>'
    };
  }
  function systemAt(start){
    if(source[start]!=='{')return null;
    let depth=0,end=-1;
    for(let k=start;k<source.length;k++){
      if(source[k]==='{')depth++;
      else if(source[k]==='}'){depth--;if(depth===0){end=k;break;}}
    }
    if(end<0)return null;
    const inner=source.slice(start+1,end).trim();
    if(!inner.includes(';'))return null;
    const parts=inner.split(';').map(s=>s.trim()).filter(Boolean);
    if(parts.length<2||parts.length>4)return null;
    const rowsHtml=parts.map(p=>'<span>'+renderRichText(p)+'</span>').join('');
    return {
      end:end+1,
      html:'<span class="rich-sys" role="math"><span class="rich-sys-brace">{</span><span class="rich-sys-rows">'+rowsHtml+'</span></span>'
    };
  }
  let out='';
  for(let i=0;i<source.length;){
    if((source[i]==='x'||source[i]==='X')&&/\d/.test(source[i-1]||'')&&/\d/.test(source[i+1]||'')){out+='×';i++;continue;}
    if((source[i]==='x'||source[i]==='X')&&source[i-1]===' '&&source[i+1]===' '&&/[\d)]/.test(source[i-2]||'')&&/[\d(]/.test(source[i+2]||'')){out+='×';i++;continue;}
    const symbols=[['<-->','⇌'],['<=>','⇔'],['-->','⟶'],['->','→'],['<-','←'],['<=','≤'],['>=','≥'],['!=','≠'],['+-','±'],['~=','≈'],['oo','∞']];
    let sym=null;
    for(const [token,symbol] of symbols){
      if(source.startsWith(token,i)){
        if(token==='oo'&&(isWord(source[i-1])||isWord(source[i+2])))continue;
        sym={end:i+token.length,html:'<span class="rich-arrow">'+symbol+'</span>'};
        break;
      }
    }
    if(sym){out+=sym.html;i=sym.end;continue;}
    const sys=systemAt(i);if(sys){out+=sys.html;i=sys.end;continue;}
    const sqrt=sqrtAt(i);if(sqrt){out+=sqrt.html;i=sqrt.end;continue;}
    const frac=fractionAt(i);if(frac){out+=frac.html;i=frac.end;continue;}
    const chem=formulaAt(i);if(chem){out+=chem.html;i=chem.end;continue;}
    const power=powerAt(i);if(power){out+=power.html;i=power.end;continue;}
    if(source[i]==='_'&&/[A-Za-z0-9]/.test(source[i+1]||'')){
      const m=source.slice(i).match(/^_([A-Za-z0-9]+)/);
      if(m&&out){out+='<sub>'+esc(m[1])+'</sub>';i+=m[0].length;continue;}
    }
    out+=source[i]==='\n'?'<br>':esc(source[i]);i++;
  }
  return out;
}
function safeJson(value){return JSON.stringify(value).replace(/</g,'\\u003c');}
function qcPasswordFallbackHash(value){
  const text=String(value==null?'':value);let a=2166136261>>>0,b=2246822519>>>0;
  for(let i=0;i<text.length;i++){const c=text.charCodeAt(i);a=Math.imul(a^c,16777619)>>>0;b=Math.imul(b^(c+i),3266489917)>>>0;}
  return a.toString(16).padStart(8,'0')+b.toString(16).padStart(8,'0');
}
async function qcPasswordHash(value){
  const text=String(value==null?'':value);
  try{if(window.crypto&&window.crypto.subtle&&window.TextEncoder){const bytes=new TextEncoder().encode(text),digest=await window.crypto.subtle.digest('SHA-256',bytes);return 'sha256:'+Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');}}catch(e){}
  return 'fallback:'+qcPasswordFallbackHash(text);
}
function exportMediaListHtml(items){return (Array.isArray(items)?items:[]).map(raw=>{const m=validMedia(raw);if(!m.url)return '';const src=escapeHtml(m.url);return m.type==='video'?'<video class="media" controls preload="metadata" src="'+src+'"></video>':m.type==='audio'?'<audio class="media-audio" controls preload="metadata" src="'+src+'"></audio>':'<img class="media" src="'+src+'" alt="">';}).join('');}
async function awaitExportMultiple(packTitle,exportOptions={},selectedProjects=[]){
  try{
    await save();
    const teacher=currentTeacherSession();
    if(!teacher)throw new Error('Hãy đăng nhập tài khoản giáo viên trước khi xuất bộ đề.');
    const chosen=selectedProjects.map(project=>({project,items:exportableQuestionList(project.questions)})).filter(entry=>entry.items.length>0);
    if(chosen.length<1)throw new Error('Cần ít nhất 1 đề có câu hỏi hợp lệ.');
    const commonConfig={...settings,...exportOptions,returnHtml:true,publishOnline:false,
      projectKey:'',assignmentId:'',assignmentOwnerId:'',
      points:{...(settings.points||{})},
      tfBreakdown:{...(settings.tfBreakdown||{1:0.1,2:0.25,3:0.5,4:1})}};
    const packExams=[];
    const registrationNotes=[];
    window.__qcSetAllExportBtnsBusy?.(true,el.saveSettingsBtnExport);
    el.saveSettingsBtnExport.textContent='Đang đóng gói 0/'+chosen.length+' đề...';
    for(let index=0;index<chosen.length;index++){
      const {project,items:projectItems}=chosen[index];
      const projectSettings=project.settings||{};
      const childTitle=String(project.meta?.title||project.name||('Đề '+(index+1))).trim()||('Đề '+(index+1));
      const overridePoints=qcMultiPointOverrides[String(project.id)];
      const effectivePoints=overridePoints?{...commonConfig.points,...overridePoints.points}:{...commonConfig.points};
      const effectiveTf=overridePoints?.tfBreakdown?{...commonConfig.tfBreakdown,...overridePoints.tfBreakdown}:{...commonConfig.tfBreakdown};
      const config={...commonConfig,
        points:effectivePoints,
        tfBreakdown:effectiveTf,
        projectKey:String(project.id),
        assignmentId:String(projectSettings.assignmentId||''),
        assignmentOwnerId:String(projectSettings.assignmentOwnerId||''),
        savedProjectKey:String(projectSettings.projectKey||''),
        examPassword:String(exportOptions.examPassword||'')};
      const generated=await exportStudentFile(projectItems,childTitle,config);
      if(!generated||!generated.html)throw new Error('Không tạo được nội dung cho đề: '+childTitle);
      if(window.__qcExportRegistrationWarning)registrationNotes.push(childTitle+': '+window.__qcExportRegistrationWarning);
      project.settings={...(project.settings||{}),
        duration:commonConfig.duration,maxScore:commonConfig.maxScore,
        answerReveal:commonConfig.answerReveal,allowRetake:commonConfig.allowRetake,shuffle:commonConfig.shuffle,
        classCode:commonConfig.classCode,teacherDisplayName:commonConfig.teacherDisplayName,
        accessMode:commonConfig.accessMode,lockMode:commonConfig.lockMode,lockAt:commonConfig.lockAt||'',
        antiCheat:commonConfig.antiCheat,antiCopy:commonConfig.antiCopy,antiScreenshot:commonConfig.antiScreenshot,antiScreenshotWatermark:commonConfig.antiScreenshotWatermark,antiScreenshotSpotlight:commonConfig.antiScreenshotSpotlight,
        requireStudentEmail:commonConfig.requireStudentEmail,points:{...(commonConfig.points||{})},
        assignmentId:generated.assignmentId,assignmentOwnerId:String(teacher.teacherId||''),projectKey:String(project.id)};
      packExams.push({title:childTitle,html:generated.html,iosLinks:generated.iosLinks||[],questionCount:projectItems.length,
        passwordRequired:!!commonConfig.examPassword,allowRetake:!!commonConfig.allowRetake});
      el.saveSettingsBtnExport.textContent='Đang đóng gói '+(index+1)+'/'+chosen.length+' đề...';
    }
    const activeUpdated=projects.find(project=>String(project.id)===String(activeProjectId));
    if(activeUpdated&&activeUpdated.settings){
      settings={...settings,...activeUpdated.settings,points:{...(settings.points||{}),...(activeUpdated.settings.points||{})}};
      await save();
      if(el.updateExamAccessBtn){el.updateExamAccessBtn.hidden=false;el.updateExamAccessBtn.disabled=false;}
    }
    await store.setItem(PRKEY,JSON.stringify(projects));
    let html=packExams.length===1?packExams[0].html:buildMultiExamPackageHtml(packExams,packTitle||'Bộ đề Quiz Craft');
    if(packExams.length>1){const allIosLinks=packExams.flatMap(e=>e.iosLinks||[]);html=html.replace('<!--QC_IOS_BANNER-->',renderIosBannerHtml(allIosLinks));}
    const blob=new Blob([html],{type:'text/html;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');
    link.href=url;
    const fileBase=String(packTitle||'bo-de-quiz-craft').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').toLowerCase()||'bo-de-quiz-craft';
    link.download=fileBase+(packExams.length===1?'.html':'-bo-de.html');document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
    qcWriteExportSelection('multi',chosen.map(entry=>String(entry.project.id)));
    el.exportModal.hidden=true;renderProjects();showExportSuccessModal((packTitle||'Bộ đề Quiz Craft')+' · gồm '+packExams.length+' đề');
    if(registrationNotes.length)setTimeout(()=>toast('Một số đề chưa đồng bộ được thống kê trực tuyến. File vẫn đã xuất.'),900);
  }catch(error){toast('Không xuất được bộ đề: '+(error&&error.message||'lỗi không xác định'));}
  finally{window.__qcSetAllExportBtnsBusy?.(false);if(el.saveSettingsBtnExport){updateMultiExportCount();if(!el.multiExportModeInput?.checked)el.saveSettingsBtnExport.textContent=settings.assignmentId?'Cập nhật đề và tải file học sinh':'Tải file học sinh';}}
}

async function downscaleDataImage(dataUrl, maxW = 460, quality = 0.55) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxW / (img.width || maxW));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * scale));
      c.height = Math.max(1, Math.round(img.height * scale));
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

async function buildCloudIosLinks(examList){
  const sb2=window.__QC_SB2||{},teacher=currentTeacherSession();
  const tid=String(teacher?.teacherId||TEACHER_CODE);
  const chars='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const out=[];
  for(const ex of examList){
    try{
      if(typeof window.__qcUploadExamToDrive!=='function') throw new Error('Không tìm thấy dịch vụ Google Drive.');
      const driveFileId=await window.__qcUploadExamToDrive(ex.pk,ex.payload);
      if(!driveFileId) throw new Error('Google Drive chưa được kết nối.');
      const driveState=JSON.parse(localStorage.getItem('qc-gdrive-state-v1')||'{}')||{};
      if(!driveState.token) throw new Error('Không tìm thấy phiên xác thực Google Drive.');
      const permissionUrl='https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(driveFileId)+'/permissions';
      const driveAuth={Authorization:'Bearer '+driveState.token};
      const currentPermissions=await fetch(permissionUrl+'?fields=permissions(id,type,role)',{headers:driveAuth});
      let hasPublicReader=false;
      if(currentPermissions.ok){
        const permissionData=await currentPermissions.json();
        hasPublicReader=Array.isArray(permissionData.permissions)&&permissionData.permissions.some(item=>item.type==='anyone'&&item.role==='reader');
      }
      if(!hasPublicReader){
        const permissionRes=await fetch(permissionUrl,{
          method:'POST',
          headers:{...driveAuth,'Content-Type':'application/json'},
          body:JSON.stringify({role:'reader',type:'anyone'})
        });
        hasPublicReader=permissionRes.ok;
        if(!hasPublicReader&&permissionRes.status===409){
          const verify=await fetch(permissionUrl+'?fields=permissions(id,type,role)',{headers:driveAuth});
          if(verify.ok){const data=await verify.json();hasPublicReader=Array.isArray(data.permissions)&&data.permissions.some(item=>item.type==='anyone'&&item.role==='reader');}
        }
      }
      if(!hasPublicReader) throw new Error('Không cấp được quyền đọc tệp Drive cho học sinh.');
      const source=ex.payload||{};
      const referencePayload={
        gd:driveFileId,
        pk:String(ex.pk||''),
        id:String(ex.id||source.id||''),
        tid:String(source.tid||tid),
        n:String(ex.title||source.n||''),
        c:String(source.c||''),
        m:source.m||10,
        d:source.d||0,
        fl:source.fl||0
      };
      let shortUrl='';
      for(let retry=0;retry<5;retry++){
        let sid='';for(let k=0;k<5;k++)sid+=chars[Math.floor(Math.random()*chars.length)];
        const res=await fetch(sb2.url+'/rest/v1/rpc/qc_upsert_stored_exam',{
          method:'POST',
          headers:{'apikey':sb2.key,'Authorization':'Bearer '+sb2.key,'Content-Type':'application/json'},
          body:JSON.stringify({p_short_id:sid,p_exam_id:ex.id,p_teacher_id:tid,p_project_key:ex.pk,p_payload:referencePayload})
        });
        if(res.ok){
          const d=await res.json();
          if(d&&d.ok&&d.short_id){
            shortUrl='https://hovsu2009.'+'github.io/quiz-craft/play.html?id='+d.short_id;break;
          }
          if(!d?.conflict) throw new Error(d?.error||'Không lưu được mã tham chiếu Supabase.');
        } else {
          throw new Error('Lỗi lưu mã tham chiếu Supabase (HTTP '+res.status+').');
        }
      }
      if(!shortUrl) throw new Error('Không tạo được mã ngắn cho đề.');
      const qrImg='https://api.qrserver.'+'com/v1/create-qr-code/?size=220x220&ecc=M&margin=8&data='+encodeURIComponent(shortUrl);
      out.push({title:ex.title,count:ex.count,url:shortUrl,qrImg});
    }catch(e){
      console.error('[Quiz Craft] Không thể tạo link QR Drive:',e);
      if(typeof toast==='function') toast('Không thể tạo link QR: '+(e?.message||'Lỗi Google Drive/Supabase.'),'error');
    }
  }
  return out;
}

function renderIosBannerHtml(links){
  const list=Array.isArray(links)?links:[];
  let actionBlock='';
  if(!list.length){
    actionBlock='<div style="margin:0 0 12px;padding:11px;border-radius:12px;background:rgba(245,158,11,0.16);border:1px solid rgba(245,158,11,0.4);color:#fde68a;font-size:12px">⚠️ Đang ngoại tuyến nên chưa lấy được liên kết. Vui lòng mở file bằng trình duyệt hoặc máy tính để làm bài.</div>';
  }else{
    const cards=list.map((it,idx)=>'<div style="padding:12px;border-radius:14px;background:rgba(15,23,42,0.9);border:1px solid rgba(56,189,248,0.35);margin-bottom:10px"><div style="font-weight:800;font-size:13.5px;color:#e0f2fe;margin-bottom:8px">'+(list.length>1?'Đề '+(idx+1)+': ':'')+escapeHtml(it.title)+' <span style="color:#94a3b8;font-weight:600;font-size:12px">('+it.count+' câu)</span></div><a href="'+it.url+'" target="_blank" rel="noopener noreferrer" style="display:block;width:100%;padding:11px 14px;border-radius:11px;background:linear-gradient(135deg,#10b981,#059669);color:#fff;font-weight:850;font-size:13.5px;text-align:center;text-decoration:none;margin-bottom:9px;box-shadow:0 6px 18px rgba(16,185,129,0.32)">🚀 Mở trên Safari để làm bài ngay ↗</a><div style="display:flex;gap:6px;align-items:stretch"><input id="qcIosUrl_'+idx+'" type="text" readonly value="'+it.url+'" style="flex:1;min-width:0;padding:8px 10px;border-radius:9px;border:1px solid rgba(56,189,248,0.4);background:#090d16;color:#7dd3fc;font-size:11.5px;font-weight:700"><label for="qcIosUrl_'+idx+'" style="display:inline-flex;align-items:center;justify-content:center;padding:0 12px;border-radius:9px;background:rgba(56,189,248,0.2);border:1px solid rgba(56,189,248,0.5);color:#e0f2fe;font-size:12px;font-weight:800;white-space:nowrap;cursor:pointer">📋 Sao chép</label></div></div>').join('');
    actionBlock='<div style="margin:0 0 12px">'+cards+'</div>';
  }
  return '<style>html.qc-has-js #qcIosBanner,html.qc-has-js #qcIosStartCover,#qcBypassIos:checked~#qcIosBanner{display:none!important}.qc-ios-btn-wrap{position:relative;display:block;width:100%}#qcIosStartCover{display:none}#qcBypassIos:checked~#identityGate #qcIosStartCover{display:block;position:absolute;inset:0;z-index:5;cursor:pointer;border-radius:11px}#qcIosBanner *{box-sizing:border-box}</style><script>document.documentElement.classList.add("qc-has-js");<\/script><input type="checkbox" id="qcBypassIos" hidden><div id="qcIosBanner" style="position:fixed;inset:0;z-index:9999999;display:grid;place-items:center;padding:14px;background:rgba(4,9,20,0.92);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);font:13px/1.5 -apple-system,BlinkMacSystemFont,sans-serif"><div style="width:min(100%,440px);max-height:92vh;overflow-y:auto;padding:22px 18px;border-radius:22px;background:linear-gradient(160deg,#0f172a,#1e293b);border:1.5px solid rgba(56,189,248,0.48);color:#f8fafc;box-shadow:0 28px 75px rgba(0,0,0,0.82)"><div style="display:flex;align-items:flex-start;gap:11px;margin-bottom:13px"><div style="width:40px;height:40px;border-radius:12px;background:linear-gradient(135deg,#0284c7,#38bdf8);display:grid;place-items:center;font-size:21px;flex:none">📱</div><div><b style="display:block;font-size:16px;color:#7dd3fc;margin-bottom:3px">Chọn cách vào phòng thi</b><span style="display:block;font-size:12px;color:#cbd5e1;line-height:1.45">Do máy bạn <b>quá xịn tới mức admin cũng bó tay</b> (Zalo / Messenger trên iOS đang khóa file offline) 🐧💀 — hãy bấm mở hoặc sao chép liên kết bên dưới sang <b>Safari</b> để thi nhé!</span></div></div>'+actionBlock+'<label for="qcBypassIos" style="display:block;width:100%;padding:11px;border-radius:11px;background:rgba(51,65,85,0.85);border:1px solid rgba(148,163,184,0.3);color:#f8fafc;font-weight:800;text-align:center;cursor:pointer">💻 Tiếp tục làm trực tiếp (Android / Máy tính) →</label></div></div>';
}

function buildMultiExamPackageHtml(exams,packTitle){
  const packId='qc-pack-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
  const payload=JSON.stringify(exams).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
  const safePackTitle=escapeHtml(packTitle||'Bộ đề Quiz Craft');
  const script=String.raw`(function(){
const PACK_EXAMS=${payload};
const PACK_ID=${JSON.stringify(packId)};
const frame=document.getElementById('packFrame');
const frameSection=document.getElementById('packStart');
const picker=document.getElementById('packPicker');
const examSelect=document.getElementById('packExamSelect');
const startExamBtn=document.getElementById('packStartExamBtn');
const selectedMeta=document.getElementById('packSelectedMeta');
const greeting=document.getElementById('packGreeting');
const countNode=document.getElementById('packProgressCount');
const profileKey='quizcraft-pack-profile-'+PACK_ID;
let profile=null;
let completed={};
let preferredExamIndex=null;
function readStored(key,fallback){try{return JSON.parse(localStorage.getItem(key)||'null')||fallback;}catch(e){return fallback;}}
function writeStored(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch(e){}}
function completionKey(){return 'quizcraft-pack-completed-'+PACK_ID+'-'+encodeURIComponent((profile&&profile.name||'')+'|'+(profile&&profile.klass||''));}
function loadCompleted(){completed=readStored(completionKey(),{});if(!completed||typeof completed!=='object')completed={};}
function saveCompleted(){writeStored(completionKey(),completed);}
function childDocument(index,captureProfile){
  const exam=PACK_EXAMS[index];
  const profileJson=JSON.stringify(profile||null).replace(/</g,'\\u003c');
  const autoStart=!!profile&&!captureProfile&&!exam.passwordRequired;
  const boot='<scr'+'ipt>window.__QC_PACK_CAPTURE_PROFILE='+!!captureProfile+';window.__QC_PACK_PROFILE='+profileJson+';window.__QC_PACK_AUTOSTART='+autoStart+';window.__QC_PACK_NEEDS_PASSWORD='+!!exam.passwordRequired+';window.__QC_PACK_INDEX='+index+';window.__QC_PACK_TOTAL_EXAMS='+PACK_EXAMS.length+';window.__QC_PACK_ID='+JSON.stringify(PACK_ID)+';</scr'+'ipt>';
  let doc=String(exam.html||'');
  doc=doc.replace(/<head[^>]*>/i,function(head){return head+boot;});
  const hook='<scr'+'ipt>(function(){\n'+
  'var capture=!!window.__QC_PACK_CAPTURE_PROFILE;var form=document.getElementById("identityForm");\n'+
  'function profileReady(){try{return !(typeof settings!=="undefined"&&settings.requireEmail&&(!studentAccountSession));}catch(e){return true;}}\n'+
  'if(capture&&form){var gate=document.getElementById("identityGate"),card=gate&&gate.querySelector(".identity-card");document.documentElement.style.cssText="width:100%;min-height:100%;margin:0";document.body.style.cssText="margin:0;min-height:100vh;background:linear-gradient(135deg,#03050a,#111827 46%,#1f2937);color:#f2f5fa;font-family:Inter,system-ui,-apple-system,sans-serif";if(gate)gate.style.cssText="position:fixed;inset:0;z-index:20;display:grid;place-items:center;padding:18px;background:rgba(3,7,18,.66);backdrop-filter:blur(9px)";if(card){card.style.cssText="width:min(440px,calc(100vw - 36px));box-sizing:border-box;padding:26px;border-radius:22px;background:#151a27;border:1px solid #30384c;box-shadow:0 22px 70px rgba(0,0,0,.34);color:#f2f5fa";}form.style.cssText="display:grid;gap:10px;margin:0";form.querySelectorAll("h2").forEach(function(n){n.style.cssText="margin:0 0 5px;color:#f8fafc;font:600 25px Georgia,serif";});form.querySelectorAll("p").forEach(function(n){n.style.cssText="margin:0 0 8px;color:#a9b2c4;font:13px/1.55 Inter,system-ui,sans-serif";});form.querySelectorAll("label").forEach(function(n){n.style.cssText="display:grid;gap:7px;margin:7px 0;color:#e5eaf2;font:750 13px Inter,system-ui,sans-serif";});form.querySelectorAll("input").forEach(function(n){n.style.cssText="display:block;box-sizing:border-box;width:100%;min-width:0;height:44px;padding:0 12px;border:1px solid #44516b;border-radius:10px;background:#0b0d14;color:#f2f5fa;font:14px Inter,system-ui,sans-serif";});var submitControl=form.querySelector("button[type=submit]");if(submitControl)submitControl.style.cssText="width:100%;min-height:44px;margin-top:7px;padding:0 16px;border:1px solid #7dd3fc;border-radius:11px;background:#7dd3fc;color:#07111c;font:800 13px Inter,system-ui,sans-serif;cursor:pointer";var pw=document.getElementById("examPasswordWrap"),pf=document.getElementById("examPasswordInput");if(pw)pw.hidden=true;if(pf)pf.required=false;var title=form.querySelector("h2"),note=form.querySelector("p");if(title)title.textContent="Thông tin học sinh";if(note)note.textContent="Đăng nhập nếu được yêu cầu, sau đó nhập họ tên và lớp để chọn đề thi.";var sent=false;var sendProfile=function(){if(sent||!profileReady())return false;var name=(document.getElementById("studentName")||{}).value||"";var klass=(document.getElementById("studentClass")||{}).value||"";try{if(typeof studentAccountSession!=="undefined"&&studentAccountSession&&studentAccountSession.name)name=studentAccountSession.name;}catch(e){}name=String(name).trim().replace(/\\s+/g," ");klass=String(klass).trim();if(!name||!klass)return false;sent=true;window.parent.postMessage({type:"QC_PACK_PROFILE",profile:{name:name,klass:klass}},"*");return true;};document.addEventListener("submit",function(ev){if(ev.target!==form||!profileReady())return;ev.preventDefault();ev.stopImmediatePropagation();sendProfile();},true);if(typeof window.startStudent==="function"){var originalStartStudent=window.startStudent;window.startStudent=function(ev){if(profileReady()){if(ev&&typeof ev.preventDefault==="function")ev.preventDefault();sendProfile();return;}return originalStartStudent.apply(this,arguments);};}}\n'+
  'if(!capture&&window.__QC_PACK_PROFILE){var p=window.__QC_PACK_PROFILE;var cleanPackName=String(p.name||"").replace(/[0-9]+/g,"").replace(/\\s+/g," ").trim()||"Học sinh";var ni=document.getElementById("studentName"),ci=document.getElementById("studentClass");if(ni)ni.value=cleanPackName;if(ci&&!ci.readOnly)ci.value=String(p.klass||"").trim();var form2=document.getElementById("identityForm");var title2=form2&&form2.querySelector("h2"),note2=form2&&form2.querySelector("p");if(title2)title2.textContent="Bắt đầu đề thi";if(note2)note2.textContent=window.__QC_PACK_NEEDS_PASSWORD?"Thông tin học sinh đã được điền. Nhập mật khẩu đề thi nếu được yêu cầu.":"Đang kiểm tra danh sách lớp...";if(window.__QC_PACK_AUTOSTART&&form2){setTimeout(function(){if(typeof startStudent==="function"){startStudent().finally(function(){var g=document.getElementById("identityGate");if(g&&!g.hidden&&note2)note2.textContent="Vui lòng kiểm tra lại họ tên và lớp của bạn để vào thi.";});}},120);}}\n'+
  'var totalExams=Number(window.__QC_PACK_TOTAL_EXAMS||1);var result=document.getElementById("studentResultScreen");var next=document.getElementById("qcPackNextExamBtn");var reviewBack=document.getElementById("backToResultsBtn");if(totalExams>1&&reviewBack){var boardButton=document.createElement("button");boardButton.type="button";boardButton.id="qcPackScoreboardBtn";boardButton.className=reviewBack.className;boardButton.textContent="Làm đề khác";boardButton.hidden=reviewBack.hidden;reviewBack.insertAdjacentElement("afterend",boardButton);boardButton.addEventListener("click",function(){window.parent.postMessage({type:"QC_PACK_NEXT",index:window.__QC_PACK_INDEX},"*");});new MutationObserver(function(){boardButton.hidden=reviewBack.hidden;}).observe(reviewBack,{attributes:true,attributeFilter:["hidden"]});}if(next){next.hidden=totalExams<=1;next.addEventListener("click",function(){if(totalExams>1)window.parent.postMessage({type:"QC_PACK_NEXT",index:window.__QC_PACK_INDEX},"*");});}function reportDone(){if(!result||result.hidden)return;if(next&&totalExams>1)next.hidden=false;if(result.dataset.qcPackReported==="1")return;result.dataset.qcPackReported="1";window.parent.postMessage({type:"QC_PACK_COMPLETED",index:window.__QC_PACK_INDEX},"*");}if(result){var qcPackResultObserver=new MutationObserver(reportDone);qcPackResultObserver.observe(result,{attributes:true,attributeFilter:["hidden","class","style"]});setTimeout(reportDone,250);}\n'+
  '})();</scr'+'ipt>';
  doc=doc.replace('class=\"student-result-actions\">','class=\"student-result-actions\"><button type=\"button\" id=\"qcPackNextExamBtn\" class=\"primary\" hidden>Làm đề khác</button>');
  doc=doc.replace(/<[/]body>/i,hook+'</body>');
  return doc;
}
function updateSelectedExam(){
  if(!examSelect||!PACK_EXAMS.length)return;
  const index=Number(examSelect.value);
  const exam=PACK_EXAMS[index];
  if(!exam)return;
  const done=!!completed[index];
  if(selectedMeta){
    selectedMeta.textContent=(done?'✓ Đã hoàn thành':'○ Chưa làm')+' · '+(Number(exam.questionCount)||0)+' câu'+(exam.passwordRequired?' · Đề thi có mật khẩu':'');
    selectedMeta.classList.toggle('is-done',done);
  }
  if(startExamBtn){
    const cannotRetake=done&&exam.allowRetake===false;
    startExamBtn.disabled=cannotRetake;
    startExamBtn.textContent=cannotRetake?'Đề này đã hoàn thành':(done?'Làm lại đề đã chọn':'Bắt đầu làm đề');
  }
}
function mountChildExam(index,captureProfile){var doc=childDocument(index,captureProfile);frame.removeAttribute('src');frame.srcdoc=doc;}function openSelectedExam(){
  if(!examSelect||!PACK_EXAMS.length)return;
  const index=Number(examSelect.value);
  if(!Number.isInteger(index)||index<0||index>=PACK_EXAMS.length)return;
  picker.hidden=true;
  frameSection.hidden=false;
  mountChildExam(index,false);
}
function showPicker(preserveCompletion){
  if(!profile)return;
  // A single-exam package should open directly after student confirmation.
  if(PACK_EXAMS.length===1){
    picker.hidden=true;
    frameSection.hidden=false;
    mountChildExam(0,false);
    return;
  }
  if(!preserveCompletion)loadCompleted();
  frameSection.hidden=true;picker.hidden=false;
  if(greeting)greeting.textContent='Xin chào '+profile.name+' · '+profile.klass+'. Chọn đề thi trong danh sách bên dưới.';
  if(examSelect){
    examSelect.replaceChildren();
    let doneCount=0;
    PACK_EXAMS.forEach(function(exam,index){
      const done=!!completed[index];if(done)doneCount++;
      const option=document.createElement('option');
      option.value=String(index);
      option.textContent=(index+1)+'. '+(exam.title||('Đề '+(index+1)))+' · '+(done?'Đã làm':'Chưa làm')+' · '+(Number(exam.questionCount)||0)+' câu'+(exam.passwordRequired?' · Có mật khẩu':'');
      if(done){option.style.color='#6ee7a2';option.style.fontWeight='800';if(exam.allowRetake===false)option.disabled=true;}
      examSelect.append(option);
    });
    examSelect.disabled=!PACK_EXAMS.length;
    if(startExamBtn)startExamBtn.disabled=!PACK_EXAMS.length;
    if(PACK_EXAMS.length){let target=Number.isInteger(preferredExamIndex)&&preferredExamIndex>=0&&preferredExamIndex<PACK_EXAMS.length?preferredExamIndex:PACK_EXAMS.findIndex(function(_,i){return !completed[i];});if(target<0)target=0;examSelect.value=String(target);preferredExamIndex=null;}
    if(countNode)countNode.textContent='Đã hoàn thành '+doneCount+' / '+PACK_EXAMS.length+' đề';
    updateSelectedExam();
  }
}
function launchProfileForm(){
  profile=null;try{localStorage.removeItem(profileKey);}catch(e){}
  picker.hidden=true;frameSection.hidden=false;
  if(PACK_EXAMS.length)mountChildExam(0,true);
}
window.addEventListener('message',function(event){
  if(event.source!==frame.contentWindow||!event.data||typeof event.data!=='object')return;
  const message=event.data;
  if(message.type==='QC_PACK_PROFILE'){
    const incoming=message.profile||{};
    profile={name:String(incoming.name||'').trim(),klass:String(incoming.klass||'').trim()};
    if(!profile.name||!profile.klass)return;
    writeStored(profileKey,profile);showPicker();
  }else if(message.type==='QC_PACK_COMPLETED'){
    completed[String(message.index)]=true;saveCompleted();
  }else if(message.type==='QC_PACK_NEXT'){
    const finishedIndex=Number(message.index);
    if(Number.isInteger(finishedIndex)&&finishedIndex>=0&&finishedIndex<PACK_EXAMS.length){completed[String(finishedIndex)]=true;saveCompleted();}
    preferredExamIndex=PACK_EXAMS.findIndex(function(_,i){return !completed[i];});
    if(preferredExamIndex<0)preferredExamIndex=0;
    showPicker(true);
  }
});
if(examSelect)examSelect.addEventListener('change',updateSelectedExam);
if(startExamBtn)startExamBtn.addEventListener('click',openSelectedExam);
profile=readStored(profileKey,null);
if(profile&&profile.name&&profile.klass)showPicker();else launchProfileForm();
})();`;
  const packIosBanner='<!--QC_IOS_BANNER-->';
  return '<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+safePackTitle+'</title><style>'+ 
  '*{box-sizing:border-box}html,body{width:100%;height:100%;margin:0;overflow:hidden}body{background:linear-gradient(135deg,#03050a,#111827 46%,#1f2937 100%);color:#f2f5fa;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif}.pack-main{position:fixed;inset:0;width:100%;height:100%;margin:0;padding:0}#packStart{position:fixed;inset:0;width:100%;height:100%;margin:0;padding:0}.pack-frame{position:absolute;inset:0;display:block;width:100%;height:100%;min-height:100%;border:0;border-radius:0;background:#080b14;box-shadow:none}.pack-picker[hidden]{display:none!important}.pack-picker{position:fixed;z-index:10;left:50%;top:50%;width:min(620px,calc(100vw - 32px));max-height:calc(100dvh - 32px);overflow:auto;margin:0;padding:clamp(22px,4vw,34px);border:1px solid #2c3549;border-radius:20px;background:linear-gradient(145deg,#171d2b,#111827);color:#f2f5fa;box-shadow:0 22px 65px rgba(0,0,0,.52),0 0 0 1px rgba(125,211,252,.035);transform:translate(-50%,-50%);animation:packPickerIn .25s ease both;transition:border-color .22s,box-shadow .22s}.pack-picker:hover{border-color:#465570;box-shadow:0 26px 72px rgba(0,0,0,.62),0 0 24px rgba(56,189,248,.055)}.pack-picker h2{margin:0 0 8px;color:#f8fafc;font:600 28px Georgia,serif}.pack-picker>p{margin:0 0 18px;color:#a9b2c4;font-size:13px;line-height:1.5}.pack-progress{display:inline-flex;align-items:center;margin:14px 0 0;padding:7px 11px;border:1px solid rgba(125,211,252,.12);border-radius:99px;background:#1a2638;color:#7dd3fc;font-size:12px;font-weight:800}.pack-select-label{display:block;margin:0 0 8px;color:#cbd5e1;font-size:12px;font-weight:800}.pack-exam-select{display:block;width:100%;min-height:50px;margin:0;padding:0 44px 0 14px;border:1px solid #344158;border-radius:12px;background-color:#0b0d14;color:#f2f5fa;font:700 13px Inter,system-ui,sans-serif;cursor:pointer;outline:none;appearance:none;background-image:linear-gradient(45deg,transparent 50%,#91a4bd 50%),linear-gradient(135deg,#91a4bd 50%,transparent 50%);background-position:calc(100% - 19px) 21px,calc(100% - 14px) 21px;background-size:5px 5px;background-repeat:no-repeat;box-shadow:inset 0 1px 2px rgba(0,0,0,.24);transition:border-color .2s,background-color .2s,box-shadow .2s,transform .2s}.pack-exam-select:hover{border-color:#64748b;background-color:#111827;box-shadow:0 6px 18px rgba(0,0,0,.24)}.pack-exam-select:focus{border-color:#7dd3fc;box-shadow:0 0 0 3px rgba(125,211,252,.14),0 8px 22px rgba(0,0,0,.25);transform:translateY(-1px)}.pack-exam-select option{background:#151a27;color:#f2f5fa}.pack-selected-meta{min-height:20px;margin:9px 0 0;color:#a9b2c4;font-size:12px}.pack-selected-meta.is-done{color:#6ee7a2;font-weight:750}.pack-picker-actions{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:20px}.pack-start-exam{min-height:46px;padding:0 20px;border:1px solid rgba(125,211,252,.25);border-radius:12px;background:#7dd3fc;color:#07111c;font-size:13px;font-weight:850;cursor:pointer;box-shadow:0 8px 22px rgba(56,189,248,.19);transition:transform .2s,background .2s,border-color .2s,box-shadow .2s}.pack-start-exam:hover{border-color:#bae6fd;background:#38bdf8;transform:translateY(-2px);box-shadow:0 13px 29px rgba(56,189,248,.28),0 0 0 3px rgba(125,211,252,.08)}.pack-start-exam:active{transform:translateY(0)}.pack-start-exam:disabled{opacity:.5;cursor:not-allowed;transform:none;box-shadow:none}.pack-change-student{margin-top:18px;min-height:38px;padding:0 13px;border:1px solid #344158;border-radius:10px;background:#111827;color:#a9b2c4;font-size:12px;font-weight:750;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,.16);transition:transform .2s,border-color .2s,color .2s,background .2s,box-shadow .2s}.pack-change-student:hover{border-color:#7dd3fc;background:#1a2638;color:#7dd3fc;transform:translateY(-1px);box-shadow:0 7px 18px rgba(0,0,0,.25)}@keyframes packPickerIn{from{opacity:0;transform:translate(-50%,-47%)}to{opacity:1;transform:translate(-50%,-50%)}}@media(max-width:620px){.pack-picker{width:calc(100vw - 24px);padding:20px 16px}.pack-picker-actions{align-items:stretch;flex-direction:column}.pack-start-exam{width:100%}}'+
  '</style></head><body style="margin:0;width:100vw;height:100vh;overflow:hidden;background:linear-gradient(135deg,#03050a,#111827 46%,#1f2937);color:#f2f5fa;font-family:Inter,system-ui,-apple-system,sans-serif">'+packIosBanner+'<main class="pack-main" style="position:fixed;inset:0;width:100vw;height:100vh;margin:0;padding:0"><section id="packStart" style="position:fixed;inset:0;width:100vw;height:100vh;margin:0;padding:0"><iframe allow="clipboard-read; clipboard-write" class="pack-frame" id="packFrame" title="Bài thi Quiz Craft" style="position:fixed;inset:0;display:block;width:100vw;height:100vh;min-width:100vw;min-height:100vh;border:0;border-radius:0;background:#080b14;box-shadow:none"></iframe></section><section class="pack-picker" hidden id="packPicker" style="position:fixed;z-index:10;left:50%;top:50%;width:min(620px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;margin:0;padding:clamp(22px,4vw,34px);border:1px solid #2c3549;border-radius:20px;background:linear-gradient(145deg,#171d2b,#111827);color:#f2f5fa;box-shadow:0 22px 65px rgba(0,0,0,.52);transform:translate(-50%,-50%)"><h2 style="margin:0 0 8px;color:#f8fafc;font:600 28px Georgia,serif">Chọn đề thi</h2><p id="packGreeting" style="margin:0 0 18px;color:#a9b2c4;font:13px/1.5 Inter,system-ui,sans-serif"></p><label class="pack-select-label" for="packExamSelect" style="display:block;margin:0 0 8px;color:#cbd5e1;font:800 12px Inter,system-ui,sans-serif">Chọn đề thi muốn làm</label><select aria-label="Chọn đề thi để làm" class="pack-exam-select" id="packExamSelect" style="display:block;width:100%;min-height:50px;margin:0;padding:0 14px;border:1px solid #344158;border-radius:12px;background:#0b0d14;color:#f2f5fa;font:700 13px Inter,system-ui,sans-serif"></select><div class="pack-selected-meta" id="packSelectedMeta" style="min-height:20px;margin:9px 0 0;color:#a9b2c4;font:12px Inter,system-ui,sans-serif"></div><div class="pack-picker-actions" style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:20px"><button class="pack-start-exam" id="packStartExamBtn" type="button" style="min-height:46px;padding:0 20px;border:1px solid rgba(125,211,252,.25);border-radius:12px;background:#7dd3fc;color:#07111c;font:850 13px Inter,system-ui,sans-serif;cursor:pointer">Bắt đầu làm đề</button><span class="pack-progress" id="packProgressCount" style="display:inline-flex;align-items:center;margin:14px 0 0;padding:7px 11px;border:1px solid rgba(125,211,252,.12);border-radius:99px;background:#1a2638;color:#7dd3fc;font:800 12px Inter,system-ui,sans-serif"></span></div></section></main><script>'+script+'document.getElementById("qcIosBanner")?.remove();document.getElementById("qcIosReopen")?.remove();<\/script></body></html>';
}

function qcVerifyIntegrity(){
  const host=String(location.hostname||'').toLowerCase();
  const proto=String(location.protocol||'').toLowerCase();
  const validOrigin=proto==='file:'||host==='localhost'||host==='127.0.0.1'||host==='hovsu2009.github.io'||/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host);
  const authorMeta=document.querySelector('meta[name="author"]')?.content||'';
  const creatorMeta=document.querySelector('meta[name="creator"]')?.content||'';
  const validOwner=authorMeta.includes('Hồ Viết Sử')&&creatorMeta.includes('hovsu2009');
  if(!validOrigin||!validOwner)throw new Error('Phát hiện thay đổi bản quyền hoặc tên miền không hợp lệ (Quiz Craft — Hồ Viết Sử).');
}
async function exportStudentFile(items,title,config){
  qcVerifyIntegrity();
  const modalOpen=!!(el.exportModal&&!el.exportModal.hidden);
  const points=modalOpen?readExportPoints():(config.points||settings.points),
        max=modalOpen?(Math.max(0.1,Number(el.maxScoreInput?.value)||10)):(Number(config.maxScore)||10),
        duration=modalOpen?(Math.max(0,Math.min(600,Number(el.durationInput?.value)||0))):(Number(config.duration)||0),
        studentView='single',
        answerReveal=modalOpen?(['per-question','none'].includes(el.answerRevealMode?.value)?el.answerRevealMode.value:'submit'):(config.answerReveal||'submit'),
        allowRetake=modalOpen?!$('disallowRetakeInput')?.checked:(config.allowRetake!==false),
        retakeTargetEnabled=false,
        retakeTargetScore=8,
        perQTimerOn=modalOpen?!!$('perQuestionTimerEnableInput')?.checked:!!config.perQuestionTimerEnabled,
        trackSpeedOn=modalOpen?!!$('trackQuestionSpeedInput')?.checked:!!config.trackQuestionSpeed,
        afkWarnOn=modalOpen?!!$('afkWarnEnableInput')?.checked:!!config.afkWarnEnabled,
        afkWarnSec=modalOpen?(Number($('afkWarnSecondsInput')?.value)||45):(Number(config.afkWarnSeconds)||45),
        strictBan4On=modalOpen?!!(el.antiCheatInput?.checked&&$('strictBan4Input')?.checked):!!(config.antiCheat&&config.strictBan4Enabled),
        shuffleEnabled=modalOpen?!!$('shuffleExamInput')?.checked:!!config.shuffle,
        assignedClassCode=String(config.classCode||'').normalize('NFC').trim(),
        teacherDisplayName=String(config.teacherDisplayName||'').normalize('NFC').trim(),
        examPassword=String(config.examPassword||''),
        examPasswordHash=examPassword?{sha256:(await qcPasswordHash(examPassword)).replace(/^sha256:/,''),fallback:qcPasswordFallbackHash(examPassword)}:null,
        antiCheatEnabled=modalOpen?!!el.antiCheatInput?.checked:!!config.antiCheat,
        antiCopyEnabled=modalOpen?!!el.antiCopyInput?.checked:!!config.antiCopy,
        antiScreenshotEnabled=modalOpen?!!el.antiScreenshotInput?.checked:!!config.antiScreenshot,
        antiScreenshotWm=modalOpen?!!$('antiScreenshotWatermarkInput')?.checked:!!config.antiScreenshotWatermark,
        antiScreenshotSpot=modalOpen?!!$('antiScreenshotSpotlightInput')?.checked:!!config.antiScreenshotSpotlight,
        requireStudentEmail=false,
        theme='dark';
  const useExcelEl=document.getElementById('useExcelRosterInput');
  const useExcelWanted=useExcelEl?!!useExcelEl.checked:!!config.useExcelRoster;
  const localExcel=qcGetLinkedExcelData();
  const embExcel=(config.embeddedExcel&&config.embeddedExcel.rosters)?config.embeddedExcel:(settings.embeddedExcel||{rosters:{},extras:{}});
  const linkedRosters={...(embExcel.rosters||{}),...(localExcel.rosters||{})};
  const linkedExtras={...(embExcel.extras||{}),...(localExcel.extras||{})};
  const domPicked=document.getElementById('excelRosterClassChecklist')?[...document.querySelectorAll('#excelRosterClassChecklist input:checked')].map(i=>i.value):[];
  const availableExcelClasses=Object.keys(linkedRosters).filter(c=>Array.isArray(linkedRosters[c])&&linkedRosters[c].length>0);
  const hasChecklistDom=!!document.getElementById('excelRosterClassChecklist')&&document.querySelectorAll('#excelRosterClassChecklist input').length>0;
  const rawPicked=hasChecklistDom?domPicked:(Array.isArray(config.selectedExcelClasses)?config.selectedExcelClasses:[]);
  const pickedClasses=useExcelWanted?rawPicked.filter(c=>Array.isArray(linkedRosters[c])&&linkedRosters[c].length>0):[];
  const hasActiveRoster=pickedClasses.length>0;
  const encryptedRoster={};
  let rosterHasDob=false;
  for(const cls of pickedClasses){
    const clsNorm=cls.normalize('NFC').trim().toLocaleLowerCase();
    const clsHash=qcPasswordFallbackHash('QC-CLS|'+clsNorm);
    const names=linkedRosters[cls]||[];
    const groupByName=new Map();
    names.forEach((rawName,idx)=>{
      const cleanName=String(rawName||'').normalize('NFC').trim().replace(/\s+/g,' ');
      const k=cleanName.toLocaleLowerCase();
      if(!k)return;
      const sKey=k+'|'+(cls||'CHƯA RÕ LỚP');
      const extraRow=qcFindLinkedExcelExtra(linkedExtras,cleanName,cls);
      const normDob=qcGetLinkedExcelDob(extraRow);
      if(normDob)rosterHasDob=true;
      if(!groupByName.has(k))groupByName.set(k,[]);
      groupByName.get(k).push({stt:idx+1,name:cleanName,dob:normDob});
    });
    const stuBucket={};
    for(const [nameKey,entries] of groupByName.entries()){
      const nameHash=qcPasswordFallbackHash('QC-NAME|'+clsNorm+'|'+nameKey);
      stuBucket[nameHash]=entries.map((it,i)=>{
        const letter=entries.length>1?String.fromCharCode(65+i):'';
        const val=letter?`${it.name} ${letter}`:it.name;
        const dobHash=it.dob?qcPasswordFallbackHash('QC-DOB|'+clsNorm+'|'+nameKey+'|'+it.dob):'';
        const label=entries.length>1?`${it.stt}. ${it.name}${it.dob?' ('+it.dob+')':''} ${letter}`:it.name;
        return {label,val,dobHash};
      });
    }
    encryptedRoster[clsHash]=stuBucket;
  }
  const perQConfig=perQTimerOn?(modalOpen?qcReadPerQSecs():(config.perQuestionSeconds||{multiple:0,truefalse:0,short:0,essay:0})):{multiple:0,truefalse:0,short:0,essay:0};
  const hasAnyPerQ=Object.values(perQConfig).some(v=>Number(v)>0);
  const effectiveClassCode=pickedClasses.length===1?pickedClasses[0]:(pickedClasses.length>1?'':assignedClassCode);
  const safeTitle=escapeHtml(String(title||'Bài tập').normalize('NFC'));
  const teacherMetaParts=[];if(teacherDisplayName)teacherMetaParts.push('Giáo viên: '+escapeHtml(teacherDisplayName));if(effectiveClassCode)teacherMetaParts.push('Lớp: '+escapeHtml(effectiveClassCode));
  const teacherMetaHtml=teacherMetaParts.length?'<p class="student-exam-meta">'+teacherMetaParts.join(' · ')+'</p>':'';
  const stableProjectKey=String(config.projectKey||activeProjectId||createProjectId()).slice(0,100);
  const teacherSession=currentTeacherSession();
  if(!teacherSession)throw new Error('Phiên giáo viên đã hết hạn. Hãy đăng nhập lại trước khi xuất đề.');
  let assignmentId=String(config.returnHtml?(config.assignmentId||''):(config.assignmentId||settings.assignmentId||'')).trim();
  const assignmentOwnerId=String(config.returnHtml?(config.assignmentOwnerId||''):(config.assignmentOwnerId||settings.assignmentOwnerId||''));
  const savedProjectKey=String(config.returnHtml?(config.savedProjectKey||''):(config.projectKey||settings.projectKey||''));
  // Reuse only this teacher's ID for this exact project; copied/legacy IDs are replaced.
  if(!assignmentId||/^qc-project-/i.test(assignmentId)||assignmentOwnerId!==String(teacherSession.teacherId||'')||savedProjectKey!==stableProjectKey)assignmentId=createUniqueAssignmentId();
  const registerExam=examId=>appsScriptJsonp(teacherApiParams({action:'registerExam',examId:examId,projectKey:stableProjectKey,examTitle:title||'Bài tập',classCode:assignedClassCode,questionCount:items.length,maxScore:max,teacherName:teacherDisplayName||teacherSession.name||'',teacherEmail:teacherSession.email||'',accessMode:config.accessMode||'PUBLIC',lockMode:config.lockMode||'UNLOCKED',lockAt:config.lockMode==='LOCKED'?(config.lockAt||''):'',lockAtMs:config.lockMode==='LOCKED'&&config.lockAt?Date.parse(config.lockAt):0,lockedUntil:'',clearLock:true}));
  let registered=null;
  const isLocalDev=location.hostname==='127.0.0.1'||location.hostname==='localhost';
  const withTimeoutReg=(p,ms=3500)=>Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(new Error('TIMEOUT_REG')),ms))]);
  for(let attempt=0;attempt<3;attempt++){
    try{
      registered=await withTimeoutReg(registerExam(assignmentId),3500);
    }catch(regErr){
      if(isLocalDev||config.skipIosLinks||regErr?.message==='TIMEOUT_REG'){
        registered={ok:true,examId:assignmentId};
        break;
      }
      throw regErr;
    }
    if(registered&&registered.ok)break;
    const message=String(registered&&registered.error||'');
    if(!isDuplicateExamIdError(message))break;
    assignmentId=createUniqueAssignmentId();
  }
  if(!registered||!registered.ok){
    const message=String(registered&&registered.error||'Không đăng ký được đề lên Supabase.');
    if(isDuplicateExamIdError(message))assignmentId=createUniqueAssignmentId();
    throw new Error('Chưa xuất file vì máy chủ chưa xác nhận trạng thái đề: '+message);
  }
  // The bridge may resolve a stale local ID to the already-registered server ID
  // for this project_key. Use that ID inside the generated HTML and saved project.
  if(registered.examId)assignmentId=String(registered.examId);
  if(!config.returnHtml || String(stableProjectKey) === String(activeProjectId)){
    settings.assignmentId=assignmentId;
    settings.assignmentOwnerId=String(teacherSession.teacherId||'');
    settings.projectKey=stableProjectKey;
    settings.accessMode=config.accessMode||'PUBLIC';
    settings.lockMode=config.lockMode||'UNLOCKED';
    settings.lockAt=settings.lockMode==='LOCKED'?(config.lockAt||''):'';
    delete settings.lockedUntil;
    settings.classCode=assignedClassCode;
    await save();
    if(el.updateExamAccessBtn){el.updateExamAccessBtn.hidden=false;el.updateExamAccessBtn.disabled=false;}
  }
  window.__qcExportRegistrationWarning='';
  const normalizedItems=items.map(normalize);
  const shuffleList=list=>{for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}return list;};
  if(shuffleEnabled){
    normalizedItems.forEach(q=>{
      if(q.type==='multiple'){
        const paired=q.options.map((text,i)=>({text,media:q.optionMedia[i],explanation:q.explanations[i],correct:i===q.answer}));
        shuffleList(paired);q.options=paired.map(x=>x.text);q.optionMedia=paired.map(x=>x.media);q.explanations=paired.map(x=>x.explanation);q.answer=paired.findIndex(x=>x.correct);
      }else if(q.type==='truefalse'){
        const filled=shuffleList(q.statements.filter(x=>x.text));q.statements=[...filled,...Array.from({length:4-filled.length},()=>({text:'',correct:false}))];
      }
    });
    const sectionOrder=['multiple','truefalse','short','essay'];
    const grouped=sectionOrder.flatMap(tp=>shuffleList(normalizedItems.filter(q=>q.type===tp)));
    const others=shuffleList(normalizedItems.filter(q=>!sectionOrder.includes(q.type)));
    normalizedItems.splice(0,normalizedItems.length,...grouped,...others);
  }
  if(config.payloadOnly){
    const fastFl=(allowRetake?1:0)|(retakeTargetEnabled?2:0)|(hasAnyPerQ?4:0)|(trackSpeedOn?8:0)|(afkWarnOn?16:0)|(shuffleEnabled?32:0)|(antiCheatEnabled?64:0)|(antiCopyEnabled?128:0)|(antiScreenshotEnabled?256:0)|(antiScreenshotWm?512:0)|(requireStudentEmail?1024:0)|(antiScreenshotSpot?2048:0)|(strictBan4On?4096:0);
    const imgCountEst=normalizedItems.reduce((n,q)=>n+(q.media?.url?1:0)+(Array.isArray(q.mediaItems)?q.mediaItems.length:0),0);
    const targetW=imgCountEst>5?360:480;
    const targetQ=imgCountEst>5?0.45:0.58;
    const slimItems=await Promise.all(normalizedItems.map(async(q)=>{
      const copy={...q};
      const shrink=async(m)=>{if(m&&typeof m.url==='string'&&m.url.startsWith('data:image/')&&m.url.length>14000){return {...m,url:await downscaleDataImage(m.url,targetW,targetQ)};}return m;};
      if(copy.media)copy.media=await shrink(copy.media);
      if(Array.isArray(copy.mediaItems))copy.mediaItems=await Promise.all(copy.mediaItems.map(shrink));
      if(Array.isArray(copy.optionMedia))copy.optionMedia=await Promise.all(copy.optionMedia.map(shrink));
      if(Array.isArray(copy.statements))copy.statements=await Promise.all(copy.statements.map(async(st)=>st&&Array.isArray(st.media)?{...st,media:await Promise.all(st.media.map(shrink))}:st));
      return copy;
    }));
    const activeVc=(config&&config.variantConfig)||(typeof settings!=='undefined'&&settings&&settings.variantConfig)||null;
    const iosPayload={id:String(registered?.examId||assignmentId||''),tid:String(teacherSession.teacherId||''),pk:stableProjectKey,n:String(title||'Bài tập'),c:effectiveClassCode,tn:teacherDisplayName,pw:examPasswordHash,d:duration,m:max,r:answerReveal,fl:fastFl,rts:retakeTargetScore,pqt:hasAnyPerQ?perQConfig:null,afk:afkWarnSec,p:points,tf:config.tfBreakdown||{1:0.1,2:0.25,3:0.5,4:1},vc:activeVc,er:hasActiveRoster?encryptedRoster:null,rc:pickedClasses.length>1?pickedClasses:[],rd:hasActiveRoster&&rosterHasDob,q:slimItems};
    return {html:'',iosLinks:[],payload:iosPayload,assignmentId:assignmentId,projectKey:stableProjectKey,assignmentOwnerId:String(teacherSession.teacherId||'')};
  }
  const data=safeJson(normalizedItems);
  const itemHtml=normalizedItems.map((q,i)=>{
    const mark=levelMark(q),prefix=(i+1)+(mark?' ['+escapeHtml(mark)+']':'')+'.',
          image=exportMediaListHtml(q.mediaItems?.length?q.mediaItems:[q.media]),
          expJson=escapeHtml(JSON.stringify(q.explanations||[]));
    if(q.type==='multiple'){
      const answerText=escapeHtml(choiceText(q,q.answer));
      const opts=q.options.map((o,n)=>{
        const om=validMedia(q.optionMedia?.[n]).url?'<img class="option-media" src="'+validMedia(q.optionMedia[n]).url+'">':'';
        return '<label class="choice"><input type="radio" name="q'+i+'" value="'+n+'"><b class="qc-opt-letter">'+LETTERS[n]+'.</b><span class="qc-opt-body"><span>'+renderRichText(cleanOptionLabel(o,n))+'</span>'+om+'</span></label>';
      }).join('');
      const encAns=btoa(unescape(encodeURIComponent(JSON.stringify({a:q.answer,t:q.options[q.answer]||'',e:q.explanations||[]}))));
      return '<div class="question-card" data-card data-index="'+i+'" data-type="multiple" data-level="'+escapeHtml(q.level||'')+'" data-points="'+points.multiple+'" data-enc="'+encAns+'" data-exp-media="'+escapeHtml(JSON.stringify(q.explanationMedia||[]))+'"><div class="qc-q-legend"><span class="question-heading">'+prefix+' '+renderRichText(cleanQuestionPrompt(q.prompt)||'Quan sát hình ảnh và trả lời câu hỏi')+'</span><button type="button" class="star-button" data-star="'+i+'" aria-pressed="false">☆</button></div>'+image+'<div class="choices">'+opts+'</div><div class="feedback" hidden></div></div>';
    }
    if(q.type==='truefalse'){
      const ansArr=q.statements.map(s=>s.correct);
      const encTf=btoa(unescape(encodeURIComponent(JSON.stringify({a:ansArr,e:[q.explanation||'']}))));
      const rows=q.statements.map((s,j)=>{
        if(!s.text)return '';
        return '<div class="tf-st" data-st-index="'+j+'"><span class="tf-stt">'+TF_LETTERS[j]+'</span><span class="tf-st-text">'+renderRichText(s.text)+exportMediaListHtml(s.media)+'</span><span class="tf-toggle"><label><input type="radio" name="q'+i+'_s'+j+'" value="true"> Đúng</label><label><input type="radio" name="q'+i+'_s'+j+'" value="false"> Sai</label></span><small class="tf-st-note"></small></div>';
      }).join('');
      return '<div class="question-card" data-card data-index="'+i+'" data-type="truefalse" data-level="'+escapeHtml(q.level||'')+'" data-points="'+points.truefalse+'" data-enc="'+encTf+'" data-exp-media="'+escapeHtml(JSON.stringify(q.explanationMedia||[]))+'"><div class="qc-q-legend"><span class="question-heading">'+prefix+' '+renderRichText(cleanQuestionPrompt(q.prompt)||'Quan sát hình ảnh và trả lời câu hỏi')+'</span><button type="button" class="star-button" data-star="'+i+'" aria-pressed="false">☆</button></div>'+image+'<div class="tf-statements">'+rows+'</div>'+(answerReveal==='per-question'?'<button type="button" class="confirm-answer tf-confirm-answer" data-confirm="'+i+'">Xác nhận câu trả lời</button>':'')+'<div class="feedback" hidden></div></div>';
    }
    const isShort=q.type==='short';
    const encTxt=btoa(unescape(encodeURIComponent(JSON.stringify({a:q.answer||'',e:[q.explanation||'']}))));
    return '<div class="question-card" data-card data-index="'+i+'" data-type="'+q.type+'" data-level="'+escapeHtml(q.level||'')+'" data-points="'+points[q.type]+'" data-enc="'+encTxt+'" data-exp-media="'+escapeHtml(JSON.stringify(q.explanationMedia||[]))+'"><div class="qc-q-legend"><span class="question-heading">'+prefix+' '+renderRichText(cleanQuestionPrompt(q.prompt)||'Quan sát hình ảnh và trả lời câu hỏi')+'</span><button type="button" class="star-button" data-star="'+i+'" aria-pressed="false">☆</button></div>'+image+'<label class="response-label">'+(isShort?'Câu trả lời của bạn':'Bài tự luận của bạn')+(isShort?'<input class="short" type="text" name="q'+i+'">':'<textarea name="q'+i+'" rows="5"></textarea>')+'</label>'+(answerReveal==='per-question'?'<button type="button" class="confirm-answer" data-confirm="'+i+'">Xác nhận</button>':'')+'<div class="feedback" hidden></div></div>';
  }).join('');

  let css=':root{font-family:Inter,"Be Vietnam Pro","Segoe UI",Roboto,Arial,sans-serif;color:#18302e}*{box-sizing:border-box}[hidden]{display:none!important}.identity-gate[hidden]{display:none!important}body{margin:0;background:linear-gradient(135deg,#f4fbf8,#fff9ef);min-height:100vh}main{width:min(1180px,100%);margin:auto;padding:22px 16px 56px}.head,.sheet,.navigator{background:#fff;border:1px solid #dcebe4;border-radius:22px;box-shadow:0 16px 40px rgba(24,48,46,.09)}.head{padding:26px;margin-bottom:16px}.head h1{margin:0 0 8px;font:800 clamp(26px,4.5vw,40px)/1.22 Inter,"Be Vietnam Pro","Segoe UI",Roboto,Arial,sans-serif;letter-spacing:-.025em}.head p{margin:0;color:#687b75}.toolbar{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px;align-items:center}.toolbar label{font-size:13px;font-weight:750;color:#48615a}.toolbar select,.toolbar button,.submit-button,.sound-button{min-height:44px;border:1px solid #cfe2da;border-radius:11px;background:#fff;padding:0 13px;font:inherit;cursor:pointer}.toolbar select{margin-left:6px}.submit-button{background:#1d7a67!important;color:#fff!important;border-color:#1d7a67;font-weight:800}.timer{padding:8px 11px;border-radius:99px;background:#eef8f4;color:#1d7a67;font-weight:800}.streak-pill{padding:8px 11px;border-radius:99px;background:#edf4ff;color:#245b9b;font-weight:800}.dark .streak-pill{background:#1a2b45;color:#93c5fd}.layout{display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:16px;align-items:start}.sheet{padding:24px}.question-card{border:0;border-bottom:1px solid #e2ece7;padding:0 0 22px;margin:0 0 22px}.question-card:last-child{border-bottom:0;margin-bottom:0}.question-card legend,.question-card .qc-q-legend{width:100%;display:flex;justify-content:space-between;gap:12px;align-items:flex-start;margin-bottom:14px;font-family:Inter,"Be Vietnam Pro","Segoe UI",Arial,sans-serif;font-size:clamp(18px,2.4vw,22px);font-weight:750;line-height:1.4;letter-spacing:normal;overflow-wrap:anywhere}.question-card .qc-q-legend .question-heading{flex:1;min-width:0}.question-heading{flex:1;font-family:inherit}.star-button{flex:none;width:40px;height:40px;border:1px solid #d5e4de;border-radius:50%;background:#fff;color:#a18a39;font-size:22px;line-height:1;cursor:pointer}.star-button:hover,.star-button.is-starred{background:#fff5c7;border-color:#d8b83d}.media{display:block;max-width:100%;max-height:260px;border-radius:14px;margin:8px 0 14px}.choices{display:grid;gap:9px}.choice{display:flex;gap:10px;align-items:flex-start;padding:12px;border:1px solid #dfeae5;border-radius:12px;background:#fbfdfc;cursor:pointer;transition:.2s}.choice:hover{border-color:#1d7a67;background:#eef8f4}.choice.correct{border-color:#238052;background:#e9f8ef}.choice.incorrect{border-color:#bd5252;background:#fff0ef}.choice input{margin-top:4px;accent-color:#1d7a67}.option-media{display:block;max-width:180px;max-height:110px;margin-top:8px;border-radius:8px}.tf-statements{display:grid;gap:10px}.tf-st{display:grid;grid-template-columns:28px minmax(0,1fr) auto;gap:10px;align-items:center;padding:11px 13px;border:1px solid #dfeae5;border-radius:13px;background:#fbfdfc}.tf-stt{width:26px;height:26px;display:grid;place-items:center;border-radius:8px;background:#edf6f2;color:#1d7a67;font-size:11.5px;font-weight:800}.tf-st-text{font-size:13.5px;line-height:1.45}.tf-st-note{grid-column:2;display:block;margin-top:4px;font-size:11px;color:#687b75}.tf-st-note.right{color:#227a52;font-weight:700}.tf-st-note.wrong{color:#b85454;font-weight:700}.tf-st.correct-st{border-color:#238052;background:#e9f8ef}.tf-st.wrong-st{border-color:#bd5252;background:#fff0ef}.tf-toggle{display:inline-flex;gap:6px;flex:none}.tf-toggle label{display:inline-flex;align-items:center;gap:5px;padding:7px 11px;border:1px solid #cfe2da;border-radius:9px;background:#fff;font-size:12px;font-weight:700;cursor:pointer;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation}.tf-toggle input{margin:0;accent-color:#1d7a67;-webkit-user-select:none;user-select:none}.response-label{display:grid;gap:8px;font-weight:750}.response-label input,.response-label textarea{width:100%;border:1px solid #cfe2da;border-radius:11px;padding:12px;font:inherit;resize:vertical}.feedback{margin-top:13px;padding:13px 15px;border-radius:12px;background:#eef8f4;color:#1d6959;line-height:1.5}.feedback.wrong{background:#fff0ef;color:#954545}.feedback strong{display:block;margin-bottom:3px}.navigator{padding:16px;position:sticky;top:16px}.navigator h2{font-size:16px;margin:0 0 12px}.nav-list{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.nav-button{min-height:42px;border:1px solid #d7e6df;border-radius:10px;background:#f9fcfa;color:#17252b!important;font-weight:850;cursor:pointer;position:relative;transition:background .18s,border-color .18s,transform .18s}.nav-button:hover{border-color:#1d7a67}.nav-button.is-answered{background:#d9f7e4;border-color:#55ad78;color:#145c35!important}.nav-button.is-flagged:not(.is-review-correct):not(.is-review-wrong):not(.is-review-pending){background:#fff0a8;border-color:#e0b52b;color:#624700!important}.nav-button.is-flagged:after{content:"★";position:absolute;right:4px;top:1px;color:#946b00;font-size:11px}.nav-help{display:block;margin:11px 0 0;color:#6b7d77;font-size:12px}.single-nav{display:flex;justify-content:space-between;gap:10px;margin-top:18px}.all-submit{display:none;width:100%;margin-top:20px}.confirm-answer{margin-top:12px;min-height:40px;padding:0 15px;border:1px solid #1d7a67;border-radius:10px;background:#1d7a67;color:#fff;font-weight:800;cursor:pointer}.confirm-answer:disabled{opacity:.65;cursor:default}.all-mode .single-nav{display:none}.all-mode .all-submit{display:block}.single-nav button{flex:1;min-height:44px;border:1px solid #cfe2da;border-radius:11px;background:#fff;cursor:pointer}.single-nav button:last-child{background:#1d7a67;color:#fff;border-color:#1d7a67}.result{margin-top:18px;padding:16px;border-radius:12px;background:#eef8f4;font-size:17px}.muted{color:#687b75;font-size:13px}.identity-gate{position:fixed;inset:0;z-index:20;display:grid;place-items:center;padding:18px;background:rgba(10,18,25,.62);backdrop-filter:blur(8px)}.identity-card{width:min(440px,100%);padding:26px;border-radius:22px;background:#fff;border:1px solid #dcebe4;box-shadow:0 22px 70px rgba(7,28,20,.3)}.identity-card h2{margin:0 0 8px}.identity-card p{color:#687b75}.identity-card label{display:grid;gap:6px;margin:14px 0;font-weight:750}.identity-card input{width:100%;padding:12px;border:1px solid #cfe2da;border-radius:11px;font:inherit}.resume-hint{padding:10px 12px;border-radius:10px;background:#eaf8ef;color:#227a52;font-size:12.5px;line-height:1.5}.student-badge{margin-left:auto;color:#48615a;font-weight:750}.dark{color:#fff;background:linear-gradient(135deg,#03050a,#111827 46%,#1f2937)}.dark .head,.dark .sheet,.dark .navigator,.dark .identity-card{background:#151a27;border-color:#30384c;color:#fff}.dark .head p,.dark .muted,.dark .identity-card p,.dark .student-badge,.dark .tf-st-text,.dark .tf-st-note{color:#c5cad6}.dark .choice,.dark .star-button,.dark .toolbar select,.dark .toolbar button,.dark .single-nav button,.dark .sound-button,.dark .tf-st,.dark .tf-toggle label{background:#111827;color:#fff;border-color:#44516b}.dark .choice:hover{border-color:#7dd3fc;background:#1a2638}.dark .choice.correct,.dark .tf-st.correct-st{background:#153425;border-color:#6ee7a2}.dark .choice.incorrect,.dark .tf-st.wrong-st,.dark .feedback.wrong{background:#351d26;border-color:#ff8d8d}.dark .feedback{background:#153425;color:#d9ffe8}.dark .identity-card input{background:#0b0d14;color:#fff;border-color:#44516b}.dark .resume-hint{background:#153425;color:#a6f4c5}@media(max-width:760px){.layout{grid-template-columns:1fr}.navigator{position:static;order:-1}.nav-list{grid-template-columns:repeat(6,1fr)}.sheet{padding:18px}.tf-st{grid-template-columns:26px minmax(0,1fr)}.tf-toggle{grid-column:1/-1}}';

  css += `

.rich-text{line-height:1.65;overflow-wrap:anywhere}.rich-chem,.rich-math{font-family:"Cambria Math","STIX Two Math",Georgia,serif;white-space:nowrap}.rich-chem sub,.rich-math sub{font-size:.72em;line-height:0;vertical-align:sub}.rich-chem sup,.rich-math sup{font-size:.72em;line-height:0;vertical-align:super}.rich-frac{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;vertical-align:middle;line-height:1.05;margin:0 .14em;font-family:"Cambria Math","STIX Two Math",Georgia,serif;font-size:.96em;white-space:nowrap}.rich-frac-num{display:block;border-bottom:1.35px solid currentColor;padding:0 .18em .08em}.rich-frac-den{display:block;padding:.07em .18em 0}.rich-sqrt{display:inline-flex;align-items:center;vertical-align:-.14em;white-space:nowrap;margin:0 2px;line-height:1}
.rich-sqrt-root{font-size:.68em;line-height:1;align-self:flex-start;margin-top:-.15em;margin-right:-.12em}
.rich-sqrt-svg{width:.62em;height:1.18em;flex:none;display:block;overflow:visible}
.rich-sqrt-body{display:inline-block;border-top:1.5px solid currentColor;padding:.04em .16em 0 .06em;line-height:1.12}

.rich-sys{display:inline-flex;align-items:center;vertical-align:middle;margin:2px .2em;font-family:"Cambria Math","STIX Two Math",Georgia,serif}
.rich-sys-brace{font-size:2.35em;line-height:.9;font-weight:300;margin-right:.12em;transform:scaleY(1.1)}
.rich-sys-rows{display:inline-flex;flex-direction:column;gap:3px;text-align:left;line-height:1.25}

.student-score-wrap{position:relative;display:grid;width:min(218px,66vw);aspect-ratio:1;place-items:center;margin:8px auto 0;overflow:visible;isolation:isolate}
.student-score-ring{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg);overflow:visible}
.student-score-track,.student-score-arc{fill:none;stroke-width:15}
.student-score-track{stroke:#344155}
.student-score-arc{stroke:url(#studentScoreGradient);stroke-linecap:round;stroke-dasharray:603.19;stroke-dashoffset:603.19;filter:drop-shadow(0 2px 6px rgba(34,197,94,.22))}
.student-score{position:relative;z-index:1;margin:0;color:#ef4444;font:700 clamp(38px,8vw,64px)/1 Georgia,serif;letter-spacing:-.055em;font-variant-numeric:tabular-nums}
.student-score-wrap .score-fireworks{left:50%;top:50%}
.student-column-fill{background:linear-gradient(0deg,#ef4444 0%,#facc15 52%,#22c55e 100%)!important}
.student-result-screen{position:relative;overflow:hidden;max-width:1000px;margin:26px auto 0;padding:clamp(20px,4vw,38px);border:1px solid #dcebe4;border-radius:24px;background:#fff;box-shadow:0 18px 48px rgba(24,48,46,.10);text-align:center}
.student-score-wrap{position:relative;display:inline-block;min-width:180px}
.student-score-wrap .score-fireworks{left:50%;top:50%}
.student-column-fill{height:0;transition:height 1.15s cubic-bezier(.16,1,.3,1)}
@media(prefers-reduced-motion:reduce){.student-column-fill{transition:none!important}}
.result-kicker{margin:0 0 10px;color:#1d7a67;font-size:12px;font-weight:900;letter-spacing:.16em;text-transform:uppercase}
.student-score{margin:0;color:#18302e;font:700 clamp(56px,11vw,100px)/1 Georgia,serif;letter-spacing:-.055em}
.student-score-caption{margin:9px 0 0;color:#687b75;font-size:15px;font-weight:750}
.student-result-message{max-width:620px;margin:15px auto 0;color:#687b75;line-height:1.6}
.student-result-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin:26px 0}
.student-result-stat{padding:16px 10px;border:1px solid #e1ece7;border-radius:15px;background:#f5faf7}
.student-result-stat strong{display:block;color:#1d7a67;font:700 25px Georgia,serif}
.student-result-stat span{display:block;margin-top:5px;color:#687b75;font-size:11px;font-weight:750}
.student-result-charts{display:grid;grid-template-columns:1fr 1fr;gap:15px;text-align:left}
.student-chart-card{min-width:0;padding:20px;border:1px solid #e1ece7;border-radius:17px;background:#fbfdfc}
.student-chart-card h3,.student-leaderboard-card h3,.identity-card h2{margin:0 0 18px;color:#18302e;font:700 19px Inter,"Be Vietnam Pro",system-ui,sans-serif!important;letter-spacing:-.015em}
.student-pie-layout{display:grid;grid-template-columns:minmax(130px,180px) minmax(0,1fr);gap:16px;align-items:center}
.student-pie{width:min(100%,180px);aspect-ratio:1;border-radius:50%;position:relative;margin:auto;box-shadow:inset 0 0 0 1px rgba(24,48,46,.06)}
.student-pie:after{content:"";position:absolute;inset:25%;border-radius:50%;background:#fbfdfc;box-shadow:0 0 0 1px #e1ece7}
.student-pie-center{position:absolute;z-index:1;inset:0;display:grid;place-items:center;text-align:center;color:#18302e;font-weight:900;font-size:20px}
.student-pie-center small{display:block;color:#687b75;font-size:10px;font-weight:700}
.student-pie-legend{display:grid;gap:10px}
.student-legend-row{display:grid;grid-template-columns:10px minmax(0,1fr) auto;gap:8px;align-items:center;color:#53665f;font-size:12px}
.student-legend-swatch{width:10px;height:10px;border-radius:3px}
.student-legend-row strong{color:#18302e;font-size:12px}
.student-column-chart{min-height:225px;display:flex;align-items:stretch;justify-content:space-around;gap:9px;padding:12px 4px 0;border-bottom:1px solid #dce7e1;background:repeating-linear-gradient(to top,transparent 0,transparent 48px,#e9f0ec 49px,#e9f0ec 50px)}
.student-column{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:7px;text-align:center}
.student-column-value{min-height:16px;color:#53665f;font-size:10px;font-weight:800;white-space:nowrap}
.student-column-track{height:150px;width:min(100%,48px);display:flex;align-items:flex-end;overflow:hidden;border-radius:9px 9px 3px 3px;background:#edf3ef}
.student-column-fill{display:block;width:100%;min-height:3px;border-radius:8px 8px 0 0;background:#1d7a67;transition:height 1.15s cubic-bezier(.16,1,.3,1)}
.student-column-label{min-height:30px;max-width:100%;color:#53665f;font-size:10px;font-weight:750;overflow-wrap:anywhere}
.student-column-note{color:#82918b;font-size:9.5px;white-space:nowrap}
.student-result-footnote{margin:20px 0 0;padding:13px 15px;border-radius:12px;background:#f2f7f4;color:#53665f;font-size:12.5px;line-height:1.6;text-align:left}
body.dark .student-result-screen{background:#151a27;border-color:#2c3549}
body.dark .student-score,body.dark .student-pie-center,body.dark .student-legend-row strong,body.dark .student-chart-card h3{color:#f2f5fa}
body.dark .student-score-caption,body.dark .student-result-message,body.dark .student-legend-row,body.dark .student-column-label,body.dark .student-column-value{color:#a9b2c4}
body.dark .student-result-stat,body.dark .student-chart-card,body.dark .student-result-footnote{background:#111827;border-color:#2c3549;color:#cbd5e1}
body.dark .student-result-stat strong{color:#7dd3fc}
body.dark .student-pie:after{background:#111827;border-color:#2c3549}
body.dark .student-column-chart{border-color:#384358;background:repeating-linear-gradient(to top,transparent 0,transparent 48px,#293449 49px,#293449 50px)}
body.dark .student-column-track{background:#293449}
body:not(.dark) .student-score-track{stroke:#344155}

.student-score-wrap{position:relative;display:grid;width:min(218px,66vw);aspect-ratio:1;place-items:center;margin:8px auto 0;overflow:visible;isolation:isolate}
.score-fireworks{position:absolute;left:50%;top:50%;width:0;height:0;z-index:8;pointer-events:none;overflow:visible}
.score-fireworks span{position:absolute;left:0;top:0;display:block;width:var(--spark-w,8px);height:var(--spark-h,13px);border-radius:2px;background:var(--spark-color);opacity:0;animation:score-firework 1.8s cubic-bezier(.12,.72,.24,1) var(--spark-delay,0s) both}
@keyframes score-firework{0%{opacity:0;transform:translate(-50%,-50%) rotate(0deg) scale(.5)}12%{opacity:1}100%{opacity:0;transform:translate(calc(-50% + var(--spark-x)),calc(-50% + var(--spark-y))) rotate(var(--spark-r,360deg)) scale(.8)}}

.student-score-ring{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg);overflow:visible}
.student-score-track,.student-score-arc{fill:none;stroke-width:15}
.student-score-track{stroke:#344155}
.student-score-arc{stroke:url(#studentScoreGradient);stroke-linecap:round;stroke-dasharray:603.19;stroke-dashoffset:603.19;filter:drop-shadow(0 2px 6px rgba(34,197,94,.22))}
.student-score{position:relative;z-index:1;margin:0;color:#ef4444;font:700 clamp(38px,8vw,64px)/1 Georgia,serif;letter-spacing:-.055em;font-variant-numeric:tabular-nums}
.student-score-wrap .score-fireworks{left:50%;top:50%}
.student-column-fill{background:linear-gradient(0deg,#ef4444 0%,#facc15 52%,#22c55e 100%)!important}

.nav-button.is-review-correct{background:#dcfce7;border-color:#16a34a;color:#166534}
.nav-button.is-review-wrong{background:#fee2e2;border-color:#dc2626;color:#991b1b}
.nav-button.is-review-pending{background:#fef3c7;border-color:#d97706;color:#92400e}
.review-legend{display:grid;gap:7px;margin-top:12px;padding:11px 12px;border:1px solid #dce7e1;border-radius:11px;background:#f8faf9;color:#53665f;font-size:11.5px}
.review-legend-row{display:flex;align-items:center;gap:7px}
.review-legend-swatch{width:11px;height:11px;flex:none;border-radius:3px}
.back-results-button{display:inline-flex;align-items:center;justify-content:center;gap:7px;margin:0 0 18px;min-height:42px;padding:0 17px;border:1px solid #38bdf8;border-radius:11px;background:linear-gradient(135deg,#0ea5e9 0%,#2563eb 100%);color:#fff;font:850 12.5px Inter,system-ui,sans-serif;cursor:pointer;box-shadow:0 7px 19px rgba(14,165,233,.28);transition:transform .18s ease,box-shadow .18s ease,filter .18s ease,border-color .18s ease}.back-results-button:hover{transform:translateY(-2px);filter:brightness(1.09);border-color:#7dd3fc;box-shadow:0 11px 27px rgba(14,165,233,.42),0 3px 9px rgba(37,99,235,.24)}.back-results-button:active{transform:translateY(0);box-shadow:0 4px 12px rgba(14,165,233,.25)}.back-results-button:focus-visible{outline:3px solid #fbbf24;outline-offset:3px}
.student-result-actions{display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin:22px 0 0}
.student-result-actions button{min-height:44px;padding:0 17px;border:1px solid #cfe2da;border-radius:11px;background:#fff;color:#315b4d;font:800 13px Inter,system-ui,sans-serif;cursor:pointer}
.student-result-actions .primary{background:#1d7a67;color:#fff;border-color:#1d7a67}
body.dark .review-legend{background:#111827;border-color:#2c3549;color:#cbd5e1}
body.dark .back-results-button{background:linear-gradient(135deg,#0284c7 0%,#1d4ed8 100%);border-color:#38bdf8;color:#fff;box-shadow:0 8px 22px rgba(14,165,233,.32)}body.dark .student-result-actions button{background:#111827;border-color:#384358;color:#dbeafe}
body.dark .student-result-actions .primary{background:#0f766e;border-color:#0f766e;color:#fff}

.choice{transition:transform .22s ease,box-shadow .22s ease,border-color .22s ease,background .22s ease}
.choice:hover{transform:translateY(-2px) scale(1.006);box-shadow:0 10px 24px rgba(29,122,103,.14)}
.choice:active{transform:scale(.995)}
.tf-toggle label{transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease}
.tf-toggle label:hover{transform:translateY(-2px);box-shadow:0 7px 16px rgba(29,122,103,.13)}
.nav-button{transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease}
.nav-button:hover{transform:translateY(-2px);box-shadow:0 7px 16px rgba(29,122,103,.13)}
.student-chart-card{transition:transform .28s cubic-bezier(.2,.8,.2,1),box-shadow .28s ease,border-color .28s ease}
.student-chart-card:hover{transform:translateY(-5px) scale(1.012);box-shadow:0 18px 38px rgba(0,0,0,.18);border-color:#7dd3fc}
.student-pie{cursor:pointer;transform-origin:50% 50%;animation:qcPieRotate 34s linear infinite;animation-play-state:paused;transition:filter .25s ease}
.student-pie:hover{animation-play-state:running;filter:drop-shadow(0 10px 16px rgba(29,122,103,.22))}
.student-pie-center{animation:qcPieRotateReverse 34s linear infinite;animation-play-state:paused}
.student-pie:hover .student-pie-center{animation-play-state:running}
@keyframes qcPieRotate{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
@keyframes qcPieRotateReverse{from{transform:rotate(0deg)}to{transform:rotate(-360deg)}}
.qc-loading-status{display:inline-flex;align-items:center;gap:9px;color:#1d7a67;font-weight:750}
.qc-spinner{display:inline-block;flex:0 0 17px;width:17px;height:17px;border:2.5px solid rgba(29,122,103,.22);border-top-color:#1d7a67;border-radius:50%;animation:qcStudentSpinner .8s linear infinite}
@keyframes qcStudentSpinner{to{transform:rotate(360deg)}}
.student-column{cursor:pointer;transition:transform .24s ease}
.student-column:hover{transform:translateY(-5px) scale(1.055)}
.student-column-track{transition:box-shadow .25s ease,filter .25s ease}
.student-column:hover .student-column-track{box-shadow:0 10px 20px rgba(34,197,94,.18);filter:saturate(1.15)}
.student-legend-row{border-radius:8px;padding:4px 6px;margin:-4px -6px;transition:transform .2s ease,background .2s ease}
.student-legend-row:hover{transform:translateX(4px);background:rgba(125,211,252,.09)}
.student-result-stat{transition:transform .22s ease,box-shadow .22s ease}
.student-result-stat:hover{transform:translateY(-3px);box-shadow:0 10px 22px rgba(0,0,0,.13)}
@media(prefers-reduced-motion:reduce){.choice,.tf-toggle label,.nav-button,.student-chart-card,.student-pie,.student-column,.student-column-track,.student-legend-row,.student-result-stat{transition:none!important}.student-pie,.student-pie-center,.qc-spinner{animation:none!important}}

.anti-cheat-overlay{position:fixed;inset:0;z-index:99999;display:grid;place-items:center;padding:20px;background:rgba(3,7,18,.88);backdrop-filter:blur(10px)}
.anti-cheat-overlay[hidden]{display:none!important}
.anti-cheat-card{width:min(100%,440px);padding:26px;border:1px solid rgba(255,255,255,.16);border-radius:22px;background:#111827;color:#f9fafb;box-shadow:0 25px 80px rgba(0,0,0,.45);text-align:center}
.anti-cheat-card h2{margin:0 0 10px;font:700 24px Georgia,serif}
.anti-cheat-card p{color:#cbd5e1;line-height:1.6}
.anti-cheat-countdown{display:block;margin:18px 0;font-size:38px;font-weight:900;font-variant-numeric:tabular-nums;color:#fbbf24}
.anti-cheat-card form{display:grid;gap:10px;text-align:left}
.anti-cheat-card form label{display:grid;gap:6px;font-size:13px}
.anti-cheat-card form input{width:100%;height:44px;padding:0 12px;border:1px solid #475569;border-radius:10px;background:#1f2937;color:#f9fafb}
.anti-cheat-card form button{height:46px;border:0;border-radius:11px;background:#16a085;color:#fff;font-weight:800;cursor:pointer}
.anti-cheat-error{color:#fca5a5!important;font-size:13px}
body.result-mode .toolbar{display:none}
@media(max-width:700px){.student-result-charts{grid-template-columns:1fr}.student-result-stats{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:420px){.student-pie-layout{grid-template-columns:1fr}.student-pie{width:160px}.student-pie-legend{grid-template-columns:1fr 1fr}.student-chart-card{padding:15px}}


/* Student result leaderboard — compact podium inspired by the teacher ranking */
.student-result-screen{max-width:960px;padding:clamp(16px,3vw,30px);border-radius:20px}
.student-leaderboard-card{width:100%;min-width:0;margin:14px 0 0;padding:15px;border:1px solid #303b52;border-radius:16px;background:linear-gradient(150deg,#101522,#0b0e16);color:#f2f5fa;text-align:left;box-shadow:0 10px 28px rgba(0,0,0,.20)}
.student-leaderboard-card h3{margin:0 0 7px;color:#f2f5fa;font:600 18px Georgia,serif;letter-spacing:-.01em}
.student-leaderboard-status{margin:0 0 10px;color:#a9b2c4;font-size:11px;line-height:1.5}
.student-leaderboard-list{display:grid;gap:8px;min-width:0}
.student-leaderboard-podium{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;align-items:end;margin:12px 0 14px}
.student-podium-card{display:grid;justify-items:center;align-content:start;gap:6px;min-width:0;min-height:150px;padding:11px 7px;border:1px solid #3a465e;border-radius:15px;background:#0b0e16;color:#f2f5fa;text-align:center;box-shadow:0 8px 20px rgba(0,0,0,.16)}
.student-podium-card.rank-1{min-height:190px;padding-top:14px;border-color:#c49b31;background:linear-gradient(180deg,#3a321d 0%,#111521 75%);transform:translateY(-8px)}
.student-podium-card.rank-2{min-height:168px;border-color:#8d9bb2}
.student-podium-card.rank-3{min-height:154px;border-color:#a9795c}
.student-podium-medal{display:inline-block;font-size:25px;line-height:1.1;transform-origin:50% 65%;animation:student-medal-float 2.2s ease-in-out infinite}
.student-podium-card.rank-1 .student-podium-medal{animation-delay:-.35s}
.student-podium-card.rank-3 .student-podium-medal{animation-delay:-.7s}
@keyframes student-medal-float{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-5px) rotate(2deg)}}
.student-leaderboard-avatar{display:block;width:54px;height:54px;max-width:100%;object-fit:cover;border-radius:50%;border:3px solid #3d4c68;box-shadow:0 4px 12px rgba(0,0,0,.24)}
.student-leaderboard-avatar.small{width:36px;height:36px;border-width:2px}
.student-leaderboard-name{display:block;max-width:100%;min-width:0;color:#f2f5fa;font-size:12px;font-weight:850;line-height:1.3;overflow-wrap:anywhere}
.student-leaderboard-meta{display:block;max-width:100%;min-width:0;color:#a9b2c4;font-size:10px;line-height:1.35;overflow-wrap:anywhere}
.student-leaderboard-score{display:block;color:#65c9f4;font-size:16px;font-weight:900;line-height:1.2;white-space:nowrap;font-variant-numeric:tabular-nums}
.student-podium-card small{display:block;max-width:100%;color:#a9b2c4;font-size:9.5px;line-height:1.35;overflow-wrap:anywhere}
.student-leaderboard-rest{display:grid;gap:6px;min-width:0}
.student-leaderboard-row{display:grid;grid-template-columns:28px 36px minmax(0,1fr) auto;grid-template-rows:auto auto;align-items:center;gap:3px 9px;min-width:0;padding:9px 10px;border:1px solid #303b52;border-radius:11px;background:#0b0e16;color:#f2f5fa}
.student-leaderboard-row>strong:first-child{grid-column:1;grid-row:1/3;color:#e1e7f0;font-size:14px}
.student-leaderboard-row .student-leaderboard-avatar{grid-column:2;grid-row:1/3}
.student-leaderboard-row .student-leaderboard-name{grid-column:3;grid-row:1}
.student-leaderboard-row .student-leaderboard-meta{grid-column:3;grid-row:2;white-space:normal}
.student-leaderboard-row .student-leaderboard-score{grid-column:4;grid-row:1/3;font-size:15px}
.dark .student-leaderboard-card{background:linear-gradient(150deg,#101522,#0b0e16);border-color:#303b52;color:#f2f5fa}
.dark .student-leaderboard-card h3,.dark .student-leaderboard-name{color:#f2f5fa}
.dark .student-leaderboard-status,.dark .student-leaderboard-meta,.dark .student-podium-card small{color:#a9b2c4}
.dark .student-podium-card{background:#0b0e16;border-color:#3a465e;color:#f2f5fa}
.dark .student-podium-card.rank-1{background:linear-gradient(180deg,#3a321d 0%,#111521 75%);border-color:#c49b31}
.dark .student-podium-card.rank-2{border-color:#8d9bb2}
.dark .student-podium-card.rank-3{border-color:#a9795c}
.dark .student-leaderboard-row{background:#0b0e16;border-color:#303b52;color:#f2f5fa}
.dark .student-leaderboard-score{color:#65c9f4}
@media(max-width:700px){
  .student-result-screen{padding:16px;border-radius:17px}
  .student-leaderboard-card{padding:12px}
  .student-leaderboard-podium{gap:6px}
  .student-podium-card{padding:9px 5px;gap:5px}
  .student-podium-card.rank-1{min-height:172px}
  .student-podium-card.rank-2{min-height:154px}
  .student-podium-card.rank-3{min-height:142px}
  .student-leaderboard-avatar{width:46px;height:46px}
  .student-leaderboard-row{grid-template-columns:25px 33px minmax(0,1fr) auto;gap:3px 7px;padding:8px}
}
@media(max-width:420px){
  .student-leaderboard-card{padding:10px}
  .student-leaderboard-podium{gap:4px}
  .student-podium-card{padding:8px 3px}
  .student-podium-card.rank-1{min-height:158px}
  .student-podium-card.rank-2{min-height:144px}
  .student-podium-card.rank-3{min-height:132px}
  .student-leaderboard-avatar{width:40px;height:40px;border-width:2px}
  .student-podium-medal{font-size:22px}
  .student-leaderboard-name{font-size:11px}
  .student-leaderboard-meta,.student-podium-card small{font-size:9px}
  .student-leaderboard-score{font-size:13px}
  .student-leaderboard-row{grid-template-columns:22px 30px minmax(0,1fr) auto;gap:3px 6px}
  .student-leaderboard-row .student-leaderboard-avatar{width:30px;height:30px}
  .student-leaderboard-row .student-leaderboard-score{font-size:12px}
}
@media(prefers-reduced-motion:reduce){.student-podium-medal{animation:none!important}}


/* Mobile student quiz typography: compact but comfortably readable */
@media(max-width:560px){
  .sheet{padding:14px}
  .question-card{padding-bottom:16px;margin-bottom:16px}
  .question-card legend{
    font-size:15px!important;
    line-height:1.42!important;
    margin-bottom:10px!important;
    gap:8px!important;
  }
  .star-button{width:32px;height:32px;font-size:18px}
  .choice{padding:10px;font-size:13px;line-height:1.45;gap:8px}
  .tf-st{padding:9px 10px;gap:8px}
  .tf-st-text{font-size:12.5px;line-height:1.45}
  .tf-toggle label{font-size:11px;padding:6px 9px}
  .response-label{font-size:12.5px}
  .feedback{font-size:12px;padding:10px 12px}
}
@media(max-width:380px){
  .sheet{padding:12px}
  .question-card legend{font-size:14px!important}
  .choice{font-size:12.5px}
}

  `;


  css += "\n.password-control{position:relative;display:flex;align-items:center;width:100%}.password-control>input{padding-right:50px!important}.password-eye-button{position:absolute;right:7px;top:50%;transform:translateY(-50%);display:grid;place-items:center;width:34px;height:34px;padding:0;border:0;border-radius:9px;background:transparent;color:#687b75;font-size:18px;line-height:1;cursor:pointer}.password-eye-button:hover,.password-eye-button.is-visible{background:#eaf4ef;color:#1d7a67}.student-exam-password{margin:0 0 4px}.student-exam-password .student-auth-error{margin:7px 0 0}\n";
  css+=String.raw`
.student-exam-meta{margin:5px 0 10px;color:#91a4bd;font-size:13px;font-weight:700;letter-spacing:.01em}.dark .student-exam-meta{color:#a8bfdc}body.anti-copy,body.anti-copy *{-webkit-user-select:none!important;user-select:none!important}body.anti-copy input,body.anti-copy textarea{user-select:text!important;-webkit-user-select:text!important}.privacy-shield{position:fixed;inset:0;z-index:100000;display:grid;place-items:center;background:#101827;color:#f8fafc;text-align:center;padding:28px;font:700 20px system-ui}.privacy-shield[hidden]{display:none!important}.student-auth-section{margin:0 0 16px;padding:16px;border:1px solid #dcebe4;border-radius:16px;background:#f6fbf8}.student-auth-section h3{margin:0 0 10px}.student-auth-section label{display:grid;gap:6px;margin:10px 0;font-weight:750}.student-auth-section input{width:100%;min-height:42px;padding:9px 11px;border:1px solid #cfe2da;border-radius:10px;font:inherit}.student-auth-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.student-auth-actions button,.student-auth-submit{min-height:40px;padding:0 13px;border:1px solid #cfe2da;border-radius:10px;background:#fff;color:#315b4d;font:700 12px system-ui;cursor:pointer}.student-auth-submit{background:#1d7a67!important;color:#fff!important;border-color:#1d7a67!important}.student-auth-error{margin:8px 0;color:#b42318;font-size:12px}.student-account-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 14px;padding:10px 12px;border:1px solid #cfe2da;border-radius:12px;background:#f6fbf8;color:#315b4d;font-size:12px;font-weight:750}.student-account-bar button{min-height:34px;padding:0 10px;border:1px solid #c65c5c;border-radius:9px;background:#fff;color:#b42318;font:700 12px system-ui;cursor:pointer}.dark .student-account-bar{background:#111827;border-color:#44516b;color:#dce7f3}.dark .student-account-bar button{background:#271a20;border-color:#8c4a54;color:#ffb7bf}.student-auth-open{width:100%;margin:0 0 12px;min-height:40px;padding:0 12px;border:1px solid #cfe2da;border-radius:10px;background:#f4faf7;color:#1d6959;font:700 12px system-ui;cursor:pointer}.identity-form[hidden],.student-auth-section[hidden]{display:none!important}`;
  css += "\n.student-auth-section,.dark .student-auth-section{margin:0;padding:22px;border:1px solid var(--qc-line,#30384c)!important;border-radius:18px;background:var(--qc-paper,#111827)!important;color:var(--qc-ink,#f2f5fa)!important;box-shadow:0 14px 38px rgba(0,0,0,.28)}\n.student-auth-section h3,.dark .student-auth-section h3{margin:0 0 14px;font:800 21px/1.25 Inter,system-ui,sans-serif;color:var(--qc-ink,#f2f5fa)!important}\n.student-auth-section label,.student-auth-section span,.dark .student-auth-section label,.dark .student-auth-section span{color:var(--qc-ink,#f2f5fa)!important}\n.student-auth-section input,.dark .student-auth-section input{background:var(--qc-surface,#151a27)!important;color:var(--qc-ink,#f2f5fa)!important;border:1px solid var(--qc-line,#44516b)!important;border-radius:11px;height:44px;opacity:1!important}\n.student-auth-section input::placeholder,.dark .student-auth-section input::placeholder{color:var(--qc-muted,#94a3b8)!important;opacity:1}\n.student-auth-section input:focus,.dark .student-auth-section input:focus{outline:none;border-color:var(--qc-primary,#7dd3fc)!important;box-shadow:0 0 0 3px rgba(125,211,252,.18)}\n.student-auth-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}\n.student-auth-actions button,.dark .student-auth-actions button{flex:1;min-height:40px;background:var(--qc-surface,#151a27)!important;color:var(--qc-ink,#e2e8f0)!important;border:1px solid var(--qc-line,#44516b)!important;border-radius:10px;font-weight:750;transition:border-color .18s,background .18s}\n.student-auth-actions button:hover,.dark .student-auth-actions button:hover{border-color:var(--qc-primary,#7dd3fc)!important;background:var(--qc-soft,#1a2638)!important;color:var(--qc-primary,#7dd3fc)!important}\n.student-auth-section .student-auth-submit,.dark .student-auth-section .student-auth-submit{width:100%;min-height:44px;margin-top:8px;background:var(--qc-primary,#7dd3fc)!important;color:#07111c!important;border:0!important;border-radius:11px;font-weight:850;box-shadow:0 6px 18px rgba(56,189,248,.22)}\n.student-auth-section .student-auth-submit:hover,.dark .student-auth-section .student-auth-submit:hover{filter:brightness(1.08)}\n.student-auth-section .student-auth-error,.dark .student-auth-section .student-auth-error{color:#fca5a5!important;margin:10px 0 0;font-size:12.5px}\n.student-google-auth-wrap{margin-top:14px;padding-top:12px;border-top:1px solid var(--qc-line,#30384c);display:grid;justify-items:center;gap:6px}\n#studentGoogleAuthNote{color:var(--qc-muted,#a9b2c4)!important;font-size:11.5px;margin:0}\n.qc-footer{width:min(1180px,calc(100% - 32px));margin:18px auto 28px;padding:22px 22px 26px;border-top:1px solid #dce7e1;display:flex;align-items:center;justify-content:space-between;gap:18px;flex-wrap:wrap;color:#687b75;font-size:12px}.qc-footer-brand{display:flex;flex-direction:column;gap:4px}.qc-footer-brand strong{font-size:14px;letter-spacing:.12em;color:#18302e}.qc-footer nav{display:flex;gap:12px 18px;flex-wrap:wrap}.qc-footer a{color:inherit;text-decoration:none}.qc-footer a:hover{color:#1d7a67;text-decoration:underline}.dark .qc-footer{border-color:#30384c;color:#c5cad6}.dark .qc-footer-brand strong{color:#f8fafc}.dark .qc-footer a{color:#c5cad6}.dark .qc-footer a:hover{color:#7dd3fc}\n@media(max-width:760px){.qc-footer{width:calc(100% - 24px);padding:18px 8px 24px;align-items:flex-start}.qc-footer nav{gap:10px 14px}}\n";
  css += String.raw`
.qc-student-sitebar{position:sticky;top:0;z-index:500;width:100%;background:rgba(10,16,14,.92);backdrop-filter:blur(18px);border-bottom:1px solid rgba(255,255,255,.09);box-shadow:0 8px 28px rgba(0,0,0,.18);color:#fff}
.qc-student-header-inner{width:min(1180px,calc(100% - 32px));min-height:68px;margin:0 auto;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:12px;padding:9px 0}
.qc-student-brand{display:inline-flex;align-items:center;gap:10px;min-width:0;color:#fff;text-decoration:none;font:850 15px Inter,system-ui,sans-serif;letter-spacing:-.03em}
.qc-student-brand:hover{color:#fff;text-decoration:none}
.qc-student-brand small{display:block;margin-top:2px;color:#a6c4ba;font-size:9px;font-weight:700;letter-spacing:.075em}
.qc-student-brand-mark{width:38px;height:38px;flex:0 0 38px;display:grid;place-items:center;border-radius:13px;background:linear-gradient(145deg,#36a78a,#155b4d);color:#fff;font:800 19px Georgia,serif;box-shadow:0 8px 20px #1d7a6744;animation:qc-student-logo-float 5.2s ease-in-out infinite}
@keyframes qc-student-logo-float{0%,100%{transform:translateY(0) rotate(-6deg)}50%{transform:translateY(-3px) rotate(-2deg)}}
.qc-student-site-nav{display:grid;grid-template-columns:repeat(5,minmax(74px,1fr));gap:5px;align-items:center;width:min(620px,62vw)}
.qc-student-site-nav a{display:flex;align-items:center;justify-content:center;min-width:0;min-height:35px;padding:0 8px;border-radius:10px;color:#d6e4df;text-align:center;text-decoration:none;font:750 11px Inter,system-ui,sans-serif;white-space:nowrap;transition:background .2s,color .2s,transform .2s}
.qc-student-site-nav a:hover,.qc-student-site-nav a[aria-current=page]{background:rgba(255,255,255,.12);color:#fff;text-decoration:none}
.qc-student-site-nav a:active{transform:scale(.97)}
.qc-student-nav-toggle{display:none;min-height:35px;padding:0 11px;border:1px solid #3b5849;border-radius:10px;background:#1d3027;color:#bcebd2;font:800 10.5px Inter,system-ui,sans-serif;cursor:pointer}
.qc-student-nav-toggle:hover{background:#294638;border-color:#65b88f}
.qc-student-exit-overlay{position:fixed;inset:0;z-index:300000;display:grid;place-items:center;padding:18px;background:rgba(3,8,6,.74);backdrop-filter:blur(7px)}
.qc-student-exit-overlay[hidden]{display:none!important}
.qc-student-exit-card{width:min(100%,440px);padding:26px;border:1px solid #3c5849;border-radius:20px;background:linear-gradient(145deg,#202a25,#151d19);color:#e7f1ec;box-shadow:0 24px 70px rgba(0,0,0,.5);font-family:Inter,system-ui,sans-serif;animation:qc-student-exit-in .22s ease both}
@keyframes qc-student-exit-in{from{opacity:0;transform:translateY(8px) scale(.985)}to{opacity:1;transform:translateY(0) scale(1)}}
.qc-student-exit-kicker{margin:0 0 8px;color:#91d9b5;font-size:10px;font-weight:850;letter-spacing:.12em;text-transform:uppercase}
.qc-student-exit-card h2{margin:0 0 10px;color:#f0f8f3;font:650 25px Georgia,serif}
.qc-student-exit-card p:not(.qc-student-exit-kicker){margin:0;color:#b7c9bf;font-size:13px;line-height:1.65}
.qc-student-exit-actions{display:flex;justify-content:flex-end;gap:9px;flex-wrap:wrap;margin-top:22px}
.qc-student-exit-actions button{min-height:42px;min-width:112px;padding:0 16px;border:1px solid #41564a;border-radius:11px;background:transparent;color:#c6d8ce;font:800 12px Inter,system-ui,sans-serif;cursor:pointer;transition:transform .18s,background .18s,border-color .18s}
.qc-student-exit-actions button:hover:not(:disabled){transform:translateY(-1px);background:#263a30;border-color:#65b88f}
.qc-student-exit-actions button.primary{border-color:#48b98e;background:linear-gradient(135deg,#2c9a78,#176b56);color:#fff;box-shadow:0 6px 18px rgba(22,129,91,.22)}
.qc-student-exit-actions button:disabled{opacity:.55;cursor:not-allowed;transform:none;box-shadow:none}
@media(max-width:760px){
 .qc-student-header-inner{grid-template-columns:minmax(0,1fr) auto;min-height:62px;width:calc(100% - 22px);gap:8px;padding:8px 0}
 .qc-student-nav-toggle{display:inline-flex;align-items:center;justify-content:center}
 .qc-student-site-nav{grid-column:1/-1;width:100%;grid-template-columns:repeat(5,minmax(0,1fr));gap:3px}
 .qc-student-site-nav.is-collapsed{display:none!important}
 .qc-student-site-nav a{min-height:36px;padding:4px 2px;font-size:9.5px;line-height:1.15;white-space:normal}
}
@media(max-width:420px){.qc-student-brand{font-size:14px}.qc-student-brand-mark{width:35px;height:35px;flex-basis:35px}.qc-student-brand small{font-size:8px}.qc-student-exit-card{padding:23px 19px}.qc-student-exit-actions button{flex:1}}
@media(prefers-reduced-motion:reduce){.qc-student-brand-mark,.qc-student-exit-card{animation:none!important}}
body{--qc-bg:linear-gradient(135deg,#dde8e2,#d3e2da,#e5e3d6,#d9e4ea);--qc-surface:#f2f7f4;--qc-paper:#e5efe9;--qc-ink:#182c29;--qc-muted:#4d645f;--qc-line:#bfd3c9;--qc-primary:#156958;--qc-soft:#d7e7df;background:var(--qc-bg)!important;color:var(--qc-ink)!important}
body[data-theme=sunset]{--qc-bg:linear-gradient(135deg,#ead8cd,#e3cbbd,#ebdec8,#e5d3e0);--qc-surface:#f7efe9;--qc-paper:#ede0d7;--qc-ink:#2b1b16;--qc-muted:#694e45;--qc-line:#d8bfb1;--qc-primary:#b04c2e;--qc-soft:#e4d1c4}
body[data-theme=ocean]{--qc-bg:linear-gradient(135deg,#d6e4ee,#cadde9,#d5e8e4,#dbe0ed);--qc-surface:#edf4f9;--qc-paper:#dfe9f0;--qc-ink:#132836;--qc-muted:#486374;--qc-line:#bad0df;--qc-primary:#195f88;--qc-soft:#d1e1ec}
body[data-theme=lavender]{--qc-bg:linear-gradient(135deg,#e0daeb,#d6ceea,#d6e8e6,#e9dfd6);--qc-surface:#f2eff9;--qc-paper:#e4dff0;--qc-ink:#221a35;--qc-muted:#594f73;--qc-line:#c8bedc;--qc-primary:#624796;--qc-soft:#dad2eb}
body[data-theme=mono]{--qc-bg:linear-gradient(135deg,#dadbdf,#cfd2d7,#e2e4e7,#cdd0d5);--qc-surface:#eef0f2;--qc-paper:#e1e3e6;--qc-ink:#1f2124;--qc-muted:#52565c;--qc-line:#c2c6cc;--qc-primary:#2e3236;--qc-soft:#d4d7dc}
body:not(.dark) .head h1,body:not(.dark) .identity-card h2,body:not(.dark) .identity-card label,body:not(.dark) .question-card legend,body:not(.dark) .question-heading,body:not(.dark) .choice span,body:not(.dark) .tf-st-text,body:not(.dark) .response-label,body:not(.dark) .navigator h2,body:not(.dark) .toolbar label{color:var(--qc-ink)!important}
body:not(.dark) .choice:hover{background:var(--qc-soft)!important;border-color:var(--qc-primary)!important}
body:not(.dark) .choice.correct,body:not(.dark) .tf-st.correct-st{background:#dcfce7!important;border-color:#16a34a!important;color:#14532d!important}
body:not(.dark) .choice.incorrect,body:not(.dark) .tf-st.wrong-st{background:#fee2e2!important;border-color:#dc2626!important;color:#7f1d1d!important}
body:not(.dark) .nav-button{background:#f8fafc!important;color:#0f172a!important;border-color:#cbd5e1!important}
body:not(.dark) .nav-button.is-answered{background:#bbf7d0!important;border-color:#16a34a!important;color:#14532d!important}
body:not(.dark) .nav-button.is-flagged{background:#fef08a!important;border-color:#ca8a04!important;color:#713f12!important}
body[data-theme=dark]{--qc-bg:linear-gradient(135deg,#03050a,#111827 46%,#1f2937);--qc-surface:#151a27;--qc-paper:#111827;--qc-ink:#f2f5fa;--qc-muted:#a9b2c4;--qc-line:#30384c;--qc-primary:#7dd3fc;--qc-soft:#1a2638}
body[data-theme=cyber]{--qc-bg:linear-gradient(135deg,#050b14,#10243b 52%,#071723);--qc-surface:#102235;--qc-paper:#091521;--qc-ink:#e8f7ff;--qc-muted:#9bb7c9;--qc-line:#29445c;--qc-primary:#67ddff;--qc-soft:#183149}
body[data-theme=matrix]{--qc-bg:linear-gradient(135deg,#050d08,#102719 52%,#07150c);--qc-surface:#102319;--qc-paper:#0a170f;--qc-ink:#eaffed;--qc-muted:#a2c7a5;--qc-line:#285235;--qc-primary:#75f59b;--qc-soft:#173422}
body[data-theme=nebula]{--qc-bg:linear-gradient(135deg,#090817,#21163d 52%,#111126);--qc-surface:#1d1733;--qc-paper:#130f24;--qc-ink:#f2edff;--qc-muted:#b5a9cc;--qc-line:#40315c;--qc-primary:#c6a5ff;--qc-soft:#2b2146}
body[data-theme=graphite]{--qc-bg:linear-gradient(135deg,#090b0e,#20262d 52%,#11161b);--qc-surface:#1b2025;--qc-paper:#111417;--qc-ink:#f1f3f5;--qc-muted:#a9b1ba;--qc-line:#38414a;--qc-primary:#d5dde5;--qc-soft:#282f36}
.head,.sheet,.navigator,.identity-card,.student-result-screen,.student-chart-card{background:var(--qc-surface)!important;border-color:var(--qc-line)!important;color:var(--qc-ink)!important}
.choice,.tf-st,.toolbar select,.toolbar button,.single-nav button,.sound-button,.tf-toggle label,.student-result-stat{background:var(--qc-paper)!important;border-color:var(--qc-line)!important;color:var(--qc-ink)!important}
.head p,.muted,.identity-card p,.student-badge,.tf-st-text,.tf-st-note,.nav-help{color:var(--qc-muted)!important}
.qc-student-sitebar{background:rgba(8,15,19,.88)!important;box-shadow:0 8px 28px rgba(0,0,0,.16)!important}
.qc-student-header-inner{width:min(1180px,calc(100% - 36px))!important;height:72px!important;min-height:72px!important;padding:0!important;display:flex!important;align-items:center!important;justify-content:space-between!important;gap:20px!important}
.qc-student-brand{gap:11px!important;font-size:16px!important;font-weight:850!important;letter-spacing:-.03em!important}
.qc-student-brand-mark{animation:none!important;transform:none!important;font-weight:850!important}
.qc-student-brand small{font-size:10px!important;font-weight:650!important;letter-spacing:.09em!important;text-transform:uppercase!important;margin-top:1px!important}
.qc-student-site-nav{display:flex!important;align-items:center!important;justify-content:flex-end!important;gap:7px!important;width:auto!important}
.qc-student-site-nav a{min-height:0!important;padding:9px 12px!important;border-radius:11px!important;font-size:13px!important;font-weight:700!important;line-height:1.2!important;color:#c3d5cc!important}
.qc-student-site-nav a:hover,.qc-student-site-nav a[aria-current=page]{background:rgba(111,208,172,.14)!important;color:#eafff4!important}
.nav-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px}
.nav-head h2{margin:0!important}
.nav-toggle-btn{min-height:32px;padding:0 11px;border:1px solid var(--qc-line);border-radius:9px;background:var(--qc-soft);color:var(--qc-primary);font-size:11.5px;font-weight:800;cursor:pointer}
.navigator.is-collapsed .nav-list .nav-button:not(.is-flagged),.navigator.is-collapsed .nav-help,.navigator.is-collapsed .review-legend{display:none!important}
.navigator.is-collapsed .nav-list:not(:has(.is-flagged)){display:none!important}
.navigator.is-collapsed #status{display:block;margin-top:8px}
.submit-button.is-incomplete{background:#dc2626!important;border-color:#ef4444!important;color:#fff!important;box-shadow:0 6px 18px rgba(220,38,38,.3)!important}
.submit-button.is-complete,.submit-button:disabled{background:#16a34a!important;border-color:#22c55e!important;color:#fff!important;box-shadow:0 6px 18px rgba(22,163,74,.3)!important;font-family:Inter,system-ui,-apple-system,sans-serif!important;font-weight:800!important;letter-spacing:.01em!important;opacity:1!important}
.submit-button:disabled{cursor:not-allowed!important}
.tf-toggle{gap:10px!important}
.tf-toggle label{min-height:44px!important;padding:9px 18px!important;font-size:14.5px!important;font-weight:800!important;border-radius:11px!important;gap:8px!important}
.tf-toggle input{width:17px!important;height:17px!important}
.student-result-stat{cursor:pointer!important;user-select:none!important;-webkit-user-select:none!important;transition:transform .22s ease,box-shadow .22s ease,border-color .22s ease!important}
.student-result-stat:hover{transform:translateY(-5px) scale(1.025)!important;border-color:#38bdf8!important;box-shadow:0 14px 30px rgba(56,189,248,.22),0 6px 14px rgba(0,0,0,.25)!important}
.student-score-wrap{width:min(240px,68vw)!important;margin:10px auto 4px!important;border-radius:50%;background:radial-gradient(circle at 50% 45%,#172033 0%,#0f172a 66%,transparent 73%)!important;box-shadow:0 14px 34px rgba(15,23,42,.38),0 0 40px rgba(56,189,248,.18),inset 0 0 24px rgba(255,255,255,.05)!important}
.student-score{font-size:clamp(42px,8.5vw,66px)!important;text-shadow:0 4px 20px rgba(0,0,0,.45);transition:color .25s linear;display:inline-flex;align-items:center;justify-content:center}
.student-score-wrap.is-settled{animation:qcRingFloat 3.6s ease-in-out infinite}
.student-score-wrap.is-settled .student-score-ring{animation:qcRingSpinFloat 12s linear infinite}
.student-score-wrap.is-settled .student-score{animation:qcScoreBob 2.6s ease-in-out infinite}.qc-afk-sky{position:fixed;inset:0;z-index:1;pointer-events:none;background:transparent;opacity:0;transition:opacity 1.8s ease}.qc-afk-sky.is-active{opacity:1}.student-result-screen.is-afk-mode .student-result-stats,.student-result-screen.is-afk-mode .student-result-stat{position:relative;z-index:20}.qc-afk-moon{position:absolute;top:7%;right:9%;width:64px;height:64px;border-radius:50%;box-shadow:-14px 10px 0 0 #fef08a;filter:drop-shadow(0 0 18px rgba(254,240,138,.65));animation:qcMoonFloat 6s ease-in-out infinite alternate}@keyframes qcMoonFloat{from{transform:translateY(0) rotate(-8deg)}to{transform:translateY(-8px) rotate(-2deg)}}.qc-afk-firefly{position:absolute;width:6px;height:6px;border-radius:50%;background:#bef264;box-shadow:0 0 10px #bef264,0 0 20px #84cc16;animation:qcFireflyFloat var(--ff-dur,5s) ease-in-out var(--ff-del,0s) infinite alternate}@keyframes qcFireflyFloat{0%{transform:translate(0,0) scale(.7);opacity:.25}50%{opacity:1}100%{transform:translate(var(--ff-x,24px),var(--ff-y,-30px)) scale(1.2);opacity:.35}}.qc-afk-meteor{position:absolute;top:-10%;left:var(--m-left,60%);width:130px;height:2px;background:linear-gradient(90deg,#fff,rgba(125,211,252,.65),transparent);transform:rotate(145deg);opacity:0;animation:qcMeteorFall 4.2s linear var(--m-del,0s) infinite}@keyframes qcMeteorFall{0%{opacity:0;transform:translate(0,0) rotate(145deg)}8%{opacity:1}28%{opacity:0;transform:translate(-340px,240px) rotate(145deg)}100%{opacity:0}}.student-result-screen.is-afk-mode{overflow:visible!important}.qc-afk-digit{display:inline-block;position:relative;z-index:720!important;text-shadow:0 4px 16px rgba(0,0,0,.85);transition:transform 2.2s cubic-bezier(.25,1,.5,1)}.qc-afk-digit.is-jumping{animation:qcDigitWalk .45s ease-in-out infinite alternate}@keyframes qcDigitWalk{from{margin-top:0}to{margin-top:-12px}}.qc-afk-digit.is-blown{transition:transform 1.1s cubic-bezier(.16,1,.3,1)!important}.qc-afk-digit.is-rushing{transition:transform .42s cubic-bezier(.34,1.56,.64,1)!important;animation:none!important}.qc-afk-digit.is-crawling{transition:transform 4.5s linear!important;animation:qcCrawlWobble .55s ease-in-out infinite alternate!important}@keyframes qcCrawlWobble{0%{transform-origin:bottom center;rotate:-14deg;margin-top:4px}100%{transform-origin:bottom center;rotate:14deg;margin-top:0}}.qc-digit-glyph{display:inline-block;transition:transform .45s cubic-bezier(.34,1.56,.64,1)}.qc-afk-digit[data-face="left"].face-right .qc-digit-glyph{transform:scaleX(-1)}.qc-afk-digit[data-face="left"].face-left .qc-digit-glyph{transform:scaleX(1)}.qc-afk-digit[data-face="right"].face-left .qc-digit-glyph{transform:scaleX(-1)}.qc-afk-digit[data-face="right"].face-right .qc-digit-glyph{transform:scaleX(1)}.qc-afk-tag{position:absolute;bottom:calc(100% + 10px);left:50%;transform:translateX(-50%);display:inline-block;width:max-content;min-width:max-content;max-width:none;white-space:nowrap!important;word-break:keep-all!important;letter-spacing:normal!important;padding:6px 13px;border-radius:14px 14px 14px 4px;background:#facc15;color:#0f172a;font:800 12px/1.25 Inter,system-ui,sans-serif;box-shadow:0 6px 18px rgba(250,204,21,.48);pointer-events:none;z-index:95;animation:qcOhPop .3s cubic-bezier(.2,1.5,.4,1) both}.qc-love-heart{position:absolute;top:-22px;left:50%;font-size:16px;pointer-events:none;animation:qcHeartFloat 2.4s ease-out forwards}@keyframes qcHeartFloat{0%{transform:translate(-50%,0) scale(.5);opacity:0}25%{opacity:1}100%{transform:translate(-50%,-34px) scale(1.2);opacity:0}}.qc-ring-face{position:absolute;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;transition:transform .6s cubic-bezier(.22,1,.36,1)}.qc-ring-eyes{display:flex;gap:40px;margin-top:12px;position:relative}.qc-ring-eye{width:26px;height:28px;border-radius:50%;background:#f8fafc;position:relative;overflow:visible;box-shadow:inset 0 -3px 6px rgba(15,23,42,.25),0 4px 10px rgba(0,0,0,.45);transition:all .4s ease;animation:qcEyeBlink 5s infinite}.qc-ring-eye::after{content:'';position:absolute;top:6px;left:6px;width:13px;height:13px;border-radius:50%;background:#0f172a;transition:transform .35s ease}.qc-ring-eye::before{content:'';position:absolute;top:-10px;left:-1px;width:28px;height:4px;border-radius:4px;background:#e2e8f0;opacity:0;transition:transform .35s ease,opacity .3s ease}.qc-ring-face.look-down .qc-ring-eye::after{transform:translate(-1px,8px)}@keyframes qcEyeBlink{0%,92%,100%{transform:scaleY(1)}96%{transform:scaleY(.08)}}.qc-ring-mouth{width:32px;height:12px;margin-top:18px;border-bottom:3.5px solid #f8fafc;border-radius:0 0 22px 22px;transition:all .45s ease}.qc-ring-face.is-yawning .qc-ring-eye{height:5px;border-radius:99px;margin-top:24px;animation:none}.qc-ring-face.is-yawning .qc-ring-eye::after{opacity:0}.qc-ring-face.is-yawning .qc-ring-mouth{width:32px;height:34px;border:3.5px solid #f8fafc;border-radius:50%;background:#7f1d1d;animation:qcYawnStretch 2.2s ease-in-out both}@keyframes qcYawnStretch{0%{transform:scale(.4)}45%{transform:scale(1.12)}80%{transform:scale(1.04)}100%{transform:scale(.85)}}.qc-ring-face.is-sleeping .qc-ring-eye{height:4px;width:28px;border-radius:99px;background:#94a3b8;margin-top:24px;animation:none;box-shadow:none}.qc-ring-face.is-sleeping .qc-ring-eye::after{opacity:0}.qc-ring-face.is-sleeping .qc-ring-mouth{width:18px;height:18px;border:3px solid #94a3b8;border-radius:50%;background:transparent;animation:qcSnoreBreath 2.8s ease-in-out infinite}@keyframes qcSnoreBreath{0%,100%{transform:scale(.85)}50%{transform:scale(1.25)}}.qc-ring-face.is-angry .qc-ring-eye{height:22px;border-radius:4px 4px 50% 50%;animation:none}.qc-ring-face.is-angry .qc-ring-eye::before{opacity:1;transform:rotate(18deg) translateY(3px)}.qc-ring-face.is-angry .qc-ring-eye:last-child::before{transform:rotate(-18deg) translateY(3px)}.qc-ring-face.is-angry .qc-ring-mouth{width:28px;height:12px;border:0;border-top:3.5px solid #fca5a5;border-radius:20px 20px 0 0;margin-top:22px}.qc-ring-face.is-blowing{transform:scale(1.12)}.qc-ring-face.is-blowing .qc-ring-mouth{width:20px;height:20px;border:3.5px solid #7dd3fc;border-radius:50%;background:#0284c7}.qc-ring-face.is-happy .qc-ring-eye{height:14px;background:transparent;box-shadow:none;border-top:4px solid #fde047;border-radius:50% 50% 0 0;margin-top:18px;animation:none}.qc-ring-face.is-happy .qc-ring-eye::after{opacity:0}.qc-ring-face.is-happy .qc-ring-mouth{width:36px;height:17px;border-bottom:4.5px solid #fde047}.qc-ring-face.is-scared .qc-ring-eye{width:32px;height:34px;background:#fff;box-shadow:0 0 0 2px #94a3b8,0 4px 12px rgba(0,0,0,.5);animation:qcScaredJitter .08s infinite alternate}.qc-ring-face.is-scared .qc-ring-eye::before{opacity:1;transform:rotate(-22deg) translateY(-3px)}.qc-ring-face.is-scared .qc-ring-eye:last-child::before{transform:rotate(22deg) translateY(-3px)}.qc-ring-face.is-scared .qc-ring-eye::after{width:8px;height:8px;top:13px;left:12px}.qc-ring-face.is-scared .qc-ring-mouth{width:26px;height:22px;border:3px solid #f8fafc;border-radius:50%;background:#450a0a;margin-top:18px;animation:qcScaredJitter .07s infinite alternate}.qc-ring-face.is-crying .qc-ring-eye{height:18px;border-radius:40% 40% 50% 50%;margin-top:6px;box-shadow:inset 0 -5px 8px rgba(56,189,248,.65);animation:none}.qc-ring-face.is-crying .qc-ring-eye::before{opacity:1;background:#cbd5e1;transform:rotate(-18deg) translateY(2px)}.qc-ring-face.is-crying .qc-ring-eye:last-child::before{transform:rotate(18deg) translateY(2px)}.qc-ring-face.is-crying .qc-ring-mouth{width:28px;height:11px;border:0;border-top:3.5px solid #fca5a5;border-radius:50% 50% 0 0;margin-top:22px;animation:qcLipQuiver .3s infinite alternate}@keyframes qcLipQuiver{from{transform:translateX(-1px) scaleX(.95)}to{transform:translateX(1px) scaleX(1.05)}}.qc-ring-tear{position:absolute;top:54px;width:7px;height:14px;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;background:#38bdf8;box-shadow:0 0 8px #38bdf8;animation:qcTearFall .75s linear infinite;z-index:73}.qc-ring-tear.left{left:56px}.qc-ring-tear.right{right:56px;animation-delay:.35s}@keyframes qcTearFall{0%{transform:translateY(0);opacity:1}100%{transform:translateY(38px);opacity:0}}.qc-ring-sweat{position:absolute;top:16px;right:24px;font-size:24px;animation:qcSweatDrop .9s ease-in infinite;z-index:73}@keyframes qcScaredJitter{from{transform:translate(-1.8px,0)}to{transform:translate(1.8px,0)}}@keyframes qcSweatDrop{0%{transform:translateY(-4px);opacity:0}40%{opacity:1}100%{transform:translateY(14px);opacity:0}}.qc-ring-soot{position:absolute;inset:12px;border-radius:50%;background:radial-gradient(circle,rgba(15,23,42,.82) 25%,rgba(30,41,59,.45) 60%,transparent 75%);pointer-events:none;z-index:58;transition:opacity 1.2s ease}.qc-wisp{position:fixed;z-index:125;width:34px;height:46px;margin:-23px 0 0 -17px;pointer-events:none;filter:drop-shadow(0 0 18px #06b6d4) drop-shadow(0 0 35px #10b981)}.qc-wisp-flame{position:absolute;bottom:0;left:50%;width:28px;height:38px;margin-left:-14px;background:radial-gradient(circle at 50% 75%,#ffffff 10%,#67e8f9 45%,#059669 80%,transparent 100%);border-radius:50% 50% 35% 35%/65% 65% 35% 35%;animation:qcFlameFlicker .18s ease-in-out infinite alternate}.qc-wisp-core{position:absolute;bottom:4px;left:50%;width:14px;height:20px;margin-left:-7px;background:#ecfeff;border-radius:50% 50% 40% 40%;animation:qcFlameFlicker .12s ease-in-out infinite alternate-reverse}.qc-wisp-spark{position:absolute;width:5px;height:5px;border-radius:50%;background:#a7f3d0;box-shadow:0 0 8px #34d399;animation:qcWispSparkUp .9s ease-out infinite}@keyframes qcFlameFlicker{0%{transform:scaleX(.92) scaleY(1.06) skewX(-3deg)}100%{transform:scaleX(1.06) scaleY(.94) skewX(3deg)}}@keyframes qcWispSparkUp{0%{transform:translate(0,0) scale(1);opacity:1}100%{transform:translate(var(--sx,6px),-34px) scale(0);opacity:0}}.qc-giant-comet{position:fixed;top:14%;left:-260px;z-index:48;display:flex;align-items:center;pointer-events:none;filter:drop-shadow(0 0 18px rgba(253,224,71,.85))}.qc-giant-comet-tail{width:210px;height:16px;border-radius:99px;background:linear-gradient(90deg,transparent,rgba(56,189,248,.35),rgba(253,224,71,.85),#fff)}.qc-giant-comet-head{width:28px;height:28px;margin-left:-14px;border-radius:50%;background:radial-gradient(circle,#fff 30%,#fef08a 70%,#f59e0b);box-shadow:0 0 25px #fff,0 0 45px #facc15}.qc-thrown-hat{position:fixed;z-index:97;width:68px;height:52px;margin:-26px 0 0 -34px;pointer-events:none;filter:drop-shadow(0 8px 14px rgba(0,0,0,.5))}.qc-boom-flash{position:fixed;z-index:99;width:180px;height:180px;margin:-90px 0 0 -90px;border-radius:50%;background:radial-gradient(circle,#fff 10%,#facc15 40%,#ef4444 70%,transparent 80%);animation:qcBoomPop .65s ease-out forwards;pointer-events:none}@keyframes qcBoomPop{0%{transform:scale(.2);opacity:1}50%{transform:scale(1.45);opacity:1}100%{transform:scale(1.9);opacity:0}}/*CUT*/.qc-ring-face.is-scared .qc-ring-eye{width:34px;height:34px;background:#fff;box-shadow:0 0 0 2px #94a3b8,0 4px 12px rgba(0,0,0,.5);animation:qcScaredJitter .09s infinite alternate}.qc-ring-face.is-scared .qc-ring-eye::before{content:'';position:absolute;top:-11px;left:2px;width:28px;height:5px;border-radius:4px;background:#f8fafc;transform:rotate(-16deg)}.qc-ring-face.is-scared .qc-ring-eye:last-child::before{transform:rotate(16deg)}.qc-ring-face.is-scared .qc-ring-eye::after{width:9px;height:9px;top:13px;right:12px}.qc-ring-face.is-scared .qc-ring-mouth{width:34px;height:20px;border:3px solid #f8fafc;border-radius:45% 45% 50% 50%/60% 60% 40% 40%;background:#7f1d1d;margin-top:16px;animation:qcScaredJitter .08s infinite alternate}.qc-ring-face.is-crying .qc-ring-eye{height:6px;width:30px;background:#93c5fd;border-radius:99px;margin-top:24px;animation:none}.qc-ring-face.is-crying .qc-ring-eye::after{opacity:0}.qc-ring-face.is-crying .qc-ring-mouth{width:34px;height:20px;border:3px solid #f8fafc;border-radius:50% 50% 35% 35%;background:#991b1b;margin-top:18px;animation:qcCrySob .25s infinite alternate}.qc-ring-tear{position:absolute;top:52px;width:7px;height:14px;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;background:#38bdf8;box-shadow:0 0 8px #38bdf8;animation:qcTearFall .75s linear infinite;z-index:73}.qc-ring-tear.left{left:56px}.qc-ring-tear.right{right:56px;animation-delay:.35s}@keyframes qcCrySob{from{transform:scaleY(.85)}to{transform:scaleY(1.15)}}@keyframes qcTearFall{0%{transform:translateY(0);opacity:1}100%{transform:translateY(38px);opacity:0}}.qc-ring-sweat{position:absolute;top:16px;right:24px;font-size:24px;animation:qcSweatDrop .9s ease-in infinite;z-index:73}@keyframes qcScaredJitter{from{transform:translate(-1.8px,0)}to{transform:translate(1.8px,0)}}@keyframes qcSweatDrop{0%{transform:translateY(-4px);opacity:0}40%{opacity:1}100%{transform:translateY(14px);opacity:0}}.qc-ring-soot{position:absolute;inset:12px;border-radius:50%;background:radial-gradient(circle,rgba(15,23,42,.82) 25%,rgba(30,41,59,.45) 60%,transparent 75%);pointer-events:none;z-index:58;transition:opacity 1.2s ease}.qc-wisp{position:fixed;z-index:92;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;background:radial-gradient(circle,#ecfeff 15%,#22d3ee 50%,rgba(16,185,129,0) 75%);box-shadow:0 0 22px #22d3ee,0 0 42px #34d399;pointer-events:none;animation:qcWispPulse .45s ease-in-out infinite alternate}@keyframes qcWispPulse{from{transform:scale(.9)}to{transform:scale(1.18)}}.qc-giant-comet{position:fixed;top:14%;left:-260px;z-index:48;display:flex;align-items:center;pointer-events:none;filter:drop-shadow(0 0 18px rgba(253,224,71,.85))}.qc-giant-comet-tail{width:210px;height:16px;border-radius:99px;background:linear-gradient(90deg,transparent,rgba(56,189,248,.35),rgba(253,224,71,.85),#fff)}.qc-giant-comet-head{width:28px;height:28px;margin-left:-14px;border-radius:50%;background:radial-gradient(circle,#fff 30%,#fef08a 70%,#f59e0b);box-shadow:0 0 25px #fff,0 0 45px #facc15}.qc-thrown-hat{position:fixed;z-index:97;width:68px;height:52px;margin:-26px 0 0 -34px;pointer-events:none;filter:drop-shadow(0 8px 14px rgba(0,0,0,.5))}.qc-boom-flash{position:fixed;z-index:99;width:180px;height:180px;margin:-90px 0 0 -90px;border-radius:50%;background:radial-gradient(circle,#fff 10%,#facc15 40%,#ef4444 70%,transparent 80%);animation:qcBoomPop .65s ease-out forwards;pointer-events:none}@keyframes qcBoomPop{0%{transform:scale(.2);opacity:1}50%{transform:scale(1.45);opacity:1}100%{transform:scale(1.9);opacity:0}}.qc-ring-face.is-scared .qc-ring-eye{width:34px;height:34px;background:#fff;box-shadow:0 0 0 2px #94a3b8,0 4px 12px rgba(0,0,0,.5);animation:qcScaredJitter .09s infinite alternate}.qc-ring-face.is-scared .qc-ring-eye::before{content:'';position:absolute;top:-11px;left:2px;width:28px;height:5px;border-radius:4px;background:#f8fafc;transform:rotate(-16deg)}.qc-ring-face.is-scared .qc-ring-eye:last-child::before{transform:rotate(16deg)}.qc-ring-face.is-scared .qc-ring-eye::after{width:9px;height:9px;top:13px;right:12px}.qc-ring-face.is-scared .qc-ring-mouth{width:34px;height:20px;border:3px solid #f8fafc;border-radius:45% 45% 50% 50%/60% 60% 40% 40%;background:#7f1d1d;margin-top:16px;animation:qcScaredJitter .08s infinite alternate}.qc-ring-face.is-crying .qc-ring-eye{height:6px;width:30px;background:#93c5fd;border-radius:99px;margin-top:24px;animation:none}.qc-ring-face.is-crying .qc-ring-eye::after{opacity:0}.qc-ring-face.is-crying .qc-ring-mouth{width:34px;height:20px;border:3px solid #f8fafc;border-radius:50% 50% 35% 35%;background:#991b1b;margin-top:18px;animation:qcCrySob .25s infinite alternate}.qc-ring-tear{position:absolute;top:52px;width:7px;height:14px;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;background:#38bdf8;box-shadow:0 0 8px #38bdf8;animation:qcTearFall .75s linear infinite;z-index:73}.qc-ring-tear.left{left:56px}.qc-ring-tear.right{right:56px;animation-delay:.35s}@keyframes qcCrySob{from{transform:scaleY(.85)}to{transform:scaleY(1.15)}}@keyframes qcTearFall{0%{transform:translateY(0);opacity:1}100%{transform:translateY(38px);opacity:0}}.qc-ring-sweat{position:absolute;top:16px;right:24px;font-size:24px;animation:qcSweatDrop .9s ease-in infinite;z-index:73}@keyframes qcScaredJitter{from{transform:translate(-1.8px,0)}to{transform:translate(1.8px,0)}}@keyframes qcSweatDrop{0%{transform:translateY(-4px);opacity:0}40%{opacity:1}100%{transform:translateY(14px);opacity:0}}.qc-ring-soot{position:absolute;inset:12px;border-radius:50%;background:radial-gradient(circle,rgba(15,23,42,.82) 25%,rgba(30,41,59,.45) 60%,transparent 75%);pointer-events:none;z-index:58;transition:opacity 1.2s ease}.qc-wisp{position:fixed;z-index:92;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;background:radial-gradient(circle,#ecfeff 15%,#22d3ee 50%,rgba(16,185,129,0) 75%);box-shadow:0 0 22px #22d3ee,0 0 42px #34d399;pointer-events:none;animation:qcWispPulse .45s ease-in-out infinite alternate}@keyframes qcWispPulse{from{transform:scale(.9)}to{transform:scale(1.18)}}.qc-giant-comet{position:fixed;top:14%;left:-260px;z-index:48;display:flex;align-items:center;pointer-events:none;filter:drop-shadow(0 0 18px rgba(253,224,71,.85))}.qc-giant-comet-tail{width:210px;height:16px;border-radius:99px;background:linear-gradient(90deg,transparent,rgba(56,189,248,.35),rgba(253,224,71,.85),#fff)}.qc-giant-comet-head{width:28px;height:28px;margin-left:-14px;border-radius:50%;background:radial-gradient(circle,#fff 30%,#fef08a 70%,#f59e0b);box-shadow:0 0 25px #fff,0 0 45px #facc15}.qc-thrown-hat{position:fixed;z-index:97;width:68px;height:52px;margin:-26px 0 0 -34px;pointer-events:none;filter:drop-shadow(0 8px 14px rgba(0,0,0,.5))}.qc-boom-flash{position:fixed;z-index:99;width:180px;height:180px;margin:-90px 0 0 -90px;border-radius:50%;background:radial-gradient(circle,#fff 10%,#facc15 40%,#ef4444 70%,transparent 80%);animation:qcBoomPop .65s ease-out forwards;pointer-events:none}@keyframes qcBoomPop{0%{transform:scale(.2);opacity:1}50%{transform:scale(1.45);opacity:1}100%{transform:scale(1.9);opacity:0}}.qc-ring-face.is-scared .qc-ring-eye{width:34px;height:34px;background:#fff;box-shadow:0 0 0 2px #94a3b8,0 4px 12px rgba(0,0,0,.5);animation:qcScaredJitter .09s infinite alternate}.qc-ring-face.is-scared .qc-ring-eye::before{content:'';position:absolute;top:-11px;left:2px;width:28px;height:5px;border-radius:4px;background:#f8fafc;transform:rotate(-16deg)}.qc-ring-face.is-scared .qc-ring-eye:last-child::before{transform:rotate(16deg)}.qc-ring-face.is-scared .qc-ring-eye::after{width:9px;height:9px;top:13px;right:12px}.qc-ring-face.is-scared .qc-ring-mouth{width:34px;height:20px;border:3px solid #f8fafc;border-radius:45% 45% 50% 50%/60% 60% 40% 40%;background:#7f1d1d;margin-top:16px;animation:qcScaredJitter .08s infinite alternate}.qc-ring-face.is-crying .qc-ring-eye{height:6px;width:30px;background:#93c5fd;border-radius:99px;margin-top:24px;animation:none}.qc-ring-face.is-crying .qc-ring-eye::after{opacity:0}.qc-ring-face.is-crying .qc-ring-mouth{width:34px;height:20px;border:3px solid #f8fafc;border-radius:50% 50% 35% 35%;background:#991b1b;margin-top:18px;animation:qcCrySob .25s infinite alternate}.qc-ring-tear{position:absolute;top:52px;width:7px;height:14px;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;background:#38bdf8;box-shadow:0 0 8px #38bdf8;animation:qcTearFall .75s linear infinite;z-index:73}.qc-ring-tear.left{left:56px}.qc-ring-tear.right{right:56px;animation-delay:.35s}@keyframes qcCrySob{from{transform:scaleY(.85)}to{transform:scaleY(1.15)}}@keyframes qcTearFall{0%{transform:translateY(0);opacity:1}100%{transform:translateY(38px);opacity:0}}.qc-ring-sweat{position:absolute;top:16px;right:24px;font-size:24px;animation:qcSweatDrop .9s ease-in infinite;z-index:73}@keyframes qcScaredJitter{from{transform:translate(-1.8px,0)}to{transform:translate(1.8px,0)}}@keyframes qcSweatDrop{0%{transform:translateY(-4px);opacity:0}40%{opacity:1}100%{transform:translateY(14px);opacity:0}}.qc-ring-soot{position:absolute;inset:12px;border-radius:50%;background:radial-gradient(circle,rgba(15,23,42,.82) 25%,rgba(30,41,59,.45) 60%,transparent 75%);pointer-events:none;z-index:58;transition:opacity 1.2s ease}.qc-wisp{position:fixed;z-index:92;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;background:radial-gradient(circle,#ecfeff 15%,#22d3ee 50%,rgba(16,185,129,0) 75%);box-shadow:0 0 22px #22d3ee,0 0 42px #34d399;pointer-events:none;animation:qcWispPulse .45s ease-in-out infinite alternate}@keyframes qcWispPulse{from{transform:scale(.9)}to{transform:scale(1.18)}}.qc-giant-comet{position:fixed;top:14%;left:-260px;z-index:48;display:flex;align-items:center;pointer-events:none;filter:drop-shadow(0 0 18px rgba(253,224,71,.85))}.qc-giant-comet-tail{width:210px;height:16px;border-radius:99px;background:linear-gradient(90deg,transparent,rgba(56,189,248,.35),rgba(253,224,71,.85),#fff)}.qc-giant-comet-head{width:28px;height:28px;margin-left:-14px;border-radius:50%;background:radial-gradient(circle,#fff 30%,#fef08a 70%,#f59e0b);box-shadow:0 0 25px #fff,0 0 45px #facc15}.qc-thrown-hat{position:fixed;z-index:97;width:68px;height:52px;margin:-26px 0 0 -34px;pointer-events:none;filter:drop-shadow(0 8px 14px rgba(0,0,0,.5))}.qc-boom-flash{position:fixed;z-index:99;width:180px;height:180px;margin:-90px 0 0 -90px;border-radius:50%;background:radial-gradient(circle,#fff 10%,#facc15 40%,#ef4444 70%,transparent 80%);animation:qcBoomPop .65s ease-out forwards;pointer-events:none}@keyframes qcBoomPop{0%{transform:scale(.2);opacity:1}50%{transform:scale(1.45);opacity:1}100%{transform:scale(1.9);opacity:0}}.qc-ring-face.is-scared .qc-ring-eye{width:34px;height:34px;background:#fff;box-shadow:0 0 0 2px #94a3b8,0 4px 12px rgba(0,0,0,.5);animation:qcScaredJitter .09s infinite alternate}.qc-ring-face.is-scared .qc-ring-eye::before{content:'';position:absolute;top:-11px;left:2px;width:28px;height:5px;border-radius:4px;background:#f8fafc;transform:rotate(-16deg)}.qc-ring-face.is-scared .qc-ring-eye:last-child::before{transform:rotate(16deg)}.qc-ring-face.is-scared .qc-ring-eye::after{width:9px;height:9px;top:13px;right:12px}.qc-ring-face.is-scared .qc-ring-mouth{width:34px;height:20px;border:3px solid #f8fafc;border-radius:45% 45% 50% 50%/60% 60% 40% 40%;background:#7f1d1d;margin-top:16px;animation:qcScaredJitter .08s infinite alternate}.qc-ring-face.is-crying .qc-ring-eye{height:6px;width:30px;background:#93c5fd;border-radius:99px;margin-top:24px;animation:none}.qc-ring-face.is-crying .qc-ring-eye::after{opacity:0}.qc-ring-face.is-crying .qc-ring-mouth{width:34px;height:20px;border:3px solid #f8fafc;border-radius:50% 50% 35% 35%;background:#991b1b;margin-top:18px;animation:qcCrySob .25s infinite alternate}.qc-ring-tear{position:absolute;top:52px;width:7px;height:14px;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;background:#38bdf8;box-shadow:0 0 8px #38bdf8;animation:qcTearFall .75s linear infinite;z-index:73}.qc-ring-tear.left{left:56px}.qc-ring-tear.right{right:56px;animation-delay:.35s}@keyframes qcCrySob{from{transform:scaleY(.85)}to{transform:scaleY(1.15)}}@keyframes qcTearFall{0%{transform:translateY(0);opacity:1}100%{transform:translateY(38px);opacity:0}}.qc-ring-sweat{position:absolute;top:16px;right:24px;font-size:24px;animation:qcSweatDrop .9s ease-in infinite;z-index:73}@keyframes qcScaredJitter{from{transform:translate(-1.8px,0)}to{transform:translate(1.8px,0)}}@keyframes qcSweatDrop{0%{transform:translateY(-4px);opacity:0}40%{opacity:1}100%{transform:translateY(14px);opacity:0}}.qc-ring-soot{position:absolute;inset:12px;border-radius:50%;background:radial-gradient(circle,rgba(15,23,42,.82) 25%,rgba(30,41,59,.45) 60%,transparent 75%);pointer-events:none;z-index:58;transition:opacity 1.2s ease}.qc-wisp{position:fixed;z-index:92;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;background:radial-gradient(circle,#ecfeff 15%,#22d3ee 50%,rgba(16,185,129,0) 75%);box-shadow:0 0 22px #22d3ee,0 0 42px #34d399;pointer-events:none;animation:qcWispPulse .45s ease-in-out infinite alternate}@keyframes qcWispPulse{from{transform:scale(.9)}to{transform:scale(1.18)}}.qc-giant-comet{position:fixed;top:14%;left:-260px;z-index:48;display:flex;align-items:center;pointer-events:none;filter:drop-shadow(0 0 18px rgba(253,224,71,.85))}.qc-giant-comet-tail{width:210px;height:16px;border-radius:99px;background:linear-gradient(90deg,transparent,rgba(56,189,248,.35),rgba(253,224,71,.85),#fff)}.qc-giant-comet-head{width:28px;height:28px;margin-left:-14px;border-radius:50%;background:radial-gradient(circle,#fff 30%,#fef08a 70%,#f59e0b);box-shadow:0 0 25px #fff,0 0 45px #facc15}.qc-thrown-hat{position:fixed;z-index:97;width:68px;height:52px;margin:-26px 0 0 -34px;pointer-events:none;filter:drop-shadow(0 8px 14px rgba(0,0,0,.5))}.qc-boom-flash{position:fixed;z-index:99;width:180px;height:180px;margin:-90px 0 0 -90px;border-radius:50%;background:radial-gradient(circle,#fff 10%,#facc15 40%,#ef4444 70%,transparent 80%);animation:qcBoomPop .65s ease-out forwards;pointer-events:none}@keyframes qcBoomPop{0%{transform:scale(.2);opacity:1}50%{transform:scale(1.45);opacity:1}100%{transform:scale(1.9);opacity:0}}.qc-ring-face.is-scared .qc-ring-eye{width:34px;height:34px;background:#fff;box-shadow:0 0 0 2px #94a3b8,0 4px 12px rgba(0,0,0,.5);animation:qcScaredJitter .09s infinite alternate}.qc-ring-face.is-scared .qc-ring-eye::before{content:'';position:absolute;top:-11px;left:2px;width:28px;height:5px;border-radius:4px;background:#f8fafc;transform:rotate(-16deg)}.qc-ring-face.is-scared .qc-ring-eye:last-child::before{transform:rotate(16deg)}.qc-ring-face.is-scared .qc-ring-eye::after{width:9px;height:9px;top:13px;right:12px}.qc-ring-face.is-scared .qc-ring-mouth{width:34px;height:20px;border:3px solid #f8fafc;border-radius:45% 45% 50% 50%/60% 60% 40% 40%;background:#7f1d1d;margin-top:16px;animation:qcScaredJitter .08s infinite alternate}.qc-ring-face.is-crying .qc-ring-eye{height:6px;width:30px;background:#93c5fd;border-radius:99px;margin-top:24px;animation:none}.qc-ring-face.is-crying .qc-ring-eye::after{opacity:0}.qc-ring-face.is-crying .qc-ring-mouth{width:34px;height:20px;border:3px solid #f8fafc;border-radius:50% 50% 35% 35%;background:#991b1b;margin-top:18px;animation:qcCrySob .25s infinite alternate}.qc-ring-tear{position:absolute;top:52px;width:7px;height:14px;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;background:#38bdf8;box-shadow:0 0 8px #38bdf8;animation:qcTearFall .75s linear infinite;z-index:73}.qc-ring-tear.left{left:56px}.qc-ring-tear.right{right:56px;animation-delay:.35s}@keyframes qcCrySob{from{transform:scaleY(.85)}to{transform:scaleY(1.15)}}@keyframes qcTearFall{0%{transform:translateY(0);opacity:1}100%{transform:translateY(38px);opacity:0}}.qc-ring-sweat{position:absolute;top:16px;right:24px;font-size:24px;animation:qcSweatDrop .9s ease-in infinite;z-index:73}@keyframes qcScaredJitter{from{transform:translate(-1.8px,0)}to{transform:translate(1.8px,0)}}@keyframes qcSweatDrop{0%{transform:translateY(-4px);opacity:0}40%{opacity:1}100%{transform:translateY(14px);opacity:0}}.qc-ring-soot{position:absolute;inset:12px;border-radius:50%;background:radial-gradient(circle,rgba(15,23,42,.82) 25%,rgba(30,41,59,.45) 60%,transparent 75%);pointer-events:none;z-index:58;transition:opacity 1.2s ease}.qc-wisp{position:fixed;z-index:92;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;background:radial-gradient(circle,#ecfeff 15%,#22d3ee 50%,rgba(16,185,129,0) 75%);box-shadow:0 0 22px #22d3ee,0 0 42px #34d399;pointer-events:none;animation:qcWispPulse .45s ease-in-out infinite alternate}@keyframes qcWispPulse{from{transform:scale(.9)}to{transform:scale(1.18)}}.qc-giant-comet{position:fixed;top:14%;left:-260px;z-index:48;display:flex;align-items:center;pointer-events:none;filter:drop-shadow(0 0 18px rgba(253,224,71,.85))}.qc-giant-comet-tail{width:210px;height:16px;border-radius:99px;background:linear-gradient(90deg,transparent,rgba(56,189,248,.35),rgba(253,224,71,.85),#fff)}.qc-giant-comet-head{width:28px;height:28px;margin-left:-14px;border-radius:50%;background:radial-gradient(circle,#fff 30%,#fef08a 70%,#f59e0b);box-shadow:0 0 25px #fff,0 0 45px #facc15}.qc-thrown-hat{position:fixed;z-index:97;width:68px;height:52px;margin:-26px 0 0 -34px;pointer-events:none;filter:drop-shadow(0 8px 14px rgba(0,0,0,.5))}.qc-boom-flash{position:fixed;z-index:99;width:180px;height:180px;margin:-90px 0 0 -90px;border-radius:50%;background:radial-gradient(circle,#fff 10%,#facc15 40%,#ef4444 70%,transparent 80%);animation:qcBoomPop .65s ease-out forwards;pointer-events:none}@keyframes qcBoomPop{0%{transform:scale(.2);opacity:1}50%{transform:scale(1.45);opacity:1}100%{transform:scale(1.9);opacity:0}}.qc-ring-face.is-scared .qc-ring-eye{width:34px;height:34px;background:#fff;box-shadow:0 0 0 2px #94a3b8,0 4px 12px rgba(0,0,0,.5);animation:qcScaredJitter .09s infinite alternate}.qc-ring-face.is-scared .qc-ring-eye::before{content:'';position:absolute;top:-11px;left:2px;width:28px;height:5px;border-radius:4px;background:#f8fafc;transform:rotate(-16deg)}.qc-ring-face.is-scared .qc-ring-eye:last-child::before{transform:rotate(16deg)}.qc-ring-face.is-scared .qc-ring-eye::after{width:9px;height:9px;top:13px;right:12px}.qc-ring-face.is-scared .qc-ring-mouth{width:34px;height:20px;border:3px solid #f8fafc;border-radius:45% 45% 50% 50%/60% 60% 40% 40%;background:#7f1d1d;margin-top:16px;animation:qcScaredJitter .08s infinite alternate}.qc-ring-face.is-crying .qc-ring-eye{height:6px;width:30px;background:#93c5fd;border-radius:99px;margin-top:24px;animation:none}.qc-ring-face.is-crying .qc-ring-eye::after{opacity:0}.qc-ring-face.is-crying .qc-ring-mouth{width:34px;height:20px;border:3px solid #f8fafc;border-radius:50% 50% 35% 35%;background:#991b1b;margin-top:18px;animation:qcCrySob .25s infinite alternate}.qc-ring-tear{position:absolute;top:52px;width:7px;height:14px;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;background:#38bdf8;box-shadow:0 0 8px #38bdf8;animation:qcTearFall .75s linear infinite;z-index:73}.qc-ring-tear.left{left:56px}.qc-ring-tear.right{right:56px;animation-delay:.35s}@keyframes qcCrySob{from{transform:scaleY(.85)}to{transform:scaleY(1.15)}}@keyframes qcTearFall{0%{transform:translateY(0);opacity:1}100%{transform:translateY(38px);opacity:0}}.qc-ring-sweat{position:absolute;top:16px;right:24px;font-size:24px;animation:qcSweatDrop .9s ease-in infinite;z-index:73}@keyframes qcScaredJitter{from{transform:translate(-1.8px,0)}to{transform:translate(1.8px,0)}}@keyframes qcSweatDrop{0%{transform:translateY(-4px);opacity:0}40%{opacity:1}100%{transform:translateY(14px);opacity:0}}.qc-ring-soot{position:absolute;inset:12px;border-radius:50%;background:radial-gradient(circle,rgba(15,23,42,.82) 25%,rgba(30,41,59,.45) 60%,transparent 75%);pointer-events:none;z-index:58;transition:opacity 1.2s ease}.qc-wisp{position:fixed;z-index:92;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;background:radial-gradient(circle,#ecfeff 15%,#22d3ee 50%,rgba(16,185,129,0) 75%);box-shadow:0 0 22px #22d3ee,0 0 42px #34d399;pointer-events:none;animation:qcWispPulse .45s ease-in-out infinite alternate}@keyframes qcWispPulse{from{transform:scale(.9)}to{transform:scale(1.18)}}.qc-giant-comet{position:fixed;top:14%;left:-260px;z-index:48;display:flex;align-items:center;pointer-events:none;filter:drop-shadow(0 0 18px rgba(253,224,71,.85))}.qc-giant-comet-tail{width:210px;height:16px;border-radius:99px;background:linear-gradient(90deg,transparent,rgba(56,189,248,.35),rgba(253,224,71,.85),#fff)}.qc-giant-comet-head{width:28px;height:28px;margin-left:-14px;border-radius:50%;background:radial-gradient(circle,#fff 30%,#fef08a 70%,#f59e0b);box-shadow:0 0 25px #fff,0 0 45px #facc15}.qc-thrown-hat{position:fixed;z-index:97;width:68px;height:52px;margin:-26px 0 0 -34px;pointer-events:none;filter:drop-shadow(0 8px 14px rgba(0,0,0,.5))}.qc-boom-flash{position:fixed;z-index:99;width:180px;height:180px;margin:-90px 0 0 -90px;border-radius:50%;background:radial-gradient(circle,#fff 10%,#facc15 40%,#ef4444 70%,transparent 80%);animation:qcBoomPop .65s ease-out forwards;pointer-events:none}@keyframes qcBoomPop{0%{transform:scale(.2);opacity:1}50%{transform:scale(1.45);opacity:1}100%{transform:scale(1.9);opacity:0}}.qc-ring-anger{position:absolute;top:24px;left:34px;font-size:32px;animation:qcAngerPulse .5s ease-in-out infinite alternate;z-index:72}@keyframes qcAngerPulse{from{transform:scale(.9) rotate(-8deg)}to{transform:scale(1.22) rotate(6deg)}}.qc-ring-hat{position:absolute;top:-44px;left:50%;width:96px;height:70px;transform:translateX(-46%) rotate(-14deg);filter:drop-shadow(0 6px 14px rgba(0,0,0,.55));z-index:68;animation:qcOhPop .45s cubic-bezier(.2,1.5,.4,1) both}.qc-ring-zzz-wrap{position:absolute;top:-46px;right:-62px;width:108px;height:96px;pointer-events:none;z-index:74}.qc-ring-zzz-wrap span{position:absolute;color:#60a5fa;font:900 30px/1 "Arial Rounded MT Bold",Inter,sans-serif;text-shadow:0 4px 16px rgba(56,189,248,.65);opacity:.15;animation:qcZzzStep 2.4s ease-in-out infinite}.qc-ring-zzz-wrap span:nth-child(1){left:4px;bottom:4px;font-size:30px;animation-delay:0s}.qc-ring-zzz-wrap span:nth-child(2){left:28px;bottom:26px;font-size:42px;animation-delay:.8s}.qc-ring-zzz-wrap span:nth-child(3){left:58px;bottom:52px;font-size:56px;animation-delay:1.6s}@keyframes qcZzzStep{0%,100%{opacity:.15;transform:scale(.88)}35%,60%{opacity:1;transform:scale(1.14)}}.student-score-wrap.is-hit-shake{animation:qcRingHitShake .55s cubic-bezier(.36,.07,.19,.97) both!important}@keyframes qcRingHitShake{0%,100%{transform:translateX(0) rotate(0deg)}18%{transform:translateX(-14px) rotate(-7deg)}36%{transform:translateX(13px) rotate(6deg)}54%{transform:translateX(-10px) rotate(-4deg)}72%{transform:translateX(8px) rotate(3deg)}88%{transform:translateX(-4px) rotate(-1deg)}}.qc-ring-bubble{position:absolute;top:-54px;left:50%;transform:translateX(-50%);display:inline-block;width:max-content;white-space:nowrap!important;letter-spacing:normal!important;padding:7px 14px;border-radius:15px;background:#38bdf8;color:#0f172a;font:800 12.5px/1.25 Inter,system-ui,sans-serif;box-shadow:0 6px 18px rgba(56,189,248,.45);z-index:85;animation:qcOhPop .3s ease both}.qc-throw-item{position:fixed;z-index:96;width:48px;height:48px;margin:-24px 0 0 -24px;pointer-events:none;filter:drop-shadow(0 8px 16px rgba(0,0,0,.55))}.qc-wind-gust{position:absolute;top:68%;left:50%;width:180px;height:90px;transform:translateX(-50%);border-radius:50%;border-top:4px dashed rgba(186,230,253,.85);animation:qcWindBlow .7s ease-out forwards;pointer-events:none;z-index:74}@keyframes qcWindBlow{0%{transform:translate(-50%,0) scale(.3);opacity:1}100%{transform:translate(-50%,160px) scale(2.4);opacity:0}}.qc-cam-flash{position:fixed;inset:0;z-index:98;background:#fff;pointer-events:none;animation:qcFlashFade .45s ease-out forwards}@keyframes qcFlashFade{from{opacity:.85}to{opacity:0}}.qc-fake-zero{position:fixed;z-index:88;font:700 44px/1 Georgia,serif;color:#22c55e;text-shadow:0 0 18px rgba(34,197,94,.75);pointer-events:none;transition:transform 1.1s cubic-bezier(.22,1,.36,1),opacity .3s}.qc-afk-digit.is-seesaw{animation:qcSeesawBounce .55s ease-in-out infinite alternate}@keyframes qcSeesawBounce{from{margin-top:0}to{margin-top:-22px}}.qc-afk-digit.is-balloon{transition:transform 2.2s cubic-bezier(.22,1,.36,1)!important}.qc-mini-hat{position:absolute;top:-28px;left:50%;width:48px;height:36px;transform:translateX(-50%) rotate(-10deg);pointer-events:none;z-index:90}.qc-afk-bird{position:absolute;top:-22px;left:50%;width:44px;height:34px;margin-left:-22px;z-index:10;pointer-events:none;animation:qcBirdLand .75s cubic-bezier(.2,1.4,.4,1) both}.qc-afk-bird-body{transform-origin:50% 80%;animation:qcBirdNest 2.2s ease-in-out infinite alternate}@keyframes qcBirdLand{0%{transform:translate(85px,-65px) rotate(-18deg) scale(.7);opacity:0}100%{transform:translate(0,0) rotate(0deg) scale(1);opacity:1}}@keyframes qcBirdNest{0%{transform:translateY(0) rotate(-3deg)}100%{transform:translateY(-2px) rotate(3deg)}}.qc-afk-orb{position:absolute;inset:-8px;z-index:6;pointer-events:none;animation:qcAfkSpin 7s linear infinite}.qc-afk-orb span{position:absolute;top:0;left:50%;width:12px;height:12px;margin-left:-6px;border-radius:50%;background:#38bdf8;box-shadow:0 0 12px #38bdf8,0 0 24px #7dd3fc}@keyframes qcAfkSpin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
@keyframes qcRingFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
@keyframes qcRingSpinFloat{0%{transform:rotate(-90deg)}100%{transform:rotate(270deg)}}
@keyframes qcScoreBob{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-5px) scale(1.035)}}
.qc-oh-bubble{position:absolute;top:-14px;right:-16px;z-index:12;padding:6px 13px;border-radius:16px 16px 16px 4px;background:#facc15;color:#0f172a;font:900 16px Inter,system-ui,sans-serif;box-shadow:0 8px 20px rgba(250,204,21,.45);animation:qcOhPop .35s cubic-bezier(.2,1.5,.4,1) both}
@keyframes qcOhPop{from{transform:scale(0) rotate(-15deg);opacity:0}to{transform:scale(1) rotate(6deg);opacity:1}}
.qc-kick-zero{display:inline-block;transition:transform .32s cubic-bezier(.3,1.5,.5,1)}
.qc-kick-zero.is-kicking{transform:translateX(-14px) rotate(-18deg) scale(1.15);color:#facc15}
.qc-split-comma{display:inline-block;color:#38bdf8;animation:qcCommaDrop .45s cubic-bezier(.2,1.4,.4,1) both}
@keyframes qcCommaDrop{from{transform:translateY(-36px) scale(1.5);opacity:0}to{transform:translateY(0) scale(1);opacity:1}}
.qc-guess-overlay{position:absolute;inset:0;z-index:25;display:grid;place-items:center;padding:18px;border-radius:24px;background:rgba(11,15,25,.94);backdrop-filter:blur(12px)}
.qc-guess-box{width:min(100%,420px);padding:24px;border:1px solid #38bdf8;border-radius:20px;background:#151a27;color:#f8fafc;text-align:center;box-shadow:0 20px 55px rgba(0,0,0,.55)}
.qc-guess-box h3{margin:0 0 8px;font:800 20px Inter,system-ui,sans-serif;color:#7dd3fc}
.qc-guess-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px}
.qc-guess-btn{min-height:46px;padding:0 12px;border:1px solid #334155;border-radius:12px;background:#1e293b;color:#f8fafc;font:800 14px Inter,system-ui,sans-serif;cursor:pointer;transition:transform .15s,border-color .15s,background .15s}
.qc-guess-btn:hover{transform:translateY(-2px);border-color:#38bdf8;background:#0f172a}
.qc-guess-msg{margin-top:14px;font:800 15px Inter,system-ui,sans-serif;min-height:22px}
.qc-comma-shift{display:inline-block;color:#38bdf8;font-weight:900;animation:qcCommaSlideLeft .55s cubic-bezier(.2,1.5,.4,1) both}
@keyframes qcCommaSlideLeft{0%{transform:translateX(26px) scale(1.35);color:#facc15}60%{transform:translateX(-4px) scale(1.15)}100%{transform:translateX(0) scale(1);color:inherit}}
.qc-hack-flash{animation:qcHackFlash .65s ease-out both}
@keyframes qcHackFlash{0%{box-shadow:0 0 0 0 rgba(255,255,255,.95),0 0 40px #22c55e;background:radial-gradient(circle,rgba(255,255,255,.85),rgba(34,197,94,.35) 60%,transparent 75%)}100%{box-shadow:0 0 55px 18px rgba(56,189,248,0),0 0 40px rgba(56,189,248,.16)}}
.qc-clock-face{position:relative;z-index:2;width:154px;height:154px;border-radius:50%;border:2px solid rgba(125,211,252,.45);background:radial-gradient(circle,#1e293b,#0f172a);box-shadow:inset 0 0 18px rgba(0,0,0,.65)}
.qc-clock-mark{position:absolute;left:50%;top:6px;width:2px;height:8px;margin-left:-1px;background:#64748b;transform-origin:50% 69px}
.qc-clock-mark.is-main{width:3px;height:11px;margin-left:-1.5px;background:#f8fafc}
.qc-clock-hand-hour{position:absolute;left:50%;bottom:50%;width:5px;height:40px;margin-left:-2.5px;border-radius:99px;background:#facc15;transform-origin:50% 100%;box-shadow:0 0 8px rgba(250,204,21,.5)}
.qc-clock-hand-min{position:absolute;left:50%;bottom:50%;width:3px;height:56px;margin-left:-1.5px;border-radius:99px;background:#38bdf8;transform-origin:50% 100%;box-shadow:0 0 8px rgba(56,189,248,.6)}
.qc-clock-center{position:absolute;left:50%;top:50%;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;background:#fff;box-shadow:0 0 6px #000}
.qc-clock-digital{position:absolute;left:50%;bottom:24px;transform:translateX(-50%);padding:2px 8px;border-radius:6px;background:rgba(15,23,42,.88);border:1px solid #334155;color:#7dd3fc;font:800 13px ui-monospace,Consolas,monospace;letter-spacing:.05em}
.score-fireworks span{width:var(--spark-w,10px)!important;height:var(--spark-h,16px)!important;border-radius:99px!important;box-shadow:0 0 10px var(--spark-color),0 0 20px var(--spark-color)!important;animation-duration:2.1s!important}
body.dark .timer{background:var(--qc-soft)!important;color:var(--qc-primary)!important;border:1px solid var(--qc-line)}
@media(max-width:760px){
  /* 1. Thanh điều hướng trên cùng gọn 1 hàng, không chiếm diện tích màn hình */
  .qc-student-header-inner{display:flex!important;flex-direction:row!important;align-items:center!important;justify-content:space-between!important;height:56px!important;min-height:56px!important;padding:0!important;gap:8px!important}
  .qc-student-brand small{display:none!important}
  .qc-student-site-nav{width:auto!important;display:flex!important;gap:3px!important;overflow-x:auto!important}
  .qc-student-site-nav a{padding:6px 8px!important;font-size:11px!important;white-space:nowrap!important;border-radius:8px!important}

  /* 2. Khu vực đề thi & thẻ thông tin thu gọn để thấy câu hỏi ngay */
  main{padding:12px 10px 88px!important}
  body.result-mode main{padding-bottom:32px!important}
  .head{padding:14px 13px!important;border-radius:16px!important;margin-bottom:12px!important}
  .head h1{font-size:19px!important;line-height:1.25!important;margin-bottom:4px!important}
  .student-exam-meta,#studentHeaderNote{font-size:11.5px!important;margin:3px 0!important}

  /* 3. Thanh công cụ học sinh gọn 2 hàng */
  .toolbar{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:6px!important;margin-top:10px!important}
  .toolbar label{display:grid!important;gap:3px!important;font-size:10.5px!important}
  .toolbar select{margin-left:0!important;width:100%!important;min-height:36px!important;font-size:11.5px!important;padding:0 26px 0 9px!important}
  .toolbar .timer,.toolbar .streak-pill{grid-column:auto!important;display:flex!important;align-items:center!important;justify-content:center!important;min-height:36px!important;font-size:11.5px!important;padding:4px 8px!important}
  .toolbar .sound-button{min-height:38px!important;font-size:11.5px!important}
  .toolbar #submit{min-height:38px!important;font-size:12px!important}

  /* 4. Bảng điều hướng câu hỏi nhỏ gọn */
  .navigator{padding:11px 12px!important;border-radius:15px!important}
  .nav-head{margin-bottom:8px!important}
  .nav-head h2{font-size:14px!important}
  .nav-list{grid-template-columns:repeat(7,1fr)!important;gap:5px!important}
  .nav-button{min-height:34px!important;font-size:12px!important;border-radius:8px!important}

  /* 5. Thẻ câu hỏi & đáp án tối ưu cảm ứng ngón cái */
  .sheet{padding:14px 12px!important;border-radius:16px!important}
  .question-card legend{font-size:15.5px!important;line-height:1.45!important;margin-bottom:12px!important}
  .media{max-height:210px!important;border-radius:11px!important}
  .choices{gap:8px!important}
  .choice{padding:11px 12px!important;border-radius:12px!important;font-size:13.5px!important;min-height:48px!important;align-items:center!important}
  .choice input{width:18px!important;height:18px!important;margin-top:0!important;flex:none!important}
  .tf-st{padding:10px!important;border-radius:12px!important;gap:8px!important}
  .tf-toggle{width:100%!important;display:grid!important;grid-template-columns:1fr 1fr!important;gap:8px!important}
  .tf-toggle label{justify-content:center!important;min-height:40px!important;padding:6px 10px!important;font-size:13px!important}

  /* 6. Thanh Trước / Sau ghim cố định dưới đáy màn hình điện thoại như App thi */
  body:not(.all-mode):not(.result-mode) .single-nav{
    position:fixed!important;left:0!important;right:0!important;bottom:0!important;z-index:450!important;
    margin:0!important;padding:10px 12px calc(10px + env(safe-area-inset-bottom,0px))!important;
    background:rgba(11,16,28,.94)!important;backdrop-filter:blur(14px)!important;
    border-top:1px solid var(--qc-line,#30384c)!important;
    box-shadow:0 -8px 26px rgba(0,0,0,.38)!important;
  }
  .single-nav button{min-height:44px!important;font-size:13.5px!important;font-weight:800!important;border-radius:12px!important}

  /* 7. Cổng nhập thông tin học sinh & Bảng xếp hạng gọn đẹp */
  .identity-gate{padding:12px!important}
  .identity-card{padding:20px 16px!important;border-radius:18px!important}
  .identity-card h2{font-size:21px!important}
}
`;

  const featureFlags=(allowRetake?1:0)|(retakeTargetEnabled?2:0)|(hasAnyPerQ?4:0)|(trackSpeedOn?8:0)|(afkWarnOn?16:0)|(shuffleEnabled?32:0)|(antiCheatEnabled?64:0)|(antiCopyEnabled?128:0)|(antiScreenshotEnabled?256:0)|(antiScreenshotWm?512:0)|(requireStudentEmail?1024:0)|(antiScreenshotSpot?2048:0)|(strictBan4On?4096:0);
  const js=
    "var assignmentId="+safeJson(assignmentId)+",teacherId="+safeJson(TEACHER_CODE)+",appsScriptUrl="+safeJson(appsScriptUrl)+",assignedClassCode="+safeJson(effectiveClassCode)+",rosterClasses="+safeJson(pickedClasses.length>1?pickedClasses:[])+",encryptedRoster="+safeJson(hasActiveRoster?encryptedRoster:null)+",rosterHasDob="+safeJson(hasActiveRoster&&rosterHasDob)+",requiredExamPasswordHash="+safeJson(examPasswordHash)+",questions=[],fl="+featureFlags+",settings={points:"+safeJson(points)+",tfBreakdown:"+safeJson(config.tfBreakdown||{1:0.1,2:0.25,3:0.5,4:1})+",maxScore:"+max+",duration:"+duration+",view:"+safeJson(studentView)+",reveal:"+safeJson(answerReveal)+",allowRetake:!!(fl&1),retakeTargetEnabled:!!(fl&2),retakeTargetScore:"+(Number(config.retakeTargetScore)||8)+",perQuestionTimer:(fl&4)?"+safeJson(hasAnyPerQ?perQConfig:null)+":null,trackQuestionSpeed:!!(fl&8),afkWarnEnabled:!!(fl&16),afkWarnSeconds:"+(Number(config.afkWarnSeconds)||45)+",shuffle:!!(fl&32),antiCheat:!!(fl&64),strictBan4Enabled:!!(fl&4096),antiCopy:!!(fl&128),antiScreenshot:!!(fl&256),antiScreenshotWatermark:!!(fl&512),antiScreenshotSpotlight:!!(fl&2048),requireStudentEmail:!!(fl&1024),requireEmail:!!(fl&1024),lockMode:"+safeJson(config.lockMode||'UNLOCKED')+",lockAt:"+safeJson(config.lockMode==='LOCKED'?(config.lockAt||''):'')+",accessMode:"+safeJson(config.accessMode||'PUBLIC')+",variantConfig:"+safeJson(config.variantConfig||settings.variantConfig||null)+"};if(settings.antiCopy){document.addEventListener('contextmenu',function(e){if(!e.target.closest('input,textarea'))e.preventDefault();});document.addEventListener('keydown',function(e){if((e.ctrlKey||e.metaKey)&&['c','C','x','X','a','A','u','U','s','S'].indexOf(e.key)>=0&&!e.target.closest('input,textarea'))e.preventDefault();});}"+
  "document.querySelectorAll('[data-enc]').forEach(function(f){try{var d=JSON.parse(decodeURIComponent(escape(atob(f.getAttribute('data-enc')))));f.removeAttribute('data-enc');f.dataset.answer=typeof d.a==='object'?JSON.stringify(d.a):String(d.a);if(d.t!==undefined)f.dataset.answerText=String(d.t);f.dataset.exp=JSON.stringify(d.e||[]);}catch(e){}});"+
  "if(Array.isArray(rosterClasses)&&rosterClasses.length>1){var oldCls=document.getElementById('studentClass');if(oldCls){var sel=document.createElement('select');sel.id='studentClass';sel.required=true;sel.style.cssText='width:100%;height:46px;padding:0 12px;border:1px solid #44516b;border-radius:11px;background:#0b0d14;color:#fff;font:inherit';var dOpt=document.createElement('option');dOpt.value='';dOpt.textContent='-- Chọn lớp của bạn --';sel.append(dOpt);rosterClasses.forEach(function(c){var o=document.createElement('option');o.value=c;o.textContent='Lớp '+c;sel.append(o);});oldCls.replaceWith(sel);if(typeof studentClassInput!=='undefined')studentClassInput=sel;}}"+
  "function qcPickDuplicateStudentModal(matches,cls){return new Promise(function(resolve){var old=document.getElementById('qcDupStuModal');if(old)old.remove();var ov=document.createElement('div');ov.id='qcDupStuModal';ov.style.cssText='position:fixed;inset:0;z-index:999999;display:grid;place-items:center;padding:18px;background:rgba(3,7,18,.82);backdrop-filter:blur(7px);font:14px/1.5 Inter,system-ui,sans-serif';var card=document.createElement('section');card.style.cssText='width:min(100%,440px);padding:24px;border:1px solid #38bdf8;border-radius:20px;background:#151a27;color:#f8fafc;box-shadow:0 24px 70px rgba(0,0,0,.6)';card.innerHTML='<h2 style=\"margin:0 0 8px;color:#7dd3fc;font-size:19px\">Phát hiện trùng tên trong lớp '+cls+'</h2><p style=\"margin:0 0 14px;color:#cbd5e1;font-size:13px\">Lớp bạn có nhiều bạn trùng tên. Hãy bấm chọn đúng <b>STT & Ngày sinh</b> của mình:</p>';var list=document.createElement('div');list.style.cssText='display:grid;gap:8px;margin-bottom:14px';matches.forEach(function(m){var b=document.createElement('button');b.type='button';b.textContent=m.label;b.style.cssText='min-height:44px;padding:10px 14px;border:1px solid #475569;border-radius:11px;background:#1e293b;color:#fff;font-weight:750;text-align:left;cursor:pointer';b.onmouseover=function(){b.style.borderColor='#38bdf8';};b.onmouseout=function(){b.style.borderColor='#475569';};b.onclick=function(){ov.remove();resolve(m.val);};list.append(b);});var cancel=document.createElement('button');cancel.type='button';cancel.textContent='Quay lại sửa tên';cancel.style.cssText='width:100%;min-height:40px;border:1px solid #475569;border-radius:10px;background:transparent;color:#94a3b8;cursor:pointer';cancel.onclick=function(){ov.remove();resolve(null);};card.append(list,cancel);ov.append(card);document.body.append(ov);});}"+
  "function qcResetStudentIdentity(){window.__QC_PACK_AUTOSTART=false;qcStartingStudent=false;var ni=document.getElementById('studentName'),ci=document.getElementById('studentClass'),f=document.getElementById('identityForm');if(ni){ni.readOnly=false;ni.disabled=false;}if(ci&&!assignedClassCode){ci.readOnly=false;ci.disabled=false;}if(f){var sub=f.querySelector('button[type=\"submit\"]');if(sub){sub.disabled=false;sub.textContent='Bắt đầu làm bài';}var note=f.querySelector('p');if(note)note.textContent='Chỉnh sửa lại họ tên hoặc lớp của bạn rồi nhấn Bắt đầu làm bài.';}if(ni){ni.focus();ni.select();}}"+

  qcPasswordFallbackHash.toString()+";"+qcPasswordHash.toString()+";"+
  "var examPasswordWrap=document.querySelector('#examPasswordWrap'),examPasswordField=document.querySelector('#examPasswordInput');if(examPasswordWrap){examPasswordWrap.hidden=!requiredExamPasswordHash;if(examPasswordField)examPasswordField.required=!!requiredExamPasswordHash;}"+
  "var studentExamPasswordToggle=document.querySelector('#toggleStudentExamPasswordBtn');if(examPasswordField&&studentExamPasswordToggle){studentExamPasswordToggle.addEventListener('click',function(){var reveal=examPasswordField.type==='password';examPasswordField.type=reveal?'text':'password';studentExamPasswordToggle.classList.toggle('is-visible',reveal);studentExamPasswordToggle.setAttribute('aria-label',reveal?'Ẩn mật khẩu':'Hiện mật khẩu');studentExamPasswordToggle.title=reveal?'Ẩn mật khẩu':'Hiện mật khẩu';});}"+
"var root=document.querySelector('.questions'),cards=[].slice.call(document.querySelectorAll('[data-card]')),qcShuffleKey='quizcraft-shuffle-'+assignmentId;function qcApplyShuffleOrder(order){if(!settings.shuffle||!root)return;var orig=[].slice.call(root.querySelectorAll('[data-card]'));if(!order||order.length!==orig.length){var secTypes=['multiple','truefalse','short','essay'],idxs=[];secTypes.forEach(function(tp){var grp=orig.map(function(_,i){return i;}).filter(function(i){return orig[i].dataset.type===tp;});for(var i=grp.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=grp[i];grp[i]=grp[j];grp[j]=t;}idxs=idxs.concat(grp);});var rest=orig.map(function(_,i){return i;}).filter(function(i){return secTypes.indexOf(orig[i].dataset.type)<0;});idxs=idxs.concat(rest);order=idxs.map(function(idx){var f=orig[idx],optOrder=[];if(f.dataset.type==='multiple'||f.dataset.type==='truefalse'){var n=f.querySelectorAll(f.dataset.type==='multiple'?'.choice':'.tf-st').length;for(var k=0;k<n;k++)optOrder.push(k);for(var a=optOrder.length-1;a>0;a--){var b=Math.floor(Math.random()*(a+1));var tmp=optOrder[a];optOrder[a]=optOrder[b];optOrder[b]=tmp;}}return{q:idx,o:optOrder};});}try{localStorage.setItem(qcShuffleKey,JSON.stringify(order));}catch(e){}order.forEach(function(item,newIdx){var f=orig[item.q];if(!f)return;f.dataset.index=String(newIdx);var leg=f.querySelector('.question-heading');if(leg)leg.innerHTML=leg.innerHTML.replace(/^\\d+/,String(newIdx+1));var star=f.querySelector('[data-star]');if(star)star.dataset.star=String(newIdx);var conf=f.querySelector('[data-confirm]');if(conf)conf.dataset.confirm=String(newIdx);if(f.dataset.type==='multiple'&&Array.isArray(item.o)&&item.o.length){var box=f.querySelector('.choices'),opts=[].slice.call(f.querySelectorAll('.choice')),exps=[];try{exps=JSON.parse(f.dataset.exp||'[]');}catch(e){}var oldAns=Number(f.dataset.answer),newExps=[];item.o.forEach(function(oldK,k){var el=opts[oldK];if(!el)return;var letter=String.fromCharCode(65+k),inp=el.querySelector('input');if(inp){inp.name='q'+newIdx;inp.value=String(k);}var bTag=el.querySelector('.qc-opt-letter');if(bTag){bTag.textContent=letter+'.';}else{var txt=el.querySelector('span > span')||el.querySelector('span');if(txt){var cleaned=txt.innerHTML.replace(/^(?:\\s|<[^>]+>)*[A-D]\\s*[.)]\\s*/i,'');txt.innerHTML=letter+'. '+cleaned;}}if(oldK===oldAns)f.dataset.answer=String(k);newExps.push(exps[oldK]||'');if(box)box.appendChild(el);});f.dataset.exp=JSON.stringify(newExps);}else if(f.dataset.type==='truefalse'){var tfBox=f.querySelector('.tf-statements'),rows=[].slice.call(f.querySelectorAll('.tf-st')),oldTfAns=[];try{oldTfAns=JSON.parse(f.dataset.answer||'[]');}catch(e){}var tfOrder=(Array.isArray(item.o)&&item.o.length===rows.length)?item.o:rows.map(function(_,idx2){return idx2;}),newTfAns=[];tfOrder.forEach(function(oldJ,j){var row=rows[oldJ];if(!row)return;row.dataset.stIndex=String(j);var tag=row.querySelector('.tf-stt');if(tag)tag.textContent=String.fromCharCode(97+j);row.querySelectorAll('input').forEach(function(inp){inp.name='q'+newIdx+'_s'+j;});newTfAns[j]=!!oldTfAns[oldJ];if(tfBox)tfBox.appendChild(row);});f.dataset.answer=JSON.stringify(newTfAns);}else{var inp2=f.querySelector('input[type=text],textarea');if(inp2)inp2.name='q'+newIdx;}root.appendChild(f);});cards=[].slice.call(document.querySelectorAll('[data-card]'));}(function(){if(!settings.shuffle)return;var savedOrder=null;try{savedOrder=JSON.parse(localStorage.getItem(qcShuffleKey)||'null');}catch(e){}qcApplyShuffleOrder(savedOrder);})();"+String.raw`(function(){var vc=settings.variantConfig;if(!vc||!vc.enabled||!root)return;var orig=[].slice.call(root.querySelectorAll('[data-card]'));if(!orig.length)return;var vKey='qc-var-'+assignmentId,st=null;try{st=JSON.parse(localStorage.getItem(vKey)||'null');}catch(e){}if(!st||!st.code||!Array.isArray(st.plan)){var code=(vc.variantPrefix||'MĐ')+'-'+Math.floor(1000+Math.random()*9000);var h=1779033703^code.length;for(var c=0;c<code.length;c++){h=Math.imul(h^code.charCodeAt(c),3432918353);h=(h<<13)|(h>>>19);}var rng=function(){h=Math.imul(h^(h>>>16),2246822507);h=Math.imul(h^(h>>>13),3266489909);return((h^=h>>>16)>>>0)/4294967296;};var shuf=function(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(rng()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}return a;};var plan=[];['multiple','truefalse','short','essay'].forEach(function(tp){var grp=orig.map(function(_,i){return i;}).filter(function(i){return orig[i].dataset.type===tp;});if(!grp.length)return;grp=shuf(grp);var tk=parseInt((vc.counts&&vc.counts[tp])||0,10);if(tk>0&&tk<grp.length)grp=grp.slice(0,tk);grp.forEach(function(idx){var f=orig[idx],oo=[];if(tp==='multiple'||tp==='truefalse'){var n=f.querySelectorAll(tp==='multiple'?'.choice':'.tf-st').length;for(var k=0;k<n;k++)oo.push(k);if(oo.length>1)oo=shuf(oo);}plan.push({q:idx,o:oo});});});st={code:code,plan:plan};try{localStorage.setItem(vKey,JSON.stringify(st));}catch(e){}}window.__QC_ACTIVE_VARIANT_CODE=st.code;var keep={};st.plan.forEach(function(p){keep[p.q]=1;});orig.forEach(function(el,idx){if(!keep[idx])el.remove();});st.plan.forEach(function(item,newIdx){var f=orig[item.q];if(!f)return;f.dataset.index=String(newIdx);var leg=f.querySelector('.question-heading');if(leg)leg.innerHTML=leg.innerHTML.replace(/^\d+/,String(newIdx+1));var star=f.querySelector('[data-star]');if(star)star.dataset.star=String(newIdx);var conf=f.querySelector('[data-confirm]');if(conf)conf.dataset.confirm=String(newIdx);if(f.dataset.type==='multiple'&&item.o.length){var box=f.querySelector('.choices'),opts=[].slice.call(f.querySelectorAll('.choice')),exps=[];try{exps=JSON.parse(f.dataset.exp||'[]');}catch(e){}var oldAns=Number(f.dataset.answer),newExps=[];item.o.forEach(function(oldK,k){var el=opts[oldK];if(!el)return;var ltr=String.fromCharCode(65+k),inp=el.querySelector('input');if(inp){inp.name='q'+newIdx;inp.value=String(k);}var bTag=el.querySelector('.qc-opt-letter');if(bTag)bTag.textContent=ltr+'.';if(oldK===oldAns)f.dataset.answer=String(k);newExps.push(exps[oldK]||'');if(box)box.appendChild(el);});f.dataset.exp=JSON.stringify(newExps);}else if(f.dataset.type==='truefalse'){var tfBox=f.querySelector('.tf-statements'),rows=[].slice.call(f.querySelectorAll('.tf-st')),oldTf=[];try{oldTf=JSON.parse(f.dataset.answer||'[]');}catch(e){}var newTf=[];item.o.forEach(function(oldJ,j){var row=rows[oldJ];if(!row)return;row.dataset.stIndex=String(j);var tag=row.querySelector('.tf-stt');if(tag)tag.textContent=String.fromCharCode(97+j);row.querySelectorAll('input').forEach(function(inp){inp.name='q'+newIdx+'_s'+j;});newTf[j]=!!oldTf[oldJ];if(tfBox)tfBox.appendChild(row);});f.dataset.answer=JSON.stringify(newTf);}else{var inp2=f.querySelector('input[type=text],textarea');if(inp2)inp2.name='q'+newIdx;}root.appendChild(f);});cards=[].slice.call(document.querySelectorAll('[data-card]'));var navEl=document.querySelector('.nav-list');if(navEl)navEl.innerHTML=cards.map(function(_,i){return '<button type="button" class="nav-button" data-jump="'+i+'">'+(i+1)+'</button>';}).join('');var note=document.getElementById('studentHeaderNote');if(note&&!document.getElementById('qcVarBadge')){var bg=document.createElement('div');bg.id='qcVarBadge';bg.innerHTML='📋 Mã đề: <strong>'+st.code+'</strong>';bg.style.cssText='display:inline-flex;align-items:center;gap:6px;background:rgba(56,189,248,.14);color:#7dd3fc;border:1px solid rgba(56,189,248,.4);padding:4px 12px;border-radius:999px;font-size:13px;font-weight:700;margin:6px 0';note.parentNode.insertBefore(bg,note);}})();`+"var mode=settings.view,reveal=settings.reveal,current=0,submitted=false,reviewMode=false,flagged=new Set(),locked=new Set(),timer=settings.duration*60,clock=null,soundOn=true,elapsedSeconds=0;"+
"var root=document.querySelector('.questions'),cards=[].slice.call(document.querySelectorAll('[data-card]')),nav=document.querySelector('.nav-list'),viewMode=document.querySelector('#viewMode'),statusEl=document.querySelector('#status'),resultEl=document.querySelector('#result'),prevBtn=document.querySelector('#prev'),nextBtn=document.querySelector('#next'),submitBtn=document.querySelector('#submit'),submitAllBtn=document.querySelector('#submitAll'),timerNode=document.querySelector('#timer'),examLayout=document.querySelector('#examLayout'),studentResultScreen=document.querySelector('#studentResultScreen'),studentScore=document.querySelector('#studentScore'),studentScoreArc=document.querySelector('#studentScoreArc'),studentScoreWrap=document.querySelector('#studentScoreWrap'),studentScoreCaption=document.querySelector('#studentScoreCaption'),studentResultMessage=document.querySelector('#studentResultMessage'),studentResultStats=document.querySelector('#studentResultStats'),studentPie=document.querySelector('#studentPie'),studentPieCenter=document.querySelector('#studentPieCenter'),studentPieLegend=document.querySelector('#studentPieLegend'),studentColumnChart=document.querySelector('#studentColumnChart'),studentResultFootnote=document.querySelector('#studentResultFootnote'),studentHeaderNote=document.querySelector('#studentHeaderNote'),streakNode=document.querySelector('#streak'),reviewLegend=document.querySelector('#reviewLegend'),navHelp=document.querySelector('#navHelp'),reviewAnswersBtn=document.querySelector('#reviewAnswersBtn'),retakeStudentBtn=document.querySelector('#retakeStudentBtn'),backToResultsBtn=document.querySelector('#backToResultsBtn');if(streakNode)streakNode.hidden=reveal!=='per-question';"+
"function card(i){return cards[i];}"+
"function stopCardMedia(f){if(!f)return;f.querySelectorAll('audio,video').forEach(function(m){try{m.pause();}catch(e){}try{m.currentTime=0;}catch(e){}});}"+
"function stopAllQuestionMedia(){cards.forEach(function(f){stopCardMedia(f);});}"+
"var renderRichText="+renderRichText.toString()+";"+
"function textHtml(v){return renderRichText(v);}"+
"function tfAnswers(f){var out=[];for(var j=0;j<4;j++){var c=f.querySelector('input[name=\"q'+f.dataset.index+'_s'+j+'\"]:checked');out.push(c?c.value:undefined);}return out;}"+
"function valueOf(i){var f=card(i);if(f.dataset.type==='truefalse')return tfAnswers(f);var r=f.querySelector('input:checked'),t=f.querySelector('input[type=text],textarea');return r?r.value:t?t.value:'';}"+
"function answered(i){var f=card(i),v=valueOf(i);if(f.dataset.type==='truefalse'){if(reveal==='per-question')return locked.has(i);return [].slice.call(f.querySelectorAll('.tf-st')).every(function(row){return v[Number(row.dataset.stIndex)]!==undefined;});}return String(v).trim()!=='';}"+
"function normalizeShortAnswer(v){var s=String(v==null?'':v).normalize('NFKC').replace(/\\u2212/g,'-').replace(/[⁄／]/g,'/').toLocaleLowerCase(),choice=s.trim().match(/^([a-d])\\s*[.)]\\s*\\1\\s*[.)](?:\\s*.*)?$/i);if(choice)return choice[1].toLocaleLowerCase();return s.replace(/[\\s\\u200B\\uFEFF]+/g,'');}"+
"function shortAnswerRational(v){if(typeof BigInt!=='function'||v.length>120)return null;var zero=BigInt(0),one=BigInt(1),ten=BigInt(10);function reduce(n,d){if(d===zero)return null;if(d<zero){n=-n;d=-d;}var a=n<zero?-n:n,b=d;while(b!==zero){var t=a%b;a=b;b=t;}var g=a===zero?one:a;return{n:n/g,d:d/g};}function decimal(s){var m=s.match(/^([+-]?)(?:(\\d+)(?:\\.(\\d*))?|\\.(\\d+))$/);if(!m)return null;var whole=m[2]||'0',fraction=m[3]!==undefined?m[3]:(m[4]||''),n=BigInt((whole+fraction).replace(/^0+(?=\\d)/,'')||'0'),d=one;for(var i=0;i<fraction.length;i++)d*=ten;if(m[1]==='-')n=-n;return reduce(n,d);}var p=v.split('/');if(p.length===1)return decimal(v.replace(',','.'));if(p.length!==2)return null;var a=decimal(p[0].replace(',','.')),b=decimal(p[1].replace(',','.'));if(!a||!b||b.n===zero)return null;return reduce(a.n*b.d,a.d*b.n);}"+
"function shortAnswerNumber(v){function parse(s){return /^[+-]?(?:\\d+(?:[.,]\\d*)?|[.,]\\d+)$/.test(s)?Number(s.replace(',','.')):null;}var p=v.split('/');if(p.length===1){var n=parse(p[0]);return Number.isFinite(n)?n:null;}if(p.length!==2)return null;var a=parse(p[0]),b=parse(p[1]);if(a===null||b===null||b===0)return null;var n=a/b;return Number.isFinite(n)?n:null;}"+
"function shortAnswerMatches(a,b){var x=normalizeShortAnswer(a),y=normalizeShortAnswer(b);if(!x||!y)return false;if(typeof BigInt!=='function'){var xv=shortAnswerNumber(x),yv=shortAnswerNumber(y);if(xv!==null||yv!==null)return xv!==null&&yv!==null&&xv===yv;}var nx=shortAnswerRational(x),ny=shortAnswerRational(y);if(nx&&ny)return nx.n===ny.n&&nx.d===ny.d;if(nx||ny)return false;return x===y;}"+
"function tfCorrect(f,v){try{var ans=JSON.parse(f.dataset.answer);}catch(e){return 0;}var m=0;[].slice.call(f.querySelectorAll('.tf-st')).forEach(function(row){var j=Number(row.dataset.stIndex);if(v[j]===String(ans[j]))m++;});return m;}"+
"function earned(i){var f=card(i),pts=Number(f.dataset.points)||0,v=valueOf(i);if(f.dataset.type==='essay')return 0;if(f.dataset.type==='truefalse'){if(reveal==='per-question'&&!locked.has(i))return 0;var totalSt=f.querySelectorAll('.tf-st').length,ok=tfCorrect(f,v);if(ok<=0||totalSt<=0)return 0;if(totalSt<4)return (ok/totalSt)*pts;var tfMap=settings.tfBreakdown||{1:0.1,2:0.25,3:0.5,4:1};var maxMap=Number(tfMap[4])||1;return maxMap>0?(Number(tfMap[ok]||0)/maxMap)*pts:0;}if(f.dataset.type==='short')return shortAnswerMatches(v,f.dataset.answer)?pts:0;return v===f.dataset.answer?pts:0;}"+
"function fullyCorrect(i){var f=card(i),v=valueOf(i);if(f.dataset.type==='truefalse'){if(reveal==='per-question'&&!locked.has(i))return false;var total=f.querySelectorAll('.tf-st').length;return total>0&&tfCorrect(f,v)===total;}if(f.dataset.type==='essay')return false;if(f.dataset.type==='short')return shortAnswerMatches(v,f.dataset.answer);return v===f.dataset.answer;}"+
"function streakStats(){if(reveal!=='per-question')return{current:0,best:0};var last=-1;cards.forEach(function(f,i){if(answered(i))last=i;});var run=0,best=0;for(var i=0;i<=last;i++){if(answered(i)&&fullyCorrect(i))run++;else run=0;if(run>best)best=run;}return{current:run,best:best};}"+
"function updateStreak(){var stats=streakStats();if(streakNode){streakNode.hidden=reveal!=='per-question';if(reveal==='per-question')streakNode.textContent='Chuỗi đúng: '+stats.current;}return stats;}"+
"function showTimer(){if(!timerNode)return;if(submitted){timerNode.textContent='⏱️ Đã làm: '+elapsedTimeText(elapsedSeconds);return;}timerNode.textContent=settings.duration?('⏱️ '+String(Math.max(0,Math.floor(timer/60))).padStart(2,'0')+':'+String(Math.max(0,timer%60)).padStart(2,'0')):('⏱️ Đã làm: '+elapsedTimeText(elapsedSeconds));}"+
"function updateNav(){var doneCount=0;cards.forEach(function(f,i){var b=nav.querySelectorAll('[data-jump]')[i],done=answered(i),essay=f.dataset.type==='essay';if(done)doneCount++;if(!b)return;b.classList.toggle('is-answered',done);b.classList.toggle('is-flagged',flagged.has(i));b.classList.toggle('is-review-correct',reviewMode&&!essay&&fullyCorrect(i));b.classList.toggle('is-review-wrong',reviewMode&&!essay&&done&&!fullyCorrect(i));b.classList.toggle('is-review-pending',reviewMode&&(essay||!done));b.textContent=String(i+1);});var allDone=!reviewMode&&!submitted&&cards.length>0&&doneCount===cards.length;[submitBtn,submitAllBtn].forEach(function(btn){if(!btn)return;btn.classList.toggle('is-complete',allDone);btn.classList.toggle('is-incomplete',!submitted&&!reviewMode&&!allDone);});if(prevBtn)prevBtn.disabled=current===0;if(nextBtn){nextBtn.disabled=false;var isSubmitStep=!reviewMode&&current===cards.length-1;nextBtn.textContent=reviewMode?(current===cards.length-1?'Cuối':'Sau'):(isSubmitStep?'Nộp bài':'Sau');nextBtn.classList.toggle('submit-button',isSubmitStep);nextBtn.classList.toggle('is-complete',isSubmitStep&&allDone);nextBtn.classList.toggle('is-incomplete',isSubmitStep&&!allDone);}if(statusEl)statusEl.textContent=(reviewMode?'Đang xem lại · ':'Đã làm ')+doneCount+'/'+cards.length+' câu';if(navHelp)navHelp.hidden=reviewMode;if(reviewLegend)reviewLegend.hidden=!reviewMode;updateStreak();}"+
"function setMode(m){mode=m;if(viewMode)viewMode.value=mode;document.body.classList.toggle('all-mode',mode==='all');cards.forEach(function(f,i){f.hidden=mode==='single'&&i!==current;});if(submitBtn)submitBtn.hidden=mode==='all';if(mode==='all'&&!mediaActiveCard)mediaActiveCard=card(current);updateNav();var target=card(current);if(target){if(mode==='all')target.scrollIntoView({behavior:'smooth',block:'start'});else target.scrollIntoView({block:'nearest'});}}"+
"var mediaScrollRaf=0,mediaActiveCard=null;function checkVisibleQuestionMedia(){mediaScrollRaf=0;if(mode!=='all'||submitted||reviewMode)return;var line=window.innerHeight*.42,chosen=card(current),best=Infinity;cards.forEach(function(f){var r=f.getBoundingClientRect(),d=line<r.top?r.top-line:line>r.bottom?line-r.bottom:0;if(d<best){best=d;chosen=f;}});if(chosen&&chosen!==mediaActiveCard){if(mediaActiveCard)stopCardMedia(mediaActiveCard);mediaActiveCard=chosen;}}window.addEventListener('scroll',function(){if(!mediaScrollRaf)mediaScrollRaf=requestAnimationFrame(checkVisibleQuestionMedia);},{passive:true});"+
"function showFeedback(i,force){if(reveal==='none')return;var f=card(i),box=f.querySelector('.feedback');box.innerHTML='';box.hidden=true;if(!force&&!answered(i))return;if(f.dataset.type==='essay'){box.innerHTML='<p>Câu tự luận cần được tự xem và chấm.</p>';box.hidden=false;return;}var good=fullyCorrect(i),html='';if(f.dataset.type==='truefalse'){var total=f.querySelectorAll('.tf-st').length,ok=tfCorrect(f,valueOf(i));html='<strong>'+(good?'Chính xác!':'Đúng '+ok+'/'+total+' phát biểu.')+'</strong>';if(!good){try{var ans=JSON.parse(f.dataset.answer);var right=[].slice.call(f.querySelectorAll('.tf-st')).map(function(row){var j=Number(row.dataset.stIndex);return String.fromCharCode(97+j)+'. '+(ans[j]?'Đúng':'Sai');}).join(' · ');html+='<p>Đáp án đúng: '+right+'</p>';}catch(e){}}f.querySelectorAll('.tf-st').forEach(function(row,j){var c=row.querySelector('input:checked'),note=row.querySelector('.tf-st-note');try{var arr=JSON.parse(f.dataset.answer),j=Number(row.dataset.stIndex),right=c&&String(arr[j])===c.value;if(c){row.classList.add(right?'correct-st':'wrong-st');note.textContent=right?'Bạn chọn đúng.':'Đáp án đúng: '+(arr[j]?'Đúng':'Sai');note.className='tf-st-note '+(right?'right':'wrong');}else if(reviewMode){note.textContent='Chưa trả lời · Đáp án: '+(arr[j]?'Đúng':'Sai');note.className='tf-st-note wrong';}}catch(e){}});}else{html='<strong>'+(good?'Chính xác!':'Chưa đúng.')+'</strong>';if(!good)html+='<p>Đáp án đúng: '+(f.dataset.type==='multiple'?String.fromCharCode(65+Number(f.dataset.answer))+'. '+textHtml(f.dataset.answerText):f.dataset.answer==='true'?'Đúng':textHtml(f.dataset.answer))+'</p>';if(f.dataset.type==='multiple'||f.dataset.type==='truefalse'){f.querySelectorAll('.choice').forEach(function(c){var inp=c.querySelector('input');if(inp.value===f.dataset.answer)c.classList.add('correct');if(inp.checked&&!good)c.classList.add('incorrect');});}}try{var exps=JSON.parse(f.dataset.exp||'[]'),exp='';if(f.dataset.type==='multiple'){var v=valueOf(i);exp=exps[Number(v)]||exps[Number(f.dataset.answer)]||'';}else exp=exps[0]||'';if(exp)html+='<p>Giải thích: '+textHtml(exp)+'</p>';try{var ims=JSON.parse(f.dataset.expMedia||'[]');html+=ims.map(function(m){return '<img class=\"media\" src=\"'+m.url+'\" alt=\"\">';}).join('');}catch(e){}}catch(e){}box.innerHTML=html;box.classList.toggle('wrong',!good);box.hidden=false;}"+
"function handleChange(i){if(locked.has(i))return;updateNav();saveProgress();}"+
"function go(i){var next=Math.max(0,Math.min(cards.length-1,i));if(next!==current)stopCardMedia(card(current));current=next;mediaActiveCard=card(current);setMode(mode);saveProgress();}"+
"function scoreTextColor(fraction){var f=Math.max(0,Math.min(1,Number(fraction)||0)),r,g,b;if(f<=.5){var t=f/.5;r=Math.round(239+(234-239)*t);g=Math.round(68+(179-68)*t);b=Math.round(68+(8-68)*t);}else{var t2=(f-.5)/.5;r=Math.round(234+(34-234)*t2);g=Math.round(179+(197-179)*t2);b=Math.round(8+(94-8)*t2);}return 'rgb('+r+','+g+','+b+')';}"+
"function createScoreAudio(finalFraction){if(!soundOn||finalFraction<=0)return{tick:function(){},finish:function(){},cancel:function(){}};try{var C=window.AudioContext||window.webkitAudioContext;if(!C)return{tick:function(){},finish:function(){},cancel:function(){}};var ctx=new C();if(ctx.state==='suspended')ctx.resume().catch(function(){});var closed=false;function clamp(v){return Math.max(0,Math.min(1,Number(v)||0));}return{tick:function(fraction){if(closed)return;var now=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(280+Math.pow(clamp(fraction),.9)*740,now);g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(.14,now+.008);g.gain.exponentialRampToValueAtTime(.0001,now+.065);o.connect(g);g.connect(ctx.destination);o.start(now);o.stop(now+.075);},finish:function(){if(closed)return;closed=true;var now=ctx.currentTime;[1046.5,1318.5,1568,2093].forEach(function(freq,i){var at=now+i*.065,o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(freq,at);g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(.22,at+.01);g.gain.exponentialRampToValueAtTime(.0001,at+.38);o.connect(g);g.connect(ctx.destination);o.start(at);o.stop(at+.4);});window.setTimeout(function(){try{ctx.close();}catch(e){}},1200);},cancel:function(){if(closed)return;closed=true;try{ctx.close();}catch(e){}}};}catch(e){return{tick:function(){},finish:function(){},cancel:function(){}};}}"+
"function animateScore(node,target,maxScore,forceMode){\n  if(!node)return;\n  if(window.__qcScoreAnimId)cancelAnimationFrame(window.__qcScoreAnimId);\n  target=Math.max(0,Number(target)||0);\n  maxScore=Math.max(.01,Number(maxScore)||10);\n  var ringSvg=studentScoreWrap&&studentScoreWrap.querySelector('.student-score-ring');\n  if(studentScoreWrap){\n    studentScoreWrap.classList.remove('is-settled','qc-hack-flash');\n    studentScoreWrap.style.filter='';\n    var oldB=studentScoreWrap.querySelector('.qc-oh-bubble');if(oldB)oldB.remove();\n    var oldC=studentScoreWrap.querySelector('.qc-clock-face');if(oldC)oldC.remove();\n  }\n  node.style.display='';if(ringSvg)ringSvg.style.transform='';\n  var arc=studentScoreArc,circ=2*Math.PI*96,finalFraction=Math.max(0,Math.min(1,target/maxScore)),audio=createScoreAudio(finalFraction),lastStep=-1,settled=false;\n  if(arc){arc.style.strokeDasharray=String(circ);arc.style.strokeDashoffset=String(circ);arc.style.stroke='url(#studentScoreGradient)';}\n  function drawArc(fraction,val){\n    if(!arc)return;\n    if(val<=0){arc.style.stroke='#ef4444';arc.style.strokeDashoffset=String(circ*0.92);}\n    else{arc.style.stroke='url(#studentScoreGradient)';arc.style.strokeDashoffset=String(circ*(1-Math.max(0.06,Math.min(1,fraction))));}\n  }\n  function updateVisual(value,withSound,descending){\n    var fraction=Math.max(0,Math.min(1,value/maxScore));\n    node.textContent=value.toFixed(2).replace('.',',');node.style.color=scoreTextColor(fraction);drawArc(fraction,value);\n    var step=Math.floor(value*18);\n    if(withSound&&(descending?step<lastStep:step>lastStep)){lastStep=step;audio.tick(fraction);}\n  }\n  function showBubble(txt){\n    if(!studentScoreWrap)return;\n    var old=studentScoreWrap.querySelector('.qc-oh-bubble');if(old)old.remove();\n    var b=document.createElement('div');b.className='qc-oh-bubble';b.textContent=txt;studentScoreWrap.append(b);\n  }\n  function complete(withFlash,keepBubble){\n    if(settled)return;settled=true;window.__qcScoreAnimId=0;\n    if(studentScoreWrap){\n      studentScoreWrap.style.filter='';\n      if(!keepBubble){var old=studentScoreWrap.querySelector('.qc-oh-bubble');if(old)old.remove();}\n      var oldC=studentScoreWrap.querySelector('.qc-clock-face');if(oldC)oldC.remove();\n    }\n    node.style.display='';node.style.textShadow='0 4px 20px rgba(0,0,0,.45)';if(ringSvg)ringSvg.style.transform='';\n    updateVisual(target,false);\n    if(studentScoreWrap){studentScoreWrap.classList.add('is-settled');if(withFlash)studentScoreWrap.classList.add('qc-hack-flash');}\n    if(target>0){launchFireworks(studentScoreWrap);audio.finish();}else{audio.cancel();}\n  }\n  if(target<=0){audio.cancel();updateVisual(0,false);return;}\n  if(target>=maxScore-1e-6){showBubble('Điểm tuyệt đối! 🏆');complete(true,true);return;}\n  if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches){complete(false);return;}\n  var pool=[];\n  if(maxScore-target>0.3)pool.push(0);\n  pool.push(1);if(target>=2)pool.push(2);pool.push(3);if(maxScore<=12)pool.push(4);\n  var swapped=Number(target.toFixed(2).split('.').reverse().join('.'));\n  if(Math.abs(swapped-target)>=0.15&&swapped<=maxScore*1.5)pool.push(5);\n  pool.push(6,7,8);\n  var mode=Number.isInteger(forceMode)?forceMode:pool[Math.floor(Math.random()*pool.length)];\n  if(mode===8){\n    var t8=0,halfVal=target*0.52;\n    function f8(now){\n      if(settled)return;if(!t8)t8=now;var dt=now-t8;\n      if(dt<1000){var p=dt/1000;updateVisual(halfVal*p,true,false);window.__qcScoreAnimId=requestAnimationFrame(f8);}\n      else if(dt<3000){if(!node.dataset.sleepy){node.dataset.sleepy='1';showBubble('Ơ... buồn ngủ quá 😴 zZz');}node.textContent=halfVal.toFixed(2).replace('.',',')+(Math.floor(dt/350)%2===0?' 💤':'');window.__qcScoreAnimId=requestAnimationFrame(f8);}\n      else if(dt<3900){if(node.dataset.sleepy==='1'){node.dataset.sleepy='2';showBubble('Á! Quên tính tiếp! 😳');tone();}var p2=(dt-3000)/900,v2=halfVal+(target-halfVal)*(1-Math.pow(1-p2,2.5));updateVisual(v2,true,false);window.__qcScoreAnimId=requestAnimationFrame(f8);}\n      else{delete node.dataset.sleepy;complete(false);}\n    }\n    window.__qcScoreAnimId=requestAnimationFrame(f8);return;\n  }\n  if(mode===0){\n    var minOver=Math.min(maxScore,target+0.3),overshoot=minOver+Math.random()*(maxScore-minOver),t0=0;\n    function f0(now){\n      if(settled)return;if(!t0)t0=now;var dt=now-t0;\n      if(dt<1300){var p=dt/1300,v=overshoot*(1-Math.pow(1-p,2.4));updateVisual(v,true,false);window.__qcScoreAnimId=requestAnimationFrame(f0);}\n      else if(dt<2300){if(!studentScoreWrap.querySelector('.qc-oh-bubble')){showBubble('Oh! Hơi quá đà... 😅');tone();}window.__qcScoreAnimId=requestAnimationFrame(f0);}\n      else if(dt<3250){var p2=(dt-2300)/950,v2=overshoot+(target-overshoot)*(1-Math.pow(1-p2,2.1));updateVisual(v2,true,true);window.__qcScoreAnimId=requestAnimationFrame(f0);}\n      else complete(false);\n    }\n    window.__qcScoreAnimId=requestAnimationFrame(f0);return;\n  }\n  if(mode===1){\n    var big=target*10,t1=0;\n    function f1(now){\n      if(settled)return;if(!t1)t1=now;var dt=now-t1;\n      if(dt<1350){var p=dt/1350,v=big*(1-Math.pow(1-p,2.8)),frac=Math.min(1,(v/10)/maxScore);node.textContent=v.toFixed(1).replace('.',',');node.style.color=scoreTextColor(frac);drawArc(frac,v/10);var st=Math.floor(v*2);if(st>lastStep){lastStep=st;audio.tick(frac);}window.__qcScoreAnimId=requestAnimationFrame(f1);}\n      else if(dt<2350){if(!node.dataset.commaWarn){node.dataset.commaWarn='1';showBubble('Ê nhầm chỗ rồi! 🤭');tone();}window.__qcScoreAnimId=requestAnimationFrame(f1);}\n      else if(dt<3100){if(!node.dataset.commaMoved){node.dataset.commaMoved='1';var parts=target.toFixed(2).split('.');node.innerHTML=''+parts[0]+'<span class=\"qc-comma-shift\">,'+parts[1]+'</span>';node.style.color=scoreTextColor(finalFraction);drawArc(finalFraction,target);tone();}window.__qcScoreAnimId=requestAnimationFrame(f1);}\n      else{delete node.dataset.commaWarn;delete node.dataset.commaMoved;complete(false);}\n    }\n    window.__qcScoreAnimId=requestAnimationFrame(f1);return;\n  }\n  if(mode===2){\n    var maxFake=Math.max(1,Math.floor(target)-1),lowFake=target>=2?(1+Math.floor(Math.random()*maxFake)):Math.max(0.1,target*0.4),t2=0;\n    function f2(now){\n      if(settled)return;if(!t2)t2=now;var dt=now-t2;\n      if(dt<1200){var p=dt/1200,v=lowFake*(1-Math.pow(1-p,2.4));updateVisual(v,true,false);window.__qcScoreAnimId=requestAnimationFrame(f2);}\n      else if(dt<2200){if(!studentScoreWrap.querySelector('.qc-oh-bubble')){showBubble('Hình như có gì đó sai sai 🤔');tone();}window.__qcScoreAnimId=requestAnimationFrame(f2);}\n      else if(dt<3100){var p2=(dt-2200)/900,v2=lowFake+(target-lowFake)*(1-Math.pow(1-p2,2.4));updateVisual(v2,true,false);window.__qcScoreAnimId=requestAnimationFrame(f2);}\n      else complete(false);\n    }\n    window.__qcScoreAnimId=requestAnimationFrame(f2);return;\n  }\n  if(mode===3){\n    var t3=0,dur3=2900,angle=-90,lastSpin=0;\n    if(arc){arc.style.stroke='url(#studentRainbowGradient)';arc.style.strokeDashoffset='0';}\n    function f3(now){\n      if(settled)return;if(!t3)t3=now;var dt=now-t3,p=Math.min(1,dt/dur3);\n      angle+=4+Math.pow(1-p,1.6)*38;if(ringSvg)ringSvg.style.transform='rotate('+angle+'deg)';\n      var interval=45+Math.pow(p,2.4)*260;\n      if(dt-lastSpin>=interval){\n        lastSpin=dt;\n        var randVal=p>0.88?target:(Math.random()*maxScore);\n        var randFrac=Math.min(1,randVal/maxScore);\n        node.textContent=randVal.toFixed(2).replace('.',',');\n        node.style.color=scoreTextColor(randFrac);\n        audio.tick(randFrac);\n      }\n      if(p<1)window.__qcScoreAnimId=requestAnimationFrame(f3);else complete(true);\n    }\n    window.__qcScoreAnimId=requestAnimationFrame(f3);return;\n  }\n  if(mode===4&&studentScoreWrap){\n    node.style.display='none';\n    var clockEl=document.createElement('div');clockEl.className='qc-clock-face';\n    for(var m=0;m<12;m++){var mk=document.createElement('span');mk.className='qc-clock-mark'+(m%3===0?' is-main':'');mk.style.transform='rotate('+(m*30)+'deg)';clockEl.append(mk);}\n    var hHand=document.createElement('div');hHand.className='qc-clock-hand-hour';\n    var mHand=document.createElement('div');mHand.className='qc-clock-hand-min';\n    var dot=document.createElement('div');dot.className='qc-clock-center';\n    var digi=document.createElement('div');digi.className='qc-clock-digital';digi.textContent='12:00';clockEl.append(hHand,mHand,dot,digi);studentScoreWrap.append(clockEl);\n    var scoreInt=Math.floor(target),scoreDec=Math.round((target-scoreInt)*100);\n    if(scoreDec>=100){scoreInt+=1;scoreDec=0;}\n    var targetHours=scoreInt%12,totalClockMins=scoreInt*60+scoreDec,t4=0,lastMinTick=-1;\n    function f4(now){\n      if(settled)return;if(!t4)t4=now;var dt=now-t4,p=Math.min(1,dt/4000),ease=1-Math.pow(1-p,2.3),curMins=totalClockMins*ease;\n      mHand.style.transform='rotate('+(curMins*6)+'deg)';\n      var hRatio=p<1?(curMins/60):(targetHours+scoreDec/60);hHand.style.transform='rotate('+(hRatio*30)+'deg)';\n      var curH=Math.floor(curMins/60),curM=Math.round(curMins%60);if(curM>=60){curH+=1;curM=0;}\n      if(p>=1){curH=scoreInt;curM=scoreDec;}\n      var dispH=p===0?12:curH;digi.textContent=String(dispH).padStart(2,'0')+':'+String(curM).padStart(2,'0');\n      drawArc(finalFraction*ease,target*ease);\n      var stepTick=Math.floor(curMins/15);if(stepTick>lastMinTick){lastMinTick=stepTick;audio.tick(finalFraction*ease);}\n      if(dt<4000)window.__qcScoreAnimId=requestAnimationFrame(f4);else if(dt<5000)window.__qcScoreAnimId=requestAnimationFrame(f4);else complete(false);\n    }\n    window.__qcScoreAnimId=requestAnimationFrame(f4);return;\n  }\n  if(mode===5){\n    var t5=0;\n    function f5(now){\n      if(settled)return;if(!t5)t5=now;var dt=now-t5;\n      if(dt<1250){var p=dt/1250,v=swapped*(1-Math.pow(1-p,2.5));updateVisual(v,true,false);window.__qcScoreAnimId=requestAnimationFrame(f5);}\n      else if(dt<2250){if(!studentScoreWrap.querySelector('.qc-oh-bubble')){showBubble('Hình như sai vị trí rồi 🙃');tone();}window.__qcScoreAnimId=requestAnimationFrame(f5);}\n      else if(dt<3050){var p2=(dt-2250)/800,v2=swapped+(target-swapped)*(1-Math.pow(1-p2,2.2));updateVisual(v2,true,v2<swapped);window.__qcScoreAnimId=requestAnimationFrame(f5);}\n      else complete(false);\n    }\n    window.__qcScoreAnimId=requestAnimationFrame(f5);return;\n  }\n  if(mode===6){\n    var t6=0,blackout=false;\n    function f6(now){\n      if(settled)return;if(!t6)t6=now;var dt=now-t6;\n      if(dt<1100){var v=(target*0.62)*(dt/1100);updateVisual(v,true,false);window.__qcScoreAnimId=requestAnimationFrame(f6);}\n      else if(dt<3100){if(!blackout){blackout=true;if(studentScoreWrap)studentScoreWrap.style.filter='brightness(0.18)';showBubble('Ơ mất điện rồi... 🔌');tone();}window.__qcScoreAnimId=requestAnimationFrame(f6);}\n      else if(dt<4050){if(studentScoreWrap)studentScoreWrap.style.filter='';var p=(dt-3100)/950,v2=(target*0.62)+(target*0.38)*(1-Math.pow(1-p,2.5));updateVisual(v2,true,false);window.__qcScoreAnimId=requestAnimationFrame(f6);}\n      else complete(false);\n    }\n    window.__qcScoreAnimId=requestAnimationFrame(f6);return;\n  }\n  var t7=0,fakeMax=99.99,lagGlyphs=['99e9','NaN','E+99','9,9e9','Inf'];\n  function f7(now){\n    if(settled)return;if(!t7)t7=now;var dt=now-t7;\n    if(dt<1200){var p=dt/1200,e=1-Math.pow(1-p,2.4),v=fakeMax*e,frac=Math.min(1,v/maxScore);node.textContent=p>0.65&&Math.floor(dt/75)%2===0?lagGlyphs[Math.floor(dt/75)%lagGlyphs.length]:v.toFixed(2).replace('.',',');node.style.color=scoreTextColor(frac);drawArc(frac,v);var st=Math.floor(v*0.5);if(st>lastStep){lastStep=st;audio.tick(frac);}window.__qcScoreAnimId=requestAnimationFrame(f7);}\n    else if(dt<2200){if(!studentScoreWrap.querySelector('.qc-oh-bubble')){showBubble('Khoan... máy tính bị lag! 😵‍💫');tone();}node.textContent=Math.floor(dt/90)%2===0?'99e9':'99,99';window.__qcScoreAnimId=requestAnimationFrame(f7);}\n    else if(dt<3250){var p2=(dt-2200)/1050,v2=fakeMax+(target-fakeMax)*(1-Math.pow(1-p2,2.1)),vis=Math.min(99.99,v2),frac2=Math.min(1,vis/maxScore);node.textContent=vis.toFixed(2).replace('.',',');node.style.color=scoreTextColor(frac2);drawArc(frac2,vis);var st2=Math.floor(vis*0.5);if(st2<lastStep){lastStep=st2;audio.tick(frac2);}window.__qcScoreAnimId=requestAnimationFrame(f7);}\n    else complete(false);\n  }\n  window.__qcScoreAnimId=requestAnimationFrame(f7);\n}"+
"function launchFireworks(container){if(!container)return;var old=container.querySelector('.score-fireworks');if(old)old.remove();var layer=document.createElement('div');layer.className='score-fireworks';layer.setAttribute('aria-hidden','true');var colors=['#ef4444','#f97316','#facc15','#84cc16','#22c55e','#38bdf8','#a78bfa','#fb7185','#fff'];var sparkCount=document.body.dataset.graphics==='low'?24:90;for(var i=0;i<sparkCount;i++){var ring=i%3,angle=Math.PI*2*i/(sparkCount/3)+ring*.2,distance=(ring===0?82:ring===1?125:165)+(i%5)*10,particle=document.createElement('span');particle.style.setProperty('--spark-x',Math.cos(angle)*distance+'px');particle.style.setProperty('--spark-y',(Math.sin(angle)*distance+24)+'px');particle.style.setProperty('--spark-r',(240+(i%5)*130)+'deg');particle.style.setProperty('--spark-color',colors[i%colors.length]);particle.style.setProperty('--spark-w',(6+(i%3)*3)+'px');particle.style.setProperty('--spark-h',(10+(i%4)*3)+'px');particle.style.setProperty('--spark-delay',(ring*.09+(i%5)*.015)+'s');layer.append(particle);}container.append(layer);window.setTimeout(function(){layer.remove();},2500);}"+
"function elapsedTimeText(value){var s=Math.max(0,Math.floor(Number(value)||0)),h=Math.floor(s/3600),m=Math.floor((s%3600)/60),r=s%60;return h?String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')+':'+String(r).padStart(2,'0'):String(m).padStart(2,'0')+':'+String(r).padStart(2,'0');}"+
  "var jsonpSerial=0;\nfunction appsScriptRequest(params){if(window.__qcSupabaseBridge){var sb=window.__qcSupabaseBridge(params);if(sb){var ms=location.protocol==='file:'?3000:(params&&params.action==='examAccess'?6000:10000);return Promise.race([sb,new Promise(function(_,rej){setTimeout(function(){rej(new Error('network timeout'));},ms);})]);}}return new Promise(function(resolve,reject){if(!appsScriptUrl){reject(new Error('Chưa cấu hình Google Sheets.'));return;}var endpoint;try{endpoint=new URL(appsScriptUrl);}catch(e){reject(new Error('URL Apps Script không hợp lệ.'));return;}var callback='qcStudentCallback_'+Date.now().toString(36)+'_'+(++jsonpSerial),script=document.createElement('script'),done=false;function cleanup(){if(done)return;done=true;clearTimeout(timer);delete window[callback];script.remove();}var timer=setTimeout(function(){cleanup();reject(new Error('Apps Script không phản hồi.'));},15000);window[callback]=function(data){cleanup();resolve(data);};Object.keys(params).forEach(function(key){endpoint.searchParams.set(key,String(params[key]==null?'':params[key]));});endpoint.searchParams.set('callback',callback);script.onerror=function(){cleanup();reject(new Error('Không thể kết nối Apps Script.'));};script.src=endpoint.toString();document.head.append(script);});}\n"+String.raw`function studentGuestId(){try{var id=localStorage.getItem('quiz-craft-guest-id-v1');if(!id){id='GUEST-'+(window.crypto&&crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random());localStorage.setItem('quiz-craft-guest-id-v1',id);}return id;}catch(e){return 'GUEST-'+Date.now().toString(36)+Math.random().toString(36).slice(2);}}
var studentAuthStorageKey='quiz-craft-auth-session-v1',studentRememberEmailKey='quiz-craft-last-student-email-v1';
function setStudentAuthMode(mode){studentAuthMode=mode==='register'||mode==='forgot'?mode:'login';var reg=studentAuthMode==='register',forgot=studentAuthMode==='forgot';if(studentAuthTitle)studentAuthTitle.textContent=reg?'Tạo tài khoản học sinh':forgot?'Khôi phục mật khẩu':'Đăng nhập bằng Email';if(studentAuthNameWrap)studentAuthNameWrap.hidden=!reg;if(studentAuthOtpWrap)studentAuthOtpWrap.hidden=!reg&&!forgot;if(studentAuthSendOtpBtn)studentAuthSendOtpBtn.hidden=!reg&&!forgot;if(studentAuthForgotBtn)studentAuthForgotBtn.hidden=reg||forgot;if(studentAuthSwitchBtn)studentAuthSwitchBtn.hidden=forgot;if(studentAuthSwitchBtn)studentAuthSwitchBtn.textContent=reg?'Đã có tài khoản? Đăng nhập':'Chưa có tài khoản? Đăng ký';if(studentAuthPasswordText)studentAuthPasswordText.textContent=forgot?'Mật khẩu mới':'Mật khẩu';if(studentAuthPassword)studentAuthPassword.autocomplete=studentAuthMode==='login'?'current-password':'new-password';if(studentAuthEmail&&!reg&&!forgot&&!studentPendingReauth&&!studentAuthEmail.value){try{studentAuthEmail.value=localStorage.getItem(studentRememberEmailKey)||'';}catch(e){}}if(studentAuthSubmitBtn)studentAuthSubmitBtn.textContent=reg?'Xác minh và tạo tài khoản':forgot?'Xác minh OTP và đổi mật khẩu':'Đăng nhập';if(studentAuthOtp)studentAuthOtp.value='';if(studentAuthError){studentAuthError.textContent='';studentAuthError.hidden=true;}studentOtpId='';}
function syncStudentAuthUI(){var authenticated=!!(studentAccountSession&&studentAccountSession.sessionToken),authRequired=!!settings.requireEmail;if(studentAuthOpenBtn)studentAuthOpenBtn.hidden=true;if(studentAuthSection)studentAuthSection.hidden=!authRequired||authenticated;if(identityForm)identityForm.hidden=(authRequired&&!authenticated);if(studentAccountBar)studentAccountBar.hidden=!authenticated;if(studentAccountLabel&&authenticated)studentAccountLabel.textContent='Đã đăng nhập: '+(studentAccountSession.email||studentAccountSession.name||'Tài khoản');if(studentNameLabel)studentNameLabel.hidden=!!(settings.requireEmail&&authenticated);if(studentNameInput){if(authenticated&&studentAccountSession.name)studentNameInput.value=studentAccountSession.name;studentNameInput.readOnly=!!(settings.requireEmail&&authenticated);studentNameInput.required=!(settings.requireEmail&&authenticated);}if(studentEmailInput){studentEmailInput.readOnly=authenticated;if(authenticated)studentEmailInput.value=studentAccountSession.email||'';}if(identityForm){var heading=identityForm.querySelector('h2'),help=identityForm.querySelector('p:not(.resume-hint)');if(settings.requireEmail&&authenticated){if(heading)heading.textContent='Chọn lớp để bắt đầu';if(help)help.textContent=assignedClassCode?'Tài khoản đã xác thực. Nhấn nút bên dưới để vào bài thi.':'Tài khoản đã xác thực. Hãy nhập lớp của bạn để vào bài thi.';}else if(!settings.requireEmail&&!studentPendingReauth){if(heading)heading.textContent='Bắt đầu bài tập';if(help)help.textContent='Điền họ tên và lớp để bắt đầu làm bài.';}}}
async function restoreStudentAuth(){try{var raw=localStorage.getItem(studentAuthStorageKey),saved=raw?JSON.parse(raw):null;if(saved&&saved.sessionToken){var live=await appsScriptRequest({action:'session',sessionToken:saved.sessionToken,guestId:saved.guestId||''});if(live&&live.ok&&live.authenticated){studentAccountSession=Object.assign({},saved,live.session,{sessionToken:saved.sessionToken});}else{localStorage.removeItem(studentAuthStorageKey);studentAccountSession=null;}}}catch(e){studentAccountSession=null;}if(studentAccountSession&&studentNameInput){studentNameInput.value=studentAccountSession.name||studentNameInput.value;if(studentEmailInput)studentEmailInput.value=studentAccountSession.email||'';}syncStudentAuthUI();}
async function logoutStudentAuth(){if(!studentAccountSession||!studentAccountSession.sessionToken)return;if(!await window.confirm('Bạn có chắc chắn muốn đăng xuất khỏi tài khoản học sinh này không?'))return;try{await appsScriptRequest({action:'logout',sessionToken:studentAccountSession.sessionToken,guestId:studentAccountSession.guestId||''});}catch(e){window.alert('Không thể đăng xuất do lỗi kết nối. Hãy thử lại.');return;}try{localStorage.removeItem(studentAuthStorageKey);}catch(e){}studentAccountSession=null;studentAuthManualOpen=false;if(studentNameInput){studentNameInput.value='';studentNameInput.readOnly=false;}if(studentClassInput&&!assignedClassCode)studentClassInput.value='';syncStudentAuthUI();}
async function sendStudentAuthOtp(){try{var email=studentAuthEmail&&studentAuthEmail.value.trim().toLowerCase(),name=studentAuthName&&studentAuthName.value.trim(),password=studentAuthPassword&&studentAuthPassword.value;if(!email)throw new Error('Hãy nhập Email hợp lệ.');if(studentAuthMode==='register'&&!name)throw new Error('Hãy nhập họ tên.');if(!password||password.length<8||password.length>128)throw new Error('Mật khẩu phải có từ 8 đến 128 ký tự.');var purpose=studentAuthMode==='register'?'register':'reset_password',result=await appsScriptRequest({action:'requestOtp',email:email,role:'HOCSINH',purpose:purpose,displayName:name||'',guestId:studentGuestId()});if(!result||!result.ok)throw new Error(result&&result.error||'Không gửi được OTP.');studentOtpId=result.otpId;if(studentAuthOtpWrap)studentAuthOtpWrap.hidden=false;if(studentAuthOtp)studentAuthOtp.focus();if(studentAuthError){studentAuthError.hidden=false;studentAuthError.textContent='Đã gửi OTP đến Email. Mã có hiệu lực 5 phút.';}}catch(e){if(studentAuthError){studentAuthError.hidden=false;studentAuthError.textContent=e.message||'Không gửi được OTP.';}}}
function studentGoogleCredential(response){
  var credential=String(response&&response.credential||'');
  if(!credential){if(studentAuthError){studentAuthError.hidden=false;studentAuthError.textContent='Google không trả về mã xác thực.';}return;}
  appsScriptRequest({action:'googleLogin',idToken:credential,role:'HOCSINH',guestId:studentGuestId()}).then(function(result){
    if(!result||!result.ok)throw new Error(result&&result.error||'Đăng nhập Google thất bại.');
    if(!result.session||!result.sessionToken)throw new Error('API Google chưa trả về phiên học sinh hợp lệ.');
    studentAccountSession=Object.assign({},result.session,{sessionToken:result.sessionToken,guestId:result.session.guestId||studentGuestId()});
    localStorage.setItem(studentAuthStorageKey,JSON.stringify(studentAccountSession));
    if(studentAuthEmail)studentAuthEmail.value=studentAccountSession.email||'';
    try{localStorage.setItem(studentRememberEmailKey,studentAccountSession.email||'');}catch(e){}
    var wasGoogleReauth=!!studentPendingReauth,prevGoogleClass=studentClass||String(studentClassInput&&studentClassInput.value||'').trim();
    studentAuthManualOpen=false;
    if(wasGoogleReauth){var st=readAntiCheatState();st.count=0;st.lockedUntil=0;st.needsReauth=false;st.lastEventAt=Date.now();writeAntiCheatState(st);studentPendingReauth=false;qcResetAttemptForReauth();}
    syncStudentAuthUI();
    if(assignedClassCode){if(studentClassInput)studentClassInput.value=assignedClassCode;if(!window.__QC_PACK_CAPTURE_PROFILE)startStudent();}
    else if(wasGoogleReauth&&prevGoogleClass){if(studentClassInput)studentClassInput.value=prevGoogleClass;startStudent();}
    else if(studentAuthError){studentAuthError.hidden=false;studentAuthError.textContent='Đăng nhập Google thành công. Hãy chọn lớp để bắt đầu.';}
  }).catch(function(error){if(studentAuthError){studentAuthError.hidden=false;studentAuthError.textContent=error.message||'Không thể đăng nhập Google.';}});
}
function initStudentGoogleAuth(){
  var wrap=document.getElementById('studentGoogleAuthWrap'),mount=document.getElementById('studentGoogleAuthMount');
  if(!wrap||!mount||!settings.requireEmail)return;
  wrap.hidden=false;
  var clientId=String((window.QUIZ_CRAFT_CONFIG&&window.QUIZ_CRAFT_CONFIG.googleClientId)||'');
  if(!clientId.endsWith('.apps.googleusercontent.com')){
    var note=document.getElementById('studentGoogleAuthNote');if(note)note.textContent='Chưa cấu hình Google OAuth Client ID.';return;
  }
  var attempts=0;
  function render(){
    if(!window.google||!google.accounts||!google.accounts.id)return false;
    google.accounts.id.initialize({client_id:clientId,callback:studentGoogleCredential,auto_select:false});
    google.accounts.id.renderButton(mount,{type:'standard',shape:'rectangular',theme:'outline',size:'large',text:'continue_with',locale:'vi',width:280});
    var note=document.getElementById('studentGoogleAuthNote');if(note)note.textContent='Dùng tài khoản Google để đăng nhập học sinh.';
    return true;
  }
  (function wait(){if(render()||attempts++>30)return;setTimeout(wait,250);})();
}
async function submitStudentAuth(event){if(event)event.preventDefault();try{var email=studentAuthEmail&&studentAuthEmail.value.trim().toLowerCase(),password=studentAuthPassword&&studentAuthPassword.value,name=studentAuthName&&studentAuthName.value.trim(),guestId=studentGuestId(),wasReauth=!!studentPendingReauth,previousClass=studentClass||String(studentClassInput&&studentClassInput.value||'').trim();if(!email)throw new Error('Hãy nhập Email.');if(studentAuthMode==='login'){if(!password)throw new Error('Hãy nhập mật khẩu.');var result=await appsScriptRequest({action:'login',email:email,password:password,guestId:guestId});if(!result||!result.ok)throw new Error(result&&result.error||'Email hoặc mật khẩu không đúng.');if(!result.session||!result.sessionToken)throw new Error('API đăng nhập trả về thiếu phiên đăng nhập. Hãy kiểm tra Apps Script deployment.');studentAccountSession=Object.assign({},result.session,{sessionToken:result.sessionToken,guestId:result.session.guestId||guestId});}else{if(password.length<8||password.length>128)throw new Error('Mật khẩu phải có từ 8 đến 128 ký tự.');if(!studentOtpId)throw new Error('Hãy nhấn “Gửi OTP” trước.');var purpose=studentAuthMode==='register'?'register':'reset_password';var verified=await appsScriptRequest({action:'verifyOtp',email:email,role:'HOCSINH',purpose:purpose,otpId:studentOtpId,otp:studentAuthOtp.value.trim(),password:password,displayName:name||'',guestId:guestId});if(!verified||!verified.ok)throw new Error(verified&&verified.error||'OTP không hợp lệ.');studentOtpId='';if(verified.passwordReset){setStudentAuthMode('login');if(studentAuthEmail)studentAuthEmail.value=email;if(studentAuthPassword)studentAuthPassword.value='';if(studentAuthError){studentAuthError.hidden=false;studentAuthError.textContent='Đổi mật khẩu thành công. Hãy đăng nhập bằng mật khẩu mới.';}return;}if(!verified.session||!verified.sessionToken)throw new Error('API đăng ký trả về thiếu phiên đăng nhập. Hãy kiểm tra Apps Script deployment.');studentAccountSession=Object.assign({},verified.session,{sessionToken:verified.sessionToken,guestId:verified.session.guestId||guestId});}localStorage.setItem(studentAuthStorageKey,JSON.stringify(studentAccountSession));try{localStorage.setItem(studentRememberEmailKey,email);}catch(e){}studentAuthManualOpen=false;if(wasReauth){var state=readAntiCheatState();state.count=0;state.lockedUntil=0;state.needsReauth=false;state.lastEventAt=Date.now();writeAntiCheatState(state);studentPendingReauth=false;qcResetAttemptForReauth();}if(studentNameInput)studentNameInput.value=studentAccountSession.name||studentNameInput.value;if(studentEmailInput)studentEmailInput.value=studentAccountSession.email||'';syncStudentAuthUI();if(assignedClassCode){if(studentClassInput)studentClassInput.value=assignedClassCode;startStudent();return;}if(wasReauth&&previousClass){if(studentClassInput)studentClassInput.value=previousClass;startStudent();return;}if(studentAuthError){studentAuthError.hidden=false;studentAuthError.textContent='Đăng nhập thành công. Hãy chọn lớp bên dưới để bắt đầu bài thi.';}if(studentClassInput)studentClassInput.focus();}catch(e){if(studentAuthError){studentAuthError.hidden=false;studentAuthError.textContent=e.message||'Không thể đăng nhập.';}}}
function qcResetAttemptForReauth(){try{if(storageKey)localStorage.removeItem(storageKey);}catch(e){}if(settings.shuffle){try{localStorage.removeItem(qcShuffleKey);}catch(e){}qcApplyShuffleOrder(null);}attemptId=createAttemptId();submitted=false;reviewMode=false;flagged.clear();locked.clear();current=0;timer=settings.duration*60;elapsedSeconds=0;cards.forEach(function(f){f.querySelectorAll('input').forEach(function(x){x.checked=false;x.disabled=false;if(x.type==='text')x.value='';});f.querySelectorAll('textarea').forEach(function(x){x.value='';x.disabled=false;});var fb=f.querySelector('.feedback');if(fb){fb.hidden=true;fb.innerHTML='';fb.classList.remove('wrong');}f.querySelectorAll('.choice').forEach(function(x){x.classList.remove('correct','incorrect');});f.querySelectorAll('.tf-st').forEach(function(x){x.classList.remove('correct-st','wrong-st');var note=x.querySelector('.tf-st-note');if(note){note.textContent='';note.className='tf-st-note';}});var star=f.querySelector('[data-star]');if(star){star.textContent='☆';star.classList.remove('is-starred');star.setAttribute('aria-pressed','false');}});showTimer();updateNav();}
function forceStudentReauth(){pauseExamClock();stopAllQuestionMedia();studentPendingReauth=true;studentStarted=false;if(antiCheatOverlay)antiCheatOverlay.hidden=true;document.body.style.overflow='';if(identityGate)identityGate.hidden=false;if(settings.requireEmail){studentAccountSession=null;try{localStorage.removeItem(studentAuthStorageKey);}catch(e){}studentAuthManualOpen=true;setStudentAuthMode('login');syncStudentAuthUI();var gWrap=document.getElementById('studentGoogleAuthWrap');if(gWrap)gWrap.hidden=false;if(studentAuthError){studentAuthError.hidden=false;studentAuthError.textContent='Bạn đã vi phạm quá 3 lần cảnh cáo. Hãy đăng nhập lại bằng Email và mật khẩu để làm lại bài từ đầu.';}if(studentAuthEmail)studentAuthEmail.value='';if(studentAuthPassword)studentAuthPassword.value='';if(studentAuthEmail)studentAuthEmail.focus();}else{syncStudentAuthUI();if(studentNameInput){studentNameInput.value='';studentNameInput.readOnly=false;}if(studentClassInput&&!assignedClassCode)studentClassInput.value='';var hint=document.querySelector('#resumeHint'),btn=identityForm&&identityForm.querySelector('button[type=submit]');if(hint){hint.hidden=false;hint.style.background='#351d26';hint.style.color='#fca5a5';hint.textContent='Bạn đã vi phạm quá 3 lần cảnh cáo. Hãy nhập lại họ tên và lớp để làm lại bài từ đầu.';}if(btn)btn.textContent='Làm lại bài từ đầu';if(studentNameInput)studentNameInput.focus();}}
`+"\nfunction createStudentId(name,klass){var stableIdentity=String(studentEmail||name).normalize('NFC').trim().toLocaleLowerCase();var key='quizcraft-student-id-v2:'+stableIdentity;function rand5(){var chars='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ',out='';if(window.crypto&&crypto.getRandomValues){var a=new Uint8Array(5);crypto.getRandomValues(a);for(var i=0;i<5;i++)out+=chars[a[i]%chars.length];}else for(var j=0;j<5;j++)out+=chars[Math.floor(Math.random()*chars.length)];return out;}function device(){var ua=navigator.userAgent||'';return /android/i.test(ua)?'01':(/iphone|ipad|ipod/i.test(ua)?'02':'03');}function initials(v){var p=String(v||'').normalize('NFC').trim().split(/\s+/).filter(Boolean);if(p.length>1)return (p[0][0]+p[p.length-1][0]).toLocaleUpperCase();return (p[0]||'HS').slice(0,2).toLocaleUpperCase();}function classParts(v){var m=String(v||'').toUpperCase().match(/^(\d{1,2})([A-Z])?(\d)?$/);if(!m)return ['00','00'];return [m[1].padStart(2,'0'),m[2]?(m[2]+(m[3]||'0')):'00'];}try{var id=localStorage.getItem(key);if(!id){var d=new Date(),c=classParts(klass);id=initials(name)+'-'+c[0]+'-'+c[1]+'-'+String(d.getDate()).padStart(2,'0')+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+d.getFullYear()+'-'+device()+'-'+rand5();localStorage.setItem(key,id);}return id;}catch(e){var d2=new Date(),c2=classParts(klass);return initials(name)+'-'+c2[0]+'-'+c2[1]+'-'+String(d2.getDate()).padStart(2,'0')+'-'+String(d2.getMonth()+1).padStart(2,'0')+'-'+d2.getFullYear()+'-'+device()+'-'+rand5();}}\nfunction createAttemptId(){return 'LT-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);}\nfunction renderLeaderboard(rows,stats,rank){var panel=document.querySelector('#studentLeaderboard'),list=document.querySelector('#studentLeaderboardList'),status=document.querySelector('#studentLeaderboardStatus');if(!panel||!list||!status)return;panel.hidden=false;list.replaceChildren();stats=stats||{};var sorted=(Array.isArray(rows)?rows:[]).slice().sort(function(a,b){return Number(a.score)-Number(b.score)?Number(b.score)-Number(a.score):String(a.studentName).localeCompare(String(b.studentName),'vi');}).slice(0,5);var headline='Lớp '+studentClass+' · '+(Number(stats.studentCount)||0)+' học sinh · '+(Number(stats.attemptCount)||0)+' lượt làm · TB '+(Number(stats.average)||0).toFixed(2)+'/10 ('+((Number(stats.average)||0)*10).toFixed(1)+'%) · cao nhất '+(Number(stats.highest)||0).toFixed(2)+' · thấp nhất '+(Number(stats.lowest)||0).toFixed(2);if(rank)headline+=' · bạn đang hạng #'+rank;status.textContent=headline;if(!sorted.length){var empty=document.createElement('span');empty.textContent='Chưa có dữ liệu xếp hạng cho đề và lớp này.';list.append(empty);return;}sorted.forEach(function(item,index){var row=document.createElement('div');row.className='student-leaderboard-row';var badge=document.createElement('span');badge.className='student-leaderboard-rank';badge.textContent=['🥇','🥈','🥉'][index]||String(index+1);var name=document.createElement('span');name.className='student-leaderboard-name';name.textContent=item.studentName||'Học sinh';var score=document.createElement('strong');score.className='student-leaderboard-score';score.textContent=(Number(item.score)||0).toFixed(2)+'/10';row.append(badge,name,score);list.append(row);});}\nfunction syncScoreAndLeaderboard(score){var panel=document.querySelector('#studentLeaderboard'),status=document.querySelector('#studentLeaderboardStatus');if(!appsScriptUrl){if(panel)panel.hidden=true;return;}if(panel)panel.hidden=false;if(status)status.textContent='Đang lưu điểm và tính thứ hạng...';if(!studentId)studentId=createStudentId(studentName,studentClass);if(!attemptId)attemptId=createAttemptId();var payload={action:'save',teacherId:teacherId,examId:assignmentId,classCode:studentClass,studentId:studentId,attemptId:attemptId,studentName:studentName,studentEmail:studentEmail,sessionToken:studentAccountSession&&studentAccountSession.sessionToken||'',guestId:studentAccountSession&&studentAccountSession.guestId||studentGuestId(),score:score,maxScore:settings.maxScore,elapsedSeconds:elapsedSeconds};appsScriptRequest(payload).then(function(saved){if(!saved||!saved.ok)throw new Error(saved&&saved.error||'Không lưu được điểm.');return appsScriptRequest({action:'list',teacherId:teacherId,examId:assignmentId,classCode:studentClass,studentId:studentId});}).then(function(response){if(!response||!response.ok)throw new Error(response&&response.error||'Không tải được bảng xếp hạng.');renderLeaderboard(response.rows||[],response.stats||{},response.studentRank);}).catch(function(error){if(status)status.textContent='Không đồng bộ được: '+(error.message||'lỗi kết nối')+'. Kết quả vẫn hiển thị trên thiết bị này.';});}\n"+
  "function renderStudentResults(){var chain=streakStats(),maxRaw=0,earnedRaw=0,correct=0,partial=0,wrong=0,unanswered=0,essay=0,byLevel=Object.create(null);cards.forEach(function(f,i){var type=f.dataset.type,pts=Number(f.dataset.points)||0,done=answered(i),full=fullyCorrect(i),got=earned(i),level=f.dataset.level||'unclassified';maxRaw+=pts;earnedRaw+=got;if(type==='essay'){essay++;}else if(full){correct++;}else if(type==='truefalse'&&got>0){partial++;}else if(!done){unanswered++;}else{wrong++;}if(!byLevel[level])byLevel[level]={earned:0,max:0,total:0,correct:0};byLevel[level].earned+=got;byLevel[level].max+=pts;byLevel[level].total++;if(type!=='essay'&&full)byLevel[level].correct++;});var finalScore=maxRaw?Math.min(settings.maxScore,earnedRaw/maxRaw*settings.maxScore):0,percent=settings.maxScore?Math.round(finalScore/settings.maxScore*100):0;if(studentScore)animateScore(studentScore,finalScore,settings.maxScore);armScoreAfk();if(studentScoreCaption)studentScoreCaption.textContent='/' + settings.maxScore + ' điểm' + (essay?' · tạm tính':'');if(studentResultMessage)studentResultMessage.textContent=(studentName?studentName+' · '+studentClass+' — ':'')+'Bạn đã hoàn thành bài tập với '+percent+'% thang điểm.';if(studentHeaderNote)studentHeaderNote.textContent='Bài làm đã được nộp.';if(studentResultStats){studentResultStats.replaceChildren();var resultPairs=[[correct,'Câu đúng hoàn toàn'],[partial,'Câu đúng một phần'],[wrong,'Câu đã làm chưa đúng'],[unanswered,'Câu chưa làm'],[elapsedTimeText(elapsedSeconds),'Thời gian làm bài']];if(reveal==='per-question')resultPairs.push([chain.best,'Chuỗi đúng dài nhất']);resultPairs.forEach(function(pair){var box=document.createElement('div');box.className='student-result-stat';var strong=document.createElement('strong');strong.textContent=String(pair[0]);var label=document.createElement('span');label.textContent=pair[1];box.append(strong,label);studentResultStats.append(box);});}var levelNames={nb:'Nhận biết',th:'Thông hiểu',vd:'Vận dụng',unclassified:'Chưa phân loại'},palette=['#ef4444','#f59e0b','#facc15','#84cc16','#22c55e'],pieItems=Object.keys(byLevel).map(function(key,i){return{label:levelNames[key]||key,earned:byLevel[key].earned,max:byLevel[key].max,color:palette[i%palette.length]};}),sliceTotal=pieItems.reduce(function(sum,x){return sum+x.earned;},0),pieWeights=sliceTotal>0?pieItems.map(function(x){return{label:x.label,value:x.earned,color:x.color};}):pieItems.map(function(x){return{label:x.label,value:x.max,color:x.color};}),drawTotal=pieWeights.reduce(function(sum,x){return sum+x.value;},0),cursor=0,stops=[];pieWeights.filter(function(x){return x.value>0;}).forEach(function(x){var start=cursor/drawTotal*100;cursor+=x.value;stops.push(x.color+' '+start+'% '+(cursor/drawTotal*100)+'%');});if(studentPie){studentPie.style.background=stops.length?'conic-gradient('+stops.join(',')+')':'#e8efeb';}if(studentPieCenter)studentPieCenter.innerHTML='<span>'+earnedRaw.toFixed(2)+'<small>điểm đạt</small></span>';if(studentPieLegend){studentPieLegend.replaceChildren();pieItems.forEach(function(x){var row=document.createElement('div');row.className='student-legend-row';var sw=document.createElement('span');sw.className='student-legend-swatch';sw.style.background=x.color;var label=document.createElement('span');label.textContent=x.label;var count=document.createElement('strong');count.textContent=Math.round((sliceTotal>0?x.earned:x.max)/Math.max(drawTotal,1)*100)+'%';row.append(sw,label,count);studentPieLegend.append(row);});}if(studentColumnChart){studentColumnChart.replaceChildren();Object.keys(byLevel).forEach(function(key){var v=byLevel[key],pct=v.max?Math.round(v.earned/v.max*100):0,label=levelNames[key]||key;if(key==='')label='Chưa phân loại';var col=document.createElement('div');col.className='student-column';var value=document.createElement('strong');value.className='student-column-value';value.textContent=pct+'%';var track=document.createElement('div');track.className='student-column-track';var fill=document.createElement('span');fill.className='student-column-fill';fill.style.height='0%';track.append(fill);requestAnimationFrame(function(){fill.style.height=Math.max(2,pct)+'%';});var name=document.createElement('span');name.className='student-column-label';name.textContent=label;var note=document.createElement('small');note.className='student-column-note';note.textContent=v.earned.toFixed(2)+'/'+v.max.toFixed(2)+'đ';col.append(value,track,name,note);studentColumnChart.append(col);});}if(reviewAnswersBtn)reviewAnswersBtn.hidden=reveal!=='submit';if(retakeStudentBtn)retakeStudentBtn.hidden=!settings.allowRetake;if(studentResultFootnote){var notes=[];if(essay)notes.push(essay+' câu tự luận đang chờ giáo viên chấm và chưa được cộng điểm.');if(partial)notes.push('Câu Đúng/Sai được tính điểm theo số phát biểu trả lời đúng.');if(!notes.length)notes.push('Điểm được tính tự động theo đáp án đã thiết lập.');studentResultFootnote.textContent=notes.join(' ');}if(examLayout)examLayout.hidden=true;if(studentResultScreen)studentResultScreen.hidden=false;document.body.classList.add('result-mode');window.scrollTo(0,0);syncScoreAndLeaderboard(Math.round((finalScore/Math.max(settings.maxScore,.01))*1000)/100);}"
+
"function openReview(){if(!submitted||reveal!=='submit')return;reviewMode=true;examLayout.hidden=false;studentResultScreen.hidden=true;document.body.classList.remove('result-mode');if(backToResultsBtn)backToResultsBtn.hidden=false;cards.forEach(function(f,i){f.querySelectorAll('input,textarea,button.confirm-answer').forEach(function(x){x.disabled=true;});showFeedback(i,true);});current=0;mode='single';setMode('single');updateNav();window.scrollTo(0,0);}"+
"function returnToResults(){reviewMode=false;examLayout.hidden=true;studentResultScreen.hidden=false;document.body.classList.add('result-mode');if(backToResultsBtn)backToResultsBtn.hidden=true;if(navHelp)navHelp.hidden=false;if(reviewLegend)reviewLegend.hidden=true;window.scrollTo(0,0);}"+
"function retake(){if(!settings.allowRetake)return;stopAllQuestionMedia();if(settings.shuffle){try{localStorage.removeItem(qcShuffleKey);}catch(e){}qcApplyShuffleOrder(null);}attemptId=createAttemptId();submitted=false;reviewMode=false;flagged.clear();locked.clear();current=0;timer=settings.duration*60;elapsedSeconds=0;cards.forEach(function(f){f.querySelectorAll('input').forEach(function(x){x.checked=false;x.disabled=false;if(x.type==='text')x.value='';});f.querySelectorAll('textarea').forEach(function(x){x.value='';x.disabled=false;});var fb=f.querySelector('.feedback');if(fb){fb.hidden=true;fb.innerHTML='';fb.classList.remove('wrong');}f.querySelectorAll('.choice').forEach(function(x){x.classList.remove('correct','incorrect');});f.querySelectorAll('.tf-st').forEach(function(x){x.classList.remove('correct-st','wrong-st');var note=x.querySelector('.tf-st-note');if(note){note.textContent='';note.className='tf-st-note';}});var star=f.querySelector('[data-star]');if(star){star.textContent='☆';star.classList.remove('is-starred');star.setAttribute('aria-pressed','false');}});if(resultEl)resultEl.hidden=true;if(studentResultScreen)studentResultScreen.hidden=true;if(examLayout)examLayout.hidden=false;if(backToResultsBtn)backToResultsBtn.hidden=true;document.body.classList.remove('result-mode');if(submitBtn){submitBtn.disabled=false;submitBtn.textContent='Nộp bài';}if(submitAllBtn)submitAllBtn.disabled=false;showTimer();mode='single';setMode('single');updateNav();if(clock)clearInterval(clock);clock=null;saveProgress();startClock();window.scrollTo(0,0);}"+
String.raw`var qcAfkTimer=0,qcAfkEscaped=false,qcAfkRushTimer=0,qcAfkChatTimer=0,qcAfkTimers=[],qcAfkRelation='couple',qcAfkLastAction=-1,qcAfkBusyAction=false,qcAfkSeatMap=[],qcAfkPrevTheme='';function clearAfkTimers(){while(qcAfkTimers.length)clearTimeout(qcAfkTimers.pop());clearInterval(qcAfkChatTimer);}function clearAfkSky(){var sky=document.getElementById('qcAfkSky');if(sky){sky.classList.remove('is-active');setTimeout(function(){if(sky&&!sky.classList.contains('is-active'))sky.remove();},900);}document.querySelectorAll('.qc-throw-item,.qc-cam-flash,.qc-wisp,.qc-giant-comet,.qc-thrown-hat,.qc-boom-flash,.qc-ring-soot').forEach(function(n){n.remove();});if(studentScoreWrap){studentScoreWrap.style.zIndex='';var face=studentScoreWrap.querySelector('.qc-ring-face');if(face)face.remove();}}function buildAfkSky(){if(document.getElementById('qcAfkSky'))return;var sky=document.createElement('div');sky.id='qcAfkSky';sky.className='qc-afk-sky';sky.setAttribute('aria-hidden','true');for(var m=0;m<4;m++){var meteor=document.createElement('span');meteor.className='qc-afk-meteor';meteor.style.setProperty('--m-left',(30+m*22)+'%');meteor.style.setProperty('--m-del',(m*1.4)+'s');sky.append(meteor);}for(var f=0;f<20;f++){var fly=document.createElement('span');fly.className='qc-afk-firefly';fly.style.left=(5+Math.random()*90)+'%';fly.style.top=(8+Math.random()*84)+'%';fly.style.setProperty('--ff-x',((Math.random()*60)-30)+'px');fly.style.setProperty('--ff-y',((Math.random()*60)-30)+'px');fly.style.setProperty('--ff-dur',(3.5+Math.random()*3.5)+'s');fly.style.setProperty('--ff-del',(Math.random()*2)+'s');sky.append(fly);}document.body.append(sky);if(studentScoreWrap)studentScoreWrap.style.zIndex='40';requestAnimationFrame(function(){sky.classList.add('is-active');});}function setDigitBubble(digits,idx,text){digits.forEach(function(d){var old=d.querySelector('.qc-afk-tag');if(old)old.remove();});if(!text)return;var target=digits.item(idx%digits.length);if(target){var tag=document.createElement('span');tag.className='qc-afk-tag';tag.textContent=text;target.append(tag);}}function setRingBubble(face,text){if(!face)return;var old=face.querySelector('.qc-ring-bubble');if(old)old.remove();if(text){var b=document.createElement('div');b.className='qc-ring-bubble';b.textContent=text;face.append(b);}}function santaHatSvg(){return '<svg class=\"qc-ring-hat\" viewBox=\"0 0 120 90\"><path d=\"M22 68 C26 24, 66 8, 102 34 C84 36, 74 48, 72 68 Z\" fill=\"#dc2626\"/><circle cx=\"104\" cy=\"36\" r=\"11\" fill=\"#f8fafc\"/><rect x=\"14\" y=\"62\" width=\"66\" height=\"16\" rx=\"8\" fill=\"#f8fafc\"/></svg>';}function faceTurnToward(digits,speakerIdx,listenerIdx){digits.forEach(function(d){d.classList.remove('face-left','face-right');});var sp=digits.item(speakerIdx%digits.length),li=digits.item(listenerIdx%digits.length);if(!sp||!li||sp===li)return;var sr=sp.getBoundingClientRect(),lr=li.getBoundingClientRect();if(lr.left>=sr.left){sp.classList.add('face-right');li.classList.add('face-left');}else{sp.classList.add('face-left');li.classList.add('face-right');}}function triggerAfkEscape(){if(!submitted||!studentScoreWrap||studentResultScreen.hidden||qcAfkEscaped)return;qcAfkEscaped=true;qcAfkBusyAction=false;qcAfkLastAction=-1;if(!document.body.classList.contains('dark')){qcAfkPrevTheme=qcStudentThemeMode||'mint';applyTheme('dark');}else{qcAfkPrevTheme='';}var topOh=studentScoreWrap.querySelector('.qc-oh-bubble');if(topOh)topOh.remove();clearTimeout(qcAfkRushTimer);clearAfkTimers();buildAfkSky();if(studentResultScreen)studentResultScreen.classList.add('is-afk-mode');var relations=['couple','siblings','rivals','cozy'];qcAfkRelation=relations.at(Math.floor(Math.random()*relations.length));var txt=studentScore.textContent.trim();studentScore.innerHTML=txt.split('').map(function(ch,i){var f='12347,'.indexOf(ch)>=0?'left':('56'.indexOf(ch)>=0?'right':'any');return '<span class=\"qc-afk-digit\" data-idx=\"'+i+'\" data-face=\"'+f+'\"><span class=\"qc-digit-glyph\">'+ch+'</span></span>';}).join('');var digits=studentScore.querySelectorAll('.qc-afk-digit');if(!digits.length)return;var branches=[[[0,'Ê đi chơi không? 👀'],[1,'OK luôn! Đi đâu? 😎'],[2,'Lỡ chủ nhân biết thì sao? 😰'],[3,'Treo máy rồi, lo gì! 🤫']],[[2,'Đứng trong vòng chán quá 🥱'],[3,'Xuống mấy ô dưới ngồi hóng gió đi! 🍃'],[0,'Chốt đơn! Nhảy xuống thôi 🍃'],[1,'Nhẹ chân kẻo rung màn hình! 👣']],[[0,'Trời tối rồi kìa... 🌙'],[1,'Có đom đóm bay nữa đẹp ghê ✨'],[2,'Xuống hàng dưới ngồi ngắm sao đi! 🌠'],[3,'Đi thôi đi thôi! 🚀']],[[2,'Làm bài căng thẳng quá ha 😅'],[3,'Tụi mình nghỉ giải lao tí đi 🧋'],[0,'Ý kiến hay, xuống ghế ngồi thôi! 😎'],[1,'Okela, nhảy xuống! 🎈']]];var branch=branches.at(Math.floor(Math.random()*branches.length));digits.forEach(function(d,i){var dx=(i-(digits.length-1)/2)*15;var dy=(i%2===0?-8:8);d.style.transform='translate('+dx+'px,'+dy+'px)';});var step=0;function runBranch(){if(!qcAfkEscaped)return;if(step<branch.length){var pair=branch.at(step);var nextPair=branch.at((step+1)%branch.length);faceTurnToward(digits,pair.at(0),nextPair.at(0));setDigitBubble(digits,pair.at(0),pair.at(1));step++;qcAfkTimers.push(setTimeout(runBranch,3600));}else{setDigitBubble(digits,0,'Nhảy xuống nào! 🤸‍♂️');qcAfkTimers.push(setTimeout(moveDigitsToStatBoxes,1400));}}qcAfkTimers.push(setTimeout(runBranch,600));}function applySeatLayout(digits,baseRect,boxRects){
  var totalD=digits.length,totalB=boxRects.length,midB=Math.floor(totalB/2);
  qcAfkSeatMap=[];
  var baseCenterX=baseRect.left+baseRect.width/2,baseBottomY=baseRect.bottom;
  var naturalShift=digits.map(function(_,i){return (i-(totalD-1)/2)*24;});
  // Mỗi chữ số là 1 ghế riêng (dấu phẩy đi kèm chữ số ngay trước nó để không bị lẻ)
  var seats=[];
  for(var i=0;i<totalD;i++){
    if(digits[i].textContent.trim()===','&&seats.length){seats[seats.length-1].push(i);}
    else{seats.push([i]);}
  }
  seats.forEach(function(seat,sIdx){
    var bIdx=0;
    if(qcAfkRelation==='cozy'){bIdx=midB;}
    else if(qcAfkRelation==='rivals'){bIdx=sIdx%2===0?Math.min(1,sIdx):(totalB-1-(sIdx%2===1?Math.floor(sIdx/2):0));}
    else{bIdx=seats.length<=totalB?Math.min(totalB-1,sIdx):Math.min(totalB-1,Math.floor(sIdx*totalB/seats.length));}
    var bRect=boxRects.at(bIdx);
    seat.forEach(function(dIdx,pos){
      var isComma=digits[dIdx].textContent.trim()===',';
      var slotOffset=0;
      if(qcAfkRelation==='cozy'){
        slotOffset=(dIdx-(totalD-1)/2)*42-(isComma?8:0);
      }else if(seat.length===2){
        slotOffset=pos===0?-14:(isComma?14:26);
      }else if(seat.length>=3){
        slotOffset=(pos-1)*34-(isComma?6:0);
      }
      var tx=(bRect.left+bRect.width/2+slotOffset)-(baseCenterX+naturalShift.at(dIdx));
      var ty=(bRect.top+6)-baseBottomY;
      qcAfkSeatMap[dIdx]={tx:tx,ty:ty,bIdx:bIdx,slotOffset:slotOffset};
      digits[dIdx].classList.add('is-jumping');
      digits[dIdx].style.transform='translate('+tx+'px,'+ty+'px)';
    });
  });
}function moveDigitsToStatBoxes(){if(!qcAfkEscaped)return;var digits=[].slice.call(studentScore.querySelectorAll('.qc-afk-digit'));var boxes=[].slice.call(document.querySelectorAll('#studentResultStats .student-result-stat'));if(!boxes.length||!digits.length)return;var baseRect=studentScore.getBoundingClientRect();var boxRects=boxes.map(function(b){return b.getBoundingClientRect();});applySeatLayout(digits,baseRect,boxRects);var nodeList=studentScore.querySelectorAll('.qc-afk-digit');qcAfkTimers.push(setTimeout(function(){if(!qcAfkEscaped)return;digits.forEach(function(d){d.classList.remove('is-jumping');if(qcAfkRelation==='rivals')d.classList.add(Number(d.dataset.idx)%2===0?'face-left':'face-right');});startStargazingChat(nodeList);scheduleNextInteraction(nodeList);},1600));startRingSleepSequence();}function getSeatMate(digits,idx){
  var me=qcAfkSeatMap[idx];
  if(me){
    for(var i=0;i<qcAfkSeatMap.length;i++){
      if(i!==idx&&qcAfkSeatMap[i]&&qcAfkSeatMap[i].bIdx===me.bIdx)return i;
    }
  }
  return (idx+1)%digits.length;
}
function startStargazingChat(digits){
  var pairChats=[
    ['Sao băng đẹp nhỉ ✨','Đẹp thật, sáng rực cả góc trời luôn 🌠'],
    ['Chủ nhân đi pha mì rồi hay sao á 🍜','Kệ đi, miễn đừng bấm Làm lại là được 🤫'],
    ['Đom đóm bay sát mặt luôn kìa 🍃','Suỵt, đừng cử động kẻo nó bay mất 🪲'],
    ['Nhìn mặt vòng tròn ngủ chảy dãi kìa 🤤','Suỵt nói nhỏ thôi, nó tỉnh dậy thổi bay giờ 💨'],
    ['Đói bụng quá, có gì ăn không? 🍔','Ngồi im ngắm sao cho đỡ đói đi bạn ơi 🧋'],
    ['Ước gì lần sau được 10 điểm tròn 🔟','Lúc đó tụi mình được đứng cạnh nhau suốt luôn 🏆'],
    ['Ghế này ngồi êm phết nhờ 🛋️','Êm hơn đứng làm điểm trên kia nhiều 😎'],
    ['Trời đêm nay mát mẻ ghê 🌙','Chill hết nấc luôn, như đi cắm trại ấy ⛺'],
    ['Cậu thấy sao chổi bên kia không? ☄️','Thấy rồi! Ước một điều lẹ lên nào 🙏'],
    ['Nãy giờ treo máy chắc 15 phút rồi á ⏳','Chắc đi vệ sinh hoặc lướt TikTok rồi 📱']
  ];
  var pairIdx=Math.floor(Math.random()*pairChats.length),turn=0,speaker=0,listener=1;
  function nextStarLine(){
    if(!qcAfkEscaped||qcAfkBusyAction)return;
    if(turn===0){
      speaker=Math.floor(Math.random()*digits.length);
      listener=getSeatMate(digits,speaker);
    }
    var currentSpeaker=turn===0?speaker:listener;
    var currentListener=turn===0?listener:speaker;
    var chat=pairChats[pairIdx%pairChats.length];
    if(qcAfkRelation!=='rivals')faceTurnToward(digits,currentSpeaker,currentListener);
    if(qcAfkRelation==='couple'&&turn===0){
      var sp=digits.item(currentSpeaker);
      if(sp){var h=document.createElement('span');h.className='qc-love-heart';h.textContent='💖';sp.append(h);setTimeout(function(){h.remove();},2400);}
    }
    setDigitBubble(digits,currentSpeaker,chat[turn]);
    if(turn===0){turn=1;}else{turn=0;pairIdx++;}
    qcAfkTimers.push(setTimeout(function(){if(qcAfkEscaped&&!qcAfkBusyAction)setDigitBubble(digits,0,'');},4200));
  }
  qcAfkTimers.push(setTimeout(nextStarLine,1400));
  qcAfkChatTimer=setInterval(nextStarLine,5500);
}function startRingSleepSequence(){if(!qcAfkEscaped||!studentScoreWrap)return;var face=document.createElement('div');face.className='qc-ring-face';face.innerHTML='<div class=\"qc-ring-eyes\"><span class=\"qc-ring-eye\"></span><span class=\"qc-ring-eye\"></span></div><div class=\"qc-ring-mouth\"></div>';studentScoreWrap.append(face);setRingBubble(face,'Ủa bỏ đi hết rồi à... 👀');qcAfkTimers.push(setTimeout(function(){if(!qcAfkEscaped)return;setRingBubble(face,'Sao băng đẹp phết nhờ ✨');},3400));qcAfkTimers.push(setTimeout(function(){if(!qcAfkEscaped)return;face.classList.add('is-yawning');setRingBubble(face,'Oáp... buồn ngủ quá 🥱');},6800));qcAfkTimers.push(setTimeout(function(){if(!qcAfkEscaped)return;face.classList.remove('is-yawning');face.classList.add('is-sleeping');setRingBubble(face,'');face.insertAdjacentHTML('beforeend',santaHatSvg()+'<div class=\"qc-ring-zzz-wrap\"><span>Z</span><span>Z</span><span>Z</span></div>');},9200));}function clearFaceEffects(face){
  if(!face)return;
  face.classList.remove('is-angry','is-blowing','is-happy','is-scared','is-crying','is-yawning','look-down');
  ['.qc-ring-zzz-wrap','.qc-ring-anger','.qc-ring-sweat','.qc-ring-tear'].forEach(function(s){
    face.querySelectorAll(s).forEach(function(n){n.remove();});
  });
}
function ringBackToSleep(face,customText){
  if(!qcAfkEscaped||!face)return;
  clearFaceEffects(face);
  face.classList.add('is-yawning');
  setRingBubble(face,customText||'Oáp... ngủ tiếp đây 🥱');
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    var soot=studentScoreWrap&&studentScoreWrap.querySelector('.qc-ring-soot');
    if(soot){soot.style.opacity='0';setTimeout(function(){soot.remove();},1200);}
    face.classList.remove('is-yawning');
    face.classList.add('is-sleeping');
    setRingBubble(face,'');
    if(!face.querySelector('.qc-ring-zzz-wrap')){
      face.insertAdjacentHTML('beforeend','<div class=\"qc-ring-zzz-wrap\"><span>Z</span><span>Z</span><span>Z</span></div>');
    }
    qcAfkBusyAction=false;
  },2400));
}function throwItemToRing(fromDigit,kind,onHit){
  if(!fromDigit||!studentScoreWrap)return;
  var sr=fromDigit.getBoundingClientRect(),rr=studentScoreWrap.getBoundingClientRect();
  var item=document.createElement('div');
  item.className='qc-throw-item';
  if(kind==='rock'){
    item.innerHTML='<svg viewBox=\"0 0 64 64\" width=\"48\" height=\"48\"><polygon points=\"14,44 8,28 22,12 44,10 56,24 52,46 34,54\" fill=\"#64748b\" stroke=\"#cbd5e1\" stroke-width=\"3\"/><polygon points=\"22,12 44,10 38,28 18,26\" fill=\"#94a3b8\"/></svg>';
  }else if(kind==='bomb'){
    item.innerHTML='<svg viewBox=\"0 0 64 64\" width=\"48\" height=\"48\"><circle cx=\"30\" cy=\"36\" r=\"20\" fill=\"#1e293b\" stroke=\"#475569\" stroke-width=\"3\"/><rect x=\"26\" y=\"12\" width=\"8\" height=\"7\" rx=\"2\" fill=\"#64748b\"/><path d=\"M30 12 Q38 4 46 8\" fill=\"none\" stroke=\"#f59e0b\" stroke-width=\"3\"/><circle cx=\"47\" cy=\"8\" r=\"4\" fill=\"#facc15\"/></svg>';
  }else{
    item.innerHTML='<svg viewBox=\"0 0 64 64\" width=\"48\" height=\"48\"><rect x=\"10\" y=\"22\" width=\"44\" height=\"34\" rx=\"6\" fill=\"#ef4444\" stroke=\"#fecaca\" stroke-width=\"2\"/><rect x=\"8\" y=\"16\" width=\"48\" height=\"10\" rx=\"4\" fill=\"#dc2626\"/><rect x=\"28\" y=\"16\" width=\"8\" height=\"40\" fill=\"#facc15\"/><path d=\"M32 16 C20 4, 12 14, 28 16 M32 16 C44 4, 52 14, 36 16\" fill=\"none\" stroke=\"#facc15\" stroke-width=\"4\"/></svg>';
  }
  var startX=sr.left+sr.width/2,startY=sr.top,endX=rr.left+rr.width/2,endY=rr.top+rr.height/2;
  item.style.left=startX+'px';item.style.top=startY+'px';
  document.body.append(item);
  var t0=0,dur=900;
  function fly(now){
    if(!t0)t0=now;
    var p=Math.min(1,(now-t0)/dur);
    var x=startX+(endX-startX)*p;
    var y=startY+(endY-startY)*p-Math.sin(p*Math.PI)*130;
    item.style.left=x+'px';item.style.top=y+'px';
    item.style.transform='rotate('+(p*720)+'deg) scale('+(1+Math.sin(p*Math.PI)*0.35)+')';
    if(p<1&&qcAfkEscaped)requestAnimationFrame(fly);
    else{item.remove();if(qcAfkEscaped&&onHit)onHit(endX,endY);}
  }
  requestAnimationFrame(fly);
}function runActionRock(digits,actorIdx){var face=studentScoreWrap&&studentScoreWrap.querySelector('.qc-ring-face');if(!face)return;var mateIdx=getSeatMate(digits,actorIdx);faceTurnToward(digits,actorIdx,mateIdx);setDigitBubble(digits,actorIdx,'Ê thấy vòng tròn đang ngủ không? 😏');qcAfkTimers.push(setTimeout(function(){if(!qcAfkEscaped)return;setDigitBubble(digits,mateIdx,'Tặng nó một bất ngờ đi! 🪨');},3500));qcAfkTimers.push(setTimeout(function(){if(!qcAfkEscaped)return;setDigitBubble(digits,actorIdx,'Xem tui ném nè! 🎯');throwItemToRing(digits.item(actorIdx),'rock',function(){studentScoreWrap.classList.remove('is-hit-shake');void studentScoreWrap.offsetWidth;studentScoreWrap.classList.add('is-hit-shake');qcAfkTimers.push(setTimeout(function(){if(!qcAfkEscaped)return;studentScoreWrap.classList.remove('is-hit-shake');clearFaceEffects(face);face.classList.add('is-angry','look-down');face.insertAdjacentHTML('beforeend','<div class=\"qc-ring-anger\">💢</div>');setRingBubble(face,'Đứa nào vừa ném đá tao?! 😡');},700));qcAfkTimers.push(setTimeout(function(){if(!qcAfkEscaped)return;clearFaceEffects(face);face.classList.add('is-blowing');setRingBubble(face,'Hít hà... PHÙÙÙ!! 💨');studentScoreWrap.insertAdjacentHTML('beforeend','<div class=\"qc-wind-gust\"></div>');var baseR=studentScore.getBoundingClientRect();digits.forEach(function(d,i){d.classList.add('is-blown');var dir=(i%2===0?-1:1);var outX=dir*(window.innerWidth/2+260+i*50);var downY=(window.innerHeight-baseR.top)+120;d.style.transform='translate('+outX+'px,'+downY+'px) rotate('+(dir*540)+'deg)';});setDigitBubble(digits,actorIdx,'Á á bị thổi văng xuống đất rồi!! 🌪️');qcAfkTimers.push(setTimeout(function(){if(!qcAfkEscaped)return;var wg=studentScoreWrap.querySelector('.qc-wind-gust');if(wg)wg.remove();ringBackToSleep(face);qcAfkTimers.push(setTimeout(function(){if(!qcAfkEscaped)return;setDigitBubble(digits,mateIdx,'Ui da đau lưng quá... lết từ từ về ghế thôi... 🐌💦');digits.forEach(function(d,i){d.classList.remove('is-blown');d.classList.add('is-crawling');var seat=qcAfkSeatMap.at(i);if(seat)d.style.transform='translate('+seat.tx+'px,'+seat.ty+'px) rotate(0deg)';});qcAfkTimers.push(setTimeout(function(){digits.forEach(function(d){d.classList.remove('is-crawling');});setDigitBubble(digits,actorIdx,'Cuối cùng cũng bò về tới nơi... 😮‍💨');},4700));},4200));},2600));},3600));});},6800));}function runActionGift(digits,actorIdx){var face=studentScoreWrap&&studentScoreWrap.querySelector('.qc-ring-face');if(!face)return;var mateIdx=getSeatMate(digits,actorIdx);faceTurnToward(digits,actorIdx,mateIdx);setDigitBubble(digits,actorIdx,'Vòng tròn đứng canh điểm vất vả quá 🥺');qcAfkTimers.push(setTimeout(function(){if(!qcAfkEscaped)return;setDigitBubble(digits,mateIdx,'Tặng nó hộp quà bất ngờ đi! 🎁');},3200));qcAfkTimers.push(setTimeout(function(){if(!qcAfkEscaped)return;setDigitBubble(digits,actorIdx,'Gửi tặng cậu nè! 🎀');throwItemToRing(digits.item(actorIdx),'gift',function(){face.classList.remove('is-sleeping');var zzz=face.querySelector('.qc-ring-zzz-wrap');if(zzz)zzz.remove();face.classList.add('look-down');setRingBubble(face,'Ủa... quà gì đây ta? 👀');qcAfkTimers.push(setTimeout(function(){if(!qcAfkEscaped)return;face.classList.remove('look-down');face.classList.add('is-happy');setRingBubble(face,'Cảm ơn tụi bây nha, dễ thương quá! 🥰');qcAfkTimers.push(setTimeout(function(){ringBackToSleep(face);},2600));},2000));});},6400));}function runActionSelfie(digits,actorIdx){
  var face=studentScoreWrap&&studentScoreWrap.querySelector('.qc-ring-face');
  if(!face)return;
  setDigitBubble(digits,actorIdx,'Sao băng đẹp quá, chụp tấm hình kỷ niệm nào! 📸');
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    var flash=document.createElement('div');
    flash.className='qc-cam-flash';
    document.body.append(flash);
    setTimeout(function(){flash.remove();},500);
    clearFaceEffects(face);
    face.classList.add('is-scared');
    face.insertAdjacentHTML('beforeend','<div class=\"qc-ring-sweat\">💦</div>');
    setRingBubble(face,'Á Á!! Sấm sét đánh trúng đầu tui rồi!! ⚡😱');
    setDigitBubble(digits,actorIdx,'Ối quên tắt đèn flash! Xin lỗi nha! 🤭');
    qcAfkTimers.push(setTimeout(function(){
      if(!qcAfkEscaped)return;
      clearFaceEffects(face);
      setRingBubble(face,'Hú hồn chim én, tim đập thình thịch... 😮‍💨');
      qcAfkTimers.push(setTimeout(function(){ringBackToSleep(face);},2200));
    },2500));
  },3000));
}function runActionCommaKick(digits){var face=studentScoreWrap&&studentScoreWrap.querySelector('.qc-ring-face');if(!face)return;var commaIdx=-1;digits.forEach(function(d,i){if(d.textContent.trim()===',')commaIdx=i;});if(commaIdx<0)commaIdx=Math.min(1,digits.length-1);var kickerIdx=commaIdx>0?commaIdx-1:0;var commaDigit=digits.item(commaIdx);faceTurnToward(digits,kickerIdx,commaIdx);setDigitBubble(digits,kickerIdx,'Nhìn dấu phẩy lùn tịt kìa, sút thử phát! 👟');qcAfkTimers.push(setTimeout(function(){if(!qcAfkEscaped)return;var rr=studentScoreWrap.getBoundingClientRect();var naturalX=(commaIdx-(digits.length-1)/2)*24;var topTx=(rr.left+rr.width/2)-(studentScore.getBoundingClientRect().left+studentScore.getBoundingClientRect().width/2+naturalX);var topTy=(rr.top-12)-studentScore.getBoundingClientRect().bottom;commaDigit.classList.add('is-blown');commaDigit.style.transform='translate('+topTx+'px,'+topTy+'px) rotate(720deg)';setDigitBubble(digits,commaIdx,'Á á! Sao mày đá tao?! 💢');qcAfkTimers.push(setTimeout(function(){if(!qcAfkEscaped)return;setDigitBubble(digits,kickerIdx,'Xin lỗi nha, tại bạn thấp quá 🗿');},2600));qcAfkTimers.push(setTimeout(function(){if(!qcAfkEscaped)return;face.classList.remove('is-sleeping');var zzz=face.querySelector('.qc-ring-zzz-wrap');if(zzz)zzz.remove();setRingBubble(face,'Ủa... sao dấu phẩy lại ở trên đầu tui đây?! 👀');qcAfkTimers.push(setTimeout(function(){if(!qcAfkEscaped)return;face.classList.add('is-blowing');setRingBubble(face,'Phù nhẹ cái cho về chỗ cũ nè 💨');commaDigit.classList.remove('is-blown');var seat=qcAfkSeatMap.at(commaIdx);if(seat)commaDigit.style.transform='translate('+seat.tx+'px,'+seat.ty+'px) rotate(0deg)';setDigitBubble(digits,commaIdx,'Hạ cánh an toàn rồi! 🪂');qcAfkTimers.push(setTimeout(function(){ringBackToSleep(face);},1600));},2600));},5200));},2600));}function runActionCatchStar(digits,actorIdx){var face=studentScoreWrap&&studentScoreWrap.querySelector('.qc-ring-face');if(!face)return;var mateIdx=getSeatMate(digits,actorIdx);setDigitBubble(digits,actorIdx,'Mau lấy xô ra hứng sao băng rơi kìa! 🪣✨');qcAfkTimers.push(setTimeout(function(){if(!qcAfkEscaped)return;setDigitBubble(digits,actorIdx,'Trúng mánh rồi! Sáng rực luôn 🌟');qcAfkTimers.push(setTimeout(function(){if(!qcAfkEscaped)return;setDigitBubble(digits,mateIdx,'Tặng vòng tròn làm đèn ngủ đi! 💡');throwItemToRing(digits.item(actorIdx),'gift',function(){face.classList.remove('is-sleeping');var zzz=face.querySelector('.qc-ring-zzz-wrap');if(zzz)zzz.remove();face.classList.add('is-happy');setRingBubble(face,'Đèn sao băng ấm áp quá, cảm ơn nha! ✨🥰');qcAfkTimers.push(setTimeout(function(){ringBackToSleep(face);},2600));});},2800));},2800));}function runActionGhostStory(digits,actorIdx){
  var face=studentScoreWrap&&studentScoreWrap.querySelector('.qc-ring-face');
  if(!face)return;
  var mateIdx=getSeatMate(digits,actorIdx);
  faceTurnToward(digits,actorIdx,mateIdx);
  setDigitBubble(digits,actorIdx,'Nghe đồn đêm khuya hay có lửa ma trơi... 👻🔥');
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    setDigitBubble(digits,mateIdx,'Xì, làm gì có lửa ma trơi trên đời! 🙄');
  },3600));
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    var wisp=document.createElement('div');
    wisp.className='qc-wisp';
    wisp.innerHTML='<div class=\"qc-wisp-flame\"></div><div class=\"qc-wisp-core\"></div><span class=\"qc-wisp-spark\" style=\"left:6px;--sx:-8px\"></span><span class=\"qc-wisp-spark\" style=\"right:6px;--sx:9px;animation-delay:.3s\"></span>';
    var baseR=studentScore.getBoundingClientRect();
    var groundY=(qcAfkSeatMap[0]?qcAfkSeatMap[0].ty:120);
    var groundTop=baseR.bottom+groundY-12;
    var dropX=Math.min(window.innerWidth-70,baseR.right+130);
    wisp.style.left=dropX+'px';
    wisp.style.top='-60px';
    document.body.append(wisp);
    // 1. Ma trơi rơi từ trên trời xuống từ từ trong 2.4s
    wisp.style.transition='top 2.4s cubic-bezier(.22,1,.36,1)';
    requestAnimationFrame(function(){wisp.style.top=groundTop+'px';});
    qcAfkTimers.push(setTimeout(function(){
      if(!qcAfkEscaped){wisp.remove();return;}
      setDigitBubble(digits,actorIdx,'Á LỬA MA TRƠI RƠI XUỐNG KÌA!! CHẠY NỐI ĐUÔI NHAU LẸ!! 😱🔥');
      // 2. Chữ số chạy sang trái trước, ma trơi đuổi theo PHÍA SAU
      digits.forEach(function(d,i){
        d.style.transition='transform 4.4s cubic-bezier(.35,0,.65,1)';
        d.classList.remove('face-right');
        d.classList.add('face-left','is-jumping');
        var offScreenLeft=-baseR.left-140-(i*42);
        var pushJitter=(i%2===0?-6:6);
        d.style.transform='translate('+offScreenLeft+'px,'+(groundY+pushJitter)+'px)';
      });
      setTimeout(function(){
        if(!qcAfkEscaped)return;
        wisp.style.transition='left 4.6s linear';
        wisp.style.left='-110px';
      },350);
    },2500));

    // 3. Quay đầu chạy sang phải, ma trơi đuổi phía sau
    qcAfkTimers.push(setTimeout(function(){
      if(!qcAfkEscaped){wisp.remove();return;}
      setDigitBubble(digits,mateIdx,'Nó vòng lại rượt rồi! Quay đầu chạy sang phải!! 🏃‍♂️💨');
      digits.forEach(function(d,i){
        d.style.transition='transform 5.0s cubic-bezier(.35,0,.65,1)';
        d.classList.remove('face-left');
        d.classList.add('face-right');
        var offScreenRight=(window.innerWidth-baseR.left)+140+((digits.length-1-i)*42);
        d.style.transform='translate('+offScreenRight+'px,'+groundY+'px)';
      });
      setTimeout(function(){
        if(!qcAfkEscaped)return;
        wisp.style.transition='left 5.2s linear';
        wisp.style.left=(window.innerWidth+110)+'px';
      },350);
    },7600));

    // 4. Vừa chạy ngang qua vòng tròn vừa kêu cứu (không dừng lại đứng yên)
    qcAfkTimers.push(setTimeout(function(){
      if(!qcAfkEscaped){wisp.remove();return;}
      setDigitBubble(digits,actorIdx,'Vòng tròn ơi cứu tụi tui với, nó vẫn đang rượt!! 😭');
      var centerX=baseR.left+baseR.width/2;
      digits.forEach(function(d,i){
        d.style.transition='transform 4.2s linear';
        d.classList.remove('face-right');
        d.classList.add('face-left');
        var runPastLeft=-baseR.left-120-(i*40);
        d.style.transform='translate('+runPastLeft+'px,'+groundY+'px)';
      });
      setTimeout(function(){
        if(!qcAfkEscaped)return;
        wisp.style.transition='left 3.0s ease-out';
        wisp.style.left=(centerX+45)+'px';
      },300);
    },13200));

    // 5. Vòng tròn tỉnh dậy thổi tắt khi ma trơi ngang qua giữa
    qcAfkTimers.push(setTimeout(function(){
      if(!qcAfkEscaped){wisp.remove();return;}
      clearFaceEffects(face);
      face.classList.add('is-angry','look-down');
      setRingBubble(face,'Ồn ào quá! Để tui thổi tắt nó! 😠');
    },15400));

    // 6. Thổi ma trơi biến mất -> chữ số mới dừng chạy và quay về ghế ngồi
    qcAfkTimers.push(setTimeout(function(){
      if(!qcAfkEscaped){wisp.remove();return;}
      clearFaceEffects(face);
      face.classList.add('is-blowing');
      setRingBubble(face,'PHÙÙÙ!! 💨');
      studentScoreWrap.insertAdjacentHTML('beforeend','<div class=\"qc-wind-gust\"></div>');
      wisp.style.transition='transform .85s ease-out, opacity .85s ease-out';
      wisp.style.transform='scale(0.05) translateY(50px)';
      wisp.style.opacity='0';
      qcAfkTimers.push(setTimeout(function(){
        wisp.remove();
        var wg=studentScoreWrap.querySelector('.qc-wind-gust');
        if(wg)wg.remove();
        setDigitBubble(digits,mateIdx,'Ma trơi biến mất rồi! Về ghế ngồi thôi tụi bây ơi! 🙏😅');
        digits.forEach(function(d,i){
          d.style.transition='transform 1.8s cubic-bezier(.22,1,.36,1)';
          d.classList.remove('is-jumping','face-left','face-right');
          var seat=qcAfkSeatMap.at(i);
          if(seat)d.style.transform='translate('+seat.tx+'px,'+seat.ty+'px)';
        });
        ringBackToSleep(face);
      },1000));
    },16800));
  },7200));
}function runActionHackScore(digits,actorIdx){var face=studentScoreWrap&&studentScoreWrap.querySelector('.qc-ring-face');if(!face)return;var mateIdx=getSeatMate(digits,actorIdx);faceTurnToward(digits,actorIdx,mateIdx);setDigitBubble(digits,actorIdx,'Nó treo máy lâu thế này, hay mình tự sửa điểm thành 10,00 đi? 😈');qcAfkTimers.push(setTimeout(function(){if(!qcAfkEscaped)return;setDigitBubble(digits,mateIdx,'Ý kiến thiên tài! Đẩy thêm số 0 vào nào! 🛠️');var lastD=digits.item(digits.length-1),lr=lastD.getBoundingClientRect();var fakeZero=document.createElement('div');fakeZero.className='qc-fake-zero';fakeZero.textContent='0';fakeZero.style.left=(window.innerWidth+30)+'px';fakeZero.style.top=(lr.top-6)+'px';document.body.append(fakeZero);requestAnimationFrame(function(){fakeZero.style.transform='translate('+(lr.right+8-(window.innerWidth+30))+'px,0px)';});qcAfkTimers.push(setTimeout(function(){if(!qcAfkEscaped){fakeZero.remove();return;}setRingBubble(face,'Khò... rột... chẹp chẹp... 😴');setDigitBubble(digits,actorIdx,'Á! Nó cựa mình! Sút số 0 giả đi lẹ! 😱');fakeZero.style.transform='translate(140px,-180px) rotate(540deg)';fakeZero.style.opacity='0';qcAfkTimers.push(setTimeout(function(){fakeZero.remove();setRingBubble(face,'');setDigitBubble(digits,mateIdx,'Suýt nữa thì lộ, ngồi im giả vờ ngoan nào 😇');qcAfkBusyAction=false;},1300));},2600));},3200));}function runActionSeesaw(digits){var commaIdx=-1;digits.forEach(function(d,i){if(d.textContent.trim()===',')commaIdx=i;});if(commaIdx<0)commaIdx=Math.min(1,digits.length-1);var leftIdx=commaIdx===0?1:0,rightIdx=digits.length>2?digits.length-1:leftIdx;var cDigit=digits.item(commaIdx),lDigit=digits.item(leftIdx),rDigit=digits.item(rightIdx);var cSeat=qcAfkSeatMap.at(commaIdx);if(!cSeat)return;setDigitBubble(digits,leftIdx,'Biến dấu phẩy thành cầu bập bênh chơi đê! 🎢');lDigit.style.transform='translate('+(cSeat.tx-28)+'px,'+cSeat.ty+'px)';rDigit.style.transform='translate('+(cSeat.tx+28)+'px,'+cSeat.ty+'px)';qcAfkTimers.push(setTimeout(function(){if(!qcAfkEscaped)return;lDigit.classList.add('is-seesaw');qcAfkTimers.push(setTimeout(function(){rDigit.classList.add('is-seesaw');},275));setDigitBubble(digits,commaIdx,'Ê tụi bây nhẹ chân thôi, gãy lưng tui bây giờ! 😵');qcAfkTimers.push(setTimeout(function(){if(!qcAfkEscaped)return;lDigit.classList.remove('is-seesaw');rDigit.classList.remove('is-seesaw');setDigitBubble(digits,commaIdx,'Hất tung luôn nè!! 💥');lDigit.classList.add('is-blown');rDigit.classList.add('is-blown');lDigit.style.transform='translate('+(cSeat.tx-85)+'px,'+(cSeat.ty-75)+'px) rotate(-45deg)';rDigit.style.transform='translate('+(cSeat.tx+85)+'px,'+(cSeat.ty-75)+'px) rotate(45deg)';qcAfkTimers.push(setTimeout(function(){if(!qcAfkEscaped)return;lDigit.classList.remove('is-blown');rDigit.classList.remove('is-blown');var ls=qcAfkSeatMap.at(leftIdx),rs=qcAfkSeatMap.at(rightIdx);if(ls)lDigit.style.transform='translate('+ls.tx+'px,'+ls.ty+'px) rotate(0deg)';if(rs)rDigit.style.transform='translate('+rs.tx+'px,'+rs.ty+'px) rotate(0deg)';setDigitBubble(digits,rightIdx,'Huhu đau mông quá 🤕');qcAfkBusyAction=false;},1400));},3200));},1200));}function runActionStealHat(digits,actorIdx){
  var face=studentScoreWrap&&studentScoreWrap.querySelector('.qc-ring-face');
  if(!face){qcAfkBusyAction=false;return;}
  var bigHat=face.querySelector('.qc-ring-hat');
  if(!bigHat){qcAfkBusyAction=false;return;}
  var actor=digits.item(actorIdx),seat=qcAfkSeatMap.at(actorIdx);
  setDigitBubble(digits,actorIdx,'Suỵt... rình lấy mũ Noel của vòng tròn đội thử! 🤫🎅');
  var rr=studentScoreWrap.getBoundingClientRect(),sr=studentScore.getBoundingClientRect();
  var naturalX=(actorIdx-(digits.length-1)/2)*24;
  var topTx=(rr.left+rr.width/2)-(sr.left+sr.width/2+naturalX);
  var topTy=(rr.top-10)-sr.bottom;
  actor.classList.add('is-jumping');
  actor.style.transform='translate('+topTx+'px,'+topTy+'px)';
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    actor.classList.remove('is-jumping');
    bigHat.style.display='none';
    actor.insertAdjacentHTML('beforeend','<svg class=\"qc-mini-hat\" viewBox=\"0 0 120 90\"><path d=\"M22 68 C26 24, 66 8, 102 34 C84 36, 74 48, 72 68 Z\" fill=\"#dc2626\"/><circle cx=\"104\" cy=\"36\" r=\"11\" fill=\"#f8fafc\"/><rect x=\"14\" y=\"62\" width=\"66\" height=\"16\" rx=\"8\" fill=\"#f8fafc\"/></svg>');
    if(seat)actor.style.transform='translate('+seat.tx+'px,'+seat.ty+'px)';
    setDigitBubble(digits,actorIdx,'Hihi vừa y như đo luôn! 😎');
    qcAfkTimers.push(setTimeout(function(){
      if(!qcAfkEscaped)return;
      clearFaceEffects(face);
      setRingBubble(face,'Ủa... cái mũ của mình đâu mất tiêu rồi?! 👀❓');
      var eyes=face.querySelector('.qc-ring-eyes');
      if(eyes)eyes.style.transform='translateX(-8px)';
      qcAfkTimers.push(setTimeout(function(){if(eyes)eyes.style.transform='translateX(8px)';},900));
      qcAfkTimers.push(setTimeout(function(){
        if(!qcAfkEscaped)return;
        if(eyes)eyes.style.transform='';
        setDigitBubble(digits,actorIdx,'Hình như có người cần mũ kìa 🤭🎁');
        var mini=actor.querySelector('.qc-mini-hat');
        if(mini)mini.remove();
        var ar=actor.getBoundingClientRect();
        var hatFly=document.createElement('div');
        hatFly.className='qc-thrown-hat';
        hatFly.innerHTML='<svg viewBox=\"0 0 120 90\" width=\"68\" height=\"52\"><path d=\"M22 68 C26 24, 66 8, 102 34 C84 36, 74 48, 72 68 Z\" fill=\"#dc2626\"/><circle cx=\"104\" cy=\"36\" r=\"11\" fill=\"#f8fafc\"/><rect x=\"14\" y=\"62\" width=\"66\" height=\"16\" rx=\"8\" fill=\"#f8fafc\"/></svg>';
        var sx=ar.left+ar.width/2,sy=ar.top,ex=rr.left+rr.width/2,ey=rr.top-12;
        hatFly.style.left=sx+'px';hatFly.style.top=sy+'px';
        document.body.append(hatFly);
        var t0=0,dur=850;
        function throwHat(now){
          if(!t0)t0=now;
          var p=Math.min(1,(now-t0)/dur);
          var x=sx+(ex-sx)*p;
          var y=sy+(ey-sy)*p-Math.sin(p*Math.PI)*120;
          hatFly.style.left=x+'px';hatFly.style.top=y+'px';
          hatFly.style.transform='rotate('+(p*360-14)+'deg) scale('+(0.75+0.45*p)+')';
          if(p<1&&qcAfkEscaped)requestAnimationFrame(throwHat);
          else{
            hatFly.remove();
            bigHat.style.display='block';
            face.classList.add('is-happy');
            setRingBubble(face,'A mũ về rồi! Ấm áp quá 🥰');
            qcAfkTimers.push(setTimeout(function(){ringBackToSleep(face);},2300));
          }
        }
        requestAnimationFrame(throwHat);
      },2200));
    },2200));
  },1450));
}function runActionStarBalloon(digits,actorIdx){var mateIdx=getSeatMate(digits,actorIdx);var actor=digits.item(actorIdx),seat=qcAfkSeatMap.at(actorIdx);if(!seat)return;setDigitBubble(digits,actorIdx,'Có sao băng bay thấp kìa, túm đuôi làm bóng bay thử! 🎈🌠');actor.classList.add('is-balloon');actor.style.transform='translate('+(seat.tx+20)+'px,'+(seat.ty-190)+'px) rotate(-14deg)';qcAfkTimers.push(setTimeout(function(){if(!qcAfkEscaped)return;setDigitBubble(digits,mateIdx,'Ê coi chừng bay luôn lên mặt trăng bây giờ! 🌕😱');qcAfkTimers.push(setTimeout(function(){if(!qcAfkEscaped)return;setDigitBubble(digits,actorIdx,'Buông tay thôi, hạ cánh!! 🪂');actor.classList.remove('is-balloon');actor.classList.add('is-rushing');actor.style.transform='translate('+seat.tx+'px,'+seat.ty+'px) rotate(0deg)';qcAfkTimers.push(setTimeout(function(){actor.classList.remove('is-rushing');qcAfkBusyAction=false;},700));},2600));},2400));}function runActionSlipperFight(digits){var d0=digits.item(0),d2=digits.item(Math.min(2,digits.length-1));if(!d0||!d2||d0===d2){qcAfkBusyAction=false;return;}setDigitBubble(digits,0,'Nhìn mặt cậu thấy ghét quá, ăn chiếc dép nè! 🩴💢');var r0=d0.getBoundingClientRect(),r2=d2.getBoundingClientRect();var slip=document.createElement('div');slip.className='qc-throw-item';slip.textContent='🩴';slip.style.left=r0.left+'px';slip.style.top=r0.top+'px';document.body.append(slip);requestAnimationFrame(function(){slip.style.transition='transform .8s linear';slip.style.transform='translate('+(r2.left-r0.left)+'px,'+(r2.top-r0.top-26)+'px) rotate(720deg)';});qcAfkTimers.push(setTimeout(function(){slip.remove();if(!qcAfkEscaped)return;setDigitBubble(digits,Math.min(2,digits.length-1),'Hụt rồi nhé! Ơ... dép bay trúng bé đom đóm kìa! 🪲💥');qcAfkTimers.push(setTimeout(function(){if(!qcAfkEscaped)return;setDigitBubble(digits,0,'Ối xin lỗi bé đom đóm nha, tụi mình đình chiến! 🥺🙏');qcAfkBusyAction=false;},2800));},900));}function runActionGiantComet(digits,actorIdx){
  var face=studentScoreWrap&&studentScoreWrap.querySelector('.qc-ring-face');
  if(!face)return;
  var mateIdx=getSeatMate(digits,actorIdx);
  var comet=document.createElement('div');
  comet.className='qc-giant-comet';
  comet.innerHTML='<div class=\"qc-giant-comet-tail\"></div><div class=\"qc-giant-comet-head\"></div>';
  document.body.append(comet);
  setDigitBubble(digits,actorIdx,'Oa!! Nhìn lên trời kìa, ngôi sao chổi khổng lồ! ☄️✨');
  clearFaceEffects(face);
  face.classList.add('is-happy');
  setRingBubble(face,'Đẹp rực rỡ luôn, sáng cả bầu trời! 🤩🌠');
  var startX=-260,endX=window.innerWidth+280,t0=0,dur=7500;
  function glide(now){
    if(!t0)t0=now;
    var p=Math.min(1,(now-t0)/dur);
    var x=startX+(endX-startX)*p;
    var y=Math.sin(p*Math.PI)*(-38);
    comet.style.transform='translate('+x+'px,'+y+'px) rotate(-6deg)';
    if(p<1&&qcAfkEscaped)requestAnimationFrame(glide);
    else comet.remove();
  }
  requestAnimationFrame(glide);
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    setDigitBubble(digits,mateIdx,'Ước gì kỳ thi tới cả lớp đều đạt điểm cao! 🌟🙏');
  },3400));
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    ringBackToSleep(face);
  },7600));
}
function runActionRingWakeUp(digits,actorIdx){
  var face=studentScoreWrap&&studentScoreWrap.querySelector('.qc-ring-face');
  if(!face)return;
  clearFaceEffects(face);
  face.classList.add('is-yawning');
  setRingBubble(face,'Oáp... mấy giờ rồi nhỉ? 🥱🌙');
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    clearFaceEffects(face);
    face.classList.add('look-down','is-happy');
    setRingBubble(face,'Mấy đứa nhỏ vẫn ngoan ngoãn ngồi ngắm sao 🥰');
    setDigitBubble(digits,actorIdx,'Tụi em đang canh giấc ngủ cho anh đó! 🫡✨');
  },2400));
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    ringBackToSleep(face);
  },5200));
}
function playBoomSound(){if(!soundOn)return;try{var C=window.AudioContext||window.webkitAudioContext;if(!C)return;var ctx=new C(),now=ctx.currentTime,bufSize=ctx.sampleRate*1.4,buf=ctx.createBuffer(1,bufSize,ctx.sampleRate),data=buf.getChannelData(0);for(var i=0;i<bufSize;i++)data[i]=Math.random()*2-1;var noise=ctx.createBufferSource();noise.buffer=buf;var filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.setValueAtTime(520,now);filter.frequency.exponentialRampToValueAtTime(45,now+1.3);var gain=ctx.createGain();gain.gain.setValueAtTime(.85,now);gain.gain.exponentialRampToValueAtTime(.001,now+1.35);noise.connect(filter);filter.connect(gain);gain.connect(ctx.destination);noise.start(now);noise.stop(now+1.4);setTimeout(function(){try{ctx.close();}catch(e){}},1600);}catch(e){}}
function runActionBomb(digits,actorIdx){
  var face=studentScoreWrap&&studentScoreWrap.querySelector('.qc-ring-face');
  if(!face)return;
  var mateIdx=getSeatMate(digits,actorIdx);
  faceTurnToward(digits,actorIdx,mateIdx);
  setDigitBubble(digits,actorIdx,'Ê coi tui mới nhặt được quả bom mini nè! 💣😈');
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    setDigitBubble(digits,mateIdx,'Châm ngòi ném lên cho vòng tròn tỉnh ngủ đi! 🔥');
  },3500));
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    setDigitBubble(digits,actorIdx,'Ném bom đây!! 💣💨');
    setTimeout(function(){
      if(!qcAfkEscaped)return;
      clearFaceEffects(face);
      face.classList.add('is-scared','look-down');
      setRingBubble(face,'Á Á CÁI GÌ ĐANG BAY TỚI VẬY?! 😱💣');
    },320);
    throwItemToRing(digits.item(actorIdx),'bomb',function(hx,hy){
      playBoomSound();
      var boom=document.createElement('div');
      boom.className='qc-boom-flash';
      boom.style.left=hx+'px';boom.style.top=hy+'px';
      document.body.append(boom);
      setTimeout(function(){boom.remove();},750);
      studentScoreWrap.classList.remove('is-hit-shake');
      void studentScoreWrap.offsetWidth;
      studentScoreWrap.classList.add('is-hit-shake');
      studentScoreWrap.insertAdjacentHTML('beforeend','<div class=\"qc-ring-soot\"></div>');
      clearFaceEffects(face);
      face.classList.add('is-crying');
      face.insertAdjacentHTML('beforeend','<div class=\"qc-ring-tear left\"></div><div class=\"qc-ring-tear right\"></div>');
      setRingBubble(face,'Hức... sao lại ném bom đen thui mặt tui... 🥹💔');
      setDigitBubble(digits,mateIdx,'Ối nổ to quá! Chạy lẹ tụi bây ơi! 😱💦');
      qcAfkTimers.push(setTimeout(function(){
        if(!qcAfkEscaped)return;
        studentScoreWrap.classList.remove('is-hit-shake');
        setRingBubble(face,'Ấm ức thật sự luôn á... hức hức... 😢');
      },4000));
      qcAfkTimers.push(setTimeout(function(){
        if(!qcAfkEscaped)return;
        ringBackToSleep(face,'Thôi ngủ cho quên nỗi buồn vậy... 😪');
      },8000));
    });
  },6800));
}
function runActionFireworks(digits,actorIdx){
  var face=studentScoreWrap&&studentScoreWrap.querySelector('.qc-ring-face');
  if(!face)return;
  var mateIdx=getSeatMate(digits,actorIdx);
  setDigitBubble(digits,actorIdx,'Đêm đẹp quá, đốt pháo hoa ăn mừng điểm số nào! 🧨🎆');
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    setDigitBubble(digits,mateIdx,'Châm ngòi rồi! Lên trời nào!! 🚀✨');
    launchFireworks(studentScoreWrap);
    playBoomSound();
    qcAfkTimers.push(setTimeout(function(){
      if(!qcAfkEscaped)return;
      launchFireworks(document.body);
      playBoomSound();
      clearFaceEffects(face);
      face.classList.add('is-happy');
      setRingBubble(face,'Oa pháo hoa rực rỡ quá! Tuyệt vời! 🎆🤩');
    },900));
    qcAfkTimers.push(setTimeout(function(){
      if(!qcAfkEscaped)return;
      launchFireworks(studentScoreWrap);
      playBoomSound();
      setDigitBubble(digits,actorIdx,'Quá đã luôn! Chúc mừng cả lớp! 🎉🥳');
    },2200));
    qcAfkTimers.push(setTimeout(function(){
      if(!qcAfkEscaped)return;
      ringBackToSleep(face);
    },5200));
  },2800));
}
function runActionGoAway(digits,actorIdx){
  var mateIdx=getSeatMate(digits,actorIdx);
  var mate=digits.item(mateIdx),seat=qcAfkSeatMap.at(mateIdx);
  if(!mate||!seat){qcAfkBusyAction=false;return;}
  faceTurnToward(digits,actorIdx,mateIdx);
  setDigitBubble(digits,actorIdx,'Đi chỗ khác chơi đi 😒');
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    setDigitBubble(digits,mateIdx,'Được thôi 🗿');
    mate.classList.add('is-jumping');
    var dir=mateIdx%2===0?-1:1;
    mate.style.transform='translate('+(seat.tx+dir*160)+'px,'+seat.ty+'px)';
  },2400));
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    mate.classList.remove('is-jumping');
    setDigitBubble(digits,mateIdx,'Chỗ kia chán phèo, quay lại ngồi tiếp vậy 🚶‍♂️');
    mate.classList.add('is-crawling');
    mate.style.transform='translate('+seat.tx+'px,'+seat.ty+'px)';
  },6200));
  qcAfkTimers.push(setTimeout(function(){
    mate.classList.remove('is-crawling');
    setDigitBubble(digits,actorIdx,'Ủa tưởng đi luôn rồi chứ?! 🤨');
    qcAfkTimers.push(setTimeout(function(){setDigitBubble(digits,0,'');qcAfkBusyAction=false;},2400));
  },10800));
}
function runActionMathFlex(digits,actorIdx){
  var mateIdx=getSeatMate(digits,actorIdx);
  faceTurnToward(digits,actorIdx,mateIdx);
  setDigitBubble(digits,actorIdx,'Đố cậu 1 + 1 bằng mấy? 🧠');
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    setDigitBubble(digits,mateIdx,'Bằng 11 chứ gì, dễ ợt! 😎');
  },2800));
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    setDigitBubble(digits,actorIdx,'Hèn gì điểm của tụi mình mới ra nông nỗi này... 🤦‍♂️');
    qcAfkTimers.push(setTimeout(function(){setDigitBubble(digits,0,'');qcAfkBusyAction=false;},3000));
  },5800));
}
function runActionPushUp(digits,actorIdx){
  var actor=digits.item(actorIdx);
  if(!actor){qcAfkBusyAction=false;return;}
  setDigitBubble(digits,actorIdx,'Ngồi lâu mỏi lưng quá, hít đất 10 cái nào! 💪😤');
  actor.classList.add('is-seesaw');
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    actor.classList.remove('is-seesaw');
    setDigitBubble(digits,actorIdx,'Hộc... hộc... 1 cái là đủ rồi 🥵💦');
    qcAfkTimers.push(setTimeout(function(){setDigitBubble(digits,0,'');qcAfkBusyAction=false;},2600));
  },3400));
}
function runActionHideAndSeek(digits,actorIdx){
  var mateIdx=getSeatMate(digits,actorIdx);
  var actor=digits.item(actorIdx);
  if(!actor){qcAfkBusyAction=false;return;}
  faceTurnToward(digits,actorIdx,mateIdx);
  setDigitBubble(digits,actorIdx,'Chơi trốn tìm không? Đếm tới 3 nha! 🙈');
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    actor.style.opacity='0.12';
    setDigitBubble(digits,mateIdx,'Ủa tàng hình luôn rồi à?! Tìm kiểu gì 😵‍💫');
  },2600));
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    actor.style.opacity='1';
    setDigitBubble(digits,actorIdx,'Hù! Tui ở ngay đây nè 👻😝');
    qcAfkTimers.push(setTimeout(function(){setDigitBubble(digits,0,'');qcAfkBusyAction=false;},2500));
  },5800));
}
function runActionMosquito(digits,actorIdx){
  var mateIdx=getSeatMate(digits,actorIdx);
  var mate=digits.item(mateIdx),seat=qcAfkSeatMap.at(mateIdx);
  if(!mate||!seat){qcAfkBusyAction=false;return;}
  faceTurnToward(digits,actorIdx,mateIdx);
  setDigitBubble(digits,actorIdx,'Suỵt! Có con muỗi đang đậu trên đầu cậu kìa! 🦟');
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    setDigitBubble(digits,actorIdx,'Đứng im để tui đập cho! BỐP!! 👋💥');
    mate.classList.add('is-blown');
    mate.style.transform='translate('+seat.tx+'px,'+(seat.ty+22)+'px) rotate(90deg) scaleY(0.6)';
    setDigitBubble(digits,mateIdx,'Á á! Muỗi bay mất rồi, đầu tui bẹp dí luôn rồi!! 😵‍💫💫');
  },2800));
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    mate.classList.remove('is-blown');
    mate.style.transform='translate('+seat.tx+'px,'+seat.ty+'px) rotate(0deg) scaleY(1)';
    setDigitBubble(digits,actorIdx,'Hehe xin lỗi, trượt tay tí thôi mà 🤭');
    qcAfkTimers.push(setTimeout(function(){setDigitBubble(digits,0,'');qcAfkBusyAction=false;},2400));
  },6200));
}
function runActionDiscoParty(digits,actorIdx){
  var face=studentScoreWrap&&studentScoreWrap.querySelector('.qc-ring-face');
  var sky=document.getElementById('qcAfkSky');
  setDigitBubble(digits,actorIdx,'Buồn ngủ quá, lên nhạc quẩy một bài đi anh em! 🎧🕺');
  digits.forEach(function(d){d.classList.add('is-seesaw');});
  if(face){clearFaceEffects(face);face.classList.add('is-happy');setRingBubble(face,'Quẩy lên!! 🪩🎶');}
  var discoColors=['radial-gradient(circle,rgba(236,72,153,.45),rgba(2,6,23,.95) 75%)','radial-gradient(circle,rgba(56,189,248,.45),rgba(2,6,23,.95) 75%)','radial-gradient(circle,rgba(250,204,21,.45),rgba(2,6,23,.95) 75%)'];
  var step=0,discoIv=setInterval(function(){if(sky)sky.style.background=discoColors[step++%discoColors.length];},450);
  qcAfkTimers.push(setTimeout(function(){
    clearInterval(discoIv);
    if(sky)sky.style.background='';
    digits.forEach(function(d){d.classList.remove('is-seesaw');});
    if(!qcAfkEscaped)return;
    setDigitBubble(digits,actorIdx,'Hết nhạc rồi, giải tán ai về chỗ nấy! 😮‍💨');
    if(face)ringBackToSleep(face);
    else qcAfkBusyAction=false;
  },5500));
}
function runActionHandstand(digits,actorIdx){
  var mateIdx=getSeatMate(digits,actorIdx);
  var actor=digits.item(actorIdx),seat=qcAfkSeatMap.at(actorIdx);
  if(!actor||!seat){qcAfkBusyAction=false;return;}
  faceTurnToward(digits,actorIdx,mateIdx);
  setDigitBubble(digits,actorIdx,'Xem tui trồng cây chuối khoe cơ bắp nè! 🤸‍♂️🔥');
  actor.style.transform='translate('+seat.tx+'px,'+(seat.ty-14)+'px) rotate(180deg)';
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    setDigitBubble(digits,mateIdx,'Ghê vậy sao! Đỉnh của chóp luôn 👏😎');
  },2500));
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    actor.style.transform='translate('+seat.tx+'px,'+seat.ty+'px) rotate(0deg)';
    setDigitBubble(digits,actorIdx,'Ui da máu dồn lên não chóng mặt quá... 😵');
    qcAfkTimers.push(setTimeout(function(){setDigitBubble(digits,0,'');qcAfkBusyAction=false;},2400));
  },5500));
}
function runActionPopQuizStudent(digits,actorIdx){
  var mateIdx=getSeatMate(digits,actorIdx);
  faceTurnToward(digits,actorIdx,mateIdx);
  setDigitBubble(digits,actorIdx,'Hôm nay tui làm giám khảo! Đố cậu thủ đô nước Pháp là gì? 🧐📋');
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    setDigitBubble(digits,mateIdx,'Là... chữ P chứ gì! Quá đơn giản! 🤓☝️');
  },3200));
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    setDigitBubble(digits,actorIdx,'10 điểm về chỗ! Thông minh giống chủ nhân ghê! 🏆😂');
    qcAfkTimers.push(setTimeout(function(){setDigitBubble(digits,0,'');qcAfkBusyAction=false;},2800));
  },6400));
}
function runActionSlipOffChair(digits,actorIdx){
  var mateIdx=getSeatMate(digits,actorIdx);
  var actor=digits.item(actorIdx),seat=qcAfkSeatMap.at(actorIdx);
  if(!actor||!seat){qcAfkBusyAction=false;return;}
  setDigitBubble(digits,actorIdx,'Ngồi vắt chân chéo cho ngầu coi... 😎');
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    actor.classList.add('is-blown');
    actor.style.transform='translate('+(seat.tx+28)+'px,'+(seat.ty+48)+'px) rotate(85deg)';
    setDigitBubble(digits,actorIdx,'Á Á TRƯỢT CHÂN RỚT GHẾ RỒI!! 😭💥');
  },2400));
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    actor.classList.remove('is-blown');
    actor.classList.add('is-crawling');
    actor.style.transform='translate('+seat.tx+'px,'+seat.ty+'px) rotate(0deg)';
    setDigitBubble(digits,mateIdx,'Bớt làm màu lại giùm cái đi bạn ơi 🤣');
  },5200));
  qcAfkTimers.push(setTimeout(function(){
    actor.classList.remove('is-crawling');
    setDigitBubble(digits,0,'');qcAfkBusyAction=false;
  },9800));
}
function runActionRockPaperScissors(digits,actorIdx){
  var mateIdx=getSeatMate(digits,actorIdx);
  faceTurnToward(digits,actorIdx,mateIdx);
  setDigitBubble(digits,actorIdx,'Oẳn tù tì xem ai phải đi rửa bát tối nay nào! ✌️✊🖐️');
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    setDigitBubble(digits,mateIdx,'Ra cái Búa nè! ✊ Thắng chắc rồi!');
  },2600));
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    setDigitBubble(digits,actorIdx,'Tui ra cái Bao! 🖐️ Chúc bạn rửa bát vui vẻ nha 🧼😂');
  },5200));
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    setDigitBubble(digits,mateIdx,'Ăn gian! Rõ ràng cậu ra chậm hơn 1 giây! 😤💢');
    qcAfkTimers.push(setTimeout(function(){setDigitBubble(digits,0,'');qcAfkBusyAction=false;},2800));
  },7800));
}
function runActionHoldBreath(digits,actorIdx){
  var mateIdx=getSeatMate(digits,actorIdx);
  faceTurnToward(digits,actorIdx,mateIdx);
  setDigitBubble(digits,actorIdx,'Thi xem ai nín thở lâu hơn không? Bắt đầu! 😤');
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    setDigitBubble(digits,mateIdx,'1... 2... 3... Phù! Chịu hết nổi rồi! 😮‍💨💦');
  },3200));
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    setDigitBubble(digits,actorIdx,'Haha yếu xìu! Tui... khụ khụ... cũng suýt ngất... 😵‍💫');
    qcAfkTimers.push(setTimeout(function(){setDigitBubble(digits,0,'');qcAfkBusyAction=false;},2800));
  },6000));
}
function runActionWhisperSecret(digits,actorIdx){
  var mateIdx=getSeatMate(digits,actorIdx);
  faceTurnToward(digits,actorIdx,mateIdx);
  setDigitBubble(digits,actorIdx,'Lại gần đây tui kể bí mật động trời này cho nghe 🤫👂');
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    setDigitBubble(digits,mateIdx,'Gì thế? Kể lẹ đi tò mò quá! 👀');
  },2600));
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    setDigitBubble(digits,actorIdx,'Thật ra... tui cũng không biết câu cuối làm kiểu gì 😆');
    qcAfkTimers.push(setTimeout(function(){setDigitBubble(digits,0,'');qcAfkBusyAction=false;},2800));
  },5400));
}
function scheduleNextInteraction(digits){
  if(!qcAfkEscaped)return;
  var delay=17000+Math.floor(Math.random()*5000);
  qcAfkTimers.push(setTimeout(function(){
    if(!qcAfkEscaped)return;
    var available=Array.of(0,1,2,3,4,5,6,7,8,9,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26);
    if(qcAfkRelation==='rivals')available=Array.of(1,2,3,4,5,6,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26);
    var choices=available.filter(function(a){return a!==qcAfkLastAction;});
    var pick=choices.at(Math.floor(Math.random()*choices.length));
    qcAfkLastAction=pick;qcAfkBusyAction=true;
    var actorIdx=Math.floor(Math.random()*digits.length);
    if(pick===0)runActionRock(digits,actorIdx);
    else if(pick===1)runActionGift(digits,actorIdx);
    else if(pick===2)runActionSelfie(digits,actorIdx);
    else if(pick===3)runActionCommaKick(digits);
    else if(pick===4)runActionCatchStar(digits,actorIdx);
    else if(pick===5)runActionGhostStory(digits,actorIdx);
    else if(pick===6)runActionHackScore(digits,actorIdx);
    else if(pick===7)runActionSeesaw(digits);
    else if(pick===8)runActionStealHat(digits,actorIdx);
    else if(pick===9)runActionStarBalloon(digits,actorIdx);
    else if(pick===10)runActionSlipperFight(digits);
    else if(pick===11)runActionGiantComet(digits,actorIdx);
    else if(pick===12)runActionRingWakeUp(digits,actorIdx);
    else if(pick===13)runActionBomb(digits,actorIdx);
    else if(pick===14)runActionFireworks(digits,actorIdx);
    else if(pick===15)runActionGoAway(digits,actorIdx);
    else if(pick===16)runActionMathFlex(digits,actorIdx);
    else if(pick===17)runActionPushUp(digits,actorIdx);
    else if(pick===18)runActionHideAndSeek(digits,actorIdx);
    else if(pick===19)runActionMosquito(digits,actorIdx);
    else if(pick===20)runActionDiscoParty(digits,actorIdx);
    else if(pick===21)runActionHandstand(digits,actorIdx);
    else if(pick===22)runActionPopQuizStudent(digits,actorIdx);
    else if(pick===23)runActionSlipOffChair(digits,actorIdx);
    else if(pick===24)runActionRockPaperScissors(digits,actorIdx);
    else if(pick===25)runActionHoldBreath(digits,actorIdx);
    else runActionWhisperSecret(digits,actorIdx);
    scheduleNextInteraction(digits);
  },delay));
}
function recallAfkDigits(caught){if(!qcAfkEscaped||!studentScore)return;qcAfkEscaped=false;qcAfkBusyAction=false;clearAfkTimers();clearAfkSky();var sky=document.getElementById('qcAfkSky');if(sky)sky.style.background='';if(studentResultScreen)studentResultScreen.classList.remove('is-afk-mode');if(qcAfkPrevTheme){var prevT=qcAfkPrevTheme;qcAfkPrevTheme='';applyTheme(prevT);}document.querySelectorAll('.qc-fake-zero,.qc-mini-hat').forEach(function(n){n.remove();});var digits=studentScore.querySelectorAll('.qc-afk-digit');setDigitBubble(digits,0,caught?'Bị tóm tại trận rồi!! 🚨😱':'Á! Nó quay lại rồi! 🏃‍♂️💨');digits.forEach(function(d){d.style.opacity='1';d.classList.remove('is-jumping','is-blown','is-seesaw','is-balloon','face-left','face-right');d.classList.add('is-rushing');d.style.transform='translate(0px,0px) rotate(0deg)';});clearTimeout(qcAfkRushTimer);qcAfkRushTimer=setTimeout(function(){digits.forEach(function(d){var old=d.querySelector('.qc-afk-tag');if(old)old.remove();d.classList.remove('is-rushing');});},600);}function armScoreAfk(){clearTimeout(qcAfkTimer);if(qcAfkEscaped)recallAfkDigits();if(!submitted||!studentScoreWrap||studentResultScreen.hidden)return;qcAfkTimer=setTimeout(triggerAfkEscape,10000);}['pointerdown','touchstart','touchmove','touchend','keydown','mousemove','scroll','wheel'].forEach(function(ev){document.addEventListener(ev,function(e){if(submitted&&!studentResultScreen.hidden){if(qcAfkEscaped&&e.target&&e.target.closest&&e.target.closest('.qc-afk-digit')){clearTimeout(qcAfkTimer);recallAfkDigits(true);qcAfkTimer=setTimeout(triggerAfkEscape,10000);return;}armScoreAfk();}},{passive:true});});if(reviewAnswersBtn)reviewAnswersBtn.addEventListener('click',openReview);if(backToResultsBtn)backToResultsBtn.addEventListener('click',returnToResults);if(retakeStudentBtn)retakeStudentBtn.addEventListener('click',retake);`+
"function finish(){if(submitted)return;stopAllQuestionMedia();submitted=true;if(clock)clearInterval(clock);clock=null;showTimer();cards.forEach(function(f,i){if(reveal!=='none')showFeedback(i,true);f.querySelectorAll('input,textarea,button.confirm-answer').forEach(function(x){x.disabled=true;});});renderStudentResults();if(resultEl)resultEl.hidden=true;if(submitBtn){submitBtn.disabled=true;submitBtn.textContent='Đã nộp bài';}if(submitAllBtn)submitAllBtn.disabled=true;saveProgress();}"+
"function showIncompleteSubmitModal(missingList){return new Promise(function(resolve){var old=document.getElementById('qcIncompleteSubmitModal');if(old)old.remove();if(!document.getElementById('qcIncompleteModalStyle')){var st=document.createElement('style');st.id='qcIncompleteModalStyle';st.textContent='#qcIncompleteSubmitModal section{animation:qcIncPop .26s cubic-bezier(.2,1.25,.4,1) both;transition:box-shadow .25s ease,transform .25s ease}#qcIncompleteSubmitModal section:hover{box-shadow:0 28px 80px rgba(0,0,0,.65),0 0 32px rgba(239,68,68,.26)!important}#qcIncompleteCancelBtn{transition:transform .2s ease,border-color .2s ease,background .2s ease,box-shadow .2s ease,color .2s ease}#qcIncompleteCancelBtn:hover{transform:translateY(-2px);border-color:#94a3b8!important;background:rgba(148,163,184,.14)!important;color:#fff!important;box-shadow:0 8px 22px rgba(15,23,42,.45),0 0 0 2px rgba(148,163,184,.18)}#qcIncompleteCancelBtn:active{transform:translateY(0)}#qcIncompleteOkBtn{transition:transform .2s ease,opacity .2s ease,background .2s ease,box-shadow .2s ease}#qcIncompleteOkBtn:not(:disabled):hover{transform:translateY(-2px);background:#ef4444!important;box-shadow:0 10px 26px rgba(239,68,68,.48),0 0 0 3px rgba(239,68,68,.22)!important}#qcIncompleteOkBtn:not(:disabled):active{transform:translateY(0)}@keyframes qcIncPop{from{opacity:0;transform:scale(.92) translateY(8px)}to{opacity:1;transform:scale(1) translateY(0)}}';document.head.appendChild(st);}var overlay=document.createElement('div');overlay.id='qcIncompleteSubmitModal';overlay.style.cssText='position:fixed;inset:0;z-index:999999;display:grid;place-items:center;padding:18px;background:rgba(3,7,18,.78);backdrop-filter:blur(7px);font:14px/1.5 Inter,system-ui,sans-serif';var card=document.createElement('section');card.style.cssText='width:min(100%,450px);padding:26px;border:1px solid rgba(239,68,68,.75);border-radius:20px;background:linear-gradient(160deg,#181e2e,#121724);color:#f8fafc;box-shadow:0 24px 70px rgba(0,0,0,.58),0 0 24px rgba(239,68,68,.18);text-align:center';var title=document.createElement('h2');title.textContent='Bạn chưa trả lời hết câu hỏi!';title.style.cssText='margin:0 0 10px;color:#fca5a5;font:800 21px Inter,system-ui,sans-serif';var msg=document.createElement('p');msg.innerHTML='Còn <strong style=\"color:#fde047\">'+missingList.length+' câu</strong> chưa hoàn thành:<br><span style=\"display:inline-block;margin-top:8px;padding:8px 12px;border-radius:10px;background:rgba(239,68,68,.14);border:1px solid rgba(239,68,68,.35);color:#fecaca;font-weight:750;line-height:1.5;max-height:120px;overflow-y:auto\">Câu '+missingList.join(', Câu ')+'</span><br><span style=\"display:block;margin-top:10px\">Xác nhận nộp bài?</span>';msg.style.cssText='margin:0 0 22px;color:#cbd5e1;font-size:14px';var actions=document.createElement('div');actions.style.cssText='display:flex;gap:12px;justify-content:center';var cancelBtn=document.createElement('button');cancelBtn.id='qcIncompleteCancelBtn';cancelBtn.type='button';cancelBtn.textContent='Quay lại làm tiếp';cancelBtn.style.cssText='flex:1;min-height:44px;border:1px solid #475569;border-radius:11px;background:rgba(30,41,59,.55);color:#e2e8f0;font-weight:750;cursor:pointer';var okBtn=document.createElement('button');okBtn.id='qcIncompleteOkBtn';okBtn.type='button';okBtn.disabled=true;okBtn.textContent='Xác nhận (5s)';okBtn.style.cssText='flex:1;min-height:44px;border:1px solid #ef4444;border-radius:11px;background:#dc2626;color:#fff;font-weight:850;opacity:.45;cursor:not-allowed;box-shadow:0 6px 18px rgba(220,38,38,.25)';var sec=5,tId=setInterval(function(){sec--;if(sec>0)okBtn.textContent='Xác nhận ('+sec+'s)';else{clearInterval(tId);okBtn.disabled=false;okBtn.style.opacity='1';okBtn.style.cursor='pointer';okBtn.textContent='Xác nhận';okBtn.focus();}},1000);function close(val){clearInterval(tId);overlay.remove();resolve(val);}cancelBtn.addEventListener('click',function(){close(false);});okBtn.addEventListener('click',function(){if(!okBtn.disabled)close(true);});overlay.addEventListener('click',function(e){if(e.target===overlay)close(false);});actions.append(cancelBtn,okBtn);card.append(title,msg,actions);overlay.append(card);document.body.append(overlay);});}"+
"async function attemptSubmit(){var missing=cards.map(function(_,i){return answered(i)?null:i+1;}).filter(Boolean);if(missing.length&&!await showIncompleteSubmitModal(missing))return;finish();}"+
"function tone(){if(!soundOn)return;try{var C=window.AudioContext||window.webkitAudioContext;if(!C)return;var c=new C(),o=c.createOscillator(),gn=c.createGain(),now=c.currentTime;o.type='sine';o.frequency.setValueAtTime(520,now);gn.gain.setValueAtTime(.0001,now);gn.gain.exponentialRampToValueAtTime(.22,now+.012);gn.gain.exponentialRampToValueAtTime(.0001,now+.13);o.connect(gn);gn.connect(c.destination);o.start(now);o.stop(now+.14);setTimeout(function(){c.close();},260);}catch(e){}}"+
"var studentName='',studentClass='',studentEmail='',studentId='',attemptId='',storageKey='quizcraft-student-'+assignmentId,identityKey='quizcraft-student-identity-'+assignmentId,antiCheatLockTimer=null,antiCheatLastEventAt=0,studentHiddenAt=0,studentAccountSession=null,studentAuthMode='login',studentOtpId='',studentPendingReauth=false,studentAuthManualOpen=false,studentVisibilityTimer=null,studentStarted=false;"+
"function saveProgress(){try{var values=cards.map(function(f){if(f.dataset.type==='truefalse')return tfAnswers(f);var r=f.querySelector('input:checked'),t=f.querySelector('input[type=text],textarea');return r?r.value:t?t.value:'';});localStorage.setItem(storageKey,JSON.stringify({version:2,assignmentId:assignmentId,values:values,flagged:[].slice.call(flagged),current:current,mode:mode,locked:[].slice.call(locked),submitted:submitted,soundOn:soundOn,theme:studentTheme?studentTheme.value:'dark',timer:timer,elapsedSeconds:elapsedSeconds,studentName:studentName,studentClass:studentClass,studentEmail:studentEmail,studentId:studentId,attemptId:attemptId,started:!!studentStarted,savedAt:Date.now()}));}catch(e){}}"+
"var qcStudentThemeMode='dark',qcStudentCustomBg='',qcStudentWeather=null,qcStudentAutoTimer=0;try{qcStudentCustomBg=localStorage.getItem('qc-student-custom-bg-v1')||'';}catch(e){}"+
"function qcBuildStudentMoonSvg(d){d=d||new Date();var syn=29.53058867,days=(d.getTime()-Date.UTC(2000,0,6,18,14,0))/86400000,ph=((days%syn)+syn)%syn/syn,r=42,cx=50,cy=50,wax=ph<=0.5,k=Math.cos(ph*2*Math.PI),rx=Math.max(0.5,Math.abs(k)*r),so=wax?1:0,si=(ph<0.25||(ph>0.5&&ph<0.75))?0:1,path=(ph<0.02||ph>0.98)?'':'M '+cx+' '+(cy-r)+' A '+r+' '+r+' 0 0 '+so+' '+cx+' '+(cy+r)+' A '+rx+' '+r+' 0 0 '+si+' '+cx+' '+(cy-r)+' Z';return '<svg viewBox=\"0 0 100 100\" width=\"100%\" height=\"100%\"><circle cx=\"50\" cy=\"50\" r=\"42\" fill=\"rgba(148,163,184,0.16)\" stroke=\"rgba(254,240,138,0.28)\" stroke-width=\"1.5\"/>'+(path?'<path d=\"'+path+'\" fill=\"#fef08a\"/>':'')+'<circle cx=\"38\" cy=\"36\" r=\"4\" fill=\"rgba(202,138,4,0.22)\"/><circle cx=\"60\" cy=\"54\" r=\"5.5\" fill=\"rgba(202,138,4,0.18)\"/></svg>';}"+
"function qcUpdateStudentSkyClock(){var elC=document.getElementById('studentSkyClock');if(!elC)return;var n=new Date();elC.textContent='🕒 '+String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0')+':'+String(n.getSeconds()).padStart(2,'0');}qcUpdateStudentSkyClock();setInterval(qcUpdateStudentSkyClock,1000);"+
"function qcSyncStudentWeather(){qcUpdateStudentSkyClock();qcUpdateStudentSkyClock();fetch('https://api.open-meteo' + '.com/v1/forecast?latitude=21.028&longitude=105.854&current=temperature_2m,weather_code,is_day').then(function(r){return r.ok?r.json():null;}).then(function(d){if(!d||!d.current)return;qcStudentWeather={temp:Number(d.current.temperature_2m),code:Number(d.current.weather_code||0)};qcUpdateStudentSkyClock();qcApplyStudentWeather();}).catch(function(){});}"+
"function qcApplyStudentWeather(){var wl=document.getElementById('qcStudentWeatherLayer');if(!wl){wl=document.createElement('div');wl.id='qcStudentWeatherLayer';wl.style.cssText='position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden';document.body.prepend(wl);}wl.replaceChildren();if(qcStudentThemeMode!=='auto'||!qcStudentWeather)return;var c=qcStudentWeather.code,rain=(c>=51&&c<=67)||(c>=80&&c<=82)||(c>=95&&c<=99);if(rain){for(var i=0;i<32;i++){var dr=document.createElement('span');dr.style.cssText='position:absolute;top:-30px;left:'+(Math.random()*105).toFixed(1)+'%;width:1.5px;height:22px;background:linear-gradient(180deg,transparent,rgba(147,197,253,.6));transform:rotate(12deg);animation:qcStRain '+(0.75+Math.random()*0.45).toFixed(2)+'s linear '+(-Math.random()*2).toFixed(2)+'s infinite';wl.append(dr);}}}"+
"function qcRenderStudentAmbient(actual){var host=document.getElementById('qcStudentAmbient');if(!host){var st=document.createElement('style');st.textContent='body,main,.head,.sheet,.navigator{transition:background-color 2.2s ease,color 1.4s ease,border-color 1.4s ease}main,.qc-footer{position:relative;z-index:1}@keyframes qcStTwinkle{0%{opacity:.2;transform:scale(.8)}100%{opacity:.95;transform:scale(1.25)}}@keyframes qcStShoot{0%{opacity:0;transform:translate(0,0) rotate(148deg)}4%{opacity:.95}16%{opacity:0;transform:translate(-340px,215px) rotate(148deg)}100%{opacity:0}}@keyframes qcStCloud{from{transform:translateX(-180px)}to{transform:translateX(calc(100vw + 220px))}}@keyframes qcStRain{to{transform:translate(-45px,106vh) rotate(12deg)}}body[data-theme=custom]{background-image:linear-gradient(180deg,rgba(6,10,20,.56),rgba(9,14,26,.72)),var(--qc-st-custom-bg)!important;background-size:cover!important;background-position:center!important;background-attachment:fixed!important}';document.head.append(st);host=document.createElement('div');host.id='qcStudentAmbient';host.style.cssText='position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden';var night=document.createElement('div');night.dataset.l='night';night.style.cssText='position:absolute;inset:0;opacity:0;transition:opacity 2.6s ease';var moonO=document.createElement('div');moonO.dataset.c='moon';moonO.style.cssText='position:absolute;top:118px;right:5%;width:72px;height:72px;transition:transform 2.8s cubic-bezier(.22,1,.36,1),opacity 2.4s ease';var moonG=document.createElement('div');moonG.dataset.mg='1';moonG.style.cssText='width:62px;height:62px;filter:drop-shadow(0 0 18px rgba(254,240,138,.45))';moonO.append(moonG);night.append(moonO);for(var i=0;i<28;i++){var s=document.createElement('span'),sz=(1.5+Math.random()*2).toFixed(1)+'px';s.style.cssText='position:absolute;border-radius:50%;background:#fff;width:'+sz+';height:'+sz+';left:'+(Math.random()*98).toFixed(1)+'%;top:'+(Math.random()*92).toFixed(1)+'%;animation:qcStTwinkle '+(2.6+Math.random()*3.5).toFixed(1)+'s ease-in-out '+(Math.random()*3).toFixed(1)+'s infinite alternate';night.append(s);}for(var m=0;m<3;m++){var sh=document.createElement('span');sh.style.cssText='position:absolute;top:'+(8+m*16)+'%;left:'+(56+m*16)+'%;width:115px;height:1.8px;background:linear-gradient(90deg,#fff,rgba(125,211,252,.6),transparent);opacity:0;animation:qcStShoot '+(9+m*3.5)+'s linear '+(m*3.2)+'s infinite';night.append(sh);}var day=document.createElement('div');day.dataset.l='day';day.style.cssText='position:absolute;inset:0;opacity:0;transition:opacity 2.6s ease';var sunO=document.createElement('div');sunO.dataset.c='sun';sunO.style.cssText='position:absolute;top:118px;left:5%;width:76px;height:76px;border-radius:50%;background:radial-gradient(circle,#fde047 18%,#f59e0b 58%,rgba(245,158,11,0) 74%);box-shadow:0 0 42px rgba(245,158,11,.42);transition:transform 2.8s cubic-bezier(.22,1,.36,1),opacity 2.4s ease';day.append(sunO);[0,1,2].forEach(function(c){var cl=document.createElement('div');cl.style.cssText='position:absolute;left:0;top:'+(140+c*95)+'px;width:130px;height:38px;border-radius:99px;background:rgba(255,255,255,.72);animation:qcStCloud '+(46+c*14)+'s linear '+(-c*16)+'s infinite';day.append(cl);});host.append(night,day);document.body.prepend(host);}var nL=host.querySelector('[data-l=night]'),dL=host.querySelector('[data-l=day]'),mO=host.querySelector('[data-c=moon]'),sO=host.querySelector('[data-c=sun]'),mG=host.querySelector('[data-mg]');if(mG)mG.innerHTML=qcBuildStudentMoonSvg(new Date());if(actual==='custom'){nL.style.opacity='0';dL.style.opacity='0';qcApplyStudentWeather();return;}var isD=['dark','cyber','matrix','nebula','graphite'].indexOf(actual)>=0;requestAnimationFrame(function(){nL.style.opacity=isD?'1':'0';dL.style.opacity=isD?'0':'1';mO.style.transform=isD?'translate(0,0) scale(1)':'translate(55px,210px) scale(.6)';mO.style.opacity=isD?'1':'0';sO.style.transform=!isD?'translate(0,0) scale(1)':'translate(-55px,210px) scale(.6)';sO.style.opacity=!isD?'1':'0';qcApplyStudentWeather();});}"+
"function applyTheme(v){var all=['mint','sunset','ocean','lavender','mono','dark','cyber','matrix','nebula','graphite','custom','auto'];qcStudentThemeMode=all.indexOf(v)>=0?v:'auto';clearInterval(qcStudentAutoTimer);qcStudentAutoTimer=0;var next=qcStudentThemeMode;if(qcStudentThemeMode==='auto'){var h=new Date().getHours();next=(h>=6&&h<18)?'mint':'dark';qcSyncStudentWeather();qcStudentAutoTimer=setInterval(function(){if(qcStudentThemeMode==='auto'){var nh=new Date().getHours(),rt=(nh>=6&&nh<18)?'mint':'dark';applyTheme(rt);}},60000);}else if(qcStudentThemeMode==='custom'){if(qcStudentCustomBg)document.body.style.setProperty('--qc-st-custom-bg','url(\"'+qcStudentCustomBg.replace(/\"/g,'\\\\\"')+'\")');else{qcStudentThemeMode='dark';next='dark';}}if(qcStudentThemeMode!=='custom')document.body.style.removeProperty('--qc-st-custom-bg');var isDark=['dark','cyber','matrix','nebula','graphite','custom'].indexOf(next)>=0;document.documentElement.dataset.theme=next;document.documentElement.style.colorScheme=isDark?'dark':'light';document.body.dataset.theme=next;document.body.classList.toggle('dark',isDark);if(studentTheme)studentTheme.value=qcStudentThemeMode;qcRenderStudentAmbient(next);}var stCustomInp=document.getElementById('studentCustomBgInput');if(studentTheme){studentTheme.addEventListener('change',function(e){if(studentTheme.value==='custom'){e.stopImmediatePropagation();if(stCustomInp){stCustomInp.value='';stCustomInp.click();}}},true);}if(stCustomInp){stCustomInp.addEventListener('change',function(){var f=stCustomInp.files&&stCustomInp.files[0];if(!f)return;var rd=new FileReader();rd.onload=function(){qcStudentCustomBg=String(rd.result||'');try{localStorage.setItem('qc-student-custom-bg-v1',qcStudentCustomBg);}catch(e){}applyTheme('custom');saveProgress();};rd.readAsDataURL(f);});}applyTheme('dark');"+
"function labelSound(){if(soundToggle)soundToggle.textContent=soundOn?'Âm thanh: Bật':'Âm thanh: Tắt';}"+
"var clockStartTs=0,clockBaseElapsed=0,clockBaseTimer=0,clockLastPingMinute=0;function startClock(){if(submitted)return;if(clock){clearInterval(clock);clock=null;}if(settings.duration>0&&timer<=0){finish();return;}clockStartTs=Date.now();clockBaseElapsed=elapsedSeconds;clockBaseTimer=timer;clockLastPingMinute=Math.floor(elapsedSeconds/60);clock=setInterval(function(){if(submitted){clearInterval(clock);clock=null;return;}var diff=Math.max(0,Math.floor((Date.now()-clockStartTs)/1000));elapsedSeconds=clockBaseElapsed+diff;if(settings.duration>0){timer=Math.max(0,clockBaseTimer-diff);}showTimer();if(elapsedSeconds%5===0)saveProgress();var curMin=Math.floor(elapsedSeconds/60);if(curMin>clockLastPingMinute&&entryToken&&!qcExpiredLocalMode){clockLastPingMinute=curMin;appsScriptRequest({action:'examAccess',teacherId:teacherId,examId:assignmentId,studentId:studentId,classCode:studentClass,entryToken:entryToken,inProgress:true}).catch(function(){});}if(settings.duration>0&&timer<=0){clearInterval(clock);clock=null;finish();}},1000);}"+
"function restoreProgress(){try{var raw=localStorage.getItem(storageKey);if(!raw)return;var saved=JSON.parse(raw);var absentOver5Min=!!(settings.antiCheat&&saved.started&&!saved.submitted&&Number(saved.savedAt)>0&&(Date.now()-Number(saved.savedAt)>=300000));if(saved.studentEmail)studentEmail=String(saved.studentEmail);if(saved.studentId)studentId=String(saved.studentId);if(saved.attemptId)attemptId=String(saved.attemptId);if(Number.isFinite(Number(saved.timer))&&settings.duration)timer=Math.max(0,Number(saved.timer));if(Number.isFinite(Number(saved.elapsedSeconds)))elapsedSeconds=Math.max(0,Math.floor(Number(saved.elapsedSeconds)));if(Array.isArray(saved.values))saved.values.forEach(function(v,i){var f=card(i);if(!f)return;if(f.dataset.type==='truefalse'){if(Array.isArray(v))v.forEach(function(val,j){var r=f.querySelector('input[name=\"q'+i+'_s'+j+'\"][value=\"'+val+'\"]');if(r)r.checked=true;});return;}var radio=[].slice.call(f.querySelectorAll('input[type=radio]')).find(function(x){return x.value===String(v);});if(radio)radio.checked=true;else{var t=f.querySelector('input[type=text],textarea');if(t)t.value=String(v==null?'':v);}});locked=new Set(Array.isArray(saved.locked)?saved.locked.map(Number):[]);locked.forEach(function(i){var f=card(i);if(f){f.querySelectorAll('input,textarea').forEach(function(x){x.disabled=true;});var cb=f.querySelector('[data-confirm]');if(cb){cb.disabled=true;cb.textContent='Đã xác nhận';}if(f.dataset.type==='truefalse'&&reveal==='per-question')showFeedback(i,false);}});flagged=new Set(Array.isArray(saved.flagged)?saved.flagged.map(Number):[]);flagged.forEach(function(i){var s=card(i)?card(i).querySelector('[data-star]'):null;if(s){s.textContent='★';s.classList.add('is-starred');s.setAttribute('aria-pressed','true');}});current=Math.max(0,Math.min(cards.length-1,Number(saved.current)||0));mode=saved.mode==='all'?'all':'single';soundOn=saved.soundOn!==false;applyTheme(saved.theme||'dark');showTimer();updateNav();if(saved.submitted){finish();}else if(absentOver5Min){qcVerifyAndSubmitAway('Tự động nộp bài do rời khỏi phòng thi quá 5 phút.');}}catch(e){}}"+
"if(viewMode)viewMode.addEventListener('change',function(){setMode(viewMode.value);saveProgress();});"+
"if(nav)nav.addEventListener('click',function(e){var b=e.target.closest('[data-jump]');if(b)go(Number(b.dataset.jump));});"+
"root.addEventListener('click',function(e){var confirmBtn=e.target.closest('[data-confirm]');if(confirmBtn&&!submitted){var ci=Number(confirmBtn.dataset.confirm),cf=card(ci);if(cf.dataset.type==='truefalse'){var chosenCount=cf.querySelectorAll('.tf-st input:checked').length;if(!chosenCount){qcShowDialog('alert','Hãy chọn ít nhất một phát biểu trước khi xác nhận.');return;}}else if(!answered(ci)){qcShowDialog('alert','Bạn hãy nhập câu trả lời trước khi xác nhận.');return;}locked.add(ci);cf.querySelectorAll('input,textarea').forEach(function(x){x.disabled=true;});confirmBtn.disabled=true;confirmBtn.textContent='Đã xác nhận';if(reveal==='per-question')showFeedback(ci,false);if(reveal==='per-question')tone();updateStreak();updateNav();saveProgress();return;}var star=e.target.closest('[data-star]');if(star){var i=Number(star.dataset.star);if(flagged.has(i)){flagged.delete(i);star.textContent='☆';star.classList.remove('is-starred');star.setAttribute('aria-pressed','false');}else{flagged.add(i);star.textContent='★';star.classList.add('is-starred');star.setAttribute('aria-pressed','true');}updateNav();saveProgress();}});"+
"root.addEventListener('input',function(e){if(e.target&&e.target.matches('input.short'))e.target.value=e.target.value.replace(/[^0-9,.-]/g,'').replace(/(?!^)-/g,'').replace(/([.,])(?=.*[.,])/g,'');var f=e.target.closest('[data-card]');if(f&&!locked.has(Number(f.dataset.index)))handleChange(Number(f.dataset.index));});"+
"root.addEventListener('change',function(e){var f=e.target.closest('[data-card]');if(f){var qi=Number(f.dataset.index);if(!submitted&&reveal==='per-question'&&f.dataset.type==='multiple'&&answered(qi)){locked.add(qi);f.querySelectorAll('input').forEach(function(x){x.disabled=true;});showFeedback(qi,false);}if(!submitted&&f.dataset.type==='truefalse'&&reveal==='per-question'){tone();handleChange(qi);updateNav();saveProgress();return;}if(!submitted&&f.dataset.type==='truefalse')tone();else if(!submitted&&f.dataset.type!=='essay')tone();updateStreak();saveProgress();}});"+
"if(prevBtn)prevBtn.addEventListener('click',function(){go(current-1);});"+
"if(nextBtn)nextBtn.addEventListener('click',function(){current===cards.length-1?attemptSubmit():go(current+1);});"+
"if(submitBtn)submitBtn.addEventListener('click',attemptSubmit);if(submitAllBtn)submitAllBtn.addEventListener('click',attemptSubmit);"+
"var studentBadge=document.querySelector('#studentBadge'),studentTheme=document.querySelector('#studentTheme'),soundToggle=document.querySelector('#soundToggle'),identityGate=document.querySelector('#identityGate'),identityForm=document.querySelector('#identityForm'),studentNameLabel=document.querySelector('#studentNameLabel'),studentNameInput=document.querySelector('#studentName'),studentClassInput=document.querySelector('#studentClass'),studentEmailInput=document.querySelector('#studentEmail'),antiCheatOverlay=document.querySelector('#antiCheatOverlay'),antiCheatTitle=document.querySelector('#antiCheatTitle'),antiCheatMessage=document.querySelector('#antiCheatMessage'),antiCheatWait=document.querySelector('#antiCheatWait'),antiCheatCountdown=document.querySelector('#antiCheatCountdown'),studentAuthOpenBtn=document.querySelector('#studentAuthOpenBtn'),studentAuthSection=document.querySelector('#studentAuthSection'),studentAuthTitle=document.querySelector('#studentAuthTitle'),studentAuthForm=document.querySelector('#studentAuthForm'),studentAuthNameWrap=document.querySelector('#studentAuthNameWrap'),studentAuthName=document.querySelector('#studentAuthName'),studentAuthEmail=document.querySelector('#studentAuthEmail'),studentAuthPassword=document.querySelector('#studentAuthPassword'),studentAuthPasswordText=document.querySelector('#studentAuthPasswordText'),studentAuthOtpWrap=document.querySelector('#studentAuthOtpWrap'),studentAuthOtp=document.querySelector('#studentAuthOtp'),studentAuthSendOtpBtn=document.querySelector('#studentAuthSendOtpBtn'),studentAuthError=document.querySelector('#studentAuthError'),studentAuthSubmitBtn=document.querySelector('#studentAuthSubmitBtn'),studentAuthForgotBtn=document.querySelector('#studentAuthForgotBtn'),studentAuthSwitchBtn=document.querySelector('#studentAuthSwitchBtn'),studentAuthCloseBtn=document.querySelector('#studentAuthCloseBtn'),studentAccountBar=document.querySelector('#studentAccountBar'),studentAccountLabel=document.querySelector('#studentAccountLabel'),studentLogoutBtn=document.querySelector('#studentLogoutBtn'),privacyShield=document.querySelector('#privacyShield');if(assignedClassCode&&studentClassInput){studentClassInput.value=assignedClassCode;studentClassInput.readOnly=true;studentClassInput.setAttribute('aria-readonly','true');}"+
""+
"if(studentTheme)studentTheme.addEventListener('change',function(){applyTheme(studentTheme.value);saveProgress();});"+
"if(soundToggle)soundToggle.addEventListener('click',function(){soundOn=!soundOn;labelSound();saveProgress();});"+
"function qcVerifyAndSubmitAway(reasonText){if(!navigator.onLine||!appsScriptUrl||!studentId){finish();if(studentHeaderNote)studentHeaderNote.textContent=reasonText;return;}Promise.all([appsScriptRequest({action:'list',teacherId:teacherId,examId:assignmentId,classCode:studentClass,studentId:studentId}).catch(function(){return null;}),appsScriptRequest({action:'examAccess',teacherId:teacherId,examId:assignmentId,classCode:studentClass,studentId:studentId,entryToken:entryToken}).catch(function(){return null;})]).then(function(res){var listRes=res[0],accRes=res[1];var rows=Array.isArray(listRes&&listRes.rows)?listRes.rows:[];var me=rows.find(function(r){return String(r.id)===String(studentId);});if(me&&Number(me.count||0)>=1){submitted=true;pauseExamClock();stopAllQuestionMedia();saveProgress();if(typeof qcShowRemoteAttemptScreen==='function')qcShowRemoteAttemptScreen(me,rows,listRes.stats,listRes.studentRank);else if(studentHeaderNote)studentHeaderNote.textContent='Bài làm đã được nộp ở trình duyệt khác.';return;}if(accRes&&accRes.entryToken&&entryToken&&String(accRes.entryToken)!==String(entryToken)){pauseExamClock();stopAllQuestionMedia();if(studentHeaderNote)studentHeaderNote.textContent='Phiên làm bài đã được chuyển sang trình duyệt khác.';qcShowDialog('alert','Bạn đã mở và tiếp tục làm bài này trên một trình duyệt khác nên trình duyệt cũ sẽ không tự nộp bài.');return;}finish();if(studentHeaderNote)studentHeaderNote.textContent=reasonText;});}window.addEventListener('pagehide',function(){stopAllQuestionMedia();saveProgress();if(settings.antiCheat&&studentStarted&&studentName&&!submitted&&!isAntiCheatLocked()){var pageState=readAntiCheatState();pageState.pendingHiddenAt=pageState.pendingHiddenAt||Date.now();writeAntiCheatState(pageState);}pauseAntiCheatCountdown();});window.addEventListener('blur',function(){if(!settings.antiCheat||!studentStarted||!studentName||submitted||isAntiCheatLocked())return;if(!studentHiddenAt)studentHiddenAt=Date.now();var blurState=readAntiCheatState();if(!blurState.pendingHiddenAt){blurState.pendingHiddenAt=studentHiddenAt;writeAntiCheatState(blurState);}if(studentVisibilityTimer)clearTimeout(studentVisibilityTimer);var graceMs=document.visibilityState==='hidden'?350:950;studentVisibilityTimer=setTimeout(function(){studentVisibilityTimer=null;var stillHidden=document.visibilityState==='hidden';if((stillHidden||!document.hasFocus())&&studentHiddenAt&&Date.now()-studentHiddenAt>=(graceMs-40)){var pending=readAntiCheatState();pending.pendingHiddenAt=0;writeAntiCheatState(pending);registerAntiCheatViolation(stillHidden?'Chuyển tab hoặc thoát khỏi ứng dụng thi':'Mở cửa sổ nổi / bong bóng chat đè lên bài thi');}},graceMs);});window.addEventListener('focus',function(){if(studentVisibilityTimer){clearTimeout(studentVisibilityTimer);studentVisibilityTimer=null;}if(!settings.antiCheat||!studentStarted||!studentName||submitted)return;var state=readAntiCheatState(),hiddenFor=studentHiddenAt?Date.now()-studentHiddenAt:(Number(state.pendingHiddenAt)?Date.now()-Number(state.pendingHiddenAt):0);if(hiddenFor>=300000){state.pendingHiddenAt=0;state.remainingMs=0;state.runningSince=0;state.lockedUntil=0;writeAntiCheatState(state);hideAntiCheatOverlay();studentHiddenAt=0;qcVerifyAndSubmitAway('Tự động nộp bài do rời khỏi phòng thi quá 5 phút.');return;}if(hiddenFor>=950&&!isAntiCheatLocked()){state.pendingHiddenAt=0;writeAntiCheatState(state);registerAntiCheatViolation('Chuyển sang cửa sổ hoặc ứng dụng khác');}else if(state.pendingHiddenAt){state.pendingHiddenAt=0;writeAntiCheatState(state);}studentHiddenAt=0;resumeAntiCheatState();});document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden'){stopAllQuestionMedia();saveProgress();studentHiddenAt=Date.now();if(settings.antiCheat&&studentStarted&&studentName&&!submitted){if(isAntiCheatLocked())pauseAntiCheatCountdown();else{var hiddenState=readAntiCheatState();hiddenState.pendingHiddenAt=studentHiddenAt;writeAntiCheatState(hiddenState);if(studentVisibilityTimer)clearTimeout(studentVisibilityTimer);studentVisibilityTimer=setTimeout(function(){studentVisibilityTimer=null;if(document.visibilityState==='hidden'&&studentHiddenAt&&Date.now()-studentHiddenAt>=320){var pending=readAntiCheatState();pending.pendingHiddenAt=0;writeAntiCheatState(pending);registerAntiCheatViolation('Rời khỏi bài thi hoặc chuyển sang ứng dụng khác');}},350);}}if(settings.antiScreenshot&&privacyShield)privacyShield.hidden=false;}else{if(studentVisibilityTimer){clearTimeout(studentVisibilityTimer);studentVisibilityTimer=null;}if(settings.antiCheat&&studentStarted&&studentName&&!submitted){var state=readAntiCheatState(),hiddenFor=studentHiddenAt?Date.now()-studentHiddenAt:(Number(state.pendingHiddenAt)?Date.now()-Number(state.pendingHiddenAt):0);if(hiddenFor>=300000){state.pendingHiddenAt=0;state.remainingMs=0;state.runningSince=0;state.lockedUntil=0;writeAntiCheatState(state);hideAntiCheatOverlay();studentHiddenAt=0;qcVerifyAndSubmitAway('Tự động nộp bài do rời khỏi phòng thi quá 5 phút.');return;}if(hiddenFor>=350&&!isAntiCheatLocked()){state.pendingHiddenAt=0;writeAntiCheatState(state);registerAntiCheatViolation('Rời khỏi bài thi hoặc chuyển sang ứng dụng khác');}else if(state.pendingHiddenAt){state.pendingHiddenAt=0;writeAntiCheatState(state);}studentHiddenAt=0;resumeAntiCheatState();}if(privacyShield)privacyShield.hidden=true;}});if(studentAuthOpenBtn)studentAuthOpenBtn.addEventListener('click',function(){studentAuthManualOpen=true;studentAuthSection.hidden=false;studentAuthOpenBtn.hidden=true;setStudentAuthMode('login');});if(studentAuthCloseBtn)studentAuthCloseBtn.addEventListener('click',function(){studentAuthManualOpen=false;syncStudentAuthUI();});if(studentAuthSwitchBtn)studentAuthSwitchBtn.addEventListener('click',function(){setStudentAuthMode(studentAuthMode==='register'?'login':'register');});if(studentAuthForgotBtn)studentAuthForgotBtn.addEventListener('click',function(){setStudentAuthMode('forgot');});if(studentAuthSendOtpBtn)studentAuthSendOtpBtn.addEventListener('click',sendStudentAuthOtp);if(studentAuthForm)studentAuthForm.addEventListener('submit',submitStudentAuth);initStudentGoogleAuth();if(studentLogoutBtn)studentLogoutBtn.addEventListener('click',logoutStudentAuth);"+
"function learnerStorageKey(name,klass){return 'quizcraft-student-'+assignmentId+'-'+encodeURIComponent(name.toLocaleLowerCase().replace(/\\s+/g,' '))+'-'+encodeURIComponent(klass.toLocaleLowerCase().replace(/\\s+/g,' '));}"+"function antiCheatStorageKey(){return 'quizcraft-anticheat-'+assignmentId+'-'+encodeURIComponent((studentName||'').toLocaleLowerCase())+'-'+encodeURIComponent((studentClass||'').toLocaleLowerCase());}\nfunction readAntiCheatState(){try{return JSON.parse(localStorage.getItem(antiCheatStorageKey())||'{}')||{};}catch(e){return {};}}\nfunction writeAntiCheatState(state){try{localStorage.setItem(antiCheatStorageKey(),JSON.stringify(state));}catch(e){}}\nfunction lockRemainingMs(state){var remaining=Number(state.remainingMs);if(!Number.isFinite(remaining)){remaining=Math.max(0,Number(state.lockedUntil||0)-Date.now());}if(Number(state.runningSince)>0)remaining-=Date.now()-Number(state.runningSince);return Math.max(0,remaining);}\nfunction isAntiCheatLocked(){var state=readAntiCheatState();return !!state.needsReauth||lockRemainingMs(state)>0;}\nfunction pauseExamClock(){if(clock){clearInterval(clock);clock=null;}}\nfunction pauseAntiCheatCountdown(){var state=readAntiCheatState();if(Number(state.runningSince)>0){state.remainingMs=lockRemainingMs(state);state.runningSince=0;state.lockedUntil=0;writeAntiCheatState(state);}if(antiCheatLockTimer){clearInterval(antiCheatLockTimer);antiCheatLockTimer=null;}}\nfunction hideAntiCheatOverlay(){if(antiCheatLockTimer){clearInterval(antiCheatLockTimer);antiCheatLockTimer=null;}if(antiCheatOverlay)antiCheatOverlay.hidden=true;document.body.style.overflow='';}\nfunction showAntiCheatState(state){if(!settings.antiCheat||!antiCheatOverlay)return;if(state.needsReauth){forceStudentReauth();return;}pauseExamClock();antiCheatOverlay.hidden=false;document.body.style.overflow='hidden';if(antiCheatTitle)antiCheatTitle.textContent='T\u1ea1m th\u1eddi kh\u00f3a l\u00e0m b\u00e0i';if(antiCheatMessage)antiCheatMessage.textContent='Do ch\u1ee9c n\u0103ng ch\u1ed1ng gian l\u1eadn \u0111\u00e3 \u0111\u01b0\u1ee3c b\u1eadt n\u00ean b\u1ea1n kh\u00f4ng th\u1ec3 l\u00e0m ti\u1ebfp trong th\u1eddi gian n\u00e0y.';if(antiCheatWait)antiCheatWait.hidden=false;if(antiCheatLockTimer){clearInterval(antiCheatLockTimer);antiCheatLockTimer=null;}if(document.visibilityState!=='visible'){pauseAntiCheatCountdown();return;}if(!(Number(state.runningSince)>0)){state.runningSince=Date.now();state.remainingMs=lockRemainingMs(state);writeAntiCheatState(state);}function tick(){var remain=lockRemainingMs(state);if(antiCheatCountdown)antiCheatCountdown.textContent=Math.ceil(remain/1000)+' gi\u00e2y';if(remain<=0){if(antiCheatLockTimer)clearInterval(antiCheatLockTimer);antiCheatLockTimer=null;state.remainingMs=0;state.runningSince=0;state.lockedUntil=0;writeAntiCheatState(state);hideAntiCheatOverlay();saveProgress();startClock();}}tick();if(lockRemainingMs(state)>0)antiCheatLockTimer=setInterval(tick,250);}\n"+
"var qcUnbanGraceUntil=0;\n"+
"function showStrictBan4Overlay(state){pauseExamClock();stopAllQuestionMedia();var old=document.getElementById('qcStrictBanOverlay');if(old)old.remove();var ov=document.createElement('div');ov.id='qcStrictBanOverlay';ov.style.cssText='position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;padding:18px;background:rgba(3,7,18,.95);backdrop-filter:blur(12px);font:14px/1.55 Inter,system-ui,sans-serif;color:#f8fafc';ov.innerHTML='<section id=\"qcBanCardInner\" style=\"width:min(100%,450px);padding:28px 24px;border:2px solid #ef4444;border-radius:22px;background:#151a27;text-align:center;box-shadow:0 24px 70px rgba(239,68,68,.35)\"><div style=\"font-size:46px;margin-bottom:8px\">🚫</div><h2 style=\"margin:0 0 10px;color:#fca5a5;font-size:22px\">BẠN ĐÃ BỊ CẤM THI!</h2><p style=\"margin:0 0 16px;color:#cbd5e1;font-size:13.5px;line-height:1.6\">Học sinh <b>'+studentName+'</b> (Lớp <b>'+studentClass+'</b>):<br>Do bạn đã vi phạm quy chế và nhận đủ <b>3 lần nhắc nhở</b> nhưng vẫn tiếp tục tái phạm nên bạn đã bị <b>cấm thi</b>.<br>Để tiếp tục thi, hãy liên hệ ngay tới giáo viên phụ trách!</p><div id=\"qcBanSyncStatus\" style=\"padding:10px 14px;border-radius:12px;background:rgba(251,191,36,.12);border:1px solid rgba(251,191,36,.35);font-size:12.5px;font-weight:700;color:#fde047\">⏳ Đang gửi tín hiệu cấm thi tới giáo viên...</div></section>';document.body.append(ov);var doUnlock=function(){qcUnbanGraceUntil=Date.now()+6000;studentHiddenAt=0;if(studentVisibilityTimer){clearTimeout(studentVisibilityTimer);studentVisibilityTimer=null;}var st=readAntiCheatState();st.strictBanned=false;st.pendingHiddenAt=0;st.count=3;st.remainingMs=0;st.runningSince=0;st.lockedUntil=0;st.lastEventAt=Date.now();writeAntiCheatState(st);var secBox=ov.querySelector('#qcBanCardInner');if(secBox){secBox.style.borderColor='#22c55e';secBox.style.boxShadow='0 24px 70px rgba(34,197,94,.35)';secBox.innerHTML='<div style=\"font-size:44px;margin-bottom:6px\">🔓</div><h2 style=\"margin:0 0 8px;color:#86efac;font-size:21px\">ĐÃ ĐƯỢC MỞ KHÓA THI TIẾP!</h2><p style=\"margin:0 0 12px;color:#cbd5e1;font-size:13.5px;line-height:1.55\">Bài thi sẽ tiếp tục sau</p><div id=\"qcUnbanCountdownNum\" style=\"font:900 48px/1 Inter,sans-serif;color:#38bdf8;margin:6px 0 14px\">3</div><div style=\"padding:10px 12px;border-radius:11px;background:rgba(239,68,68,.15);border:1px solid rgba(239,68,68,.4);color:#fca5a5;font-size:12.5px;line-height:1.5\">⚠️ <b>Cảnh báo đặc biệt:</b> Tuyệt đối không được gian lận hay rời khỏi màn hình thi — nếu tiếp tục vi phạm dù chỉ 1 lần nữa, hệ thống sẽ lập tức <b>cấm thi vĩnh viễn</b>!</div>';}var cLeft=3;var cTimer=setInterval(function(){cLeft--;var numEl=ov.querySelector('#qcUnbanCountdownNum');if(cLeft>0){if(numEl)numEl.textContent=String(cLeft);}else{clearInterval(cTimer);qcUnbanGraceUntil=Date.now()+1800;studentHiddenAt=0;var st2=readAntiCheatState();st2.pendingHiddenAt=0;st2.lastEventAt=Date.now();writeAntiCheatState(st2);ov.remove();startClock();}},1000);};var sb2Url='https://hxcyjzjzkjxkaodrxlvm.'+'supabase.co',sb2Key='sb_publishable_Q6T4cyYP1S00zNjbU-5nEQ_kEePXGyC';var banPayload={id:'BAN|'+assignmentId+'|'+studentClass+'|'+studentName,tid:teacherId,pk:'BAN:'+assignmentId,n:document.title||'Đề thi',c:studentClass,stu:studentName,banned:true,at:Date.now(),q:[]};var banSid='BAN'+qcPasswordFallbackHash(banPayload.id).slice(0,8);fetch(sb2Url+'/rest/v1/rpc/qc_upsert_stored_exam',{method:'POST',headers:{'apikey':sb2Key,'Authorization':'Bearer '+sb2Key,'Content-Type':'application/json'},body:JSON.stringify({p_short_id:banSid,p_exam_id:banPayload.id,p_teacher_id:teacherId,p_project_key:'BAN:'+assignmentId,p_payload:banPayload})}).then(function(){var sEl=ov.querySelector('#qcBanSyncStatus');if(sEl)sEl.textContent='📡 Đã báo trạng thái cấm thi tới giáo viên. Đang chờ giáo viên chấp nhận mở khóa...';}).catch(function(){});var pollUnban=setInterval(function(){if(!document.getElementById('qcStrictBanOverlay')){clearInterval(pollUnban);return;}fetch(sb2Url+'/rest/v1/rpc/qc_get_stored_exam',{method:'POST',headers:{'apikey':sb2Key,'Authorization':'Bearer '+sb2Key,'Content-Type':'application/json'},body:JSON.stringify({p_short_id:banSid})}).then(function(r){return r.ok?r.json():null;}).then(function(d){if(d&&d.banned===false){clearInterval(pollUnban);doUnlock();}}).catch(function(){});},3000);}\n"+
"function resumeAntiCheatState(){if(!settings.antiCheat||!studentStarted||!studentName)return;var state=readAntiCheatState();if(state.strictBanned){showStrictBan4Overlay(state);return;}if(state.needsReauth){forceStudentReauth();return;}if(Number(state.pendingHiddenAt)>0){var elapsed=Date.now()-Number(state.pendingHiddenAt);state.pendingHiddenAt=0;writeAntiCheatState(state);if(elapsed>=1000){registerAntiCheatViolation('R\u1eddi kh\u1ecfi b\u00e0i thi ho\u1eb7c chuy\u1ec3n sang \u1ee9ng d\u1ee5ng kh\u00e1c qu\u00e1 1 gi\u00e2y');return;}state=readAntiCheatState();}var remaining=lockRemainingMs(state);if(remaining>0)showAntiCheatState(state);else if(state.remainingMs||state.lockedUntil){state.remainingMs=0;state.runningSince=0;state.lockedUntil=0;writeAntiCheatState(state);}}\nfunction registerAntiCheatViolation(reason){if(!settings.antiCheat||!studentStarted||!studentName||submitted)return;var now=Date.now();if(now<qcUnbanGraceUntil||document.getElementById('qcStrictBanOverlay'))return;var state=readAntiCheatState();if(state.strictBanned||state.needsReauth||lockRemainingMs(state)>0)return;if(now-Number(state.lastEventAt||0)<1500||now-antiCheatLastEventAt<1000)return;antiCheatLastEventAt=now;state.lastEventAt=now;state.count=(Number(state.count)||0)+1;state.pendingHiddenAt=0;state.lastReason=String(reason||'R\u1eddi kh\u1ecfi b\u00e0i thi');if(state.count>=4){if(settings.strictBan4Enabled||(Number(fl)&4096)){state.strictBanned=true;state.remainingMs=0;state.runningSince=0;state.lockedUntil=0;writeAntiCheatState(state);saveProgress();showStrictBan4Overlay(state);return;}state.needsReauth=true;state.remainingMs=0;state.runningSince=0;state.lockedUntil=0;writeAntiCheatState(state);saveProgress();forceStudentReauth();return;}var delays=[10,30,60];state.remainingMs=delays[state.count-1]*1000;state.runningSince=0;state.lockedUntil=0;state.needsReauth=false;writeAntiCheatState(state);saveProgress();showAntiCheatState(state);}\n"+
"function validStudentName(value){return /^[\\p{L}]+(?:\\s+[\\p{L}]+)*$/u.test(String(value||'').normalize('NFC').trim());}function validClassCode(value){var v=String(value||'').normalize('NFC').trim();return v.length>0&&v.length<=30&&!/[\\u0000-\\u001f\\u007f<>]/.test(v);}function startStudent(event){if(event)event.preventDefault();if(settings.requireEmail&&!studentAccountSession){syncStudentAuthUI();if(studentAuthSection)studentAuthSection.hidden=false;if(studentAuthError){studentAuthError.hidden=false;studentAuthError.textContent='Bài thi yêu cầu xác thực tài khoản trước khi bắt đầu.';}return;}var name=(studentNameInput&&studentNameInput.value||'').normalize('NFC').trim().replace(/\\s+/g,' '),klass=assignedClassCode||String(studentClassInput&&studentClassInput.value||'').normalize('NFC').trim(),email=(studentAccountSession&&studentAccountSession.email||studentEmailInput&&studentEmailInput.value||'').trim().toLowerCase();if(assignedClassCode&&studentClassInput)studentClassInput.value=assignedClassCode;if(studentAccountSession&&studentAccountSession.name)name=studentAccountSession.name;if(!name){qcShowDialog('alert','Hãy nhập họ tên học sinh.');if(studentNameInput)studentNameInput.focus();return;}if(!klass){qcShowDialog('alert','Hãy nhập mã lớp để bắt đầu bài thi.');if(studentClassInput)studentClassInput.focus();return;}if(!validStudentName(name)){qcShowDialog('alert','Tên học sinh chỉ được gồm chữ cái và khoảng trắng; không nhập số hoặc ký tự đặc biệt.');if(studentNameInput)studentNameInput.focus();return;}if(!validClassCode(klass)){qcShowDialog('alert','Tên lớp không hợp lệ. Hãy nhập tối đa 30 ký tự và không dùng ký tự điều khiển.');if(studentClassInput)studentClassInput.focus();return;}if(settings.requireEmail&&(!studentAccountSession||!email)){qcShowDialog('alert','Bài này yêu cầu đăng nhập bằng Email và mật khẩu.');return;}if(studentPendingReauth){var acSt=readAntiCheatState();acSt.count=0;acSt.lockedUntil=0;acSt.needsReauth=false;acSt.lastEventAt=Date.now();writeAntiCheatState(acSt);studentPendingReauth=false;qcResetAttemptForReauth();}studentName=name;studentClass=klass;studentEmail=email;studentId=(studentAccountSession&&studentAccountSession.role==='HOCSINH'&&studentAccountSession.uuid)?studentAccountSession.uuid:createStudentId(name,klass);attemptId=attemptId||createAttemptId();storageKey=learnerStorageKey(name,klass);try{localStorage.setItem(identityKey,JSON.stringify({name:name,klass:klass,studentEmail:studentEmail,storageKey:storageKey,dob:(document.getElementById('studentDobInput')&&document.getElementById('studentDobInput').value)||''}));}catch(e){}if(settings.antiCheat){if(document.documentElement.requestFullscreen&&!document.fullscreenElement){try{document.documentElement.requestFullscreen().catch(function(){});}catch(e){}}if(!window.__qcSplitGuardInstalled){window.__qcSplitGuardInstalled=true;var baseMobH=window.innerHeight||0,splitGraceTm=0,splitWarnCnt=0;var checkSplitNow=function(){if(!settings.antiCheat||document.fullscreenElement)return false;var sw=screen.availWidth||screen.width||window.innerWidth;var sh=screen.availHeight||screen.height||window.innerHeight;var curW=window.innerWidth||window.outerWidth;var curH=window.innerHeight||window.outerHeight;var isMob=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent||'')||Math.min(sw,sh)<=820;if(isMob){if(curH>baseMobH*0.9)baseMobH=curH;var refH=Math.max(sh,baseMobH||curH);return (curH<refH*0.75)||(curW<sw*0.80);}return (sw>=700&&curW<sw*0.85)||(sh>=500&&curH<sh*0.75);};var syncFsGate=function(){var ex=document.getElementById('qcForceFullscreenOverlay');if(!settings.antiCheat||submitted||document.getElementById('qcStrictBanOverlay')){if(splitGraceTm){clearTimeout(splitGraceTm);splitGraceTm=0;}if(ex)ex.remove();return false;}if(checkSplitNow()){if(isAntiCheatLocked())pauseAntiCheatCountdown();if(!ex){pauseExamClock();stopAllQuestionMedia();var ov=document.createElement('div');ov.id='qcForceFullscreenOverlay';ov.style.cssText='position:fixed;inset:0;z-index:2147483646;display:grid;place-items:center;padding:18px;background:rgba(3,7,18,.98);backdrop-filter:blur(16px);font:14px/1.55 Inter,system-ui,sans-serif;color:#f8fafc;text-align:center';ov.innerHTML='<section style=\"width:min(100%,440px);padding:26px 22px;border:1.5px solid #38bdf8;border-radius:22px;background:#151a27;box-shadow:0 24px 70px rgba(0,0,0,.75)\"><div style=\"font-size:44px;margin-bottom:8px\">⛶</div><h2 style=\"margin:0 0 10px;color:#7dd3fc;font-size:21px\">Vui lòng mở toàn màn hình</h2><p style=\"margin:0 0 18px;color:#cbd5e1;font-size:13.5px;line-height:1.6\">Bài thi yêu cầu hiển thị <b>toàn màn hình</b> (tắt chia đôi màn hình hoặc phóng to cửa sổ trình duyệt) để đảm bảo công bằng.<br>Nội dung đề thi đã tạm ẩn và sẽ tự mở lại ngay khi màn hình đạt chuẩn!</p><button type=\"button\" id=\"qcReqFsBtn\" style=\"width:100%;min-height:46px;border:0;border-radius:12px;background:linear-gradient(135deg,#0ea5e9,#2563eb);color:#fff;font-weight:850;font-size:14px;cursor:pointer;box-shadow:0 8px 22px rgba(14,165,233,.35)\">⛶ Bật toàn màn hình ngay</button></section>';document.body.append(ov);ov.querySelector('#qcReqFsBtn').onclick=function(){if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(function(){});setTimeout(syncFsGate,250);};}var gate=document.getElementById('identityGate');var active=studentStarted||(gate&&gate.hidden);if(active&&!isAntiCheatLocked()&&!splitGraceTm){splitWarnCnt++;var wMs=splitWarnCnt===1?5000:2000;splitGraceTm=setTimeout(function(){splitGraceTm=0;if(checkSplitNow()&&!isAntiCheatLocked()&&!document.getElementById('qcStrictBanOverlay')){registerAntiCheatViolation('Thu nhỏ cửa sổ hoặc chia đôi màn hình quá lâu');pauseAntiCheatCountdown();}},wMs);}return true;}else{if(splitGraceTm){clearTimeout(splitGraceTm);splitGraceTm=0;}if(ex){ex.remove();var gate2=document.getElementById('identityGate');var active2=studentStarted||(gate2&&gate2.hidden);if(active2){if(isAntiCheatLocked())resumeAntiCheatState();else startClock();}}}return false;};window.__qcSyncFsGate=syncFsGate;window.addEventListener('resize',syncFsGate);document.addEventListener('fullscreenchange',syncFsGate);setInterval(syncFsGate,500);setTimeout(syncFsGate,200);}}if(studentBadge)studentBadge.textContent=name+' · '+klass;if(identityGate)identityGate.hidden=true;restoreProgress();setMode(mode);showTimer();labelSound();saveProgress();startClock();resumeAntiCheatState();}function prepareResume(){try{var raw=localStorage.getItem(identityKey);if(!raw)return;var identity=JSON.parse(raw);if(!identity||!identity.name||!identity.klass)return;var key=learnerStorageKey(identity.name,identity.klass),saved=localStorage.getItem(key);if(!saved)return;JSON.parse(saved);studentNameInput.value=identity.name;studentClassInput.value=identity.klass;var savedDobField=document.getElementById('studentDobInput');if(savedDobField)savedDobField.value=identity.dob||'';if(studentEmailInput)studentEmailInput.value=identity.studentEmail||'';var hint=document.querySelector('#resumeHint'),button=identityForm&&identityForm.querySelector('button[type=submit]');if(hint){hint.textContent='Đã tìm thấy tiến độ đã lưu của '+identity.name+' · '+identity.klass+'. Nhấn “Tiếp tục làm bài” để làm tiếp từ chỗ đã dừng.';hint.hidden=false;}if(button)button.textContent='Tiếp tục làm bài';}catch(e){}}"+
"if(settings.antiCheat){var qcEarlyFsCheck=function(){var ex=document.getElementById('qcForceFullscreenOverlay');if(submitted||isAntiCheatLocked()||document.getElementById('qcStrictBanOverlay')){if(ex)ex.remove();return;}var sw=screen.availWidth||screen.width||window.innerWidth,sh=screen.availHeight||screen.height||window.innerHeight,curW=window.innerWidth||window.outerWidth,curH=window.innerHeight||window.outerHeight,isMob=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent||'')||Math.min(sw,sh)<=820;var need=!document.fullscreenElement&&(isMob?(curH<sh*0.75||curW<sw*0.80):(sw>=700&&curW<sw*0.85||sh>=500&&curH<sh*0.75));if(need&&!ex){var ov=document.createElement('div');ov.id='qcForceFullscreenOverlay';ov.style.cssText='position:fixed;inset:0;z-index:2147483645;display:grid;place-items:center;padding:18px;background:rgba(3,7,18,.97);backdrop-filter:blur(14px);font:14px/1.55 Inter,system-ui,sans-serif;color:#f8fafc;text-align:center';ov.innerHTML='<section style=\"width:min(100%,440px);padding:26px 22px;border:1.5px solid #38bdf8;border-radius:22px;background:#151a27;box-shadow:0 24px 70px rgba(0,0,0,.75)\"><div style=\"font-size:44px;margin-bottom:8px\">⛶</div><h2 style=\"margin:0 0 10px;color:#7dd3fc;font-size:21px\">Vui lòng mở toàn màn hình</h2><p style=\"margin:0 0 18px;color:#cbd5e1;font-size:13.5px;line-height:1.6\">Bài thi yêu cầu hiển thị <b>toàn màn hình</b> (tắt chia đôi màn hình hoặc phóng to cửa sổ trình duyệt) để đảm bảo công bằng.<br>Nội dung đề thi đã tạm ẩn và sẽ tự mở lại ngay khi màn hình đạt chuẩn!</p><button type=\"button\" id=\"qcReqFsBtn\" style=\"width:100%;min-height:46px;border:0;border-radius:12px;background:linear-gradient(135deg,#0ea5e9,#2563eb);color:#fff;font-weight:850;font-size:14px;cursor:pointer;box-shadow:0 8px 22px rgba(14,165,233,.35)\">⛶ Bật toàn màn hình ngay</button></section>';document.body.append(ov);ov.querySelector('#qcReqFsBtn').onclick=function(){if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(function(){});setTimeout(qcEarlyFsCheck,250);};}else if(!need&&ex&&!studentStarted){ex.remove();}};window.addEventListener('resize',qcEarlyFsCheck);document.addEventListener('fullscreenchange',qcEarlyFsCheck);setTimeout(qcEarlyFsCheck,200);}if(identityForm)identityForm.addEventListener('submit',startStudent);setStudentAuthMode('login');prepareResume();(function(){try{var raw=localStorage.getItem(identityKey),saved=raw?JSON.parse(raw):null;if(saved&&saved.name&&saved.klass){studentName=saved.name;studentClass=saved.klass;studentEmail=saved.studentEmail||'';if(readAntiCheatState().needsReauth)forceStudentReauth();else{studentName='';studentClass='';studentEmail='';}}}catch(e){}})();window.quizCraftAuthReady=restoreStudentAuth();document.body.classList.toggle('anti-copy',!!settings.antiCopy);showTimer();labelSound();";

  const studentExtras=String.raw`var entryToken='';
function setStudentLoadingStatus(status,message){if(!status)return;status.replaceChildren();status.setAttribute('role','status');status.setAttribute('aria-live','polite');var wrap=document.createElement('span');wrap.className='qc-loading-status';var spinner=document.createElement('span');spinner.className='qc-spinner';spinner.setAttribute('aria-hidden','true');var label=document.createElement('span');label.textContent=message||'Đang tải dữ liệu...';wrap.append(spinner,label);status.append(wrap);}
function studentAvatarData(name){var value=String(name||'HS').trim(),parts=value.split(/\s+/).filter(Boolean),initials=(parts.length>1?parts[0][0]+parts[parts.length-1][0]:value.slice(0,2)).toLocaleUpperCase(),hash=0;for(var i=0;i<value.length;i++)hash=(hash*31+value.charCodeAt(i))|0;var colors=['#245c77','#5b4b8a','#28735c','#8a583e','#8a4265','#52617d'],bg=colors[Math.abs(hash)%colors.length],svg='<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect width="96" height="96" rx="48" fill="'+bg+'"/><text x="48" y="58" text-anchor="middle" font-family="Arial" font-size="31" font-weight="700" fill="#fff">'+initials.replace(/[&<>"']/g,'')+'</text></svg>';return 'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svg);}
var qcExpiredLocalMode=false,qcExpiredReason='';
function qcExpiredLabel(){if(qcExpiredReason==='offline')return 'KHÔNG CÓ KẾT NỐI INTERNET';if(qcExpiredReason==='deleted'||qcExpiredReason==='missing')return 'ĐỀ ĐÃ BỊ XÓA';if(qcExpiredReason==='private')return 'KHÔNG CÓ QUYỀN TRUY CẬP';if(qcExpiredReason==='locked')return 'ĐỀ ĐÃ BỊ KHÓA';return 'ĐỀ ĐÃ HẾT HẠN';}
function qcSafeFileBase(value){return String(value||'Quiz-Craft').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').toLowerCase()||'quiz-craft';}
function qcDownloadExamJson(){
  try{
    var payload={schemaVersion:1,title:document.title,examId:String(assignmentId||''),exportedAt:new Date().toISOString(),questions:questions,settings:settings};
    var blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');
    link.href=url;link.download=qcSafeFileBase(document.title)+'.json';document.body.append(link);link.click();link.remove();setTimeout(function(){URL.revokeObjectURL(url);},1500);
  }catch(error){alert('Không thể tạo tệp JSON: '+(error&&error.message||'lỗi không xác định.'));}
}
function qcPrintExamPdf(overlay){
  var style=document.getElementById('qcExpiredPrintStyles');
  if(!style){
    style=document.createElement('style');style.id='qcExpiredPrintStyles';
    style.textContent='@media print{body{background:#fff!important;color:#111!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}#identityGate,#qcExpiredAccessDialog,#qcDevelopmentNotice,#qcPrivateAccessDialog,.qc-student-sitebar,.toolbar,.single-nav,.all-submit,.submit-button,.sound-button,.timer,.streak-pill,.privacy-shield,.anti-cheat-overlay,.qc-footer,.student-account-bar,.student-result-actions,.student-leaderboard-card,.navigator,.star-button,#backToResultsBtn{display:none!important}main{display:block!important;width:100%!important;max-width:none!important;margin:0!important;padding:0!important}.head{margin:0 0 12px!important}.layout,#examLayout,.sheet,.questions{display:block!important;width:100%!important;max-width:none!important;height:auto!important;max-height:none!important;overflow:visible!important;box-shadow:none!important;background:#fff!important;color:#111!important}.question-card,#examLayout .question-card,.questions>.question-card{display:block!important;visibility:visible!important;opacity:1!important;break-inside:avoid-page;page-break-inside:avoid;margin:0 0 14px!important;border:1px solid #bbb!important;background:#fff!important;color:#111!important}.question-card *{color:#111!important}.question-card img{max-width:100%!important;max-height:220px!important;object-fit:contain!important}.student-result-screen{display:none!important}a{color:#111!important;text-decoration:none!important}}';
    document.head.append(style);
  }
  if(overlay)overlay.style.display='none';
  window.print();
  if(overlay&&overlay.isConnected)overlay.style.display='grid';
}
function qcIsNetworkFailure(error){
  if(typeof navigator!=='undefined'&&navigator.onLine===false)return true;
  var message=String(error&&error.message||error||'').toLowerCase();
  return /failed to fetch|fetch failed|networkerror|network error|load failed|connection|internet|apps script không phản hồi|không thể kết nối apps script|timed out|timeout|err_internet_disconnected|network request failed/.test(message);
}
function qcActivateOfflineMode(entryKey){
  qcExpiredLocalMode=true;qcExpiredReason='offline';entryToken='';studentStarted=true;
  // Offline attempts must not be resumed or restored from local progress.
  try{if(storageKey)localStorage.removeItem(storageKey);if(entryKey)localStorage.removeItem(entryKey);}catch(storageError){}
  var panel=document.getElementById('studentLeaderboard');if(panel)panel.hidden=true;
  var head=document.getElementById('studentHeaderNote');if(head)head.textContent='Không có kết nối internet · bài làm không được lưu.';
}
function qcShowOfflineChoice(){
  return new Promise(function(resolve){
    var old=document.getElementById('qcExpiredAccessDialog');if(old)old.remove();
    var overlay=document.createElement('div');overlay.id='qcExpiredAccessDialog';overlay.setAttribute('role','presentation');
    overlay.style.cssText='position:fixed;inset:0;z-index:300000;display:grid;place-items:center;padding:18px;background:rgba(3,8,18,.78);backdrop-filter:blur(5px);';
    var card=document.createElement('section');card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-labelledby','qcOfflineAccessTitle');
    card.style.cssText='width:min(100%,460px);padding:24px;border:1px solid #3b82f6;border-radius:18px;background:#151a27;color:#f2f5fa;box-shadow:0 22px 70px rgba(0,0,0,.48);font:14px/1.55 Inter,system-ui,sans-serif;';
    var title=document.createElement('h2');title.id='qcOfflineAccessTitle';title.textContent='Không có kết nối internet';title.style.cssText='margin:0 0 11px;color:#7dd3fc;font-size:21px;font-weight:900;text-align:center;';
    var copy=document.createElement('p');copy.textContent='Bạn vẫn có thể tiếp tục làm bài trên tệp này, nhưng toàn bộ câu trả lời và điểm sẽ KHÔNG được lưu trên máy chủ hoặc thiết bị. Tải PDF dùng chức năng in sẵn có của trình duyệt nên không cần Wi-Fi; hình ảnh hoặc nội dung nằm trên máy chủ bên ngoài có thể không tải được khi ngoại tuyến.';copy.style.cssText='margin:0 0 19px;color:#dbeafe;font-size:13px;';
    var actions=document.createElement('div');actions.style.cssText='display:grid;grid-template-columns:1fr;gap:10px;';
    function addButton(label,primary,handler){var button=document.createElement('button');button.type='button';button.textContent=label;button.style.cssText='min-height:45px;padding:0 14px;border:1px solid '+(primary?'#38bdf8':'#64748b')+';border-radius:11px;background:'+(primary?'linear-gradient(135deg,#38bdf8,#2563eb)':'#1e293b')+';color:#fff;font-weight:850;cursor:pointer;box-shadow:'+(primary?'0 8px 20px rgba(37,99,235,.28)':'none')+';';button.addEventListener('click',handler);actions.append(button);return button;}
    function close(value){overlay.remove();resolve(value);}
    var proceed=addButton('Tiếp tục làm và không lưu dữ liệu',true,function(){close(true);});
    addButton('Tải PDF',false,function(){qcPrintExamPdf(overlay);});
    addButton('Đóng',false,function(){close(false);});
    overlay.addEventListener('click',function(event){if(event.target===overlay)close(false);});
    card.append(title,copy,actions);overlay.append(card);document.body.append(overlay);proceed.focus({preventScroll:true});
  });
}
function qcAccessReason(access){
  var reason=String(access&&access.reason||'').toLowerCase();
  var code=String(access&&access.code||'').toUpperCase();
  if(code==='EXAM_PRIVATE'||reason==='private')return 'private';
  if(code==='EXAM_DELETED'||code==='EXAM_NOT_FOUND'||reason==='deleted'||reason==='missing')return 'deleted';
  if(code==='EXAM_LOCKED'||reason==='locked')return 'locked';
  if(code==='EXAM_EXPIRED'||reason==='expired')return 'expired';
  return reason||'expired';
}
function qcShowPrivateAccessNotice(){return new Promise(function(resolve){
  var old=document.getElementById('qcPrivateAccessDialog');if(old)old.remove();
  var overlay=document.createElement('div');overlay.id='qcPrivateAccessDialog';overlay.setAttribute('role','presentation');
  overlay.style.cssText='position:fixed;inset:0;z-index:300001;display:grid;place-items:center;padding:18px;background:rgba(3,8,18,.78);backdrop-filter:blur(5px);';
  var card=document.createElement('section');card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-labelledby','qcPrivateAccessTitle');
  card.style.cssText='width:min(100%,440px);padding:25px;border:1px solid #475569;border-radius:18px;background:#151a27;color:#f2f5fa;box-shadow:0 22px 70px rgba(0,0,0,.48);font:14px/1.55 Inter,system-ui,sans-serif;text-align:center;';
  var title=document.createElement('h2');title.id='qcPrivateAccessTitle';title.textContent='KHÔNG CÓ QUYỀN TRUY CẬP';title.style.cssText='margin:0 0 12px;color:#fca5a5;font-size:19px;font-weight:850;';
  var message=document.createElement('p');message.textContent='Bạn không có quyền truy cập vào file này do người tạo đã bật riêng tư.';message.style.cssText='margin:0 0 20px;color:#d1d8e5;font-size:13.5px;';
  var close=document.createElement('button');close.type='button';close.textContent='Đóng';close.style.cssText='min-width:130px;min-height:42px;padding:0 20px;border:1px solid #38bdf8;border-radius:11px;background:#7dd3fc;color:#082032;font-weight:850;cursor:pointer;';
  function finish(){overlay.remove();resolve(false);}close.addEventListener('click',finish);overlay.addEventListener('click',function(event){if(event.target===overlay)finish();});
  card.append(title,message,close);overlay.append(card);document.body.append(overlay);close.focus({preventScroll:true});
});}
function qcShowExpiredChoice(access){
  if(qcAccessReason(access)==='private')return qcShowPrivateAccessNotice();
  return new Promise(function(resolve){
  var previousReason=qcExpiredReason;qcExpiredReason=qcAccessReason(access);
  var old=document.getElementById('qcExpiredAccessDialog');if(old)old.remove();
  var overlay=document.createElement('div');overlay.id='qcExpiredAccessDialog';overlay.setAttribute('role','presentation');
  overlay.style.cssText='position:fixed;inset:0;z-index:300000;display:grid;place-items:center;padding:18px;background:rgba(3,8,18,.76);backdrop-filter:blur(5px);';
  var card=document.createElement('section');card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-labelledby','qcExpiredAccessTitle');
  card.style.cssText='width:min(100%,460px);padding:24px;border:1px solid #3a465a;border-radius:18px;background:#151a27;color:#f2f5fa;box-shadow:0 22px 70px rgba(0,0,0,.45);font:14px/1.55 Inter,system-ui,sans-serif;';
  var title=document.createElement('h2');title.id='qcExpiredAccessTitle';title.textContent=qcExpiredLabel();title.style.cssText='margin:0 0 10px;color:#fca5a5;font-size:20px;font-weight:850;';
  var copy=document.createElement('p');copy.textContent=(access&&access.message?String(access.message):'Đề thi không còn khả dụng để đồng bộ.')+' Bạn có thể tiếp tục làm mà không lưu dữ liệu, hoặc tải nội dung đề. Khi tiếp tục, điểm chỉ hiển thị trên tệp và không được công nhận trên hệ thống. Khi lưu PDF, trình duyệt có thể mở hộp thoại in; hãy chọn “Lưu thành PDF”.';copy.style.cssText='margin:0 0 18px;color:#d1d8e5;font-size:13px;';
  var actions=document.createElement('div');actions.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:9px;';
  function makeButton(label,primary,handler,wide){var button=document.createElement('button');button.type='button';button.textContent=label;button.style.cssText='min-height:43px;padding:0 12px;border:1px solid '+(primary?'#38bdf8':'#475569')+';border-radius:11px;background:'+(primary?'#7dd3fc':'transparent')+';color:'+(primary?'#082032':'#e2e8f0')+';font-weight:850;cursor:pointer;'+(wide?'grid-column:1/-1;':'');button.addEventListener('click',handler);actions.append(button);return button;}
  function close(value){overlay.remove();if(!value)qcExpiredReason=previousReason;resolve(value);}
  var go=makeButton('Tiếp tục làm (không lưu dữ liệu)',true,function(){close(true);},true);
  makeButton('Tải PDF',false,function(){qcPrintExamPdf(overlay);},false);
  makeButton('Tải JSON',false,function(){qcDownloadExamJson();},false);
  makeButton('Quay lại',false,function(){close(false);},true);
  overlay.addEventListener('click',function(event){if(event.target===overlay)close(false);});
  card.append(title,copy,actions);overlay.append(card);document.body.append(overlay);go.focus({preventScroll:true});
});}
var _qcOldSaveProgress=saveProgress;
saveProgress=function(){if(qcExpiredLocalMode)return;_qcOldSaveProgress();try{if(storageKey){var raw=localStorage.getItem(storageKey),saved=raw?JSON.parse(raw):{};saved.entryToken=entryToken;localStorage.setItem(storageKey,JSON.stringify(saved));}}catch(e){}};
renderLeaderboard=function(rows,stats,rank){var panel=document.querySelector('#studentLeaderboard'),list=document.querySelector('#studentLeaderboardList'),status=document.querySelector('#studentLeaderboardStatus');if(!panel||!list||!status)return;panel.hidden=false;list.replaceChildren();stats=stats||{};var sorted=(Array.isArray(rows)?rows:[]).slice().sort(function(a,b){return Number(b.score||0)-Number(a.score||0)||Number(a.elapsedSeconds||0)-Number(b.elapsedSeconds||0)||Number(b.averageScore||0)-Number(a.averageScore||0);});var headline='Lớp '+studentClass+' · '+(Number(stats.studentCount)||0)+' học sinh · '+(Number(stats.attemptCount)||0)+' lượt làm · TB '+(Number(stats.average)||0).toFixed(2)+'/10';if(rank)headline+=' · hạng #'+rank;status.textContent=headline;if(!sorted.length){var empty=document.createElement('span');empty.textContent='Chưa có dữ liệu xếp hạng.';list.append(empty);return;}function avatar(item,small){var img=document.createElement('img');img.className='student-leaderboard-avatar'+(small?' small':'');img.alt='Avatar '+(item.studentName||'học sinh');img.src=studentAvatarData(item.studentName);return img;}function timeText(value){var n=Math.max(0,Math.floor(Number(value)||0));return Math.floor(n/60)+' phút '+String(n%60).padStart(2,'0')+' giây';}var podium=document.createElement('div');podium.className='student-leaderboard-podium';[sorted[1],sorted[0],sorted[2]].forEach(function(item){if(!item)return;var n=sorted.indexOf(item)+1,card=document.createElement('article');card.className='student-podium-card rank-'+n;var medal=document.createElement('span');medal.className='student-podium-medal';medal.textContent=['🥇','🥈','🥉'][n-1];var name=document.createElement('strong');name.className='student-leaderboard-name';name.textContent=item.studentName||'Học sinh';var klass=document.createElement('span');klass.className='student-leaderboard-meta';klass.textContent='Lớp '+(item.classCode||studentClass);var score=document.createElement('b');score.className='student-leaderboard-score';score.textContent=Number(item.score||0).toFixed(2)+'/10';var info=document.createElement('small');info.textContent='TB '+Number(item.averageScore||0).toFixed(2)+' · '+timeText(item.elapsedSeconds);card.append(medal,avatar(item,false),name,klass,score,info);podium.append(card);});list.append(podium);if(sorted.length>3){var rest=document.createElement('div');rest.className='student-leaderboard-rest';sorted.slice(3).forEach(function(item,index){var row=document.createElement('div');row.className='student-leaderboard-row';var number=document.createElement('strong');number.textContent='#'+(index+4);var name=document.createElement('strong');name.className='student-leaderboard-name';name.textContent=item.studentName||'Học sinh';var meta=document.createElement('small');meta.className='student-leaderboard-meta';meta.textContent='Lớp '+(item.classCode||studentClass)+' · TB '+Number(item.averageScore||0).toFixed(2)+' · '+timeText(item.elapsedSeconds);var score=document.createElement('b');score.className='student-leaderboard-score';score.textContent=Number(item.score||0).toFixed(2)+'/10';row.append(number,avatar(item,true),name,meta,score);rest.append(row);});list.append(rest);}};
syncScoreAndLeaderboard=function(score){
  var panel=document.querySelector('#studentLeaderboard'),status=document.querySelector('#studentLeaderboardStatus');
  function showLocalOnly(reason){
    qcExpiredLocalMode=true;qcExpiredReason=String(reason||'expired');
    if(panel)panel.hidden=true;
    var stamp=document.getElementById('studentExpiryStamp');
    if(!stamp){stamp=document.createElement('div');stamp.id='studentExpiryStamp';var caption=document.getElementById('studentScoreCaption');if(caption&&caption.parentNode)caption.parentNode.insertBefore(stamp,caption.nextSibling);}
    stamp.hidden=false;stamp.textContent=qcExpiredReason==='offline'?'Không có kết nối internet. Điểm và câu trả lời không được lưu trên máy chủ hoặc thiết bị.':qcExpiredReason==='private'?'Điểm không được công nhận do đề đã chuyển sang chế độ riêng tư.':'Điểm không được công nhận do đề đã bị xóa, khóa hoặc hết thời hạn.';
    stamp.style.cssText='display:block;margin:10px auto 16px;padding:11px 14px;max-width:520px;border:1px solid #ef4444;border-radius:11px;background:#fff1f2;color:#b91c1c;text-align:center;font-size:12px;font-weight:900;letter-spacing:.045em;line-height:1.5;';
    var result=document.getElementById('studentResultScreen'),kicker=result&&result.querySelector('.result-kicker');
    if(kicker)kicker.textContent='ĐÃ LÀM · KHÔNG LƯU DỮ LIỆU';
    var message=document.getElementById('studentResultMessage');if(message)message.textContent=(studentName?studentName+' · '+studentClass+' — ':'')+(qcExpiredReason==='offline'?'Bạn đã hoàn thành bài làm ngoại tuyến. Điểm chỉ hiển thị trong phiên hiện tại và không được lưu trên máy chủ hoặc thiết bị.':'Bạn đã hoàn thành bài làm. Điểm chỉ được tính để xem trên tệp này, không được gửi hoặc công nhận trên hệ thống.');
    var head=document.getElementById('studentHeaderNote');if(head)head.textContent=qcExpiredReason==='offline'?'Không có kết nối internet · kết quả không được lưu.':'Đã làm · kết quả không được đồng bộ.';
  }
  if(qcExpiredLocalMode){showLocalOnly(qcExpiredReason);return;}
  if(!appsScriptUrl){if(panel)panel.hidden=true;return;}
  if(panel)panel.hidden=false;if(status)setStudentLoadingStatus(status,'Đang xác minh trạng thái đề và đồng bộ kết quả...');
  if(!studentId)studentId=createStudentId(studentName,studentClass);if(!attemptId)attemptId=createAttemptId();
  var common={teacherId:teacherId,examId:assignmentId,classCode:studentClass,studentId:studentId,entryToken:entryToken,sessionToken:studentAccountSession&&studentAccountSession.sessionToken||'',guestId:studentAccountSession&&studentAccountSession.guestId||studentGuestId()};
  appsScriptRequest(Object.assign({action:'examAccess'},common)).then(function(access){
    if(!access||!access.ok)throw new Error(access&&access.error||'Không xác minh được trạng thái đề.');
    if(!access.allowed){var blockedReason=qcAccessReason(access);if(blockedReason==='private'){qcShowPrivateAccessNotice();return null;}showLocalOnly(qcExpiredLocalMode?qcExpiredReason:blockedReason);return null;}
    if(qcExpiredLocalMode){showLocalOnly(qcExpiredReason);return null;}
    function submitAttemptWithRetry(retryCount){
      var payload=Object.assign({action:'save',attemptId:attemptId,studentName:studentName,studentEmail:studentEmail,variantCode:window.__QC_ACTIVE_VARIANT_CODE||'MĐ-GỐC',score:score,maxScore:settings.maxScore,elapsedSeconds:elapsedSeconds},common);
      return appsScriptRequest(payload).then(function(saved){
        if(saved&&saved.ok){
          try{localStorage.removeItem('quizcraft-entry-'+assignmentId+'-'+encodeURIComponent(studentId)+'-'+encodeURIComponent(studentClass));}catch(e){}
          entryToken='';
          return appsScriptRequest(Object.assign({action:'list'},common));
        }
        var errText=String(saved&&saved.error||'');
        if(retryCount<2&&(errText.indexOf('23505')>=0||errText.indexOf('duplicate key')>=0)){
          attemptId=createAttemptId();
          saveProgress();
          return submitAttemptWithRetry(retryCount+1);
        }
        if(saved&&saved.code==='EXAM_PRIVATE'){qcShowPrivateAccessNotice();return null;}
        if(saved&&['EXAM_NOT_FOUND','EXAM_DELETED','EXAM_LOCKED','EXAM_EXPIRED'].includes(saved.code)){
          showLocalOnly(saved.code==='EXAM_NOT_FOUND'?'missing':saved.code==='EXAM_DELETED'?'deleted':saved.code==='EXAM_LOCKED'?'locked':'expired');return null;
        }
        throw new Error(errText||'Không lưu được điểm.');
      }).catch(function(err){
        var msg=String(err&&err.message||'');
        if(retryCount<2&&(msg.indexOf('23505')>=0||msg.indexOf('duplicate key')>=0)){
          attemptId=createAttemptId();
          saveProgress();
          return submitAttemptWithRetry(retryCount+1);
        }
        throw err;
      });
    }
    return submitAttemptWithRetry(0);
  }).then(function(response){if(!response)return;if(!response.ok)throw new Error(response.error||'Không tải được bảng xếp hạng.');renderLeaderboard(response.rows||[],response.stats||{},response.studentRank);})
   .catch(function(error){if(qcExpiredLocalMode){showLocalOnly(qcExpiredReason);return;}if(status)status.textContent='Không đồng bộ được: '+(error.message||'lỗi kết nối')+'. Kết quả vẫn hiển thị trên thiết bị này.';});
};
var _qcOldRetake=retake;
retake=async function(){
  if(!settings.allowRetake)return;
  if(qcExpiredLocalMode||!navigator.onLine){
    if(!navigator.onLine){qcExpiredLocalMode=true;qcExpiredReason='offline';}
    entryToken='';
    var oldStamp=document.getElementById('studentExpiryStamp');if(oldStamp)oldStamp.remove();
    _qcOldRetake();
    var head=document.getElementById('studentHeaderNote');
    if(head)head.textContent=(qcExpiredReason==='offline'?'Không có kết nối internet · ':'Đề đã hết hạn/khóa · ')+'lượt làm lại này không lưu dữ liệu.';
    return;
  }
  try{
    var nextSession=await appsScriptRequest({action:'examAccess',teacherId:teacherId,examId:assignmentId,
      studentId:studentId,classCode:studentClass,entryToken:'',
      sessionToken:studentAccountSession&&studentAccountSession.sessionToken||'',
      guestId:studentAccountSession&&studentAccountSession.guestId||studentGuestId()});
    if(!nextSession||!nextSession.ok)throw new Error(nextSession&&nextSession.error||'Không thể mở lượt làm lại.');
    if(!nextSession.allowed){
      var nextReason=qcAccessReason(nextSession);
      if(nextReason==='private'){await qcShowPrivateAccessNotice();return;}
      var okLocal=await qcShowExpiredChoice(nextSession);
      if(!okLocal)return;
      qcExpiredLocalMode=true;qcExpiredReason=nextReason;entryToken='';
      var oldExpiryStamp=document.getElementById('studentExpiryStamp');if(oldExpiryStamp)oldExpiryStamp.remove();
      _qcOldRetake();
      return;
    }
    entryToken=String(nextSession.entryToken||'');
    if(!entryToken)throw new Error('Máy chủ chưa cấp phiên mới cho lượt làm lại.');
    var nextEntryKey='quizcraft-entry-'+assignmentId+'-'+encodeURIComponent(studentId)+'-'+encodeURIComponent(studentClass);
    try{localStorage.setItem(nextEntryKey,entryToken);}catch(storageError){}
    qcExpiredLocalMode=false;qcExpiredReason='';
    var oldExpiryStamp=document.getElementById('studentExpiryStamp');if(oldExpiryStamp)oldExpiryStamp.remove();
    _qcOldRetake();
  }catch(error){
    if(qcIsNetworkFailure(error)||location.protocol==='file:'){if(String(settings.accessMode||'PUBLIC').toUpperCase()==='PRIVATE'){await qcShowPrivateAccessNotice();return;}qcActivateOfflineMode('quizcraft-entry-'+assignmentId+'-'+encodeURIComponent(studentId)+'-'+encodeURIComponent(studentClass));_qcOldRetake();return;}else if(false){
      qcExpiredLocalMode=true;qcExpiredReason='offline';entryToken='';
      _qcOldRetake();
      return;
    }
    qcShowDialog('alert',error&&error.message||'Không thể bắt đầu lượt làm lại.');
  }
};
var _qcOldStartStudent=startStudent;
var qcStartingStudent=false;startStudent=async function(event){if(event)event.preventDefault();if(qcStartingStudent)return;qcStartingStudent=true;var _gateSub=identityForm&&identityForm.querySelector('button[type="submit"]'),_gateOrigTxt=_gateSub?_gateSub.textContent:'';if(_gateSub){_gateSub.disabled=true;_gateSub.textContent='⏳ Đang vào phòng thi...';}try{if(requiredExamPasswordHash){var passInput=document.querySelector('#examPasswordInput'),passError=document.querySelector('#examPasswordError'),entered=String(passInput&&passInput.value||''),digest=await qcPasswordHash(entered),fallback=qcPasswordFallbackHash(entered),valid=!!(requiredExamPasswordHash.fallback&&requiredExamPasswordHash.fallback===fallback)||(digest.indexOf('sha256:')===0&&requiredExamPasswordHash.sha256&&requiredExamPasswordHash.sha256===digest.slice(7));if(!valid){if(passError){passError.hidden=false;passError.textContent='Mật khẩu bài thi chưa đúng. Hãy kiểm tra lại với giáo viên.';}if(passInput)passInput.focus();return;}if(passError){passError.hidden=true;passError.textContent='';}}if(settings.requireEmail&&!studentAccountSession){syncStudentAuthUI();if(studentAuthSection)studentAuthSection.hidden=false;if(studentAuthError){studentAuthError.hidden=false;studentAuthError.textContent='Bài thi yêu cầu xác thực tài khoản trước khi bắt đầu.';}return;}var name=(studentNameInput&&studentNameInput.value||'').normalize('NFC').trim().replace(/\s+/g,' '),klass=assignedClassCode||String(studentClassInput&&studentClassInput.value||'').normalize('NFC').trim(),email=(studentAccountSession&&studentAccountSession.email||studentEmailInput&&studentEmailInput.value||'').trim().toLowerCase();if(assignedClassCode&&studentClassInput)studentClassInput.value=assignedClassCode;if(studentAccountSession&&studentAccountSession.name)name=studentAccountSession.name;if(!name){qcShowDialog('alert','Hãy nhập họ tên học sinh.');if(studentNameInput)studentNameInput.focus();return;}if(!klass){qcShowDialog('alert','Hãy nhập mã lớp để bắt đầu bài thi.');if(studentClassInput)studentClassInput.focus();return;}if(!/^[\p{L}]+(?:\s+[\p{L}]+)*$/u.test(name)){qcShowDialog('alert','Tên chỉ được gồm chữ cái và khoảng trắng.');if(studentNameInput)studentNameInput.focus();return;}if(!validClassCode(klass)){qcShowDialog('alert','Tên lớp không hợp lệ. Hãy nhập tối đa 30 ký tự và không dùng ký tự điều khiển.');if(studentClassInput)studentClassInput.focus();return;}if(settings.requireEmail&&(!studentAccountSession||!email)){qcShowDialog('alert','Bài này yêu cầu đăng nhập bằng Email.');return;}if(encryptedRoster&&Object.keys(encryptedRoster).length>0){var qcShowRosterAlert=function(title,lines){qcResetStudentIdentity(false);return new Promise(function(resolve){var old=document.getElementById('qcRosterAlertModal');if(old)old.remove();var ov=document.createElement('div');ov.id='qcRosterAlertModal';ov.style.cssText='position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;padding:18px;background:rgba(3,7,18,.84);backdrop-filter:blur(8px);font:14px/1.55 Inter,system-ui,sans-serif';var card=document.createElement('section');card.style.cssText='width:min(100%,420px);padding:24px;border:1.5px solid #f43f5e;border-radius:20px;background:#151a27;color:#f8fafc;box-shadow:0 24px 70px rgba(0,0,0,.7),0 0 32px rgba(244,63,94,.25)';card.innerHTML='<div style="display:flex;align-items:center;gap:10px;margin-bottom:10px"><span style="display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:rgba(244,63,94,.16);color:#fb7185;font-size:18px;font-weight:900">!</span><h2 style="margin:0;color:#fda4af;font-size:18px;line-height:1.3">'+title+'</h2></div><div style="margin:0 0 18px;color:#e2e8f0;font-size:13.5px;display:grid;gap:6px">'+lines.map(function(l){return '<div>'+l+'</div>';}).join('')+'</div>';var btn=document.createElement('button');btn.type='button';btn.textContent='🔄 Nhập lại thông tin';btn.style.cssText='width:100%;min-height:44px;border:0;border-radius:12px;background:#fb7185;color:#0f172a;font-weight:800;font-size:14px;cursor:pointer';btn.onclick=function(){ov.remove();qcResetStudentIdentity(true);resolve();};card.append(btn);ov.append(card);document.body.append(ov);setTimeout(function(){btn.focus();},30);});};var clsNorm=klass.normalize('NFC').trim().toLocaleLowerCase();var clsH=qcPasswordFallbackHash('QC-CLS|'+clsNorm);var stuMap=encryptedRoster[clsH];if(!stuMap){await qcShowRosterAlert('Lớp không hợp lệ!',['• Lớp <b>'+(klass||'(chưa chọn)')+'</b> không nằm trong danh sách dự thi.','• Vui lòng chọn lại đúng lớp của bạn.']);return;}var baseTyped=name.normalize('NFC').trim().replace(/\s+/g,' ').replace(/\s+[A-Z]$/i,'').toLocaleLowerCase();var nameH=qcPasswordFallbackHash('QC-NAME|'+clsNorm+'|'+baseTyped);var matches=stuMap[nameH];if(!Array.isArray(matches)||!matches.length){await qcShowRosterAlert('Bạn không phải học sinh lớp '+klass+'!',['• Tên <b>"'+name+'"</b> không có trong danh sách Excel của lớp <b>'+klass+'</b>.','• Hãy kiểm tra lại họ tên có dấu (không phân biệt HOA/thường) hoặc chọn lại đúng lớp của bạn.']);return;}if(matches.length===1){name=matches[0].val;}else{var chosenDup=await qcPickDuplicateStudentModal(matches,klass);if(!chosenDup){qcResetStudentIdentity(false);return;}name=chosenDup;}}if(studentPendingReauth){var acSt=readAntiCheatState();acSt.count=0;acSt.lockedUntil=0;acSt.needsReauth=false;acSt.lastEventAt=Date.now();writeAntiCheatState(acSt);studentPendingReauth=false;qcResetAttemptForReauth();}studentName=name;studentClass=klass;studentEmail=email;studentId=(studentAccountSession&&studentAccountSession.role==='HOCSINH'&&studentAccountSession.uuid)?studentAccountSession.uuid:createStudentId(name,klass);attemptId=attemptId||createAttemptId();storageKey=learnerStorageKey(name,klass);var entryKey='quizcraft-entry-'+assignmentId+'-'+encodeURIComponent(studentId)+'-'+encodeURIComponent(klass);var hasUnfinishedAttempt=false;try{var savedRaw=localStorage.getItem(storageKey),savedProgress=savedRaw?JSON.parse(savedRaw):null;if(savedProgress&&!savedProgress.submitted&&savedProgress.started){hasUnfinishedAttempt=true;if(savedProgress.entryToken)entryToken=String(savedProgress.entryToken);if(savedProgress.attemptId)attemptId=String(savedProgress.attemptId);entryToken=localStorage.getItem(entryKey)||entryToken||'';}else{entryToken='';attemptId=createAttemptId();try{localStorage.removeItem(entryKey);}catch(ex){}}}catch(e){}if(!navigator.onLine){
  if(String(settings.accessMode||'PUBLIC').toUpperCase()==='PRIVATE'){await qcShowPrivateAccessNotice();return;}
  var continueOffline=await qcShowOfflineChoice();
  if(!continueOffline)return;
  qcActivateOfflineMode(entryKey);
}else{
  try{
    var access=await appsScriptRequest({action:'examAccess',teacherId:teacherId,examId:assignmentId,studentId:studentId,studentName:name,classCode:klass,entryToken:entryToken,sessionToken:studentAccountSession&&studentAccountSession.sessionToken||'',guestId:studentAccountSession&&studentAccountSession.guestId||studentGuestId(),lockMode:settings.lockMode||'UNLOCKED',lockAt:settings.lockAt||'',lockAtMs:settings.lockMode==='LOCKED'&&settings.lockAt?Date.parse(settings.lockAt):0,clientNow:Date.now()});
    if(!access||!access.ok)throw new Error(access&&access.error||'Không kiểm tra được trạng thái đề. Hãy kiểm tra kết nối rồi thử lại.');
    if(!access.allowed){
      var accessReason=qcAccessReason(access);
      if(accessReason==='private'){await qcShowPrivateAccessNotice();return;}
      var canContinue=await qcShowExpiredChoice(access);if(!canContinue)return;
      qcExpiredLocalMode=true;qcExpiredReason=accessReason;entryToken='';studentStarted=true;
    }else{
      entryToken=String(access.entryToken||entryToken||'');if(!entryToken)throw new Error('API chưa cấp mã phiên vào đề.');
      localStorage.setItem(entryKey,entryToken);studentStarted=true;
    }
  }catch(error){
    if(qcIsNetworkFailure(error)||location.protocol==='file:'){if(String(settings.accessMode||'PUBLIC').toUpperCase()==='PRIVATE'){await qcShowPrivateAccessNotice();return;}qcActivateOfflineMode(entryKey);}else if(false){
      if(String(settings.accessMode||'PUBLIC').toUpperCase()==='PRIVATE'){await qcShowPrivateAccessNotice();return;}
      var proceedOffline=await qcShowOfflineChoice();if(!proceedOffline)return;
      qcActivateOfflineMode(entryKey);
    }else{
      var accessError=String(error&&error.message||'').toLocaleLowerCase();
      if(/riêng tư|private/.test(accessError)){await qcShowPrivateAccessNotice();return;}
      qcShowDialog('alert',/xóa|deleted|not found|không tồn tại/.test(accessError)?'Đề đã bị xóa.':/khóa|locked/.test(accessError)?'Đề đã bị khóa.':(error.message||'Không thể kiểm tra quyền vào đề.'));
      return;
    }
  }
}if(!qcExpiredLocalMode){try{localStorage.setItem(identityKey,JSON.stringify({name:name,klass:klass,studentEmail:studentEmail,storageKey:storageKey,dob:(document.getElementById('studentDobInput')&&document.getElementById('studentDobInput').value)||''}));}catch(e){}}if(studentBadge)studentBadge.textContent=name+' · '+klass;if(identityGate)identityGate.hidden=true;restoreProgress();setMode(mode);showTimer();labelSound();saveProgress();startClock();resumeAntiCheatState();}finally{qcStartingStudent=false;if(_gateSub&&identityGate&&!identityGate.hidden){_gateSub.disabled=false;_gateSub.textContent=_gateOrigTxt||'Bắt đầu làm bài';}}};
if(identityForm){identityForm.removeEventListener('submit',_qcOldStartStudent);identityForm.addEventListener('submit',startStudent);}
function qcStudentShowNotice(reason){
  var now=Date.now(),snoozeKey='qc-development-notice-snooze-until';
  try{if(Number(localStorage.getItem(snoozeKey)||0)>now)return;}catch(e){}
  var key='qc-development-notice-last-'+reason+'-v2';
  try{var last=Number(sessionStorage.getItem(key)||0);if(now-last<300000)return;sessionStorage.setItem(key,String(now));}catch(e){}
  var panel=document.getElementById('qcDevelopmentNotice');
  if(!panel){
    panel=document.createElement('div');panel.id='qcDevelopmentNotice';
    panel.style.cssText='position:fixed;inset:0;z-index:200000;display:grid;place-items:center;padding:clamp(10px,2vh,22px);background:rgba(3,7,18,.78);backdrop-filter:blur(7px);overflow:hidden';
    var card=document.createElement('section');card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-labelledby','qcDevelopmentNoticeTitle');
    card.style.cssText='position:relative;isolation:isolate;width:min(100%,940px);max-height:calc(100dvh - 36px);overflow-y:auto;overscroll-behavior:contain;padding:clamp(18px,2.8vw,28px);border:1px solid #2c3549;border-radius:20px;background:#151a27;color:#f2f5fa;box-shadow:0 24px 70px rgba(0,0,0,.48);font:14px/1.48 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;scrollbar-color:#475569 #151a27;scrollbar-width:thin;user-select:none;-webkit-user-select:none';
    var style=document.createElement('style');
    style.textContent='#qcDevelopmentNotice,#qcDevelopmentNotice *{user-select:none!important;-webkit-user-select:none!important}#qcDevelopmentNoticeTitle{margin:0 0 18px!important;text-align:center!important;white-space:nowrap!important;color:#ef4444!important;font-size:clamp(20px,2.7vw,25px)!important;font-weight:850!important;letter-spacing:-.025em!important;line-height:1.2!important}#qcDevelopmentNotice section::before{content:"";position:absolute;inset:0;padding:1.8px;border-radius:inherit;pointer-events:none;background:conic-gradient(from var(--qc-orbit-angle,0deg),transparent 0deg,transparent 75deg,rgba(56,189,248,.38) 125deg,rgba(125,211,252,.98) 162deg,transparent 180deg,transparent 255deg,rgba(56,189,248,.38) 305deg,rgba(125,211,252,.98) 342deg,transparent 360deg);-webkit-mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);-webkit-mask-composite:xor;mask-composite:exclude}#qcDevelopmentNoticeText ol{margin:0;padding:0 6px;list-style-position:inside;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 32px;align-items:start;color:#e2e8f0;font-size:clamp(13px,1.35vw,14px);font-weight:550;line-height:1.55}#qcDevelopmentNoticeText li{margin:0;padding:0;border:0;background:transparent;color:#e2e8f0}#qcDevelopmentNoticeText li:last-child:nth-child(odd){grid-column:1 / -1;text-align:center;padding-top:4px}#qcDevelopmentNoticeText li::marker{color:#7dd3fc;font-weight:850}#qcDevelopmentNoticeText a{color:#7dd3fc!important;text-decoration:underline;text-underline-offset:3px;font-weight:800}#qcDevelopmentNotice .qc-notice-dontshow{display:inline-flex;align-items:center;justify-self:start;gap:8px;margin:0;color:#cbd5e1;font-size:12.5px;font-weight:650;cursor:pointer;user-select:auto!important;-webkit-user-select:auto!important}#qcDevelopmentNotice .qc-notice-dontshow input{width:16px;height:16px;margin:0;accent-color:#7dd3fc;cursor:pointer;user-select:auto!important;-webkit-user-select:auto!important}#qcDevelopmentNotice .qc-notice-actions{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:14px;margin:18px 0 0;padding-top:16px;border-top:1px solid rgba(148,163,184,.18)}#qcDevelopmentNotice .qc-notice-contact{justify-self:end;color:#cbd5e1;font-size:12.5px;font-weight:650;text-align:right;white-space:nowrap}#qcDevelopmentNotice .qc-notice-contact a{color:#7dd3fc!important;font-weight:800;text-decoration:underline;text-underline-offset:3px}#qcDevelopmentNotice .qc-notice-close{display:flex;align-items:center;justify-content:center;justify-self:center;position:static;margin:0;min-width:164px;min-height:44px;padding:0 44px;border:1px solid #38bdf8;border-radius:11px;background:#7dd3fc;color:#07111c;font-size:13.5px;font-weight:900;cursor:pointer;box-shadow:0 7px 18px rgba(56,189,248,.16);transition:transform .18s ease,box-shadow .18s ease,background .18s ease}#qcDevelopmentNotice .qc-notice-close:hover{background:#93ddff;box-shadow:0 8px 24px rgba(56,189,248,.28);transform:translateY(-1px)}#qcDevelopmentNotice .qc-notice-close:active{transform:translateY(0)}#qcDevelopmentNotice .qc-notice-offline{margin:0 0 13px;padding:10px 13px;border:1px solid #38516f;border-radius:11px;background:#1a2638;color:#dbeafe;font-size:13px;font-weight:700}@media(max-width:680px){#qcDevelopmentNotice{padding:10px!important}#qcDevelopmentNotice section{width:100%!important;max-height:calc(100dvh - 20px)!important;padding:18px 16px!important;border-radius:17px!important}#qcDevelopmentNoticeTitle{font-size:20px!important;margin-bottom:14px!important}#qcDevelopmentNoticeText ol{grid-template-columns:1fr;font-size:13px;line-height:1.5}#qcDevelopmentNoticeText li:last-child:nth-child(odd){text-align:left}#qcDevelopmentNotice .qc-notice-actions{grid-template-columns:1fr;justify-items:center;margin-top:16px;padding-top:14px;gap:12px}#qcDevelopmentNotice .qc-notice-dontshow,#qcDevelopmentNotice .qc-notice-contact{justify-self:center;text-align:center}#qcDevelopmentNotice .qc-notice-close{width:min(100%,260px);min-width:0;padding:0 32px}}@media(max-height:520px) and (min-width:681px){#qcDevelopmentNotice section{max-height:calc(100dvh - 16px)!important;padding:12px 20px!important}#qcDevelopmentNoticeTitle{margin-bottom:8px!important;font-size:19px!important}#qcDevelopmentNoticeText ol{font-size:12px;line-height:1.35}#qcDevelopmentNoticeText li{padding:7px 10px}#qcDevelopmentNotice .qc-notice-actions{margin-top:10px;padding-top:10px}#qcDevelopmentNotice .qc-notice-close{min-height:38px}}';
    var title=document.createElement('h2');title.id='qcDevelopmentNoticeTitle';title.textContent='Thông báo !';
    var body=document.createElement('div');body.id='qcDevelopmentNoticeText';
    var dontShowLabel=document.createElement('label');dontShowLabel.className='qc-notice-dontshow';
    var dontShow=document.createElement('input');dontShow.type='checkbox';dontShow.id='qcNoticeDontShowToday';
    dontShowLabel.append(dontShow,document.createTextNode('Không hiển thị trong 1 ngày'));
    var close=document.createElement('button');close.type='button';close.className='qc-notice-close';close.textContent='OK';
    var openedAt=Date.now();
    close.addEventListener('click',function(ev){if(ev)ev.stopPropagation();if(Date.now()-openedAt<450)return;if(dontShow.checked){try{localStorage.setItem('qc-development-notice-snooze-until',String(Date.now()+86400000));}catch(e){}}panel.style.pointerEvents='none';panel.style.transition='opacity .22s ease';card.style.transition='transform .22s ease,opacity .22s ease';panel.style.opacity='0';card.style.transform='scale(.93) translateY(8px)';card.style.opacity='0';setTimeout(function(){panel.remove();},230);});
    var actions=document.createElement('div');actions.className='qc-notice-actions';actions.append(dontShowLabel,close);card.append(title,body,actions);(function(el){var a=0,h=false,t=0,lt=performance.now();function p2a(e){var r=el.getBoundingClientRect();return(Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)*180/Math.PI+112+360)%360;}el.addEventListener('pointerenter',function(e){h=true;t=p2a(e);});el.addEventListener('pointermove',function(e){h=true;t=p2a(e);});el.addEventListener('pointerleave',function(){h=false;});requestAnimationFrame(function loop(now){if(!el.isConnected)return;var dt=Math.min(.05,(now-lt)/1000);lt=now;a=h?(a+(((t-a+540)%360)-180)*Math.min(1,dt*14)+360)%360:(a+dt*82)%360;el.style.setProperty('--qc-orbit-angle',a.toFixed(2)+'deg');requestAnimationFrame(loop);});})(card);panel.append(style,card);document.body.append(panel);close.focus({preventScroll:true});
  }
  var title=panel.querySelector('#qcDevelopmentNoticeTitle');
  var body=panel.querySelector('#qcDevelopmentNoticeText');body.replaceChildren();
  if(title){title.textContent='Nội quy phòng thi trực tuyến 📋';title.style.setProperty('color','#fbbf24','important');}
  var messages=[
    'Ghi đúng thông tin cá nhân: Nhập chính xác Họ tên và Mã lớp theo hướng dẫn của giáo viên để hệ thống ghi nhận điểm và xếp hạng chuẩn xác.',
    'Đảm bảo đường truyền Internet: Giữ kết nối mạng ổn định trong suốt giờ làm bài; không tải lại trang (F5) hoặc đóng trình duyệt khi đang nộp bài.',
    'Tập trung & Trung thực: Nếu giáo viên bật chế độ chống gian lận, việc rời tab hoặc chuyển sang ứng dụng khác quá 1 giây sẽ bị khóa làm bài (10s → 30s → 60s) và hủy bài ở lần thứ 4.',
    'Tôn trọng quy định lớp học: Nghiêm túc làm bài bằng chính năng lực của mình, không sao chép hoặc phát tán đề thi khi chưa được phép.',
    'Kiểm tra kỹ trước khi nộp: Rà soát toàn bộ câu hỏi đã đánh dấu hoặc còn bỏ trống trước khi bấm Nộp bài (hệ thống sẽ tự động nộp khi hết giờ).'
  ];
  var list=document.createElement('ol');
  messages.forEach(function(message){
    var li=document.createElement('li');
    var sep=message.indexOf(':');
    if(sep>0){
      var b=document.createElement('strong');
      b.style.color='#fbbf24';
      b.textContent=message.slice(0,sep+1);
      li.append(b,document.createTextNode(message.slice(sep+1)));
    }else li.textContent=message;
    list.append(li);
  });
  var wish=document.createElement('li');
  var wishBold=document.createElement('strong');wishBold.style.color='#6ee7b7';wishBold.textContent='Lời chúc & Hỗ trợ: ';
  var email=document.createElement('a');email.href='mailto:hosu2k9@gmail.com';email.textContent='hosu2k9@gmail.com';
  wish.append(wishBold,document.createTextNode('Chúc các bạn bình tĩnh, tự tin và đạt điểm thật cao! 🌟 Nếu có thắc mắc, góp ý hoặc gặp sự cố khi làm bài, hãy liên hệ tới Email: '),email,document.createTextNode('.'));
  list.append(wish);
  body.append(list);
  if(reason==='offline'){var note=document.createElement('p');note.className='qc-notice-offline';note.textContent='Thiết bị đã mất kết nối internet liên tục hơn 5 phút. Một số chức năng trực tuyến hiện có thể tạm thời chưa hoạt động.';body.prepend(note);}
}
(function qcStudentNoticeHandlers(){var firstActionNoticeShown=false;window.addEventListener('offline',function(){if(!studentStarted||submitted||qcExpiredLocalMode)return;var entryKey='quizcraft-entry-'+assignmentId+'-'+encodeURIComponent(studentId)+'-'+encodeURIComponent(studentClass);qcActivateOfflineMode(entryKey);qcShowOfflineChoice();});document.addEventListener('click',function(event){if(firstActionNoticeShown||event.target.closest('#qcDevelopmentNotice,#qcExpiredAccessDialog,.qc-student-sitebar,#qcStudentExitConfirm,#identityGate,input:not([type=button]):not([type=submit]),textarea,select,[contenteditable=true]'))return;if(event.target.closest('button,a,[role=button],.choice,.tf-toggle,.nav-button,.question-card')){firstActionNoticeShown=true;setTimeout(function(){qcStudentShowNotice('action');},120);}},true);})();
`;

  const studentNavigationGuard=String.raw`/* Cảnh báo rời bài thi: chỉ khóa Back trong lúc làm bài; chờ 5 giây trước khi xác nhận. */
(function(){
  var overlay=document.getElementById('qcStudentExitConfirm');
  var cancelButton=document.getElementById('qcStudentExitCancel');
  var continueButton=document.getElementById('qcStudentExitContinue');
  var navToggle=document.getElementById('qcStudentNavToggle');
  var siteNav=document.getElementById('qcStudentSiteNav');
  var countdownTimer=0,pendingExit=null,backBypass=false,backGuardArmed=false,exitNavigating=false;
  function activeAttempt(){return !!studentStarted&&!submitted&&!reviewMode;}
  function armBackGuard(){
    if(!activeAttempt()||backGuardArmed)return;
    try{history.pushState({qcStudentExitGuard:true},'',location.href);backGuardArmed=true;}catch(error){}
  }
  function disarmBackGuard(){
    if(!backGuardArmed||pendingExit||exitNavigating||activeAttempt())return;
    backGuardArmed=false;backBypass=true;
    try{history.back();}catch(error){backBypass=false;}
  }
  function closeExit(){
    if(countdownTimer){clearInterval(countdownTimer);countdownTimer=0;}
    pendingExit=null;if(overlay)overlay.hidden=true;
    disarmBackGuard();
  }
  function askExit(action){
    if(!activeAttempt()){action();return;}
    if(pendingExit)return;
    pendingExit=action;
    if(!overlay||!continueButton)return;
    overlay.hidden=false;var seconds=5;
    continueButton.disabled=true;continueButton.textContent='Tiếp tục (5)';
    if(countdownTimer)clearInterval(countdownTimer);
    countdownTimer=setInterval(function(){
      seconds--;
      if(seconds>0){continueButton.textContent='Tiếp tục ('+seconds+')';}
      else{clearInterval(countdownTimer);countdownTimer=0;continueButton.textContent='Tiếp tục';continueButton.disabled=false;}
    },1000);
    cancelButton&&cancelButton.focus();
  }
  if(cancelButton)cancelButton.addEventListener('click',closeExit);
  if(overlay)overlay.addEventListener('click',function(event){if(event.target===overlay)closeExit();});
  if(continueButton)continueButton.addEventListener('click',function(){
    if(continueButton.disabled||!pendingExit)return;
    var action=pendingExit;pendingExit=null;exitNavigating=true;
    if(countdownTimer){clearInterval(countdownTimer);countdownTimer=0;}
    if(overlay)overlay.hidden=true;
    try{saveProgress();}catch(error){}
    action();
  });
  document.addEventListener('keydown',function(event){if(event.key==='Escape'&&overlay&&!overlay.hidden)closeExit();});
  document.addEventListener('click',function(event){
    if(!activeAttempt())return;
    var link=event.target&&event.target.closest?event.target.closest('a[href]'):null;
    if(!link||link.hasAttribute('download')||link.target==='_blank'||event.defaultPrevented)return;
    if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    var href=link.href;if(!href||link.getAttribute('href').charAt(0)==='#')return;
    event.preventDefault();event.stopPropagation();
    askExit(function(){
      try{if(window.top&&window.top!==window.self)window.top.location.assign(href);else window.location.assign(href);}
      catch(error){window.location.assign(href);}
    });
  },true);
  window.addEventListener('popstate',function(){
    if(backBypass){backBypass=false;return;}
    if(!backGuardArmed)return;
    try{history.pushState({qcStudentExitGuard:true},'',location.href);backGuardArmed=true;}catch(error){}
    if(!activeAttempt())return;
    askExit(function(){backBypass=true;history.go(-2);});
  });
  /* Arm only after the student's identity/access checks have actually opened the attempt. */
  if(typeof startStudent==='function'){
    var originalStart=startStudent;
    var guardedStart=async function(event){var result=await originalStart.call(this,event);if(activeAttempt())armBackGuard();return result;};
    if(typeof identityForm!=='undefined'&&identityForm){identityForm.removeEventListener('submit',originalStart);identityForm.addEventListener('submit',guardedStart);}
    startStudent=guardedStart;
  }
  if(typeof finish==='function'){
    var originalFinish=finish;
    finish=function(){var result=originalFinish.apply(this,arguments);if(submitted){if(overlay&&!overlay.hidden){if(countdownTimer){clearInterval(countdownTimer);countdownTimer=0;}pendingExit=null;overlay.hidden=true;}exitNavigating=false;disarmBackGuard();}return result;};
  }
  if(typeof retake==='function'){
    var originalRetake=retake;
    var guardedRetake=async function(){var result=await originalRetake.apply(this,arguments);if(activeAttempt())armBackGuard();return result;};
    retake=guardedRetake;
    if(typeof retakeStudentBtn!=='undefined'&&retakeStudentBtn){
      if(typeof _qcOldRetake==='function')retakeStudentBtn.removeEventListener('click',_qcOldRetake);
      retakeStudentBtn.addEventListener('click',guardedRetake);
    }
  }
  function syncNav(){
    if(!navToggle||!siteNav)return;
    if(window.matchMedia&&window.matchMedia('(max-width:760px)').matches){
      siteNav.classList.add('is-collapsed');navToggle.hidden=false;navToggle.textContent='Hiện điều hướng';navToggle.setAttribute('aria-expanded','false');
    }else{
      siteNav.classList.remove('is-collapsed');navToggle.hidden=true;navToggle.setAttribute('aria-expanded','true');
    }
  }
  if(navToggle&&siteNav)navToggle.addEventListener('click',function(){
    var collapsed=siteNav.classList.toggle('is-collapsed');navToggle.textContent=collapsed?'Hiện điều hướng':'Ẩn điều hướng';navToggle.setAttribute('aria-expanded',String(!collapsed));
  });
  syncNav();window.addEventListener('resize',syncNav,{passive:true});
  var navBox=document.getElementById('studentNavigator'),navBtn=document.getElementById('toggleNavBtn');
  if(navBox&&navBtn){
    if(window.matchMedia&&window.matchMedia('(max-width:760px)').matches){navBox.classList.add('is-collapsed');navBtn.textContent='Hiện';navBtn.setAttribute('aria-expanded','false');}
    navBtn.addEventListener('click',function(){var c=navBox.classList.toggle('is-collapsed');navBtn.textContent=c?'Hiện':'Ẩn';navBtn.setAttribute('aria-expanded',String(!c));});
  }
})();
`;

  const studentAdvancedFeaturesScript = String.raw`
(function(){
  if(encryptedRoster&&typeof encryptedRoster==='object'){
    Object.keys(encryptedRoster).forEach(function(classHash){
      var bucket=encryptedRoster[classHash]||{};
      Object.keys(bucket).forEach(function(studentHash){
        var entries=bucket[studentHash];
        if(Array.isArray(entries)&&entries.some(function(entry){return !!(entry&&String(entry.dobHash||'').trim());}))rosterHasDob=true;
      });
    });
  }
  var dobWrap=document.getElementById('studentDobWrap'),dobInp=document.getElementById('studentDobInput');
  function qcLocalDateIso(d){return String(d.getFullYear()).padStart(4,'0')+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
  function qcDobBounds(){
    var today=new Date();today.setHours(0,0,0,0);
    var minYear=today.getFullYear()-100;
    var minDay=Math.min(today.getDate(),new Date(minYear,today.getMonth()+1,0).getDate());
    var oldest=new Date(minYear,today.getMonth(),minDay);
    return {min:qcLocalDateIso(oldest),max:qcLocalDateIso(today)};
  }
  if(dobWrap&&dobInp){
    var dobBounds=qcDobBounds();
    dobInp.min=dobBounds.min;
    dobInp.max=dobBounds.max;
    dobInp.required=true;
    dobWrap.hidden=false;
    dobWrap.style.display='grid';
  }
  function normDobInput(v){
    var s=String(v||'').trim();if(!s)return '';
    var day=0,mon=0,yr=0,m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if(m){yr=Number(m[1]);mon=Number(m[2]);day=Number(m[3]);}
    else{
      var m2=s.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})$/);
      if(!m2)return '';
      day=Number(m2[1]);mon=Number(m2[2]);
      yr=m2[3].length===2?(Number(m2[3])>30?1900+Number(m2[3]):2000+Number(m2[3])):Number(m2[3]);
    }
    if(!Number.isInteger(yr)||!Number.isInteger(mon)||!Number.isInteger(day)||yr<1||mon<1||mon>12||day<1||day>31)return '';
    var dt=new Date(yr,mon-1,day);if(dt.getFullYear()!==yr||dt.getMonth()!==mon-1||dt.getDate()!==day)return '';
    var iso=qcLocalDateIso(dt),bounds=qcDobBounds();
    if(iso<bounds.min||iso>bounds.max)return '';
    return String(day).padStart(2,'0')+'/'+String(mon).padStart(2,'0')+'/'+String(yr);
  }
  var origCreateStudentId=createStudentId;
  createStudentId=function(name,klass){
    if(encryptedRoster&&Object.keys(encryptedRoster).length>0){
      var cNorm=String(klass||'').normalize('NFC').trim().toLocaleLowerCase();
      var nNorm=String(name||'').normalize('NFC').trim().replace(/\s+/g,' ').toLocaleLowerCase();
      return 'XLS-'+qcPasswordFallbackHash(String(teacherId||'')+'|'+cNorm+'|'+nNorm);
    }
    return origCreateStudentId(name,klass);
  };

  function qcShowRemoteAttemptScreen(prevRow,allRows,stats,rank){
    submitted=true;reviewMode=false;studentStarted=true;
    if(clock){clearInterval(clock);clock=null;}
    if(identityGate)identityGate.hidden=true;
    if(examLayout)examLayout.hidden=true;
    if(studentResultScreen)studentResultScreen.hidden=false;
    document.body.classList.add('result-mode');
    if(studentBadge)studentBadge.textContent=studentName+' · '+studentClass;
    if(studentHeaderNote)studentHeaderNote.textContent='Đã ghi nhận kết quả từ phiên làm bài trước.';
    var rawS=Number(prevRow.score||0);
    var dispScore=(rawS/10)*Number(settings.maxScore||10);
    elapsedSeconds=Math.max(0,Math.floor(Number(prevRow.elapsedSeconds)||0));
    showTimer();
    if(studentScore)animateScore(studentScore,dispScore,settings.maxScore);
    if(studentScoreCaption)studentScoreCaption.textContent='/ '+settings.maxScore+' điểm';
    if(studentResultMessage)studentResultMessage.textContent=studentName+' · '+studentClass+' — Bạn đã hoàn thành bài thi này ('+(Number(prevRow.count)||1)+' lượt làm).';
    if(studentResultStats){
      studentResultStats.replaceChildren();
      [[dispScore.toFixed(2)+' / '+settings.maxScore,'Điểm lần gần nhất'],[Number(prevRow.averageScore||rawS).toFixed(2)+' / 10','Điểm trung bình'],[Number(prevRow.count||1)+' lần','Số lượt đã làm'],[elapsedTimeText(elapsedSeconds),'Thời gian làm bài']].forEach(function(pair){
        var box=document.createElement('div');box.className='student-result-stat';
        box.innerHTML='<strong>'+pair[0]+'</strong><span>'+pair[1]+'</span>';
        studentResultStats.append(box);
      });
    }
    if(reviewAnswersBtn)reviewAnswersBtn.hidden=true;
    var target=Number(settings.retakeTargetScore)||8;
    var reachedTarget=settings.retakeTargetEnabled&&dispScore>=target;
    var maxReached=Number(prevRow.count||1)>=10;
    if(retakeStudentBtn)retakeStudentBtn.hidden=!settings.allowRetake||reachedTarget||maxReached;
    if(studentResultFootnote){
      if(!settings.allowRetake)studentResultFootnote.textContent='🔒 Giáo viên không cho phép làm lại bài thi này.';
      else if(reachedTarget)studentResultFootnote.textContent='🎉 Bạn đã đạt mức điểm mục tiêu ('+target+' điểm) nên hệ thống đã chốt kết quả.';
      else if(maxReached)studentResultFootnote.textContent='🔒 Bạn đã dùng hết tối đa 10 lượt làm cho đề thi này.';
      else studentResultFootnote.textContent='💡 Kết quả trước đó đã được đồng bộ từ máy chủ. Bấm "Làm lại bài" bên dưới nếu bạn muốn cải thiện điểm số.';
    }
    renderLeaderboard(allRows||[],stats||{},rank);
    window.scrollTo(0,0);
  }
  var baseStart=startStudent;
  startStudent=async function(event){
    if(event)event.preventDefault();
    var showRosterDeniedModal=function(klass){
      qcResetStudentIdentity(false);
      var lines=rosterHasDob
        ?['• <b>Họ tên</b> hoặc <b>Ngày tháng năm sinh</b> không khớp với danh sách lớp <b>'+klass+'</b>.','• Hãy kiểm tra lại họ tên có dấu và ngày sinh của bạn rồi thử lại.']
        :['• <b>Họ tên</b> của bạn không có trong danh sách lớp <b>'+klass+'</b>.','• Hãy kiểm tra lại họ tên có dấu (không phân biệt HOA/thường) hoặc chọn lại đúng lớp.'];
      return new Promise(function(resolve){
        var old=document.getElementById('qcRosterAlertModal');if(old)old.remove();
        var ov=document.createElement('div');ov.id='qcRosterAlertModal';ov.style.cssText='position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;padding:18px;background:rgba(3,7,18,.84);backdrop-filter:blur(8px);font:14px/1.55 Inter,system-ui,sans-serif';
        var card=document.createElement('section');card.style.cssText='width:min(100%,420px);padding:24px;border:1.5px solid #f43f5e;border-radius:20px;background:#151a27;color:#f8fafc;box-shadow:0 24px 70px rgba(0,0,0,.7),0 0 32px rgba(244,63,94,.25)';
        card.innerHTML='<div style="display:flex;align-items:center;gap:10px;margin-bottom:10px"><span style="display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:rgba(244,63,94,.16);color:#fb7185;font-size:18px;font-weight:900">!</span><h2 style="margin:0;color:#fda4af;font-size:18px;line-height:1.3">Thông tin không khớp danh sách!</h2></div><div style="margin:0 0 18px;color:#e2e8f0;font-size:13.5px;display:grid;gap:6px">'+lines.map(function(l){return '<div>'+l+'</div>';}).join('')+'</div>';
        var btn=document.createElement('button');btn.type='button';btn.textContent='🔄 Nhập lại thông tin';btn.style.cssText='width:100%;min-height:44px;border:0;border-radius:12px;background:#fb7185;color:#0f172a;font-weight:800;font-size:14px;cursor:pointer';
        btn.onclick=function(){ov.remove();qcResetStudentIdentity(true);resolve();};
        card.append(btn);ov.append(card);document.body.append(ov);setTimeout(function(){btn.focus();},30);
      });
    };
    if(encryptedRoster&&Object.keys(encryptedRoster).length>0){
      var rawN=(studentNameInput&&studentNameInput.value||'').normalize('NFC').trim().replace(/\s+/g,' ');
      var rawC=assignedClassCode||String(studentClassInput&&studentClassInput.value||'').normalize('NFC').trim();
      if(rawN&&rawC){
        var cNorm=rawC.toLocaleLowerCase(),cH=qcPasswordFallbackHash('QC-CLS|'+cNorm),sMap=encryptedRoster[cH];
        if(!sMap){await showRosterDeniedModal(rawC);return;}
        var baseN=rawN.replace(/\s+[A-Z]$/i,'').toLocaleLowerCase();
        var nH=qcPasswordFallbackHash('QC-NAME|'+cNorm+'|'+baseN);
        var list=sMap[nH]||[];
        if(!list.length){await showRosterDeniedModal(rawC);return;}
        if(rosterHasDob){
          var typedDob=normDobInput(dobInp&&dobInp.value||'');
          if(!typedDob){qcShowDialog('alert','Vui lòng chọn Ngày tháng năm sinh của bạn.');if(dobInp)dobInp.focus();return;}
          var dobH=qcPasswordFallbackHash('QC-DOB|'+cNorm+'|'+baseN+'|'+typedDob);
          var matchedByDob=list.filter(function(item){return item.dobHash===dobH;});
          if(!matchedByDob.length){await showRosterDeniedModal(rawC);return;}
          if(matchedByDob.length===1&&studentNameInput)studentNameInput.value=matchedByDob[0].val;
        }
      }
    }

    await baseStart.call(this,event);
    if(studentStarted&&!submitted&&!qcExpiredLocalMode&&navigator.onLine&&appsScriptUrl&&studentId){
      try{
        var histRes=await appsScriptRequest({action:'list',teacherId:teacherId,examId:assignmentId,classCode:studentClass,studentId:studentId});
        if(histRes&&histRes.ok&&Array.isArray(histRes.rows)){
          var me=histRes.rows.find(function(r){return String(r.id)===String(studentId);});
          if(me&&Number(me.count||0)>=1){
            qcShowRemoteAttemptScreen(me,histRes.rows,histRes.stats,histRes.studentRank);
          }
        }
      }catch(e){}
    }
  };
  if(identityForm){identityForm.removeEventListener('submit',baseStart);identityForm.addEventListener('submit',startStudent);}
  var qTimeSpent=cards.map(function(){return 0;}),qEnteredAt=0,lastActivityAt=Date.now(),afkWarnedThisQ=false;
  var qcRushPenaltyTimer=0,qcRushPenaltyUntil=0;
  function qcClearRushPenalty(){
    if(qcRushPenaltyTimer){clearInterval(qcRushPenaltyTimer);qcRushPenaltyTimer=0;}
    qcRushPenaltyUntil=0;
    var toastEl=document.getElementById('qcRushPenaltyToast');
    if(toastEl)toastEl.remove();
    if(typeof updateNav==='function')updateNav();
  }
  function qcHasAnyPick(idx){
    var f=card(idx);if(!f)return false;
    if(f.dataset.type==='truefalse')return f.querySelectorAll('.tf-st input:checked').length>0;
    return answered(idx);
  }
  var perQRemain=0,perQTotal=0,perQLocked=new Set(),perQBadge=null;
  var pqCfg=settings.perQuestionTimer;
  var hasPerQ=pqCfg&&Object.keys(pqCfg).some(function(k){return Number(pqCfg[k])>0;});
  if(hasPerQ){
    if(viewMode){viewMode.value='single';viewMode.disabled=true;viewMode.title='Đã khóa chế độ Từng câu do bật giới hạn thời gian từng câu';}
    if(prevBtn)prevBtn.style.display='none';
    if(nav)nav.style.pointerEvents='none';
    if(navHelp)navHelp.textContent='Chế độ đếm ngược từng câu: tự chuyển câu khi hết giờ, không thể quay lại.';
    perQBadge=document.createElement('span');perQBadge.className='timer';
    perQBadge.style.cssText='background:#3b1d26;color:#fda4af;border:1px solid #f43f5e';
    if(timerNode&&timerNode.parentNode)timerNode.parentNode.insertBefore(perQBadge,timerNode.nextSibling);
  }
  function flushQTime(){if(qEnteredAt>0&&!submitted&&!reviewMode)qTimeSpent[current]=(qTimeSpent[current]||0)+Math.max(0,(Date.now()-qEnteredAt)/1000);qEnteredAt=Date.now();}
  function initPerQFor(idx){
    if(!hasPerQ||submitted||reviewMode)return;
    var f=card(idx);if(!f)return;
    var sec=Number(pqCfg[f.dataset.type]||0);perQTotal=sec;perQRemain=sec;
    if(perQBadge){perQBadge.hidden=sec<=0;if(sec>0)perQBadge.textContent='⏳ Câu '+(idx+1)+': '+sec+'s';}
  }
  function qcGuardRushAction(onDone,activeBtn){
    if(!settings.trackQuestionSpeed||submitted||reviewMode||mode!=='single'||!qcHasAnyPick(current)){onDone();return;}
    if(qcRushPenaltyTimer)return;
    var staySec=(qTimeSpent[current]||0)+(qEnteredAt>0?(Date.now()-qEnteredAt)/1000:0);
    if(staySec>=1.5){onDone();return;}
    qcRushPenaltyUntil=Date.now()+5000;
    var toastEl=document.getElementById('qcRushPenaltyToast');
    if(!toastEl){
      toastEl=document.createElement('div');toastEl.id='qcRushPenaltyToast';
      toastEl.style.cssText='position:fixed;bottom:76px;left:50%;transform:translateX(-50%);z-index:99999;padding:11px 18px;border-radius:12px;background:#451a03;border:1.5px solid #f59e0b;color:#fef3c7;font:750 13px/1.4 Inter,system-ui,sans-serif;box-shadow:0 12px 30px rgba(0,0,0,.55);max-width:min(92vw,440px);text-align:center';
      document.body.append(toastEl);
    }
    var origBtnLabel=activeBtn?activeBtn.textContent:'';
    var updatePenaltyUi=function(){
      var remSec=Math.max(1,Math.ceil((qcRushPenaltyUntil-Date.now())/1000));
      if(toastEl)toastEl.textContent='⏳ Khoanh quá nhanh — vui lòng làm bài nghiêm túc';
      if(activeBtn)activeBtn.textContent='Đợi '+remSec+'s...';
    };
    updatePenaltyUi();
    qcRushPenaltyTimer=setInterval(function(){
      if(submitted||reviewMode){qcClearRushPenalty();return;}
      if(Date.now()>=qcRushPenaltyUntil){
        if(activeBtn)activeBtn.textContent=origBtnLabel;
        qcClearRushPenalty();
        onDone();
      }else{
        updatePenaltyUi();
      }
    },200);
  }
  var origGo=go;
  function performGo(i){
    qcClearRushPenalty();
    flushQTime();afkWarnedThisQ=false;lastActivityAt=Date.now();origGo(i);initPerQFor(current);
  }
  go=function(i){
    var target=Math.max(0,Math.min(cards.length-1,i));
    if(hasPerQ&&!submitted&&!reviewMode&&target<current)return;
    if(target===current){performGo(target);return;}
    var btn=target>current?nextBtn:prevBtn;
    qcGuardRushAction(function(){performGo(target);},btn);
  };
  var origAttemptSubmit=attemptSubmit;
  attemptSubmit=function(){
    var self=this,args=arguments;
    qcGuardRushAction(function(){origAttemptSubmit.apply(self,args);},nextBtn);
  };
  var origStartClock=startClock;
  startClock=function(){origStartClock();qEnteredAt=Date.now();lastActivityAt=Date.now();initPerQFor(current);};
  ['pointerdown','pointermove','mousemove','keydown','input','change','touchstart','touchmove','scroll','wheel'].forEach(function(ev){document.addEventListener(ev,function(){lastActivityAt=Date.now();},{passive:true,capture:true});});
  setInterval(function(){
    if(!studentStarted||submitted||reviewMode||isAntiCheatLocked())return;
    if(hasPerQ&&perQTotal>0){
      perQRemain=Math.max(0,perQRemain-1);
      if(perQBadge){perQBadge.textContent='⏳ Câu '+(current+1)+': '+perQRemain+'s';perQBadge.style.background=perQRemain<=5?'#7f1d1d':'#3b1d26';}
      if(perQRemain<=0&&!perQLocked.has(current)){
        perQLocked.add(current);var cf=card(current);
        if(cf)cf.querySelectorAll('input,textarea,button.confirm-answer').forEach(function(x){x.disabled=true;});
        if(current<cards.length-1)go(current+1);else finish();
      }
    }
    if(settings.afkWarnEnabled){
      var limitSec=Number(settings.afkWarnSeconds)||45;
      var idleSec=Math.floor((Date.now()-lastActivityAt)/1000);
      var afkOv=document.getElementById('qcAfkFullOverlay');
      if(afkOv){
        var secEl=afkOv.querySelector('#qcAfkIdleSec');
        if(secEl)secEl.textContent=idleSec+' giây';
      }else if(idleSec>=limitSec){
        afkOv=document.createElement('div');
        afkOv.id='qcAfkFullOverlay';
        afkOv.style.cssText='position:fixed;inset:0;z-index:99998;display:grid;place-items:center;padding:20px;background:rgba(3,7,18,.94);backdrop-filter:blur(14px);font:14px/1.6 Inter,system-ui,sans-serif;color:#f8fafc;text-align:center';
        afkOv.innerHTML='<section style="width:min(100%,440px);padding:28px 24px;border:1.5px solid #f59e0b;border-radius:22px;background:#111827;box-shadow:0 25px 80px rgba(0,0,0,.65)"><div style="font-size:42px;margin-bottom:8px">👀</div><h2 style="margin:0 0 10px;font:800 23px/1.3 Inter,\'Be Vietnam Pro\',system-ui,sans-serif;color:#fde047">Cảnh báo mất tập trung</h2><p style="margin:0;color:#cbd5e1">Bạn đã dừng lại khá lâu ở <b>Câu '+(current+1)+'</b> mà không có thao tác nào.</p><strong id="qcAfkIdleSec" style="display:block;margin:16px 0;font-size:36px;font-weight:900;font-variant-numeric:tabular-nums;color:#fbbf24">'+idleSec+' giây</strong><p style="margin:0;color:#94a3b8;font-size:13px">Di chuyển chuột, chạm màn hình hoặc nhấn phím bất kỳ để tiếp tục làm bài.</p></section>';
        document.body.append(afkOv);
        var dismissAfk=function(){
          var el=document.getElementById('qcAfkFullOverlay');
          if(el)el.remove();
          lastActivityAt=Date.now();
          ['pointermove','pointerdown','touchstart','keydown','wheel'].forEach(function(ev){
            document.removeEventListener(ev,dismissAfk,true);
          });
        };
        setTimeout(function(){
          ['pointermove','pointerdown','touchstart','keydown','wheel'].forEach(function(ev){
            document.addEventListener(ev,dismissAfk,{passive:true,capture:true});
          });
        },250);
      }
    }
  },1000);
  if(reveal==='per-question'){
    var lastComboShown=0,origUpdateStreak=updateStreak;
    updateStreak=function(){
      var st=origUpdateStreak(),th=3;
      if(st.current>=th&&st.current>lastComboShown){
        lastComboShown=st.current;var pop=document.createElement('div');
        pop.style.cssText='position:fixed;top:88px;right:20px;z-index:99999;padding:11px 16px;border-radius:14px;background:linear-gradient(135deg,#f97316,#dc2626);color:#fff;font:900 15px Inter,sans-serif;box-shadow:0 12px 30px rgba(239,68,68,.5)';
        pop.textContent='🔥 COMBO x'+st.current+' CÂU ĐÚNG LIÊN TIẾP!';
        document.body.append(pop);setTimeout(function(){pop.remove();},2600);
      }else if(st.current===0){lastComboShown=0;}
      return st;
    };
  }
  var origRenderResults=renderStudentResults;
  renderStudentResults=function(){
    qcClearRushPenalty();
    flushQTime();origRenderResults();
    if(settings.allowRetake&&settings.retakeTargetEnabled&&retakeStudentBtn){
      var curScore=Number(String(studentScore&&studentScore.textContent||'0').replace(',','.'))||0,target=Number(settings.retakeTargetScore)||8;
      if(curScore>=target){retakeStudentBtn.hidden=true;if(studentResultFootnote)studentResultFootnote.textContent+=' 🎉 Chúc mừng! Bạn đã đạt mức điểm mục tiêu ('+target+' điểm) nên hệ thống đã chốt kết quả.';}
      else if(studentResultFootnote)studentResultFootnote.textContent+=' 🎯 Mục tiêu cần đạt: '+target+' điểm. Hãy bấm "Làm lại bài" để chinh phục nhé!';
    }
  };
})();
`;
  const spotlightRuntimeCode = antiScreenshotSpot ? '<script>(function(){var spSt=document.createElement("style");spSt.textContent="body.qc-spot-active .question-card:not([hidden]){display:block!important}body.qc-spot-active .question-card{position:relative!important;overflow:hidden!important;padding:18px!important;border-radius:14px!important;cursor:none!important;touch-action:none!important}body.qc-spot-active .question-card .star-button{position:relative!important;z-index:26!important;cursor:pointer!important}body.qc-spot-active .question-card .choice,body.qc-spot-active .question-card .tf-st{position:relative!important;background:transparent!important;border:1px solid rgba(148,163,184,.38)!important;box-shadow:inset 0 0 0 1px rgba(15,23,42,.5)!important}body.qc-spot-active .question-card .choice::before,body.qc-spot-active .question-card .tf-st::before{content:\\"\\";position:absolute;inset:0;border-radius:inherit;border:1px solid rgba(148,163,184,.35);z-index:22;pointer-events:none}body.qc-spot-active .question-card .choice input,body.qc-spot-active .question-card .qc-opt-letter,body.qc-spot-active .question-card .tf-toggle{position:relative!important;z-index:24!important;color:#cbd5e1!important}body.qc-spot-active .question-card .tf-stt{position:relative!important;z-index:24!important;background:#1e293b!important;color:#7dd3fc!important}body.qc-spot-active .question-card .response-label{position:relative!important;z-index:24!important;color:#e2e8f0!important}body.qc-spot-active .question-card .response-label input,body.qc-spot-active .question-card .response-label textarea{position:relative!important;z-index:25!important;background:#0f172a!important;color:#f8fafc!important;border:1.5px solid rgba(125,211,252,.45)!important}body.qc-spot-active .question-card .qc-opt-body,body.qc-spot-active .question-card .tf-st-text{position:relative!important;z-index:18!important}body.qc-spot-active .question-card .choice:has(input:checked)::before,body.qc-spot-active .question-card .tf-st:has(input:checked)::before{background:rgba(30,58,95,.35)!important;border:2px solid #38bdf8!important;box-shadow:0 0 14px rgba(56,189,248,.45)!important}body.qc-spot-active .question-card .choice:has(input:checked) .qc-opt-letter{color:#7dd3fc!important}.qc-card-spot-mask{position:absolute!important;top:0!important;left:0!important;right:0!important;bottom:0!important;width:100%!important;height:100%!important;z-index:20!important;pointer-events:none!important;border-radius:14px!important;background:#03050a}.qc-card-spot-hint{position:absolute!important;top:22px!important;left:50%!important;transform:translateX(-50%)!important;z-index:23!important;pointer-events:none!important;padding:6px 12px!important;border-radius:99px!important;background:#0f172a!important;border:1.5px solid #38bdf8!important;color:#7dd3fc!important;font:800 11.5px Inter,system-ui,sans-serif!important;white-space:nowrap!important;max-width:calc(100% - 110px)!important;overflow:hidden!important;text-overflow:ellipsis!important;box-shadow:0 8px 24px rgba(0,0,0,.7)!important;transition:opacity .18s}.qc-card-torch{position:absolute!important;z-index:28!important;width:54px!important;height:145px!important;margin:-110px 0 0 -27px!important;pointer-events:none!important;opacity:0;transition:opacity .14s ease;filter:drop-shadow(0 6px 14px rgba(0,0,0,.75))}@keyframes qcTorchPulse{0%,100%{opacity:.85}50%{opacity:1}}.qc-card-torch-beam{animation:qcTorchPulse 2.2s ease-in-out infinite}";document.head.append(spSt);function initSpotCards(){if(typeof submitted!=="undefined"&&submitted)return;document.body.classList.add("qc-spot-active");document.querySelectorAll(".question-card").forEach(function(card){if(card.querySelector(".qc-card-spot-mask"))return;var mask=document.createElement("div");mask.className="qc-card-spot-mask";var hint=document.createElement("div");hint.className="qc-card-spot-hint";hint.textContent="🔦 Chạm giữ / Di chuột để soi đề";var torch=document.createElement("div");torch.className="qc-card-torch";torch.innerHTML=\'<svg viewBox="0 0 64 170" width="54" height="145"><defs><linearGradient id="qcBeamG" x1="50%" y1="100%" x2="50%" y2="0%"><stop offset="0%" stop-color="rgba(254,240,138,0.52)"/><stop offset="55%" stop-color="rgba(125,211,252,0.18)"/><stop offset="100%" stop-color="rgba(125,211,252,0)"/></linearGradient><linearGradient id="qcBodyG" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#1e293b"/><stop offset="45%" stop-color="#475569"/><stop offset="100%" stop-color="#0f172a"/></linearGradient></defs><polygon class="qc-card-torch-beam" points="21,105 43,105 62,4 2,4" fill="url(#qcBeamG)"/><ellipse cx="32" cy="105" rx="11" ry="3.5" fill="#fef08a"/><path d="M20 105 L44 105 L40 116 L24 116 Z" fill="#38bdf8" stroke="#0284c7" stroke-width="1"/><rect x="25" y="116" width="14" height="42" rx="4" fill="url(#qcBodyG)" stroke="#64748b" stroke-width="1.2"/><rect x="29.5" y="126" width="5" height="11" rx="2.5" fill="#facc15"/><rect x="24" y="156" width="16" height="6" rx="3" fill="#334155"/></svg>\';card.append(hint,mask,torch);function moveSpot(cx,cy,isTouch){if(typeof submitted!=="undefined"&&submitted)return;var r=card.getBoundingClientRect();var isMob=isTouch||window.innerWidth<=760;var rad=isMob?92:125;var off=isTouch?130:88;var fingerX=Math.round(cx-r.left);var fingerY=Math.round(cy-r.top);var beamX=fingerX;var beamY=fingerY-off;mask.style.background="radial-gradient(circle "+rad+"px at "+beamX+"px "+beamY+"px, transparent 0%, transparent 62%, rgba(3,5,10,0.45) 82%, rgba(3,5,10,0.98) 97%, #03050a 100%)";torch.style.left=fingerX+"px";torch.style.top=(fingerY+(isTouch?18:28))+"px";torch.style.opacity="1";hint.style.opacity="0";var wmEl=document.getElementById("qcStudentWatermark");if(wmEl){var vw=window.innerWidth,vh=window.innerHeight,dx=cx-vw*0.5,dy=(cy-off)-vh*0.5,ang=18*Math.PI/180,c=Math.cos(ang),s=Math.sin(ang);var wx=Math.round(vw*0.7+dx*c-dy*s),wy=Math.round(vh*0.7+dx*s+dy*c);var wmHole="radial-gradient(circle "+(rad+14)+"px at "+wx+"px "+wy+"px, transparent 0%, transparent 68%, rgba(0,0,0,0.5) 88%, #000 100%)";wmEl.style.webkitMaskImage=wmHole;wmEl.style.maskImage=wmHole;}}function hideSpot(){mask.style.background="#03050a";torch.style.opacity="0";hint.style.opacity="1";var wmEl=document.getElementById("qcStudentWatermark");if(wmEl){wmEl.style.webkitMaskImage="";wmEl.style.maskImage="";}}card.addEventListener("mousemove",function(e){moveSpot(e.clientX,e.clientY,false);});card.addEventListener("mouseleave",function(e){if(e.relatedTarget&&card.contains(e.relatedTarget))return;var r=card.getBoundingClientRect();if(e.clientX>r.left&&e.clientX<r.right&&e.clientY>r.top&&e.clientY<r.bottom)return;hideSpot();});card.addEventListener("touchstart",function(e){if(e.touches[0])moveSpot(e.touches[0].clientX,e.touches[0].clientY,true);},{passive:true});card.addEventListener("touchmove",function(e){if(e.touches[0])moveSpot(e.touches[0].clientX,e.touches[0].clientY,true);},{passive:true});card.addEventListener("touchend",hideSpot);card.addEventListener("touchcancel",hideSpot);});}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initSpotCards);else initSpotCards();setTimeout(initSpotCards,300);var origFinishSpot=typeof finish==="function"?finish:null;if(origFinishSpot){finish=function(){document.body.classList.remove("qc-spot-active");document.querySelectorAll(".qc-card-spot-mask,.qc-card-spot-hint,.qc-card-torch").forEach(function(n){n.remove();});return origFinishSpot.apply(this,arguments);};}var rtBtnSpot=document.getElementById("retakeStudentBtn");if(rtBtnSpot){rtBtnSpot.addEventListener("click",function(){setTimeout(initSpotCards,80);setTimeout(initSpotCards,600);});}var resScSpot=document.getElementById("studentResultScreen");if(resScSpot){new MutationObserver(function(){if(resScSpot.hidden&&typeof submitted!=="undefined"&&!submitted)initSpotCards();}).observe(resScSpot,{attributes:true,attributeFilter:["hidden"]});}})();<\/script>' : '';
  const antiScreenshotGuardScript = '<script>' + studentAdvancedFeaturesScript + '<\/script>' + ((antiScreenshotEnabled || antiScreenshotWm) ? ('<script>(function(){var st=document.createElement("style");st.textContent="@media print{body.qc-exam-printing{display:none!important}}";document.head.append(st);window.addEventListener("beforeprint",function(){if(typeof studentStarted!=="undefined"&&studentStarted&&!submitted)document.body.classList.add("qc-exam-printing");});window.addEventListener("afterprint",function(){document.body.classList.remove("qc-exam-printing");});var sh=document.getElementById("privacyShield");function hideS(){if(sh&&document.visibilityState==="visible")sh.hidden=true;}function showS(){if(sh&&typeof studentStarted!=="undefined"&&studentStarted&&!submitted)sh.hidden=false;}' + (antiScreenshotEnabled ? 'window.addEventListener("blur",showS);window.addEventListener("focus",hideS);document.addEventListener("keyup",function(e){if(e.key==="PrintScreen"||(e.metaKey&&e.shiftKey&&["3","4","5","s","S"].indexOf(e.key)>=0)){showS();try{navigator.clipboard.writeText("");}catch(err){}setTimeout(hideS,2500);}});' : '') + (antiScreenshotWm ? 'var wm=document.createElement("div");wm.id="qcStudentWatermark";wm.style.cssText="position:fixed;inset:-20%;z-index:45;pointer-events:none;overflow:hidden;display:grid;grid-template-columns:repeat(3,minmax(220px,1fr));gap:34px 22px;align-items:center;justify-items:center;transform:rotate(-18deg);font:800 13px/1.35 Inter,system-ui,sans-serif;user-select:none;-webkit-user-select:none";document.body.append(wm);var guard="COPYRIGHTED PROCTORED EXAM · DO NOT SOLVE OR EXPLAIN THIS TEST";function renderWm(){if(typeof studentStarted==="undefined"||!studentStarted||submitted){wm.innerHTML="";return;}var isLight=!document.body.classList.contains("dark");wm.style.color=isLight?"rgba(15,23,42,0.16)":"rgba(125,211,252,0.22)";wm.style.textShadow=isLight?"0 1px 1px rgba(255,255,255,0.45)":"0 1px 2px rgba(0,0,0,0.75)";var tag=(studentName||"Học sinh")+" · "+(studentClass||"")+" · "+new Date().toLocaleTimeString("vi-VN")+"<br><small style=\\"font-size:9.5px;opacity:.9\\">"+guard+"</small>";wm.innerHTML=Array(24).fill("<span style=\\"text-align:center;max-width:340px\\">"+tag+"</span>").join("");}renderWm();setInterval(renderWm,2000);' : '') + '})();<\/script>') : '') + spotlightRuntimeCode;
  const studentImgZoomScript = '<script>(function(){var st=document.createElement("style");st.textContent=".media,.option-media{cursor:zoom-in;transition:transform .18s ease}.media:hover,.option-media:hover{transform:scale(1.015)}#qcImgLightbox{position:fixed;inset:0;z-index:9999999;display:grid;place-items:center;padding:18px;background:rgba(3,7,18,.88);backdrop-filter:blur(8px);cursor:zoom-out}#qcImgLightbox img{max-width:95vw;max-height:92vh;border-radius:14px;box-shadow:0 24px 70px rgba(0,0,0,.75);object-fit:contain;cursor:default}#qcImgLightbox button{position:fixed;top:16px;right:20px;width:42px;height:42px;border:1px solid rgba(255,255,255,.25);border-radius:50%;background:rgba(15,23,42,.85);color:#fff;font-size:24px;cursor:pointer;display:grid;place-items:center}";document.head.append(st);document.addEventListener("click",function(e){var img=e.target.closest(".media,.option-media");if(!img||!img.src)return;e.preventDefault();e.stopPropagation();var old=document.getElementById("qcImgLightbox");if(old)old.remove();var ov=document.createElement("div");ov.id="qcImgLightbox";var big=document.createElement("img");big.src=img.src;var close=document.createElement("button");close.type="button";close.textContent="×";var rm=function(){ov.remove();};ov.onclick=function(ev){if(ev.target===ov||ev.target===close)rm();};document.addEventListener("keydown",function onK(ev){if(ev.key==="Escape"){rm();document.removeEventListener("keydown",onK);}});ov.append(big,close);document.body.append(ov);},true);})();<\/script>';
  const studentLangScript = studentImgZoomScript + antiScreenshotGuardScript + '<script>(function(){var d=' + safeJson(window.__getActiveStudentLangDict ? window.__getActiveStudentLangDict() : {}) + ';if(!d||!Object.keys(d).length)return;function apply(){var dobLbl=document.getElementById("studentDobWrap"),dobInp=document.getElementById("studentDobInput");if(dobLbl&&dobInp&&d["student.dobLabel"])dobLbl.replaceChildren(document.createTextNode(d["student.dobLabel"]),dobInp);var map={"#identityForm h2":"student.gateTitle","#identityForm > p:not(.resume-hint)":"student.gateIntro","#identityForm button[type=submit]":"student.startBtn","#prev":"student.prevBtn","#next":"student.nextBtn","#submit":"student.submitBtn","#submitAll":"student.submitBtn","#studentNavigator h2":"student.navTitle","#toggleNavBtn":"student.navHide","#navHelp":"student.navHelp",".result-kicker":"student.completedKicker","#studentLeaderboard h3":"student.leaderboardTitle","#reviewAnswersBtn":"student.reviewBtn","#retakeStudentBtn":"student.retakeBtn","#backToResultsBtn":"student.backToResultsBtn","#qcStudentExitTitle":"student.exitTitle","#qcStudentExitCard p:not(.qc-student-exit-kicker)":"student.exitConfirm","#qcStudentExitCancel":"actions.cancel","#antiCheatTitle":"student.antiCheatTitle","#antiCheatMessage":"student.antiCheatMsg","#soundToggle":"actions.soundOn"};Object.keys(map).forEach(function(sel){var el=document.querySelector(sel);if(el&&d[map[sel]])el.textContent=d[map[sel]];});var pMap={"#studentName":"student.namePlaceholder","#studentClass":"student.classPlaceholder","#examPasswordInput":"student.examPasswordPlaceholder"};Object.keys(pMap).forEach(function(sel){var el=document.querySelector(sel);if(el&&d[pMap[sel]])el.placeholder=d[pMap[sel]];});var vm=document.querySelectorAll("#viewMode option");if(vm[0]&&d["student.viewSingle"])vm[0].textContent=d["student.viewSingle"];if(vm[1]&&d["student.viewAll"])vm[1].textContent=d["student.viewAll"];document.querySelectorAll("#studentTheme option").forEach(function(opt){if(d["themes."+opt.value])opt.textContent=d["themes."+opt.value];});}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",apply);else apply();})();<\/script>';
  const rawHtml='<!DOCTYPE html><html lang="vi" data-theme="dark" style="color-scheme:dark;background:#03050a"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="dark"><title>'+safeTitle+'</title><style>'+css+'@media(max-width:640px){.qc-student-header-inner{flex-wrap:wrap;gap:6px}.qc-student-header-inner nav{display:flex;gap:4px;width:100%;overflow-x:auto;white-space:nowrap;scrollbar-width:none}.qc-student-header-inner nav a{flex:0 0 auto;padding:6px 10px}}body.dark .identity-card h2,body.dark #identityForm h2{color:#6ee7b7}</style></head><body class="dark" data-theme="dark"><!--QC_IOS_BANNER-->'+
  '<header class="qc-student-sitebar"><div class="qc-student-header-inner"><a class="qc-student-brand" href="https://hovsu2009.github.io/quiz-craft/index.html" aria-label="Quiz Craft - Trang chủ"><span class="qc-student-brand-mark">Q</span><span>Quiz Craft<small>HỌC TẬP · SÁNG TẠO · CHINH PHỤC</small></span></a><nav class="qc-student-site-nav" id="qcStudentSiteNav" aria-label="Điều hướng chính"><a href="https://hovsu2009.github.io/quiz-craft/index.html" aria-current="page">Trang chủ</a><a href="https://hovsu2009.github.io/quiz-craft/terms.html">Điều khoản</a><a href="https://hovsu2009.github.io/quiz-craft/guide.html">Hướng dẫn</a><a href="https://hovsu2009.github.io/quiz-craft/about.html">Giới thiệu</a><a href="https://hovsu2009.github.io/quiz-craft/support.html">Ủng hộ</a></nav></div></header>'+
  '<div class="identity-gate" id="identityGate"><div class="identity-card"><button type="button" class="student-auth-open" id="studentAuthOpenBtn" hidden>Đăng nhập bằng Email</button><section class="student-auth-section" id="studentAuthSection" hidden><h3 id="studentAuthTitle">Đăng nhập bằng Email</h3><form id="studentAuthForm"><div id="studentAuthNameWrap" hidden><label for="studentAuthName">Tên của bạn<input id="studentAuthName" type="text" maxlength="100" autocomplete="name" placeholder="Họ và tên"></label></div><label for="studentAuthEmail">Email<input id="studentAuthEmail" name="username" type="email" autocomplete="username" required placeholder="example@gmail.com"></label><label for="studentAuthPassword"><span id="studentAuthPasswordText">Mật khẩu</span><input id="studentAuthPassword" name="password" type="password" minlength="8" maxlength="128" autocomplete="current-password" required placeholder="Tối thiểu 8 ký tự"></label><div id="studentAuthOtpWrap" hidden><label for="studentAuthOtp">Mã OTP<input id="studentAuthOtp" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="Mã trong email"></label></div><button class="student-auth-submit" id="studentAuthSubmitBtn" type="submit">Đăng nhập</button></form><div class="student-google-auth-wrap" id="studentGoogleAuthWrap" hidden><div id="studentGoogleAuthMount"></div><p class="student-auth-error" id="studentGoogleAuthNote">Đăng nhập bằng Google</p></div><p class="student-auth-error" id="studentAuthError" hidden></p><div class="student-auth-actions"><button type="button" id="studentAuthSendOtpBtn" hidden>Gửi OTP</button><button type="button" id="studentAuthForgotBtn">Quên mật khẩu?</button><button type="button" id="studentAuthSwitchBtn">Chưa có tài khoản? Đăng ký</button></div></section><div class="student-account-bar" id="studentAccountBar" hidden><span id="studentAccountLabel">Đã đăng nhập</span><button type="button" id="studentLogoutBtn">Đăng xuất</button></div><form class="identity-card identity-form" id="identityForm"><h2>Bắt đầu bài tập</h2><p>Điền họ tên và lớp để bắt đầu làm bài.</p><p class="resume-hint" id="resumeHint" hidden></p><label id="studentNameLabel" for="studentName">Tên học sinh<input id="studentName" type="text" maxlength="100" autocomplete="name" placeholder="Họ tên" required></label><label for="studentClass">Lớp<input id="studentClass" type="text" maxlength="30" autocomplete="off" placeholder="Ví dụ: 12A4" required></label><label id="studentDobWrap" for="studentDobInput">Ngày tháng năm sinh<input id="studentDobInput" type="date" required autocomplete="bday" style="color-scheme:dark"></label><div class="student-exam-password" id="examPasswordWrap" hidden><label for="examPasswordInput">Mật khẩu bài thi</label><div class="password-control"><input id="examPasswordInput" type="password" maxlength="128" autocomplete="off" placeholder="Nhập mật khẩu do giáo viên cung cấp"><button aria-label="Hiện mật khẩu" class="password-eye-button" id="toggleStudentExamPasswordBtn" title="Hiện mật khẩu" type="button">👁</button></div><p class="student-auth-error" id="examPasswordError" hidden></p></div><div class="qc-ios-btn-wrap"><button class="submit-button" type="submit" style="width:100%">Bắt đầu làm bài</button><label id="qcIosStartCover" for="qcBypassIos" title="Xem hướng dẫn mở bài thi"></label></div><p id="qcDndTip" hidden style="margin:10px 0 0;padding:8px 11px;border-radius:10px;background:rgba(245,158,11,.14);border:1px solid rgba(245,158,11,.35);color:#fde68a;font-size:11.5px;line-height:1.45">🔕 <b>Mẹo chống vi phạm oan:</b> Đề có bật chống gian lận. Hãy bật chế độ <b>Không làm phiền</b> & tắt bong bóng chat trước khi bấm Bắt đầu!</p></form></div></div>'+
  '<div class="anti-cheat-overlay" id="antiCheatOverlay" hidden><section class="anti-cheat-card"><h2 id="antiCheatTitle">Tạm thời khóa làm bài</h2><p id="antiCheatMessage">Vui lòng chờ.</p><div id="antiCheatWait"><strong class="anti-cheat-countdown" id="antiCheatCountdown">10 giây</strong><p>Nếu bạn tiếp tục gian lận, hệ thống có thể sẽ kick bạn ra ngoài.</p></div></section></div><div class="privacy-shield" id="privacyShield" hidden>Nội dung bài thi đang được ẩn khi cửa sổ không hoạt động.</div>'+
  '<main><div class="head"><h1>'+safeTitle+'</h1>'+teacherMetaHtml+'<p id="studentHeaderNote"><span id="studentBadge" class="student-badge"></span> Hoàn thành bài làm rồi bấm Nộp bài.</p>'+
  '<div class="toolbar"><label>Chế độ xem<select id="viewMode"><option value="single">Từng câu</option><option value="all">Tất cả câu</option></select></label><label>Giao diện<select id="studentTheme"><optgroup label="Giao diện sáng"><option value="mint">Bạc hà</option><option value="sunset">Hoàng hôn</option><option value="ocean">Đại dương</option><option value="lavender">Tím dịu</option><option value="mono">Đen trắng</option></optgroup><optgroup label="Giao diện tối"><option value="dark" selected>Tối</option><option value="cyber">Công nghệ</option><option value="matrix">Ma trận</option><option value="nebula">Vũ trụ</option><option value="graphite">Than chì</option></optgroup><optgroup label="Nâng cao"><option value="auto">Tự động (Thời gian thực)</option><option value="custom">Tùy chọn</option></optgroup></select><input type="file" id="studentCustomBgInput" accept="image/*" hidden></label><span class="timer" id="timer" title="Thời gian làm bài">⏱️ Đã làm: 00:00</span><span class="streak-pill" id="streak">Chuỗi đúng: 0</span><button type="button" class="sound-button" id="soundToggle">Âm thanh: Bật</button><button type="button" class="submit-button" id="submit">Nộp bài</button></div></div>'+
  '<div class="layout" id="examLayout"><div class="sheet"><button type="button" class="back-results-button" id="backToResultsBtn" hidden>← Quay lại kết quả</button><div class="questions">'+itemHtml+'</div><div class="single-nav"><button type="button" id="prev">Trước</button><button type="button" id="next">Sau</button></div><button type="button" class="submit-button all-submit" id="submitAll">Nộp bài</button><div class="result" id="result" hidden></div></div>'+
  '<div class="navigator" id="studentNavigator"><div class="nav-head"><h2>Điều hướng</h2><button type="button" class="nav-toggle-btn" id="toggleNavBtn" aria-expanded="true">Ẩn</button></div><div class="nav-list">'+items.map(function(_,i){return '<button type="button" class="nav-button" data-jump="'+i+'">'+(i+1)+'</button>';}).join('')+'</div><span class="muted" id="status">Đã làm 0/'+items.length+' câu</span><span class="nav-help" id="navHelp">Xanh: đã làm · Vàng: đã đánh dấu · Trắng: chưa làm</span><div class="review-legend" id="reviewLegend" hidden><span class="review-legend-row"><i class="review-legend-swatch" style="background:#16a34a"></i> Xanh: câu đúng</span><span class="review-legend-row"><i class="review-legend-swatch" style="background:#dc2626"></i> Đỏ: câu sai</span><span class="review-legend-row"><i class="review-legend-swatch" style="background:#d97706"></i> Vàng: chưa làm / tự luận chờ chấm</span></div></div></div>'+
  '<section class="student-result-screen" id="studentResultScreen" hidden><p class="result-kicker">ĐÃ HOÀN THÀNH</p><div class="student-score-wrap" id="studentScoreWrap"><svg class="student-score-ring" viewBox="0 0 220 220" aria-hidden="true"><defs><linearGradient id="studentScoreGradient" x1="100%" y1="50%" x2="0%" y2="50%"><stop offset="0%" stop-color="#ef4444"/><stop offset="50%" stop-color="#facc15"/><stop offset="100%" stop-color="#22c55e"/></linearGradient><linearGradient id="studentRainbowGradient" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#ff0000"/><stop offset="17%" stop-color="#ff7f00"/><stop offset="33%" stop-color="#ffff00"/><stop offset="50%" stop-color="#00ff00"/><stop offset="67%" stop-color="#0088ff"/><stop offset="83%" stop-color="#4b0082"/><stop offset="100%" stop-color="#9400d3"/></linearGradient></defs><circle class="student-score-track" cx="110" cy="110" r="96"></circle><circle class="student-score-arc" id="studentScoreArc" cx="110" cy="110" r="96"></circle></svg><h2 class="student-score" id="studentScore">0.00</h2></div><p class="student-score-caption" id="studentScoreCaption">/ '+max+' điểm</p><p class="student-result-message" id="studentResultMessage"></p><div class="student-result-stats" id="studentResultStats"></div><div class="student-result-charts"><article class="student-chart-card"><h3>Tỉ lệ điểm theo mức độ</h3><div class="student-pie-layout"><div class="student-pie" id="studentPie"><div class="student-pie-center" id="studentPieCenter"></div></div><div class="student-pie-legend" id="studentPieLegend"></div></div></article><article class="student-chart-card"><h3>Kết quả theo mức độ</h3><div class="student-column-chart" id="studentColumnChart"></div></article></div><section class="student-leaderboard-card" id="studentLeaderboard" hidden><h3>🏆 Bảng xếp hạng lớp</h3><p class="student-leaderboard-status" id="studentLeaderboardStatus"><span class="qc-loading-status"><span class="qc-spinner" aria-hidden="true"></span><span>Đang tải bảng xếp hạng...</span></span></p><div class="student-leaderboard-list" id="studentLeaderboardList"></div></section><p class="student-result-footnote" id="studentResultFootnote"></p><div class="student-result-actions"><button type="button" id="reviewAnswersBtn" class="primary" hidden>Xem lại bài</button><button type="button" id="retakeStudentBtn" hidden>Làm lại bài</button></div></section></main>'+
  '<footer class="qc-footer"><div class="qc-footer-brand"><strong>QUIZ CRAFT</strong><span>Nền tảng tạo và làm bài tập trực tuyến</span></div><nav aria-label="Liên kết cuối trang"><a href="https://hovsu2009.github.io/quiz-craft/">Trang chủ</a><a href="https://hovsu2009.github.io/quiz-craft/terms.html">Điều khoản sử dụng</a><a href="https://hovsu2009.github.io/quiz-craft/guide.html">Hướng dẫn sử dụng</a><a href="https://hovsu2009.github.io/quiz-craft/about.html">Giới thiệu</a><a href="https://hovsu2009.github.io/quiz-craft/support.html">Ủng hộ nhà phát triển</a><a href="https://github.com/hovsu2009/">Github</a><a href="https://www.facebook.com/hovsu2009" target="_blank" rel="noopener noreferrer">Facebook</a><a href="https://x.com/hovsu2009" target="_blank" rel="noopener noreferrer">Twitter</a><a href="https://www.tiktok.com/@hovsu2009" target="_blank" rel="noopener noreferrer">TikTok</a></nav><small style="display:block;width:100%;line-height:1.65">© 2026 Quiz Craft · Bản quyền thuộc về Hồ Viết Sử (hovsu2009) · Xuất bản: 29/11/2026<br>Nghiêm cấm sao chép, đánh cắp mã nguồn dưới mọi hình thức; nếu phát hiện vi phạm vui lòng báo về <a href="mailto:hosu2k9@gmail.com">hosu2k9@gmail.com</a>. Chúc các bạn học sinh bình tĩnh, tự tin và đạt điểm thật cao! 🌟</small></footer>'+
  '<div class="qc-student-exit-overlay" id="qcStudentExitConfirm" hidden><section class="qc-student-exit-card" role="dialog" aria-modal="true" aria-labelledby="qcStudentExitTitle"><p class="qc-student-exit-kicker">Quiz Craft · Bài thi</p><h2 id="qcStudentExitTitle">Thoát?</h2><p>Việc này sẽ ảnh hưởng đến bài thi của bạn. Bạn có chắc chắn muốn rời khỏi bài thi không?</p><div class="qc-student-exit-actions"><button id="qcStudentExitCancel" type="button">Hủy bỏ</button><button class="primary" id="qcStudentExitContinue" type="button" disabled>Tiếp tục (5)</button></div></section></div>'+
  '<script>'+ "\nfunction qcShowDialog(type,message,defaultValue){\n  return new Promise(function(resolve){\n    var old=document.getElementById('qcNativeDialog');if(old)old.remove();\n    var overlay=document.createElement('div');overlay.id='qcNativeDialog';\n    overlay.style.cssText='position:fixed;inset:0;z-index:999999;display:grid;place-items:center;padding:18px;background:rgba(8,15,25,.62);backdrop-filter:blur(5px);font:14px/1.5 Inter,ui-sans-serif,system-ui,-apple-system,sans-serif';\n    var card=document.createElement('section');card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.style.cssText='width:min(100%,430px);padding:24px;border:1px solid var(--line,#2c3549);border-radius:20px;background:var(--surface,#151a27);color:var(--ink,#f2f5fa);box-shadow:0 24px 70px rgba(0,0,0,.35)';\n    var heading=document.createElement('h2');heading.textContent=type==='confirm'?'Xác nhận':type==='prompt'?'Nhập thông tin':'Thông báo';heading.style.cssText='margin:0 0 10px;font:600 24px Georgia,serif';\n    var body=document.createElement('p');body.textContent=String(message==null?'':message);body.style.cssText='margin:0 0 18px;white-space:pre-wrap;overflow-wrap:anywhere;color:inherit;line-height:1.6';\n    card.append(heading,body);\n    var field=null;if(type==='prompt'){field=document.createElement('input');field.type='text';field.value=defaultValue==null?'':String(defaultValue);field.style.cssText='display:block;width:100%;height:44px;margin:0 0 18px;padding:0 12px;border:1px solid var(--line,#475569);border-radius:11px;background:var(--paper,#0b0d14);color:inherit;font:inherit';card.append(field);}\n    var actions=document.createElement('div');actions.style.cssText='display:flex;justify-content:flex-end;gap:9px;flex-wrap:wrap';\n    function button(label,primary,value){var b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='min-height:42px;padding:0 18px;border:1px solid '+(primary?'transparent':'var(--line,#475569)')+';border-radius:11px;background:'+(primary?'var(--primary,#7dd3fc)':'transparent')+';color:'+(primary?'var(--surface,#07111c)':'inherit')+';font:700 13px inherit;cursor:pointer';b.addEventListener('click',function(){overlay.remove();resolve(value);});actions.append(b);return b;}\n    if(type==='confirm'){button('Hủy',false,false);button('Xác nhận',true,true);}\n    else if(type==='prompt'){button('Hủy',false,null);var ok=button('OK',true,field.value);ok.addEventListener('click',function(){});ok.onclick=function(){var value=field.value;overlay.remove();resolve(value);};}\n    else button('Đã hiểu',true,true);\n    card.append(actions);overlay.append(card);overlay.addEventListener('click',function(e){if(e.target===overlay){overlay.remove();resolve(type==='confirm'?false:null);}});\n    document.addEventListener('keydown',function onKey(e){if(!document.getElementById('qcNativeDialog')){document.removeEventListener('keydown',onKey);return;}if(e.key==='Escape'){overlay.remove();resolve(type==='confirm'?false:null);document.removeEventListener('keydown',onKey);}else if(e.key==='Enter'&&type!=='alert'){var primary=actions.lastElementChild;if(primary)primary.click();}});\n    document.body.append(overlay);if(field){field.focus();field.select();}else actions.lastElementChild.focus();\n  });\n}\nwindow.alert=function(message){qcShowDialog('alert',message);};\nwindow.confirm=function(message){return qcShowDialog('confirm',message);};\nwindow.prompt=function(message,value){return qcShowDialog('prompt',message,value);};\n" +'<\/script><script>window.QUIZ_CRAFT_CONFIG=Object.assign({},window.QUIZ_CRAFT_CONFIG||{},{googleClientId:'+JSON.stringify(GOOGLE_CLIENT_ID)+'});<\/script><script src="https://accounts.google.com/gsi/client" async defer><\/script><script src="https://cdn.jsdelivr.net/npm/@emailjs/browser@5/dist/email.min.js"><\/script><script>'+(document.getElementById('qcSupabaseBridge')?.textContent||'')+'\n'+js+'\n'+studentExtras+'\n'+studentNavigationGuard+'<\/script>'+studentLangScript+'<script>var b=document.getElementById("qcIosBanner"),c=document.getElementById("qcIosStartCover");if(b)b.remove();if(c)c.remove();<\/script></body></html>';

  const imgCountEst=normalizedItems.reduce((n,q)=>n+(q.media?.url?1:0)+(Array.isArray(q.mediaItems)?q.mediaItems.length:0),0);
  const targetW=imgCountEst>5?360:480;
  const targetQ=imgCountEst>5?0.45:0.58;
  const slimItems=await Promise.all(normalizedItems.map(async(q)=>{
    const copy={...q};
    const shrink=async(m)=>{if(m&&typeof m.url==='string'&&m.url.startsWith('data:image/')&&m.url.length>14000){return {...m,url:await downscaleDataImage(m.url,targetW,targetQ)};}return m;};
    if(copy.media)copy.media=await shrink(copy.media);
    if(Array.isArray(copy.mediaItems))copy.mediaItems=await Promise.all(copy.mediaItems.map(shrink));
    if(Array.isArray(copy.optionMedia))copy.optionMedia=await Promise.all(copy.optionMedia.map(shrink));
    if(Array.isArray(copy.statements))copy.statements=await Promise.all(copy.statements.map(async(st)=>st&&Array.isArray(st.media)?{...st,media:await Promise.all(st.media.map(shrink))}:st));
    return copy;
  }));
  const activeVc=(config&&config.variantConfig)||(typeof settings!=='undefined'&&settings&&settings.variantConfig)||null;
  const iosPayload={id:String(registered?.examId||assignmentId||''),tid:String(teacherSession.teacherId||''),pk:stableProjectKey,n:String(title||'Bài tập'),c:effectiveClassCode,tn:teacherDisplayName,pw:examPasswordHash,d:duration,m:max,r:answerReveal,fl:featureFlags,rts:retakeTargetScore,pqt:hasAnyPerQ?perQConfig:null,afk:afkWarnSec,p:points,tf:config.tfBreakdown||{1:0.1,2:0.25,3:0.5,4:1},vc:activeVc,er:hasActiveRoster?encryptedRoster:null,rc:pickedClasses.length>1?pickedClasses:[],rd:hasActiveRoster&&rosterHasDob,q:slimItems};
  const iosLinks=config.skipIosLinks?[]:await buildCloudIosLinks([{id:assignmentId,pk:stableProjectKey,title:String(title||'Bài tập'),count:normalizedItems.length,payload:iosPayload}]);
  const html=rawHtml.replace('<!--QC_IOS_BANNER-->',renderIosBannerHtml(iosLinks));
  if(config.returnHtml)return {html:html,iosLinks:iosLinks,payload:iosPayload,assignmentId:assignmentId,projectKey:stableProjectKey,assignmentOwnerId:String(teacherSession.teacherId||'')};
  if(config.publishOnline){
    const published=await qcApiPost({action:'publishExam',...teacherApiParams({}),examId:assignmentId,html:html});
    if(!published||!published.ok)throw new Error(published&&published.error||'Không thể lưu nội dung đề lên Google Sheets.');
    const shareUrl=new URL('exam.html',document.baseURI);shareUrl.searchParams.set('id',assignmentId);
    return shareUrl.toString();
  }
  const blob=new Blob([html],{type:'text/html;charset=utf-8'}),url=URL.createObjectURL(blob),
        link=document.createElement('a');
  link.href=url;const fileBase=String(title||'bai-tap').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').toLowerCase()||'bai-tap';link.download=fileBase+'.html';
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

