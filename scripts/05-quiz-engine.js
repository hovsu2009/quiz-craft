/* ============================================================
   Quiz Craft — Giao diện làm bài, tiến độ, tính điểm và kết quả
   Phần 05 / 12. Nạp theo đúng thứ tự trong README.md.
   ============================================================ */

/* ==================== Quiz taking view ==================== */
function view(name){
  const isQuiz=name==='quiz',isStats=name==='stats';
  if(isQuiz||isStats)flushEditorAutosave();
  el.editorView.hidden=isQuiz||isStats;
  el.quizView.hidden=!isQuiz;
  if(el.statsView)el.statsView.hidden=!isStats;
  document.querySelectorAll('.tab').forEach(tab=>tab.classList.toggle('is-active',tab.dataset.view===name));
  if(isQuiz){
    startQuiz();
  }else{
    if(!submitted)saveProgress();
    stopTimer();
    if(isStats&&currentTeacherSession()&&!teacherExamCatalog.length)loadTeacherStats();
  }
}
function timeText(s){return Math.floor(s/60).toString().padStart(2,'0')+':'+(s%60).toString().padStart(2,'0');}
function stopTimer(){if(timerId)clearInterval(timerId);timerId=null;}
function startTimer(resume=false){
  stopTimer();
  if(!resume||!remainingSeconds)remainingSeconds=Math.max(0,Math.round(Number(settings.duration)*60));
  if(!remainingSeconds){el.quizTimer.textContent='∞';el.quizTimer.classList.remove('warn');return;}
  el.quizTimer.textContent=timeText(remainingSeconds);
  timerId=setInterval(()=>{remainingSeconds--;el.quizTimer.textContent=timeText(Math.max(0,remainingSeconds));
    if(remainingSeconds<=60)el.quizTimer.classList.add('warn');
    if(remainingSeconds%5===0)scheduleProgressSave();
    if(remainingSeconds<=0){stopTimer();toast(t('quiz.timeUp'));finish(true);}},1000);
}

/* ---- Progress auto-save (chống mất khi thoát/load lại) ---- */
function progressKey(){return PROGKEY+'-'+activeProjectId;}
let progressTimer=0;
async function saveProgress(){
  if(submitted){try{await store.removeItem(progressKey());}catch(e){}return;}
  try{await store.setItem(progressKey(),JSON.stringify({answers,essayScores,tfConfirmed,current,remainingSeconds,currentStreak,bestStreak,elapsedMs:quizElapsedBeforeResume+(quizStartTime?Date.now()-quizStartTime:0),savedAt:Date.now()}));}catch(e){}
}
function scheduleProgressSave(){clearTimeout(progressTimer);progressTimer=setTimeout(saveProgress,400);}
async function loadProgress(){try{const raw=await store.getItem(progressKey());return raw?JSON.parse(raw):null;}catch(e){return null;}}
async function clearProgress(){try{await store.removeItem(progressKey());}catch(e){}}

async function startQuiz(){
  current=0;revealed=false;submitted=false;answers={};essayScores={};tfConfirmed={};currentStreak=0;bestStreak=0;quizElapsedBeforeResume=0;quizStartTime=Date.now();
  el.quizCard.hidden=!questions.length;el.quizEmpty.hidden=!!questions.length;el.resultCard.hidden=true;
  el.resultNote.hidden=true;el.quizBottomNav.hidden=!questions.length;el.restoreBar.hidden=true;
  el.quizStreak.hidden=settings.answerReveal!=='per-question';el.quizStreak.textContent=t('quiz.streak',{count:0});
  el.quizScore.textContent=t('quiz.score');
  el.showExplanationsToggle.checked=true;
  if(questions.length){
    const saved=await loadProgress();
    const hasAnswers=saved&&saved.answers&&Object.keys(saved.answers).length>0;
    if(hasAnswers){
      el.restoreBar.hidden=false;
      el.restoreProgressBtn.onclick=()=>{
        answers=saved.answers||{};essayScores=saved.essayScores||{};tfConfirmed=saved.tfConfirmed||{};
        current=Math.max(0,Math.min(questions.length-1,Number(saved.current)||0));
        remainingSeconds=Number(saved.remainingSeconds)||0;currentStreak=saved.currentStreak||0;bestStreak=saved.bestStreak||0;
        el.quizStreak.textContent=t('quiz.streak',{count:currentStreak});
        quizElapsedBeforeResume=Math.max(0,Number(saved.elapsedMs)||0);quizStartTime=Date.now();
        if(Number(settings.duration)>0){
          if(remainingSeconds>0)startTimer(true);
          else{el.restoreBar.hidden=true;finish(true);return;}
        }
        el.restoreBar.hidden=true;renderQuiz();toast(t('messages.progressRestored'));
      };
      el.discardProgressBtn.onclick=async()=>{await clearProgress();remainingSeconds=0;startTimer();el.restoreBar.hidden=true;renderQuiz();toast(t('messages.progressDiscarded'));};
    }else startTimer();
    renderQuiz();
  }else startTimer();
}

function normalizeShortAnswer(value){
  let text=String(value??'').normalize('NFKC').replace(/\u2212/g,'-').replace(/[⁄／]/g,'/').toLocaleLowerCase();
  const repeatedChoice=text.trim().match(/^([a-d])\s*[.)]\s*\1\s*[.)](?:\s*.*)?$/i);
  if(repeatedChoice)return repeatedChoice[1].toLocaleLowerCase();
  return text.replace(/[\s\u200B\uFEFF]+/g,'');
}
function shortAnswerRational(value){
  if(typeof BigInt!=='function'||value.length>120)return null;
  const zero=BigInt(0),one=BigInt(1),ten=BigInt(10);
  const reduce=(numerator,denominator)=>{
    if(denominator===zero)return null;
    if(denominator<zero){numerator=-numerator;denominator=-denominator;}
    let a=numerator<zero?-numerator:numerator,b=denominator;
    while(b!==zero){const remainder=a%b;a=b;b=remainder;}
    const divisor=a===zero?one:a;
    return {n:numerator/divisor,d:denominator/divisor};
  };
  const decimal=value=>{
    const match=value.match(/^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))$/);
    if(!match)return null;
    const whole=match[2]||'0',fraction=match[3]!==undefined?match[3]:(match[4]||'');
    let numerator=BigInt((whole+fraction).replace(/^0+(?=\d)/,'')||'0'),denominator=one;
    for(let i=0;i<fraction.length;i++)denominator*=ten;
    if(match[1]==='-')numerator=-numerator;
    return reduce(numerator,denominator);
  };
  const parts=value.split('/');
  if(parts.length===1)return decimal(value.replace(',', '.'));
  if(parts.length!==2)return null;
  const numerator=decimal(parts[0].replace(',', '.')),denominator=decimal(parts[1].replace(',', '.'));
  if(!numerator||!denominator||denominator.n===zero)return null;
  return reduce(numerator.n*denominator.d,numerator.d*denominator.n);
}
function shortAnswerNumber(value){
  const parse=part=>/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(part)?Number(part.replace(',','.')):null;
  const parts=value.split('/');
  if(parts.length===1){const number=parse(parts[0]);return Number.isFinite(number)?number:null;}
  if(parts.length!==2)return null;
  const numerator=parse(parts[0]),denominator=parse(parts[1]);
  if(numerator===null||denominator===null||denominator===0)return null;
  const number=numerator/denominator;
  return Number.isFinite(number)?number:null;
}
function shortAnswerMatches(a,b){
  const left=normalizeShortAnswer(a),right=normalizeShortAnswer(b);
  if(!left||!right)return false;
  if(typeof BigInt!=='function'){
    const leftValue=shortAnswerNumber(left),rightValue=shortAnswerNumber(right);
    if(leftValue!==null||rightValue!==null)return leftValue!==null&&rightValue!==null&&leftValue===rightValue;
  }
  const leftNumber=shortAnswerRational(left),rightNumber=shortAnswerRational(right);
  if(leftNumber&&rightNumber)return leftNumber.n===rightNumber.n&&leftNumber.d===rightNumber.d;
  if(leftNumber||rightNumber)return false;
  return left===right;
}
function tfMatchCount(q,response){
  if(!Array.isArray(response))return 0;
  let m=0;q.statements.forEach((s,j)=>{if(s.text&&response[j]===String(s.correct))m++;});return m;
}
function earnedFor(q,response,essayScore,index){
  if(q.missingAnswer)return 0;
  const pts=Number(settings.points[q.type])||0;
  if(q.type==='multiple')return Number(response)===q.answer?pts:0;
  if(q.type==='truefalse'){
    if(settings.answerReveal==='per-question'&&!tfConfirmed[index])return 0;
    const totalSt=q.statements.filter(s=>s.text).length;
    const ok=tfMatchCount(q,response);
    if(ok<=0||totalSt<=0)return 0;
    if(totalSt<4)return (ok/totalSt)*pts;
    const tfMap=settings.tfBreakdown||{1:0.1,2:0.25,3:0.5,4:1};
    const maxMap=Number(tfMap[4])||1;
    return maxMap>0?(Number(tfMap[ok]||0)/maxMap)*pts:0;
  }
  if(q.type==='short')return shortAnswerMatches(response,q.answer)?pts:0;
  return Math.max(0,Math.min(pts,Number(essayScore)||0));
}
function fullyCorrect(q,response,index){
  if(q.missingAnswer)return false;
  if(q.type==='multiple')return Number(response)===q.answer;
  if(q.type==='truefalse')return (settings.answerReveal!=='per-question'||!!tfConfirmed[index])&&Array.isArray(response)&&tfMatchCount(q,response)===q.statements.filter(s=>s.text).length;
  if(q.type==='short')return shortAnswerMatches(response,q.answer);
  return false;
}
function rawTotal(){return questions.reduce((s,q)=>s+(q.missingAnswer?0:Number(settings.points[q.type]||0)),0);}
function rawEarned(){return questions.reduce((s,q,i)=>s+earnedFor(q,answers[i],essayScores[i],i),0);}
function score(){const total=rawTotal();return total?Math.min(Number(settings.maxScore),rawEarned()/total*Number(settings.maxScore)):0;}
function capture(){const input=el.quizCard.querySelector('.text-response,.essay-response');if(input)answers[current]=input.value;}
function selectedExplanation(q,value){
  if(q.type==='multiple')return q.explanations?.[Number(value)]||q.explanation||'';
  return q.explanation||'';
}
function removeFeedback(){const old=el.quizCard.querySelector('.feedback');if(old)old.remove();}
function feedbackBox(good,html){
  removeFeedback();
  const box=document.createElement('div');box.className='feedback'+(good?'':' is-wrong');
  const mark=document.createElement('span');mark.className='feedback-mark';mark.textContent=good?'✓':'×';
  const content=document.createElement('div');content.innerHTML=html;
  box.append(mark,content);
  el.quizCard.insertBefore(box,el.quizCard.querySelector('.quiz-actions')||el.quizCard.querySelector('.quiz-navigation-hint')||null);
  el.quizScore.textContent=t('quiz.liveScore',{score:score().toFixed(2),max:settings.maxScore});
}
function pendingFeedback(html){feedbackBox(true,html);const box=el.quizCard.querySelector('.feedback');if(box){box.classList.add('is-pending');const mark=box.querySelector('.feedback-mark');if(mark)mark.textContent='…';}}
function updateStreak(good){if(settings.answerReveal!=='per-question'){currentStreak=0;bestStreak=0;el.quizStreak.hidden=true;return;}el.quizStreak.hidden=false;if(good){currentStreak++;bestStreak=Math.max(bestStreak,currentStreak);}else currentStreak=0;el.quizStreak.textContent=t('quiz.streak',{count:currentStreak});}

function syncQuizNavigator(){
  if(!el.quizJump)return;el.quizJump.replaceChildren();
  questions.forEach((q,i)=>{const o=document.createElement('option');o.value=String(i);
    const preview=cleanQuestionPrompt(q.prompt)||'Câu hỏi bằng hình ảnh';
    o.textContent=t('navigator.quizQuestion',{number:i+1})+(levelMark(q)?' ['+levelMark(q)+']':'')+': '+preview.slice(0,48)+(preview.length>48?'…':'');
    el.quizJump.append(o);});
  el.quizJump.value=String(current);
  el.quizPrevBtn.disabled=current===0;
  el.quizNextBtn.textContent=current===questions.length-1?t('actions.submit'):'Sau →';
  el.quizProgress.textContent=t('quiz.progress',{current:current+1,total:questions.length});
}

function renderQuiz(){
  const q=questions[current];if(!q){el.quizCard.hidden=true;return;}
  el.quizCard.hidden=false;syncQuizNavigator();el.quizCard.replaceChildren();
  const lab=document.createElement('div');lab.className='quiz-label';lab.textContent=t('quiz.questionLabel',{number:current+1});
  const typeTag=document.createElement('span');typeTag.className='quiz-type';typeTag.textContent=label(q.type);
  const h=document.createElement('h2');h.classList.add('rich-text');h.innerHTML=renderRichText(cleanQuestionPrompt(q.prompt)||'Quan sát hình ảnh và trả lời câu hỏi');
  el.quizCard.append(lab,typeTag,h);
  (q.mediaItems?.length?q.mediaItems:[q.media]).forEach(m=>appendMedia(el.quizCard,m,'quiz-media'));

  if(q.type==='multiple'){
    const choices=document.createElement('div');choices.className='quiz-options';
    q.options.forEach((value,i)=>{
      const btn=document.createElement('button');btn.type='button';btn.className='quiz-option';btn.dataset.answerIndex=String(i);
      const badge=document.createElement('span');badge.className='option-badge';badge.textContent=LETTERS[i];
      const wrap=document.createElement('span');
      const copy=document.createElement('span');copy.className='rich-text';copy.innerHTML=renderRichText(value);wrap.append(copy);
      appendMedia(wrap,q.optionMedia?.[i],'option-media');
      btn.append(badge,wrap);choices.append(btn);
    });
    el.quizCard.append(choices);
  }
  else if(q.type==='truefalse'){
    const hint=document.createElement('p');hint.className='quiz-navigation-hint';hint.textContent=t('quiz.tfHint');
    el.quizCard.append(hint);
    const wrap=document.createElement('div');wrap.className='tf-statements';wrap.dataset.tfGroup='1';
    const cur=Array.isArray(answers[current])?answers[current]:[];
    const confirmByQuestion=settings.answerReveal==='per-question',isConfirmed=!!tfConfirmed[current];
    q.statements.forEach((s,j)=>{
      if(!s.text)return;
      const row=document.createElement('div');row.className='tf-statement';row.dataset.stIndex=j;
      const stt=document.createElement('span');stt.className='tf-stt';stt.textContent=TF_LETTERS[j];
      const txt=document.createElement('div');txt.className='tf-st-text rich-text';txt.innerHTML=renderRichText(s.text);
      (s.media||[]).forEach(m=>appendMedia(txt,m,'option-media'));
      const note=document.createElement('small');note.hidden=true;txt.append(note);
      const tg=document.createElement('div');tg.className='tf-toggle';
      [['true',t('form.trueChoice')],['false',t('form.falseChoice')]].forEach(([val,lab0])=>{
        const b=document.createElement('button');b.type='button';b.className='tf-st-btn';b.dataset.tfIndex=j;b.dataset.tfValue=val;b.textContent=lab0;
        if(cur[j]===val)b.classList.add(val==='true'?'picked-true':'picked-false');
        if(isConfirmed||(!confirmByQuestion&&cur[j]!==undefined))b.disabled=true;
        if(isConfirmed&&cur[j]!==undefined&&cur[j]===val){
          if(q.missingAnswer||s.correct==null){note.hidden=false;note.className='pending';note.textContent='Chưa có đáp án chính thức cho ý này.';}
          else{const right=val===String(s.correct);row.classList.add(right?'correct-st':'wrong-st');note.hidden=false;note.className=right?'right':'wrong';note.textContent=right?'Bạn chọn đúng.':'Đáp án đúng: '+(s.correct?'Đúng':'Sai');}
        }
        tg.append(b);
      });
      row.append(stt,txt,tg);wrap.append(row);
    });
    el.quizCard.append(wrap);
    if(confirmByQuestion){const confirm=document.createElement('button');confirm.type='button';confirm.className='button button-primary tf-confirm-btn';confirm.textContent=isConfirmed?'Đã xác nhận':'Xác nhận câu trả lời';confirm.disabled=isConfirmed;el.quizCard.append(confirm);}
    if(cur.some(x=>x!==undefined)&&(!confirmByQuestion||isConfirmed))showTfSummary(q,cur);
  }
  else{
    const labelNode=document.createElement('label');labelNode.className='response-label';
    labelNode.textContent=t(q.type==='short'?'quiz.shortResponseLabel':'quiz.essayResponseLabel');
    const input=document.createElement(q.type==='short'?'input':'textarea');
    input.className=q.type==='short'?'text-response':'essay-response';
    if(q.type==='short'){input.type='text';input.inputMode='decimal';}
    input.value=answers[current]||'';
    input.placeholder=t(q.type==='short'?'quiz.shortPlaceholder':'quiz.essayPlaceholder');
    input.addEventListener('input',()=>{if(q.type==='short')input.value=input.value.replace(/[^0-9,.-]/g,'').replace(/(?!^)-/g,'').replace(/([.,])(?=.*[.,])/g,'');answers[current]=input.value;scheduleProgressSave();});
    labelNode.append(input);el.quizCard.append(labelNode);
  }

  const hint=document.createElement('p');hint.className='quiz-navigation-hint';
  hint.textContent=current===questions.length-1?'Kiểm tra câu trả lời rồi bấm Nộp bài ở thanh điều hướng phía dưới.':'Dùng Trước / Sau ở thanh điều hướng phía dưới để chuyển câu (không bắt buộc làm theo thứ tự).';
  el.quizCard.append(hint);
  el.quizScore.textContent=t('quiz.liveScore',{score:score().toFixed(2),max:settings.maxScore});
}

function showTfSummary(q,cur){
  if(q.missingAnswer){let pending='<strong>Đã ghi nhận câu trả lời.</strong><p>Đề chưa có đáp án chính thức cho câu này nên câu trả lời chưa được chấm điểm.</p>';if(el.showExplanationsToggle.checked&&q.explanation)pending+='<p>'+t('feedback.explanation')+': '+renderRichText(q.explanation)+'</p>';pendingFeedback(pending);return;}
  const ok=tfMatchCount(q,cur);const good=ok===q.statements.filter(s=>s.text).length;
  let html='<strong>'+(good?t('feedback.correct'):t('feedback.tfPartial',{ok}))+'</strong>';
  if(!good){const right=q.statements.map((s,j)=>TF_LETTERS[j]+'. '+(s.correct?'Đúng':'Sai')).join(' · ');
    html+='<p>'+t('feedback.correctAnswer')+': '+right+'</p>';}
  if(el.showExplanationsToggle.checked&&q.explanation)html+='<p>'+t('feedback.explanation')+': '+renderRichText(q.explanation)+'</p>'+(q.explanationMedia||[]).map(m=>'<img class="option-media" src="'+escapeHtml(m.url)+'" alt="">').join('');
  feedbackBox(good,html);
}

function answerPresent(q,index){
  if(!q)return false;const v=answers[index];
  if(q.type==='multiple')return v!==undefined&&v!=='';
  if(q.type==='truefalse'){
    if(settings.answerReveal==='per-question')return !!tfConfirmed[index];
    const required=q.statements.map((s,j)=>s.text?j:-1).filter(j=>j>=0);
    return Array.isArray(v)&&required.length>0&&required.every(j=>v[j]!==undefined);
  }
  return Boolean(String(v||'').trim());
}
function incompleteQuestions(){return questions.map((q,i)=>answerPresent(q,i)?null:i+1).filter(Boolean);}
async function submitQuiz(){capture();const missing=incompleteQuestions();
  if(missing.length&&!await confirm('Bạn chưa làm xong '+missing.length+' câu ('+missing.join(', ')+'). Nộp bài tập luôn?'))return;
  finish(false);}
function stopQuestionMedia(container=el.quizCard){if(!container)return;container.querySelectorAll('audio,video').forEach(media=>{try{media.pause();}catch(e){}try{media.currentTime=0;}catch(e){}});}
function moveQuiz(delta){capture();const next=Math.max(0,Math.min(questions.length-1,current+delta));
  if(next===current)return;stopQuestionMedia();current=next;revealed=false;renderQuiz();scheduleProgressSave();}

function quizClick(event){
  const tfConfirm=event.target.closest('.tf-confirm-btn');
  if(tfConfirm){
    const q=questions[current],cur=Array.isArray(answers[current])?answers[current]:[];
    if(!cur.some(v=>v!==undefined)){toast('Hãy chọn ít nhất một phát biểu trước khi xác nhận.');return;}
    tfConfirmed[current]=true;const good=fullyCorrect(q,cur,current);
    renderQuiz();showTfSummary(q,cur);updateStreak(good);tone(good);scheduleProgressSave();return;
  }
  const tfBtn=event.target.closest('.tf-st-btn');
  if(tfBtn){
    if(settings.answerReveal==='per-question'&&tfConfirmed[current])return;
    const q=questions[current],j=Number(tfBtn.dataset.tfIndex),val=tfBtn.dataset.tfValue,row=tfBtn.closest('.tf-statement');
    answers[current]=Array.isArray(answers[current])?answers[current]:[undefined,undefined,undefined,undefined];answers[current][j]=val;
    if(settings.answerReveal==='per-question'){
      row.querySelectorAll('.tf-st-btn').forEach(b=>b.classList.remove('picked-true','picked-false'));
      tfBtn.classList.add(val==='true'?'picked-true':'picked-false');tone();scheduleProgressSave();return;
    }
    row.querySelectorAll('.tf-st-btn').forEach(b=>b.disabled=true);tfBtn.classList.add(val==='true'?'picked-true':'picked-false');
    const statement=q.statements[j],note=row.querySelector('small');
    if(q.missingAnswer||statement.correct==null){note.hidden=false;note.className='pending';note.textContent='Đã lưu lựa chọn; câu này chưa có đáp án chính thức để chấm.';showTfSummary(q,answers[current]);scheduleProgressSave();return;}
    const right=val===String(statement.correct);row.classList.add(right?'correct-st':'wrong-st');note.hidden=false;note.className=right?'right':'wrong';note.textContent=right?'Bạn chọn đúng.':'Đáp án đúng: '+(statement.correct?'Đúng':'Sai');tone(right);
    const cur=answers[current],total=q.statements.filter(x=>x.text).length,picked=cur.filter(x=>x!==undefined).length;
    if(picked>=total)updateStreak(fullyCorrect(q,cur,current));showTfSummary(q,cur);scheduleProgressSave();return;
  }
  const button=event.target.closest('.quiz-option');
  if(button){
    if(revealed)return;
    const q=questions[current],value=Number(button.dataset.answerIndex);
    answers[current]=value;revealed=true;
    if(q.missingAnswer){el.quizCard.querySelectorAll('.quiz-option').forEach(b=>{b.disabled=true;if(b===button)b.classList.add('selected-ungraded');});pendingFeedback('<strong>Đã ghi nhận lựa chọn.</strong><p>Đề chưa có đáp án chính thức cho câu này nên câu trả lời chưa được chấm điểm.</p>');scheduleProgressSave();return;}
    const good=fullyCorrect(q,value);updateStreak(good);tone(good);
    el.quizCard.querySelectorAll('.quiz-option').forEach(b=>{b.disabled=true;
      if(Number(b.dataset.answerIndex)===q.answer)b.classList.add('correct');
      if(b===button&&!good)b.classList.add('incorrect');});
    let html='<strong>'+(good?t('feedback.correct'):t('feedback.incorrect'))+'</strong>';
    if(!good)html+='<p>'+t('feedback.correctAnswer')+': '+LETTERS[q.answer]+'. '+renderRichText(choiceText(q,q.answer))+'</p>';
    if(el.showExplanationsToggle.checked){const exp=selectedExplanation(q,value);if(exp)html+='<p>'+t('feedback.explanation')+': '+renderRichText(exp)+'</p>';html+=(q.explanationMedia||[]).map(m=>'<img class="option-media" src="'+escapeHtml(m.url)+'" alt="">').join('');}
    feedbackBox(good,html);scheduleProgressSave();return;
  }
}

function finish(timeUp){
  stopQuestionMedia();stopTimer();submitted=true;if(!questions.length)return;
  timeTakenSec=Math.max(1,Math.round((quizElapsedBeforeResume+Date.now()-quizStartTime)/1000));
  clearProgress();
  el.quizCard.hidden=true;el.quizBottomNav.hidden=true;el.restoreBar.hidden=true;el.resultCard.hidden=false;
  renderResults();
  if(timeUp){el.resultNote.textContent=t('result.timeUp');el.resultNote.hidden=false;}
}
function scoreTextColor(fraction){return fraction<=.30?'#ef4444':fraction<=.75?'#eab308':'#22c55e';}
function createScoreSound(finalFraction){
  if(!soundOn||finalFraction<=0)return{update:()=>{},finish:()=>{},cancel:()=>{}};
  try{
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return{update:()=>{},finish:()=>{},cancel:()=>{}};
    const ctx=new C();if(ctx.state==='suspended')ctx.resume().catch(()=>{});
    let nextTick=ctx.currentTime,closed=false;
    const clamp=v=>Math.max(0,Math.min(1,Number(v)||0));
    const pulse=(fraction,at)=>{
      const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';
      osc.frequency.setValueAtTime(230+Math.pow(clamp(fraction),.85)*650,at);
      gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.026,at+.009);
      gain.gain.exponentialRampToValueAtTime(.0001,at+.075);osc.connect(gain);gain.connect(ctx.destination);
      osc.start(at);osc.stop(at+.085);
    };
    return{
      update(fraction,progress=0){if(closed)return;const now=ctx.currentTime;if(now>=nextTick){pulse(fraction,now);nextTick=now+.11+Math.pow(clamp(progress),1.15)*.39;}},
      finish(){if(closed)return;closed=true;const now=ctx.currentTime,base=360+clamp(finalFraction)*620;
        [1,1.25,1.5].forEach((m,i)=>{const at=now+i*.075,o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';o.frequency.setValueAtTime(base*m,at);g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(.032,at+.012);g.gain.exponentialRampToValueAtTime(.0001,at+.13);o.connect(g);g.connect(ctx.destination);o.start(at);o.stop(at+.145);});
        window.setTimeout(()=>{try{ctx.close();}catch(e){}},850);},
      cancel(){if(closed)return;closed=true;try{ctx.close();}catch(e){}}
    };
  }catch(e){return{update:()=>{},finish:()=>{},cancel:()=>{}};}
}
function animateScoreNumber(node,target,maxScore,duration=5000,celebrate=true){
  if(!node)return;target=Math.max(0,Number(target)||0);maxScore=Math.max(.01,Number(maxScore)||10);
  const arc=el.resultScoreArc,circumference=2*Math.PI*94,finalFraction=Math.max(0,Math.min(1,target/maxScore)),audio=celebrate?createScoreSound(finalFraction):{update:()=>{},finish:()=>{},cancel:()=>{}};
  if(arc){arc.style.strokeDasharray=String(circumference);arc.style.strokeDashoffset=String(circumference);arc.style.stroke='url(#teacherScoreGradient)';}
  const updateVisual=(value,progress=0,withSound=true)=>{const fraction=Math.max(0,Math.min(1,value/maxScore));node.textContent=value.toFixed(2);node.style.color=scoreTextColor(fraction);
    if(arc){if(target<=0){arc.style.stroke='#ef4444';arc.style.strokeDashoffset='0';}else{arc.style.stroke='url(#teacherScoreGradient)';arc.style.strokeDashoffset=String(circumference*(1-fraction));}}
    if(withSound)audio.update(fraction,progress);};
  const complete=()=>{updateVisual(target,1,false);if(celebrate&&target>0){launchScoreFireworks(el.resultScoreRing);audio.finish();}else audio.cancel();resultAnimationFrame=0;};
  if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){complete();return;}
  if(resultAnimationFrame)cancelAnimationFrame(resultAnimationFrame);let started=0;
  function frame(now){if(!started)started=now;const progress=Math.min(1,(now-started)/duration),eased=1-Math.pow(1-progress,3.6),value=target*eased;updateVisual(value,progress);
    if(progress<1)resultAnimationFrame=requestAnimationFrame(frame);else complete();}
  resultAnimationFrame=requestAnimationFrame(frame);
}
function animatePieSweep(node){if(!node||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;try{node.animate([{transform:'rotate(-360deg)'},{transform:'rotate(0deg)'}],{duration:1450,easing:'cubic-bezier(.16,1,.3,1)'});}catch(e){}}
function launchScoreFireworks(container){if(!container)return;container.style.position='relative';container.querySelector('.score-fireworks')?.remove();const layer=document.createElement('div');layer.className='score-fireworks';layer.setAttribute('aria-hidden','true');const colors=['#ef4444','#f97316','#facc15','#84cc16','#22c55e','#38bdf8','#a78bfa','#fb7185'];const low=document.body?.dataset?.graphics==='low';const count=low?22:64;for(let i=0;i<count;i++){const angle=Math.PI*2*i/count+(i%4)*.035,distance=(low?48:66)+(i%8)*(low?8:13),particle=document.createElement('span');particle.style.setProperty('--spark-x',Math.cos(angle)*distance+'px');particle.style.setProperty('--spark-y',(Math.sin(angle)*distance+35)+'px');particle.style.setProperty('--spark-r',(240+(i%5)*130)+'deg');particle.style.setProperty('--spark-color',colors[i%colors.length]);particle.style.setProperty('--spark-w',(5+(i%3)*2)+'px');particle.style.setProperty('--spark-h',(9+(i%4)*2)+'px');particle.style.setProperty('--spark-delay',(i%8)*.025+'s');layer.append(particle);}container.append(layer);window.setTimeout(()=>layer.remove(),2300);}
function renderResults(){
  const finalScore=score();
  const correct=questions.filter((q,i)=>q.type!=='essay'&&fullyCorrect(q,answers[i],i)).length;
  el.resultTitle.textContent='Kết quả của bạn';el.resultScoreCaption.textContent='/ '+settings.maxScore+' điểm';
  const firstResultRender=!resultAnimationStarted;animateScoreNumber(el.resultScoreValue,finalScore,settings.maxScore,firstResultRender?5000:900,firstResultRender);resultAnimationStarted=true;
  el.resultCopy.textContent=t(finalScore>=Number(settings.maxScore)*.7?'result.good':'result.keepTrying',
    {percent:Math.round(finalScore/Number(settings.maxScore)*100),correct,total:questions.length});
  el.resultStats.replaceChildren();
  const mm=Math.floor(timeTakenSec/60),ss=timeTakenSec%60;
  const timeStr=String(mm).padStart(2,'0')+':'+String(ss).padStart(2,'0');
  const resultStats=[['result.correctStat',String(correct)],['result.rawStat',rawEarned().toFixed(2)+' / '+rawTotal().toFixed(2)],['Thời gian làm',timeStr]];
  if(settings.answerReveal==='per-question')resultStats.push(['result.streakStat',String(bestStreak)]);
  resultStats.forEach(([key,value])=>{
    const st=document.createElement('div');st.className='result-stat';
    const strong=document.createElement('strong');strong.textContent=value;
    const small=document.createElement('span');small.textContent=key.startsWith('result.')?t(key):key;
    st.append(strong,small);el.resultStats.append(st);
  });
  const essayList=questions.map((q,i)=>({q,i})).filter(x=>x.q.type==='essay');
  el.essayReview.hidden=!essayList.length;el.essayReviewList.replaceChildren();
  essayList.forEach(({q,i})=>{
    const item=document.createElement('div');item.className='essay-review-item';
    const p=document.createElement('strong');p.innerHTML=renderRichText(q.prompt||'Câu hỏi bằng hình ảnh');
    const resp=document.createElement('p');resp.innerHTML=renderRichText(answers[i]||t('result.noAnswer'));
    const input=document.createElement('input');input.type='number';input.min='0';input.max=String(settings.points.essay);input.step='.05';
    input.value=String(essayScores[i]||0);
    input.addEventListener('input',()=>{essayScores[i]=Math.max(0,Math.min(settings.points.essay,Number(input.value)||0));renderResults();});
    const point=document.createElement('label');point.textContent=t('result.essayPoint',{max:settings.points.essay});point.append(input);
    item.append(p,resp,point);el.essayReviewList.append(item);
  });

  /* ---- Biểu đồ theo mức độ ---- */
  const levelStats={};
  questions.forEach((q,i)=>{
    const lv=String(q.level||'').trim();if(!lv)return;
    const pts=Number(settings.points[q.type])||0, earned=earnedFor(q,answers[i],essayScores[i],i);
    const ok=q.type!=='essay'&&fullyCorrect(q,answers[i],i);
    if(!levelStats[lv])levelStats[lv]={earned:0,max:0,correct:0,total:0};
    levelStats[lv].earned+=earned;levelStats[lv].max+=pts;levelStats[lv].total++;if(ok)levelStats[lv].correct++;
  });
  const entries=Object.entries(levelStats);
  el.resultCharts.hidden=!entries.length;
  if(entries.length){
    const palette=['#ef4444','#f59e0b','#facc15','#84cc16','#22c55e'];
    const totalEarned=entries.reduce((s,e)=>s+e[1].earned,0);
    if(totalEarned>0){
      let cursor=0;
      const stops=entries.map(([k,v],i)=>{const start=cursor/totalEarned*100;cursor+=v.earned;return palette[i%palette.length]+' '+start+'% '+(cursor/totalEarned*100)+'%';});
      el.resultPie.style.background='conic-gradient('+stops.join(',')+')';
    }else el.resultPie.style.background='var(--line)';
    el.resultPie.setAttribute('aria-label','Điểm theo mức độ: '+entries.map(([k,v])=>levelName(k)+' '+v.earned.toFixed(1)).join(', '));animatePieSweep(el.resultPie);
    el.resultLegend.replaceChildren();
    entries.forEach(([k,v],i)=>{
      const lg=document.createElement('div');lg.className='legend-item';
      const sw=document.createElement('span');sw.className='legend-swatch';sw.style.background=palette[i%palette.length];
      const tx=document.createElement('span');
      tx.textContent=levelName(k)+' · '+Math.round(v.earned/Math.max(totalEarned,.01)*100)+'% điểm đạt ('+v.earned.toFixed(1)+'/'+v.max.toFixed(1)+'đ)';
      lg.append(sw,tx);el.resultLegend.append(lg);
    });
    el.resultBars.replaceChildren();
    const maxTotal=Math.max(...entries.map(e=>e[1].total),1);
    entries.forEach(([k,v],i)=>{
      const row=document.createElement('div');row.className='bar-row';
      const lb=document.createElement('span');lb.textContent=levelName(k);
      const track=document.createElement('div');track.className='bar-track';
      const fill=document.createElement('span');fill.className='bar-fill';fill.style.width='0%';
      fill.style.background=palette[i%palette.length];
      track.append(fill);requestAnimationFrame(()=>{fill.style.width=(v.total?Math.round(v.correct/v.total*100):0)+'%';});
      const num=document.createElement('strong');num.textContent=v.correct+'/'+v.total+' · '+(v.total?Math.round(v.correct/v.total*100):0)+'%';
      row.append(lb,track,num);el.resultBars.append(row);
    });
  }

  /* ---- Xem lại câu chưa đúng ---- */
  const wrong=questions.map((q,i)=>({q,i})).filter(x=>x.q.type!=='essay'&&!x.q.missingAnswer&&answerPresent(x.q,x.i)&&!fullyCorrect(x.q,answers[x.i],x.i));
  el.wrongReview.hidden=!wrong.length;el.wrongReviewList.replaceChildren();
  wrong.forEach(({q,i})=>{
    const item=document.createElement('div');item.className='wrong-item';
    const head=document.createElement('strong');head.innerHTML='Câu '+(i+1)+'. '+renderRichText(cleanQuestionPrompt(q.prompt)||'Câu hỏi bằng hình ảnh');
    item.append(head);
    const a=answers[i];
    if(q.type==='multiple'){
      const row=document.createElement('div');row.className='w-row';
      row.innerHTML='Bạn chọn: <span class="no">'+LETTERS[Number(a)]+'. '+renderRichText(choiceText(q,Number(a)))+'</span> · Đáp án đúng: <span class="ok">'+LETTERS[q.answer]+'. '+renderRichText(choiceText(q,q.answer))+'</span>';
      item.append(row);
    }else if(q.type==='truefalse'){
      const arr=Array.isArray(a)?a:[];
      q.statements.forEach((s,j)=>{
        if(!s.text)return;
        const row=document.createElement('div');row.className='w-row';
        const pick=arr[j]===undefined?'(chưa trả lời)':(arr[j]==='true'?'Đúng':'Sai');
        const right=s.correct?'Đúng':'Sai';
        const cls=arr[j]===String(s.correct)?'ok':'no';
        row.innerHTML=TF_LETTERS[j]+'. '+renderRichText(s.text.slice(0,70))+' — Bạn: <span class="'+cls+'">'+pick+'</span> · Đúng: <b>'+right+'</b>';
        item.append(row);
      });
    }else{
      const row=document.createElement('div');row.className='w-row';
      row.innerHTML='Bạn: <span class="no">'+renderRichText(String(a||''))+'</span> · Đáp án: <span class="ok">'+renderRichText(q.answer)+'</span>';
      item.append(row);
    }
    if(q.explanation){const ex=document.createElement('div');ex.className='w-row';ex.innerHTML='Giải thích: '+renderRichText(q.explanation);item.append(ex);}
    el.wrongReviewList.append(item);
  });
}

let qcSharedAudioCtx=null;
function qcPlayUiSound(kind='click'){
  if(!soundOn)return;
  try{
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
    if(!qcSharedAudioCtx||qcSharedAudioCtx.state==='closed')qcSharedAudioCtx=new C();
    if(qcSharedAudioCtx.state==='suspended'){
      if(kind==='hover'||kind.startsWith('sky-'))return;
      qcSharedAudioCtx.resume().catch(()=>{});
    }
    const ctx=qcSharedAudioCtx,now=ctx.currentTime;
    const playNote=(freq,dur,type='sine',vol=0.05,delay=0,slideTo=null)=>{
      const o=ctx.createOscillator(),g=ctx.createGain();
      o.type=type;
      o.frequency.setValueAtTime(freq,now+delay);
      if(slideTo)o.frequency.exponentialRampToValueAtTime(slideTo,now+delay+dur);
      g.gain.setValueAtTime(0.0001,now+delay);
      g.gain.exponentialRampToValueAtTime(vol,now+delay+0.016);
      g.gain.exponentialRampToValueAtTime(0.0001,now+delay+dur);
      o.connect(g);g.connect(ctx.destination);
      o.start(now+delay);o.stop(now+delay+dur+0.025);
    };
    const pick=(arr)=>arr[Math.floor(Math.random()*arr.length)];
    if(kind==='open'){
      pick([
        ()=>{playNote(261.63,0.22,'sine',0.05,0);playNote(329.63,0.24,'sine',0.046,0.045);playNote(392.00,0.28,'triangle',0.036,0.09);},
        ()=>{playNote(220.00,0.20,'sine',0.046,0);playNote(293.66,0.22,'sine',0.046,0.04);playNote(440.00,0.28,'sine',0.04,0.085);},
        ()=>{playNote(196.00,0.20,'triangle',0.042,0);playNote(246.94,0.22,'sine',0.046,0.045);playNote(369.99,0.28,'sine',0.038,0.09);}
      ])();
    }else if(kind==='close'){
      pick([
        ()=>{playNote(329.63,0.18,'sine',0.044,0);playNote(246.94,0.20,'sine',0.042,0.045);playNote(196.00,0.24,'triangle',0.032,0.09);},
        ()=>{playNote(293.66,0.18,'sine',0.042,0);playNote(220.00,0.22,'sine',0.038,0.05);playNote(164.81,0.25,'sine',0.034,0.10);},
        ()=>{playNote(261.63,0.16,'triangle',0.038,0);playNote(196.00,0.22,'sine',0.04,0.05);}
      ])();
    }else if(kind==='hover'){
      const isMusicPlaying=document.body.classList.contains('qc-music-vibing');
      if(isMusicPlaying){
        const deepNotes=[174.61,196.00,220.00,246.94,261.63];
        const f=pick(deepNotes);
        playNote(f,0.20,'sine',0.036,0);
        playNote(f*0.5,0.22,'sine',0.022,0.01);
      }else{
        const warmNotes=[392.00,440.00,493.88,523.25,587.33];
        const f=pick(warmNotes);
        playNote(f,0.14,'sine',0.048,0);
        playNote(f*1.5,0.11,'triangle',0.018,0.015);
      }
    }else if(kind==='sky-sun'){
      pick([
        ()=>{playNote(261.63,0.24,'sine',0.044,0);playNote(329.63,0.24,'sine',0.044,0.06);playNote(392.00,0.26,'sine',0.042,0.12);playNote(523.25,0.36,'triangle',0.034,0.18);},
        ()=>{playNote(293.66,0.22,'sine',0.044,0);playNote(369.99,0.24,'sine',0.042,0.06);playNote(440.00,0.30,'triangle',0.038,0.12);},
        ()=>{playNote(329.63,0.20,'sine',0.042,0);playNote(392.00,0.22,'sine',0.042,0.055);playNote(493.88,0.26,'sine',0.04,0.11);playNote(587.33,0.34,'triangle',0.032,0.165);}
      ])();
    }else if(kind==='sky-moon'){
      pick([
        ()=>{playNote(220.00,0.34,'sine',0.042,0);playNote(277.18,0.36,'sine',0.038,0.08);playNote(329.63,0.42,'triangle',0.03,0.16);},
        ()=>{playNote(196.00,0.36,'sine',0.042,0);playNote(246.94,0.38,'sine',0.038,0.09);playNote(369.99,0.44,'sine',0.032,0.18);},
        ()=>{playNote(164.81,0.38,'sine',0.042,0);playNote(246.94,0.38,'triangle',0.032,0.08);playNote(329.63,0.45,'sine',0.034,0.16);}
      ])();
    }else if(kind==='sky-balloon'){
      pick([
        ()=>{playNote(293.66,0.22,'sine',0.042,0,329.63);playNote(369.99,0.25,'sine',0.038,0.08,440.00);},
        ()=>{playNote(261.63,0.24,'sine',0.042,0,329.63);playNote(392.00,0.28,'triangle',0.034,0.09,493.88);},
        ()=>{playNote(329.63,0.22,'sine',0.04,0,392.00);playNote(440.00,0.26,'sine',0.036,0.08,523.25);}
      ])();
    }else if(kind==='sky-space'){
      pick([
        ()=>{playNote(330,0.12,'sine',0.038,0,493.88);playNote(440.00,0.15,'triangle',0.032,0.09,369.99);},
        ()=>{playNote(392.0,0.11,'sine',0.036,0,587.33);playNote(493.88,0.14,'sine',0.032,0.08,659.25);},
        ()=>{playNote(293.66,0.13,'triangle',0.036,0,440.00);playNote(587.33,0.16,'sine',0.03,0.09,493.88);}
      ])();
    }else if(kind==='sky-clock'){
      pick([
        ()=>{playNote(392.00,0.15,'sine',0.036,0);playNote(523.25,0.23,'sine',0.032,0.07);},
        ()=>{playNote(440.00,0.14,'sine',0.036,0);playNote(587.33,0.23,'triangle',0.03,0.075);},
        ()=>{playNote(329.63,0.15,'sine',0.036,0);playNote(493.88,0.21,'sine',0.032,0.07);}
      ])();
    }else if(kind==='success'){
      pick([
        ()=>{playNote(293.66,0.15,'sine',0.065,0);playNote(440,0.25,'triangle',0.07,0.08);},
        ()=>{playNote(261.63,0.14,'sine',0.06,0);playNote(329.63,0.15,'sine',0.06,0.06);playNote(523.25,0.25,'triangle',0.065,0.12);}
      ])();
    }else if(kind==='toggle'){
      const f=pick([260,280,300]);
      playNote(f,0.08,'triangle',0.05,0,f*1.28);
    }else{
      const warmClick=[392.00,440.00,493.88,523.25];
      const f=pick(warmClick);
      playNote(f,0.16,'sine',0.042,0);
      playNote(f*1.5,0.12,'sine',0.015,0.015);
    }
  }catch(e){}
}
function tone(good){
  if(good===true)qcPlayUiSound('success');
  else if(good===false)qcPlayUiSound('close');
  else qcPlayUiSound('click');
}
(function bindGlobalUiSounds(){
  if(window.__qcUiSoundsBound)return;window.__qcUiSoundsBound=true;
  let lastClickSoundAt=0,lastHoverSoundAt=0,lastHoveredEl=null,melodyStep=0,melodyDir=1,melodyLastAt=0,melodyLastX=0,melodyPhraseCount=0;
  const interactiveSel='.topbar button,.button,.icon-button,.bank-collapse-btn,.tab,.quiz-option,.modal-close,.qc-floating-sky-clock,.qc-ambient-astronaut,.qc-ambient-balloon,.qc-celestial-orbit,.qc-ambient-saturn,.qc-ambient-satellite';
  const hoverAllowedSel='.topbar button,.button-primary,#exportBtn,#authBtn,.qc-floating-sky-clock,.qc-ambient-astronaut,.qc-ambient-balloon,.qc-celestial-orbit,.qc-ambient-saturn,.qc-ambient-satellite';
  // Bộ giải mã nốt: G4 = Sol quãng 4; G#4/Bb4 hỗ trợ thăng/giáng.
  // Cú pháp: G4+C3-G3-E4:1.5@0.8 (nốt + hợp âm tay trái : trường độ theo phách @ lực nhấn).
  // R:0.5 là dấu lặng nửa phách. Tên nốt hiển thị bỏ quãng tám, nhưng âm thanh vẫn phát đúng cao độ.
  const NOTE_SEMITONES={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
  const singleNoteMidi=(name)=>{
    const m=String(name||'').match(/^([A-G])([#b]?)([0-8])$/i);
    if(!m)return null;
    let semitone=NOTE_SEMITONES[m[1].toUpperCase()];
    if(m[2]==='#')semitone+=1;
    if(m[2]==='b')semitone-=1;
    return (Number(m[3])+1)*12+semitone;
  };
  const midiToFreq=(midi)=>440*Math.pow(2,(midi-69)/12);
  const singleNoteFreq=(name)=>{
    const midi=singleNoteMidi(name);
    return midi===null?null:midiToFreq(midi);
  };
  const noteToFreq=(token)=>{
    const raw=String(token||'').trim();
    const rest=raw.match(/^(?:R|REST)(?::([\d.]+))?$/i);
    if(rest)return {rest:true,duration:Math.max(0.05,Number(rest[1]||1)),velocity:0,frequency:0,chord:[],label:'Nghỉ'};
    const m=raw.match(/^([A-Ga-g][#b]?[0-8])(?:\+([A-Ga-g][#b]?[0-8](?:-[A-Ga-g][#b]?[0-8])*))?(?::([\d.]+))?(?:@([\d.]+))?$/);
    if(!m)return null;
    const frequency=singleNoteFreq(m[1]);
    if(!Number.isFinite(frequency))return null;
    const chord=m[2]?m[2].split('-').map(singleNoteFreq):[];
    if(chord.some(f=>!Number.isFinite(f)))return null;
    return {
      rest:false,
      frequency,
      duration:Math.max(0.05,Math.min(8,Number(m[3]||1))),
      velocity:Math.max(0.08,Math.min(1,Number(m[4]||0.82))),
      chord,
      label:m[1].replace(/[0-8]$/,''),
      octave:Number(m[1].slice(-1)),
      source:m[1]
    };
  };
  const pianoNoteName=(frequency)=>{
    const midi=Math.round(69+12*Math.log2(frequency/440));
    const names=['ĐÔ','ĐÔ♯','RÊ','RÊ♯','MI','FA','FA♯','SOL','SOL♯','LA','LA♯','SI'];
    return {name:names[((midi%12)+12)%12],octave:Math.floor(midi/12)-1,midi};
  };
  const STAY_ALIVE_SCORE = `
    E5+A2-E3-A3:1@0.85 D5:0.5 C5:0.5 B4+F2-C3-A3:1.5@0.82 A4:0.5
    A4+C3-G3-E4:1@0.85 B4:0.5 C5:0.5 D5+G2-D3-B3:1.5@0.85 E5:0.5
    E5+A2-E3-C4:1@0.88 D5:0.5 C5:0.5 B4+F2-C3-A3:1.5@0.82 C5:0.5 D5:0.5
    E5+C3-G3-E4:1.5@0.88 D5:0.5 B4+G2-D3-B3:2@0.80
    C5+A2-E3-A3:1@0.85 B4:0.5 A4:0.5 G4+F2-C3-F3:1.5@0.80 A4:0.5
    A4+C3-G3-E4:1@0.85 B4:0.5 C5:0.5 D5+G2-D3-B3:1.5@0.84 B4:0.5
    C5+A2-E3-C4:1@0.86 D5:0.5 E5:0.5 F5+F2-C3-A3:1@0.88 E5:0.5 D5:0.5
    E5+G2-D3-B3:2@0.85 A4+A2-E3-A3:2@0.82
  `;
  const buildBuiltInSong=(id,name,bpm,scoreText)=>({
    id,name,beat:60000/bpm,bpm,builtIn:true,fav:false,
    seq:scoreText.trim().split(/\s+/).map(noteToFreq).filter(Boolean)
  });
  let PIANO_SONGS=[
    {
      id:'builtin-wish-of-the-stars',
      name:'Wish of the Stars — Re:Zero',
      kind:'audio',
      audioUrl:'./Wish_of_the_Stars.mp3',
      seq:[],
      builtIn:true,
      fav:false
    }
  ];

  // Đọc MIDI Type 0/1: giữ tempo map, cao độ, trường độ, velocity và các nốt đồng thời.
  // Dữ liệu được đọc ngay trong trình duyệt, không tải file nhạc lên máy chủ.
  const parsePianoMidiFile=async(file)=>{
    const buffer=await file.arrayBuffer();
    const bytes=new Uint8Array(buffer);
    const view=new DataView(buffer);
    let pos=0;
    const readAscii=(at,len)=>String.fromCharCode(...bytes.subarray(at,at+len));
    const readU16=()=>{if(pos+2>bytes.length)throw new Error('File MIDI bị thiếu dữ liệu.');const n=view.getUint16(pos);pos+=2;return n;};
    const readU32=()=>{if(pos+4>bytes.length)throw new Error('File MIDI bị thiếu dữ liệu.');const n=view.getUint32(pos);pos+=4;return n;};
    const readVLQ=(limit)=>{
      let value=0,count=0,b;
      do{if(pos>=limit||pos>=bytes.length||count++>=4)throw new Error('Dữ liệu nhịp MIDI không hợp lệ.');b=bytes[pos++];value=(value<<7)|(b&0x7f);}while(b&0x80);
      return value;
    };
    if(bytes.length<14||readAscii(0,4)!=='MThd')throw new Error('Đây không phải file MIDI hợp lệ (.mid/.midi).');
    pos=4;
    const headerLength=readU32();
    if(headerLength<6||pos+headerLength>bytes.length)throw new Error('Phần đầu MIDI không hợp lệ.');
    const format=readU16(),trackCount=readU16(),division=readU16();
    pos=8+headerLength;
    if(format>1)throw new Error('MIDI dạng đồng bộ SMPTE hoặc format 2 chưa được hỗ trợ.');
    if(division&0x8000)throw new Error('MIDI dùng SMPTE time division chưa được hỗ trợ.');
    if(!division)throw new Error('MIDI không có PPQ hợp lệ.');

    const notes=[],tempos=[{tick:0,tempo:500000}];
    let globalLastTick=0;
    for(let track=0;track<trackCount;track++){
      if(pos+8>bytes.length)break;
      const chunkId=readAscii(pos,4);pos+=4;
      const chunkLength=readU32();
      const trackEnd=Math.min(bytes.length,pos+chunkLength);
      if(chunkId!=='MTrk'){pos=trackEnd;continue;}
      let tick=0,runningStatus=0;
      const active=new Map();
      while(pos<trackEnd){
        tick+=readVLQ(trackEnd);
        globalLastTick=Math.max(globalLastTick,tick);
        if(pos>=trackEnd)break;
        let status=bytes[pos];
        if(status&0x80){pos++;if(status<0xf0)runningStatus=status;}
        else{status=runningStatus;if(!status)throw new Error('MIDI thiếu running status.');}
        if(status===0xff){
          if(pos>=trackEnd)break;
          const metaType=bytes[pos++],len=readVLQ(trackEnd),end=pos+len;
          if(end>trackEnd)throw new Error('Meta event MIDI bị cắt.');
          if(metaType===0x51&&len===3){const tempo=(bytes[pos]<<16)|(bytes[pos+1]<<8)|bytes[pos+2];if(tempo>0)tempos.push({tick,tempo});}
          pos=end;
          if(metaType===0x2f)break;
          continue;
        }
        if(status===0xf0||status===0xf7){const len=readVLQ(trackEnd);pos=Math.min(trackEnd,pos+len);continue;}
        const command=status&0xf0,channel=status&0x0f;
        if(command===0xc0||command===0xd0){if(pos>=trackEnd)break;pos++;continue;}
        if(pos+2>trackEnd)break;
        const a=bytes[pos++],b=bytes[pos++];
        if(channel===9)continue; // Bỏ kênh trống MIDI, giữ phần nhạc có cao độ.
        if(command===0x90&&b>0){
          const key=channel+':'+a;
          if(!active.has(key))active.set(key,[]);
          active.get(key).push({track,channel,pitch:a,start:tick,velocity:b,end:null});
        }else if(command===0x80||(command===0x90&&b===0)){
          const key=channel+':'+a,stack=active.get(key);
          if(stack&&stack.length){const note=stack.shift();note.end=Math.max(note.start+1,tick);notes.push(note);if(!stack.length)active.delete(key);}
        }
      }
      for(const stack of active.values())for(const note of stack){note.end=Math.max(note.start+1,tick);notes.push(note);}
      pos=trackEnd;
    }
    if(!notes.length)throw new Error('Không tìm thấy nốt piano trong file MIDI.');
    tempos.sort((a,b)=>a.tick-b.tick);
    const compactTempos=[];
    for(const item of tempos){if(compactTempos.length&&compactTempos[compactTempos.length-1].tick===item.tick)compactTempos[compactTempos.length-1]=item;else compactTempos.push(item);}
    const tickToMs=(target)=>{
      let elapsed=0,prevTick=0,tempo=500000;
      for(const change of compactTempos){if(change.tick>target)break;if(change.tick>prevTick)elapsed+=(change.tick-prevTick)*tempo/(division*1000);prevTick=change.tick;tempo=change.tempo;}
      return elapsed+Math.max(0,target-prevTick)*tempo/(division*1000);
    };
    const groups=new Map();
    for(const note of notes){if(!groups.has(note.start))groups.set(note.start,[]);groups.get(note.start).push(note);}
    const starts=[...groups.keys()].sort((a,b)=>a-b);
    const songEndTick=notes.reduce((max,n)=>Math.max(max,n.end),0);
    const bpm=Math.round(60000000/(compactTempos[0]?.tempo||500000));
    const seq=starts.map((start,index)=>{
      const nextStart=index+1<starts.length?starts[index+1]:songEndTick;
      const voices=groups.get(start).map(n=>({
        frequency:midiToFreq(n.pitch),
        durationMs:Math.max(45,tickToMs(n.end)-tickToMs(start)),
        velocity:Math.max(0.08,Math.min(1,n.velocity/127)),
        pitch:n.pitch
      })).sort((a,b)=>b.pitch-a.pitch);
      const stepMs=Math.max(1,tickToMs(nextStart)-tickToMs(start));
      return {voices,stepMs,frequency:voices[0].frequency,duration:Math.max(0.05,voices[0].durationMs/Math.max(1,60000/bpm)),chord:voices.slice(1).map(v=>v.frequency),velocity:voices[0].velocity};
    });
    const name=file.name.replace(/\.(mid|midi)$/i,'').replace(/^\s*\d+\.\s*/,'').replace(/[_-]+/g,' ').trim()||'Bản MIDI của tôi';
    return {name,beat:60000/bpm,bpm,seq,imported:true,sourceFile:file.name};
  };

  const unlockAudio=()=>{
    try{
      const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
      if(!qcSharedAudioCtx||qcSharedAudioCtx.state==='closed')qcSharedAudioCtx=new C();
      if(qcSharedAudioCtx.state==='suspended')qcSharedAudioCtx.resume().catch(()=>{});
    }catch(e){}
  };
  ['pointerdown','click','keydown','touchstart'].forEach(ev=>document.addEventListener(ev,()=>{
    unlockAudio();
    if(qcSharedAudioCtx&&qcSharedAudioCtx.state==='running'){
      const b=qcSharedAudioCtx.createBuffer(1,1,22050),s=qcSharedAudioCtx.createBufferSource();
      s.buffer=b;s.connect(qcSharedAudioCtx.destination);s.start(0);
    }
  },{once:true,passive:true}));

  const QC_MUSIC_AUDIO_PREF_KEY='qc-music-audio-pref-v1';
  let savedAudioPref={};
  try{savedAudioPref=JSON.parse(localStorage.getItem(QC_MUSIC_AUDIO_PREF_KEY)||'{}')||{};}catch(e){}
  const saveMusicAudioPref=()=>{
    try{localStorage.setItem(QC_MUSIC_AUDIO_PREF_KEY,JSON.stringify({volume:bgVolume,rate:playbackRate}));}catch(e){}
  };

  let activeSongIdx=0,songNoteIdx=0,isAutoPlayingPiano=false,isPianoLoopEnabled=false,playbackRate=Number(savedAudioPref.rate)||1.0,bgVolume=Number.isFinite(Number(savedAudioPref.volume))?Math.max(0,Math.min(1,Number(savedAudioPref.volume))):0.85,autoPianoTimer=0,lastLitKeyEl=null,litReleaseTimer=0,popoverHideTimer=0;
  let bgAudioEl=null,bgRafId=0,noteSpawnTimer=0,perchNoteTimer=0,toolbarWaveTimer=0,toolbarWaveStepTimers=[];

  const GLOW_PALETTES=[
    {bg:'linear-gradient(135deg,#0284c7,#0369a1)',solid:'#0369a1',border:'#7dd3fc',shadow:'rgba(56,189,248,.65)'},
    {bg:'linear-gradient(135deg,#059669,#047857)',solid:'#047857',border:'#6ee7b7',shadow:'rgba(52,211,153,.65)'},
    {bg:'linear-gradient(135deg,#7c3aed,#5b21b6)',solid:'#5b21b6',border:'#c4b5fd',shadow:'rgba(167,139,250,.65)'},
    {bg:'linear-gradient(135deg,#db2777,#9d174d)',solid:'#9d174d',border:'#f9a8d4',shadow:'rgba(244,114,182,.65)'},
    {bg:'linear-gradient(135deg,#d97706,#b45309)',solid:'#b45309',border:'#fde047',shadow:'rgba(251,191,36,.65)'},
    {bg:'linear-gradient(135deg,#0891b2,#0e7490)',solid:'#0e7490',border:'#67e8f9',shadow:'rgba(34,211,238,.65)'}
  ];

  const getToolbarLightItems=()=>{
    const isCollapsed=document.querySelector('.topbar')?.classList.contains('is-nav-hidden');
    const hiddenIds=new Set(['graphicsSelect','langSelect','themeSelect','settingsSoundBtn']);
    return [
      document.getElementById('saveStatus'),
      document.getElementById('graphicsSelect'),
      document.getElementById('projectSelect'),
      document.getElementById('langSelect'),
      document.getElementById('themeSelect'),
      document.getElementById('settingsSoundBtn'),
      document.getElementById('deleteProjectBtn'),
      document.getElementById('newProjectBtn'),
      document.getElementById('exportBtn'),
      document.getElementById('qcPianoPlayBtn'),
      document.getElementById('authBtn'),
      document.getElementById('qcTopbarCollapseBtn')
    ].filter(el=>el&&el.offsetParent!==null&&!(isCollapsed&&hiddenIds.has(el.id)));
  };

  const clearToolbarWave=()=>{
    clearTimeout(toolbarWaveTimer);toolbarWaveTimer=0;
    while(toolbarWaveStepTimers.length)clearTimeout(toolbarWaveStepTimers.pop());
    document.querySelectorAll('.qc-toolbar-glow').forEach(el=>{
      el.classList.remove('qc-toolbar-glow');
      ['--qc-glow-bg','--qc-glow-solid','--qc-glow-border','--qc-glow-shadow','--qc-glow-pct','--qc-glow-alpha'].forEach(p=>el.style.removeProperty(p));
    });
  };

  // Hiệu ứng sáng dẫn đầu (100%) rồi nhạt dần ở các bước đuôi (58% -> 26% -> tắt)
  const lightUpItem=(el,pal,holdMs=860,withTrail=true)=>{
    if(!el||!isAutoPlayingPiano)return;
    const setStrength=(ratio)=>{
      el.style.setProperty('--qc-glow-pct',Math.round(ratio*100)+'%');
      el.style.setProperty('--qc-glow-alpha',ratio.toFixed(2));
    };
    el.style.setProperty('--qc-glow-bg',pal.bg);
    el.style.setProperty('--qc-glow-solid',pal.solid);
    el.style.setProperty('--qc-glow-border',pal.border);
    el.style.setProperty('--qc-glow-shadow',pal.shadow);
    setStrength(1);
    el.classList.add('qc-toolbar-glow');

    if(withTrail){
      toolbarWaveStepTimers.push(setTimeout(()=>{if(el.classList.contains('qc-toolbar-glow'))setStrength(0.58);},Math.round(holdMs*0.42)));
      toolbarWaveStepTimers.push(setTimeout(()=>{if(el.classList.contains('qc-toolbar-glow'))setStrength(0.26);},Math.round(holdMs*0.74)));
    }
    toolbarWaveStepTimers.push(setTimeout(()=>{
      el.classList.remove('qc-toolbar-glow');
      el.style.removeProperty('--qc-glow-pct');
      el.style.removeProperty('--qc-glow-alpha');
    },holdMs));
  };

  let lastLightMode=-1;
  const runToolbarLightShow=()=>{
    if(!isAutoPlayingPiano)return;
    const items=getToolbarLightItems();
    if(!items.length)return;
    let mode=Math.floor(Math.random()*11);
    if(mode===lastLightMode)mode=(mode+1)%11;
    lastLightMode=mode;

    const basePal=GLOW_PALETTES[Math.floor(Math.random()*GLOW_PALETTES.length)];
    const mid=Math.floor(items.length/2);

    if(mode===0){
      items.forEach((el,i)=>{
        toolbarWaveStepTimers.push(setTimeout(()=>lightUpItem(el,basePal,1150,true),i*260));
      });
    }else if(mode===1){
      [...items].reverse().forEach((el,i)=>{
        toolbarWaveStepTimers.push(setTimeout(()=>lightUpItem(el,basePal,1150,true),i*260));
      });
    }else if(mode===2){
      items.forEach((el,i)=>{
        const dist=Math.abs(i-mid);
        const pal=GLOW_PALETTES[dist%GLOW_PALETTES.length];
        toolbarWaveStepTimers.push(setTimeout(()=>lightUpItem(el,pal,1200,true),dist*300));
      });
    }else if(mode===3){
      const maxDist=Math.max(mid,items.length-1-mid);
      items.forEach((el,i)=>{
        const step=maxDist-Math.abs(i-mid);
        const pal=GLOW_PALETTES[step%GLOW_PALETTES.length];
        toolbarWaveStepTimers.push(setTimeout(()=>lightUpItem(el,pal,1200,true),step*300));
      });
    }else if(mode===4){
      items.forEach((el,i)=>{
        const pal=GLOW_PALETTES[i%GLOW_PALETTES.length];
        toolbarWaveStepTimers.push(setTimeout(()=>lightUpItem(el,pal,1250,true),i*260));
      });
    }else if(mode===5){
      const palA=GLOW_PALETTES[0],palB=GLOW_PALETTES[3];
      items.forEach((el,i)=>{
        toolbarWaveStepTimers.push(setTimeout(()=>lightUpItem(el,palA,1100,true),i*260));
        toolbarWaveStepTimers.push(setTimeout(()=>lightUpItem(items[items.length-1-i],palB,1100,true),i*260+110));
      });
    }else if(mode===6){
      const solo=items[Math.floor(Math.random()*items.length)];
      lightUpItem(solo,basePal,1950,true);
    }else if(mode===8){
      // 8: Từ giữa tỏa ra 2 đầu -> dội ngược từ 2 đầu chạy về giữa
      const maxDist=Math.max(mid,items.length-1-mid);
      const outTime=maxDist*260+320;
      items.forEach((el,i)=>{
        const dist=Math.abs(i-mid);
        const pal1=GLOW_PALETTES[dist%GLOW_PALETTES.length];
        const pal2=GLOW_PALETTES[(dist+2)%GLOW_PALETTES.length];
        toolbarWaveStepTimers.push(setTimeout(()=>lightUpItem(el,pal1,950,true),dist*260));
        toolbarWaveStepTimers.push(setTimeout(()=>lightUpItem(el,pal2,1050,true),outTime+(maxDist-dist)*260));
      });
    }else if(mode===9){
      // 9: Từ 2 đầu hội tụ vào giữa -> bùng tỏa ngược ra 2 đầu
      const maxDist=Math.max(mid,items.length-1-mid);
      const inTime=maxDist*260+320;
      items.forEach((el,i)=>{
        const dist=Math.abs(i-mid);
        const stepIn=maxDist-dist;
        const pal1=GLOW_PALETTES[stepIn%GLOW_PALETTES.length];
        const pal2=GLOW_PALETTES[(dist+3)%GLOW_PALETTES.length];
        toolbarWaveStepTimers.push(setTimeout(()=>lightUpItem(el,pal1,950,true),stepIn*260));
        toolbarWaveStepTimers.push(setTimeout(()=>lightUpItem(el,pal2,1050,true),inTime+dist*260));
      });
    }else if(mode===10){
      // 10: Ping-Pong lướt từ trái sang phải rồi bật ngược về trái
      const backTime=items.length*220+260;
      items.forEach((el,i)=>{
        const pal2=GLOW_PALETTES[(i+2)%GLOW_PALETTES.length];
        toolbarWaveStepTimers.push(setTimeout(()=>lightUpItem(el,basePal,900,true),i*220));
        toolbarWaveStepTimers.push(setTimeout(()=>lightUpItem(el,pal2,980,true),backTime+(items.length-1-i)*220));
      });
    }else{
      const shuffled=[...items].sort(()=>Math.random()-0.5).slice(0,Math.max(5,Math.ceil(items.length*0.75)));
      shuffled.forEach((el,i)=>{
        const pal=GLOW_PALETTES[Math.floor(Math.random()*GLOW_PALETTES.length)];
        toolbarWaveStepTimers.push(setTimeout(()=>lightUpItem(el,pal,1200,true),i*310));
      });
    }
  };

  const stopNoteSpawners=()=>{
    clearInterval(noteSpawnTimer);noteSpawnTimer=0;
    clearInterval(perchNoteTimer);perchNoteTimer=0;
    clearToolbarWave();
  };

  const spawnOneFloatingNote=()=>{
    let host=document.getElementById('qcBgMusicNotes');
    if(!host){
      host=document.createElement('div');
      host.id='qcBgMusicNotes';
      host.className='qc-bg-music-notes';
      host.setAttribute('aria-hidden','true');
      document.body.prepend(host);
    }
    const glyphs=['♪','♫','♬','♩','𝄞','♭','♯'];
    const colors=['#ffffff','#e0f2fe','#7dd3fc','#6ee7b7','#fde047','#f472b6','#c4b5fd'];
    const dur=(7.5+Math.random()*4.5).toFixed(1);
    const n=document.createElement('span');
    n.className='qc-floating-note';
    n.textContent=glyphs[Math.floor(Math.random()*glyphs.length)];
    n.style.cssText=`--x:${(1+Math.random()*98).toFixed(1)}%;--sz:${(16+Math.random()*16).toFixed(0)}px;--col:${colors[Math.floor(Math.random()*colors.length)]};--drift:${((Math.random()*120)-60).toFixed(0)}px;--dur:${dur}s;--del:0s`;
    host.append(n);
    setTimeout(()=>n.remove(),Number(dur)*1000+250);
  };

  const spawnPerchedSkyNote=()=>{
    const targets=[...document.querySelectorAll('.qc-ambient-astronaut,.qc-ambient-balloon,.qc-celestial-orbit.is-risen,.qc-ambient-saturn,.qc-floating-sky-clock')].filter(el=>el.offsetParent!==null||getComputedStyle(el).position==='fixed');
    if(!targets.length)return;
    const target=targets[Math.floor(Math.random()*targets.length)];
    if(target.querySelector('.qc-perched-note'))return;
    const badge=document.createElement('span');
    badge.className='qc-perched-note';
    badge.textContent=['🎵','🎶','♪','♫','♬'][Math.floor(Math.random()*5)];
    badge.setAttribute('aria-hidden','true');
    target.append(badge);
    setTimeout(()=>badge.remove(),4300);
  };

  const startNoteSpawners=()=>{
    stopNoteSpawners();
    for(let i=0;i<10;i++)setTimeout(()=>{if(isAutoPlayingPiano)spawnOneFloatingNote();},i*200);
    noteSpawnTimer=setInterval(()=>{if(isAutoPlayingPiano)spawnOneFloatingNote();},340);
    setTimeout(()=>{if(isAutoPlayingPiano)spawnPerchedSkyNote();},1800);
    perchNoteTimer=setInterval(()=>{if(isAutoPlayingPiano)spawnPerchedSkyNote();},5200);
    const scheduleNextToolbarWave=()=>{
      if(!isAutoPlayingPiano)return;
      const delay=10000+Math.floor(Math.random()*10001);
      toolbarWaveTimer=setTimeout(()=>{
        if(!isAutoPlayingPiano)return;
        runToolbarLightShow();
        scheduleNextToolbarWave();
      },delay);
    };
    toolbarWaveTimer=setTimeout(()=>{
      if(!isAutoPlayingPiano)return;
      runToolbarLightShow();
      scheduleNextToolbarWave();
    },900);
  };

  // Lưu vĩnh viễn danh sách nhạc (MP3/WAV/OGG/MIDI) vào IndexedDB để F5 không bị mất
  const QC_MUSIC_LIB_KEY='qc-saved-music-library-v1';
  const fileToDataUrl=(file)=>new Promise((res,rej)=>{
    const r=new FileReader();
    r.onload=()=>res(String(r.result||''));
    r.onerror=()=>rej(new Error('Không đọc được tệp âm thanh.'));
    r.readAsDataURL(file);
  });
  const saveMusicLibrary=async()=>{
    try{
      const data={
        activeId:PIANO_SONGS[activeSongIdx]?.id||'builtin-stay-alive',
        builtInFav:!!PIANO_SONGS.find(s=>s.builtIn)?.fav,
        customSongs:PIANO_SONGS.filter(s=>!s.builtIn).map(s=>({
          id:s.id,name:s.name,kind:s.kind||'midi',audioUrl:s.audioUrl||'',
          beat:s.beat||500,bpm:s.bpm||120,seq:s.seq||[],fav:!!s.fav
        }))
      };
      await store.setItem(QC_MUSIC_LIB_KEY,JSON.stringify(data));
    }catch(e){}
  };
  const restoreMusicLibrary=async()=>{
    try{
      const raw=await store.getItem(QC_MUSIC_LIB_KEY);
      if(!raw)return;
      const data=JSON.parse(raw);
      if(PIANO_SONGS[0])PIANO_SONGS[0].fav=!!data.builtInFav;
      if(Array.isArray(data.customSongs)){
        data.customSongs.forEach(s=>{
          if(s&&s.id&&!PIANO_SONGS.some(x=>x.id===s.id))PIANO_SONGS.push({...s,imported:true});
        });
      }
      const foundIdx=PIANO_SONGS.findIndex(s=>s.id===data.activeId);
      if(foundIdx>=0)activeSongIdx=foundIdx;
    }catch(e){}
  };
  restoreMusicLibrary();

  const stopBgAudio=(resetTime=false)=>{
    cancelAnimationFrame(bgRafId);bgRafId=0;
    stopNoteSpawners();
    document.body.classList.remove('qc-music-vibing');
    if(bgAudioEl){
      try{bgAudioEl.pause();}catch(e){}
      if(resetTime)try{bgAudioEl.currentTime=0;}catch(e){}
    }
  };

  const startBgAudioVisualizer=()=>{
    if(!bgAudioEl)return;
    document.querySelectorAll('.qc-ambient-astronaut,.qc-ambient-balloon,.qc-celestial-orbit,.qc-ambient-saturn,.qc-floating-sky-clock').forEach(node=>{
      if(!node.querySelector('.qc-headphone-badge')){
        const hp=document.createElement('span');
        hp.className='qc-headphone-badge';
        hp.textContent='🎧';
        hp.setAttribute('aria-hidden','true');
        node.append(hp);
      }
    });
    startNoteSpawners();
    document.body.classList.add('qc-music-vibing');

    const tick=()=>{
      if(!isAutoPlayingPiano||!bgAudioEl||bgAudioEl.paused){
        stopNoteSpawners();
        document.body.classList.remove('qc-music-vibing');
        return;
      }
      const dur=Number.isFinite(bgAudioEl.duration)&&bgAudioEl.duration>0?bgAudioEl.duration:0;
      const cur=bgAudioEl.currentTime||0;
      const seekInp=document.getElementById('qcPpSeek');
      const timeCur=document.getElementById('qcPpTimeCur');
      const timeEnd=document.getElementById('qcPpTimeEnd');
      const pctStr=dur?Math.min(100,Math.max(0,(cur/dur)*100)).toFixed(1)+'%':'0%';
      const playBtnEl=document.getElementById('qcPianoPlayBtn');
      if(playBtnEl){playBtnEl.style.setProperty('--music-progress',pctStr);playBtnEl.dataset.hasProgress=cur>0?'1':'0';}
      if(seekInp&&dur){seekInp.max=String(Math.floor(dur*10));seekInp.value=String(Math.floor(cur*10));}
      if(timeCur)timeCur.textContent=formatMmSs(cur*1000);
      if(timeEnd&&dur)timeEnd.textContent=Math.round((cur/dur)*100)+'% · '+formatMmSs(dur*1000);
      bgRafId=requestAnimationFrame(tick);
    };
    bgRafId=requestAnimationFrame(tick);
  };
  const updatePianoLoopButton=()=>{};
  const getSevenPianoKeys=()=>[];
  const pressPianoKeyColor=()=>{};

  const freqToScaleDegree=(freq)=>{
    const midi=Math.round(69+12*Math.log2(freq/440));
    const semitone=((midi%12)+12)%12;
    const deg=[0,0,1,1,2,3,3,4,4,5,5,6][semitone];
    if(midi>=84&&deg<=2)return 7+deg;
    return deg;
  };

  // Tổng hợp âm Piano: cao độ, lực nhấn, trường độ và hợp âm độc lập.
  const renderPianoNote=(freq,durScale=1,holdMs=320,forcedKeyIdx=null,chordFreqs=[],velocity=0.82)=>{
    if(!soundOn)return;
    unlockAudio();
    if(!qcSharedAudioCtx||qcSharedAudioCtx.state==='suspended')return;
    const ctx=qcSharedAudioCtx,t=ctx.currentTime;
    const sustain=Math.min(10,Math.max(0.075,(holdMs/1000)*0.92));
    const safeVelocity=Math.max(0.08,Math.min(1,Number(velocity)||0.82));

    const playVoice=(frequency,startAt,length,level,isBass=false)=>{
      if(!Number.isFinite(frequency)||frequency<=0)return;
      const voiceGain=ctx.createGain();
      const filter=ctx.createBiquadFilter();
      filter.type='lowpass';
      filter.frequency.setValueAtTime(Math.min(9000,Math.max(1100,frequency*7.5)),startAt);
      filter.Q.setValueAtTime(0.55,startAt);
      voiceGain.gain.setValueAtTime(0.0001,startAt);
      voiceGain.gain.linearRampToValueAtTime(level,startAt+0.009);
      voiceGain.gain.exponentialRampToValueAtTime(Math.max(0.0001,level*0.34),startAt+Math.min(0.16,length*0.32));
      voiceGain.gain.exponentialRampToValueAtTime(0.0001,startAt+length);
      filter.connect(voiceGain);voiceGain.connect(ctx.destination);

      const fundamental=ctx.createOscillator();
      fundamental.type=isBass?'sine':'triangle';
      fundamental.frequency.setValueAtTime(frequency,startAt);
      fundamental.connect(filter);fundamental.start(startAt);fundamental.stop(startAt+length+0.025);

      if(!isBass){
        const harmonic=ctx.createOscillator(),harmonicGain=ctx.createGain();
        harmonic.type='sine';harmonic.frequency.setValueAtTime(frequency*2,startAt);
        harmonicGain.gain.setValueAtTime(0.0001,startAt);
        harmonicGain.gain.linearRampToValueAtTime(level*0.23,startAt+0.008);
        harmonicGain.gain.exponentialRampToValueAtTime(0.0001,startAt+Math.min(length,0.22));
        harmonic.connect(harmonicGain);harmonicGain.connect(ctx.destination);
        harmonic.start(startAt);harmonic.stop(startAt+Math.min(length,0.22)+0.025);
      }
    };

    // Giai điệu tay phải: âm lượng và độ ngân bám theo trường độ thực.
    playVoice(freq,t,sustain,0.105*safeVelocity,false);

    // Hợp âm tay trái: nốt trầm rõ hơn, các nốt còn lại rải rất nhẹ để không đè giai điệu.
    if(Array.isArray(chordFreqs)&&chordFreqs.length){
      chordFreqs.forEach((cFreq,idx)=>{
        const delay=idx===0?0:idx*0.032;
        const chordLength=Math.min(3.5,Math.max(0.18,sustain*1.12));
        const level=(idx===0?0.062:0.038)*safeVelocity;
        playVoice(cFreq,t+delay,chordLength,level,idx===0);
      });
    }

    if(forcedKeyIdx!==-1){
      const keyIdx=forcedKeyIdx!==null?forcedKeyIdx:freqToScaleDegree(freq);
      pressPianoKeyColor(keyIdx,holdMs);
    }
  };

  const updatePianoNoteDisplay=(event,song)=>{
    const display=document.getElementById('qcPianoNoteDisplay');
    if(!display)return;
    if(!event||event.rest){display.hidden=true;return;}
    const note=pianoNoteName(event.frequency);
    display.hidden=false;
    // Chỉ hiện tên nốt (ví dụ SOL); quãng tám và trường độ vẫn được giữ trong âm thanh/tooltip.
    display.textContent=note.name;
    const chordText=event.chord?.length?' · hợp âm '+event.chord.map(f=>{const n=pianoNoteName(f);return n.name+n.octave;}).join('–'):'';
    display.title=`${note.name}${note.octave} · ${event.duration} phách · ${song?.bpm||'—'} BPM${chordText}`;
    display.dataset.octave=String(note.octave);
    display.dataset.duration=String(event.duration);
  };
  const stopAutoPiano=()=>{
    isAutoPlayingPiano=false;
    clearTimeout(autoPianoTimer);autoPianoTimer=0;
    stopBgAudio(false);
    const bgVid=document.getElementById('qcCustomBgVideo');
    if(bgVid&&!bgVid.paused)bgVid.pause();
    document.body.classList.remove('qc-music-vibing');
    if(lastLitKeyEl){lastLitKeyEl.classList.remove('qc-piano-lit');lastLitKeyEl=null;}
    const btn=document.getElementById('qcPianoPlayBtn');
    const currentSong=PIANO_SONGS[activeSongIdx];
    const hasProgress=currentSong?.kind==='audio'?(bgAudioEl&&bgAudioEl.currentTime>0&&!bgAudioEl.ended):(currentSong&&songNoteIdx>0&&songNoteIdx<currentSong.seq.length);
    if(btn){
      btn.textContent='▶';btn.classList.remove('is-playing');btn.title=hasProgress?'Tiếp tục bản nhạc':'Chọn bản nhạc Piano 🎹';
      btn.dataset.hasProgress=hasProgress?'1':'0';
      if(!hasProgress)btn.style.setProperty('--music-progress','0%');
    }
    const display=document.getElementById('qcPianoNoteDisplay');
    if(display)display.hidden=true;
    updatePianoLoopButton();
    renderPopoverUI();
  };

  const formatMmSs=(ms)=>{const s=Math.max(0,Math.floor(ms/1000));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');};
  const getSongTiming=(song)=>{
    if(!song||!song.seq.length)return {curMs:0,totalMs:0};
    let totalMs=0,curMs=0;
    song.seq.forEach((ev,i)=>{
      const d=Math.max(1,Number(ev.stepMs)||song.beat*(ev.duration||1));
      if(i<songNoteIdx)curMs+=d;
      totalMs+=d;
    });
    return {curMs,totalMs};
  };

  const renderPopoverUI=()=>{
    const pop=document.getElementById('qcPianoPopover');if(!pop)return;
    const song=PIANO_SONGS[activeSongIdx]||PIANO_SONGS[0];
    const isAudio=song?.kind==='audio';
    const {curMs,totalMs}=isAudio?{curMs:(bgAudioEl?.currentTime||0)*1000,totalMs:(bgAudioEl?.duration||0)*1000}:getSongTiming(song);
    const pct=totalMs?Math.min(100,Math.round((curMs/totalMs)*100)):0;
    const bgVid=document.getElementById('qcCustomBgVideo');
    const isMediaPlaying=isAutoPlayingPiano||(bgVid&&!bgVid.paused);
    const seekMax=isAudio?Math.max(1,Math.floor((bgAudioEl?.duration||1)*10)):(song?song.seq.length:0);
    const seekVal=isAudio?Math.floor((bgAudioEl?.currentTime||0)*10):songNoteIdx;
    const indexedSongs=PIANO_SONGS.map((s,idx)=>({s,idx})).sort((a,b)=>Number(b.s.fav)-Number(a.s.fav));

    const trMusic=(k,fb)=>typeof t==='function'&&t(k)!==k?t(k):fb;
    pop.innerHTML=`
      <div class="qc-pp-header">
        <span class="qc-pp-title">${isAudio?'🎧':'🎹'} ${escapeHtml(song?song.name:trMusic('music.empty','Chưa có bài nhạc'))}</span>
        <button type="button" class="qc-pp-fav-btn ${song?.fav?'is-fav':''}" id="qcPpFavBtn" title="${escapeHtml(trMusic('music.favTitle','Yêu thích'))}">${song?.fav?'♥':'♡'}</button>
      </div>
      <div class="qc-pp-seek-wrap">
        <input type="range" class="qc-pp-seek" id="qcPpSeek" min="0" max="${seekMax}" value="${seekVal}">
        <div class="qc-pp-time"><span id="qcPpTimeCur">${formatMmSs(isAudio?curMs:curMs/playbackRate)}</span><span id="qcPpTimeEnd">${pct}% · ${formatMmSs(isAudio?totalMs:totalMs/playbackRate)}</span></div>
      </div>
      <div class="qc-pp-controls">
        <button type="button" class="qc-pp-btn" id="qcPpPrevBtn" title="${escapeHtml(trMusic('music.prevTitle','Bài trước'))}">⏮</button>
        <button type="button" class="qc-pp-btn is-main" id="qcPpPlayPauseBtn" title="${escapeHtml(isMediaPlaying?trMusic('music.pauseTitle','Tạm dừng'):trMusic('music.playTitle','Phát'))}">${isMediaPlaying?'❚❚':'▶'}</button>
        <button type="button" class="qc-pp-btn" id="qcPpNextBtn" title="${escapeHtml(trMusic('music.nextTitle','Bài tiếp theo'))}">⏭</button>
        ${isAutoPlayingPiano?`<button type="button" class="qc-pp-btn qc-pp-repeat ${isPianoLoopEnabled?'is-on':'is-off'}" id="qcPpLoopBtn" title="${escapeHtml(isPianoLoopEnabled?trMusic('music.loopOn','Đang lặp lại'):trMusic('music.loopOff','Đang tắt lặp lại'))}">↻</button>`:''}
        <select class="qc-pp-speed" id="qcPpSpeedSelect" title="${escapeHtml(trMusic('music.speedTitle','Tốc độ phát'))}">
          <option value="0.75" ${playbackRate===0.75?'selected':''}>0.75x</option>
          <option value="1" ${playbackRate===1?'selected':''}>1.0x</option>
          <option value="1.25" ${playbackRate===1.25?'selected':''}>1.25x</option>
          <option value="1.5" ${playbackRate===1.5?'selected':''}>1.5x</option>
        </select>
      </div>
      <div class="qc-pp-vol-row">
        <button type="button" class="qc-pp-vol-btn" id="qcPpVolMuteBtn" title="${escapeHtml(trMusic('music.muteTitle','Bật / Tắt tiếng'))}">${bgVolume===0?'🔇':'🔊'}</button>
        <input type="range" class="qc-pp-vol-slider" id="qcPpVolSlider" min="0" max="100" value="${Math.round(bgVolume*100)}" title="${escapeHtml(trMusic('music.volTitle','Âm lượng nhạc nền'))}">
        <span class="qc-pp-vol-pct" id="qcPpVolPct">${Math.round(bgVolume*100)}%</span>
      </div>
      <div class="qc-pp-list" id="qcPpSongList"></div>
      <div style="display:flex;gap:6px;align-items:stretch">
        <label class="qc-pp-upload" style="flex:1;margin:0!important">${escapeHtml(trMusic('music.uploadLabel','＋ Nạp nhạc nền MP3 / WAV / MIDI'))}<input type="file" id="qcPpMidiFile" accept=".mp3,.wav,.ogg,.m4a,.mid,.midi,audio/*" multiple hidden></label>
        ${PIANO_SONGS.some(s=>!s.builtIn)?`<button type="button" id="qcPpClearAllBtn" title="${escapeHtml(trMusic('music.clearAllTitle','Xóa toàn bộ nhạc đã nạp'))}" style="flex:none;padding:0 10px;border-radius:10px;border:1px solid rgba(239,68,68,.45);background:rgba(239,68,68,.14);color:#fca5a5;font-size:11px;font-weight:800;cursor:pointer;white-space:nowrap">${escapeHtml(trMusic('music.clearAllBtn','🗑️ Xóa hết'))}</button>`:''}
      </div>
    `;

    const listEl=pop.querySelector('#qcPpSongList');
    indexedSongs.forEach(({s,idx})=>{
      const row=document.createElement('div');
      row.className='qc-pp-item'+(idx===activeSongIdx?' is-active':'');
      if(!s.builtIn){
        const delBtn=document.createElement('button');delBtn.type='button';delBtn.className='qc-pp-del';delBtn.textContent='✕';delBtn.title=trMusic('music.deleteOneTitle','Xóa bài này');
        delBtn.addEventListener('click',async(ev)=>{
          ev.stopPropagation();
          if(idx===activeSongIdx)stopBgAudio(true);
          PIANO_SONGS.splice(idx,1);
          if(activeSongIdx>=PIANO_SONGS.length)activeSongIdx=0;
          songNoteIdx=0;
          await saveMusicLibrary();
          if(isAutoPlayingPiano)startAutoPiano(true);else renderPopoverUI();
          toast(trMusic('music.deletedOneToast','Đã xóa bản nhạc.'));
        });
        row.append(delBtn);
      }
      const nameSpan=document.createElement('span');nameSpan.className='qc-pp-item-name';
      nameSpan.textContent=(s.fav?'♥ ':(s.kind==='audio'?'🎧 ':'♪ '))+s.name;
      nameSpan.title=s.name;
      row.append(nameSpan);
      row.addEventListener('click',()=>{activeSongIdx=idx;songNoteIdx=0;saveMusicLibrary();startAutoPiano(true);});
      listEl.append(row);
    });

    pop.querySelector('#qcPpClearAllBtn')?.addEventListener('click',async()=>{
      const customCount=PIANO_SONGS.filter(s=>!s.builtIn).length;
      if(!customCount)return;
      const confirmMsg=t('music.clearAllConfirm',{count:customCount});
      if(!await confirm(confirmMsg!=='music.clearAllConfirm'?confirmMsg:`Xóa toàn bộ ${customCount} bài nhạc đã nạp? (Bài mặc định vẫn được giữ lại)`))return;
      if(!PIANO_SONGS[activeSongIdx]?.builtIn)stopBgAudio(true);
      PIANO_SONGS=PIANO_SONGS.filter(s=>s.builtIn);
      activeSongIdx=0;songNoteIdx=0;
      await saveMusicLibrary();
      if(isAutoPlayingPiano)startAutoPiano(true);else renderPopoverUI();
      const doneMsg=t('music.clearedAllToast',{count:customCount});
      toast(doneMsg!=='music.clearedAllToast'?doneMsg:`Đã xóa toàn bộ ${customCount} bài nhạc đã nạp.`);
    });
    pop.querySelector('#qcPpFavBtn')?.addEventListener('click',()=>{if(song){song.fav=!song.fav;saveMusicLibrary();renderPopoverUI();}});
    pop.querySelector('#qcPpSeek')?.addEventListener('input',(e)=>{
      if(song?.kind==='audio'&&bgAudioEl){
        bgAudioEl.currentTime=Math.max(0,Number(e.target.value)||0)/10;
      }else{
        songNoteIdx=Math.max(0,Math.min((song?.seq.length||1)-1,Number(e.target.value)||0));
        if(isAutoPlayingPiano){clearTimeout(autoPianoTimer);stepAutoPiano();}else renderPopoverUI();
      }
    });
    pop.querySelector('#qcPpPrevBtn')?.addEventListener('click',()=>{activeSongIdx=(activeSongIdx-1+PIANO_SONGS.length)%PIANO_SONGS.length;songNoteIdx=0;saveMusicLibrary();startAutoPiano(true);});
    pop.querySelector('#qcPpNextBtn')?.addEventListener('click',()=>{activeSongIdx=(activeSongIdx+1)%PIANO_SONGS.length;songNoteIdx=0;saveMusicLibrary();startAutoPiano(true);});
    pop.querySelector('#qcPpPlayPauseBtn')?.addEventListener('click',()=>{
      const vid=document.getElementById('qcCustomBgVideo');
      if(vid&&!isAutoPlayingPiano){
        if(vid.paused){vid.play().catch(()=>{});toast('Đã tiếp tục phát video nền ▶');}
        else{vid.pause();toast('Đã tạm dừng video nền ❚❚');}
        renderPopoverUI();
        return;
      }
      if(isAutoPlayingPiano)stopAutoPiano();else startAutoPiano(false);
    });
    pop.querySelector('#qcPpLoopBtn')?.addEventListener('click',()=>{
      isPianoLoopEnabled=!isPianoLoopEnabled;
      if(bgAudioEl)bgAudioEl.loop=isPianoLoopEnabled;
      renderPopoverUI();toast(isPianoLoopEnabled?'Đã bật lặp lại ↻':'Đã tắt lặp lại');
    });
    pop.querySelector('#qcPpSpeedSelect')?.addEventListener('change',(e)=>{
      playbackRate=Number(e.target.value)||1;
      if(bgAudioEl)bgAudioEl.playbackRate=playbackRate;
      const vid=document.getElementById('qcCustomBgVideo');if(vid)vid.playbackRate=playbackRate;
      saveMusicAudioPref();
      renderPopoverUI();
    });
    pop.querySelector('#qcPpVolSlider')?.addEventListener('input',(e)=>{
      const pct=Math.max(0,Math.min(100,Number(e.target.value)||0));
      bgVolume=pct/100;
      if(bgAudioEl)bgAudioEl.volume=bgVolume;
      const vid=document.getElementById('qcCustomBgVideo');if(vid){vid.volume=bgVolume;vid.muted=pct===0;}
      saveMusicAudioPref();
      const pctEl=pop.querySelector('#qcPpVolPct');if(pctEl)pctEl.textContent=pct+'%';
      const mBtn=pop.querySelector('#qcPpVolMuteBtn');if(mBtn)mBtn.textContent=pct===0?'🔇':'🔊';
    });
    pop.querySelector('#qcPpVolMuteBtn')?.addEventListener('click',()=>{
      bgVolume=bgVolume>0?0:0.85;
      if(bgAudioEl)bgAudioEl.volume=bgVolume;
      const vid=document.getElementById('qcCustomBgVideo');if(vid){vid.volume=bgVolume;vid.muted=bgVolume===0;}
      saveMusicAudioPref();
      renderPopoverUI();
    });
    pop.querySelector('#qcPpMidiFile')?.addEventListener('change',async(e)=>{
      const files=Array.from(e.target.files||[]);if(!files.length)return;
      let addedCount=0,skippedCount=0;
      const firstAddedIdx=PIANO_SONGS.length;
      for(const f of files){
        if(f.size>25*1024*1024){skippedCount++;continue;}
        try{
          const uid=Date.now()+'-'+Math.random().toString(36).slice(2,6);
          if(/\.(mid|midi)$/i.test(f.name)){
            const added=await parsePianoMidiFile(f);
            added.id='midi-'+uid;
            PIANO_SONGS.push(added);
          }else{
            const audioUrl=await fileToDataUrl(f);
            const cleanName=f.name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ').trim()||'Bản nhạc MP3';
            PIANO_SONGS.push({id:'audio-'+uid,name:cleanName,kind:'audio',audioUrl,seq:[],imported:true,fav:false});
          }
          addedCount++;
        }catch(err){skippedCount++;}
      }
      e.target.value='';
      if(!addedCount)return toast(skippedCount?trMusic('music.uploadSkippedAll','Các tệp đã chọn vượt quá 25 MB hoặc bị lỗi.'):trMusic('music.uploadFailed','Không đọc được tệp âm thanh nào.'));
      activeSongIdx=firstAddedIdx;songNoteIdx=0;
      await saveMusicLibrary();
      startAutoPiano(true);
      if(skippedCount){
        const msgSkip=t('music.uploadedWithSkip',{added:addedCount,skipped:skippedCount});
        toast(msgSkip!=='music.uploadedWithSkip'?msgSkip:`Đã nạp ${addedCount} bài nhạc (bỏ qua ${skippedCount} tệp >25MB/lỗi)!`);
      }else{
        const msgOk=t('music.uploadedSuccess',{added:addedCount});
        toast(msgOk!=='music.uploadedSuccess'?msgOk:`Đã nạp ${addedCount} bài nhạc!`);
      }
    });
  };

  window.__qcRenderMusicPopover=renderPopoverUI;
  let popoverOpenTimer=0;
  const openPopover=(instant=false)=>{
    clearTimeout(popoverHideTimer);clearTimeout(popoverOpenTimer);
    if(instant){renderPopoverUI();document.getElementById('qcPianoPopover')?.classList.add('is-open');return;}
    popoverOpenTimer=setTimeout(()=>{renderPopoverUI();document.getElementById('qcPianoPopover')?.classList.add('is-open');},280);
  };
  const closePopoverDelayed=()=>{clearTimeout(popoverOpenTimer);clearTimeout(popoverHideTimer);popoverHideTimer=setTimeout(()=>document.getElementById('qcPianoPopover')?.classList.remove('is-open'),350);};

  const stepAutoPiano=()=>{
    if(!isAutoPlayingPiano)return;
    if(!soundOn){stopAutoPiano();return;}
    const song=PIANO_SONGS[activeSongIdx];
    if(!song||song.kind==='audio'||!song.seq.length){stopAutoPiano();return;}
    if(songNoteIdx>=song.seq.length){
      if(isPianoLoopEnabled)songNoteIdx=0;
      else if(PIANO_SONGS.length>1){
        activeSongIdx=(activeSongIdx+1)%PIANO_SONGS.length;songNoteIdx=0;saveMusicLibrary();
        const nextName=PIANO_SONGS[activeSongIdx].name;
        const nextMsg=t('music.autoNextToast',{name:nextName});
        startAutoPiano(true);toast(nextMsg!=='music.autoNextToast'?nextMsg:('Tự chuyển bài: '+nextName));return;
      }else{
        const endMsg=t('music.endedToast',{name:song.name});
        stopAutoPiano();toast(endMsg!=='music.endedToast'?endMsg:('Đã phát hết: '+song.name));return;
      }
    }
    const event=song.seq[songNoteIdx++];
    const rawStepMs=Math.max(1,Math.round(Number(event.stepMs)||song.beat*(event.duration||1)));
    const stepMs=Math.max(40,Math.round(rawStepMs/playbackRate));

    if(Array.isArray(event.voices)&&event.voices.length){
      const primary=event.voices[0];
      updatePianoNoteDisplay({frequency:primary.frequency},song);
      event.voices.forEach((v,idx)=>renderPianoNote(v.frequency,1,Math.max(70,v.durationMs/playbackRate),idx===0?null:-1,[],v.velocity));
    }else{
      const holdMs=Math.max(70,stepMs*(event.rest?0.05:0.9));
      updatePianoNoteDisplay(event,song);
      if(!event.rest)renderPianoNote(event.frequency,event.duration,holdMs,null,event.chord,event.velocity);
    }
    const playBtnMidi=document.getElementById('qcPianoPlayBtn');
    if(playBtnMidi&&song.seq.length){
      const midiPct=Math.min(100,Math.round((songNoteIdx/song.seq.length)*100))+'%';
      playBtnMidi.style.setProperty('--music-progress',midiPct);
      playBtnMidi.dataset.hasProgress=songNoteIdx>0?'1':'0';
    }
    const seekInp=document.getElementById('qcPpSeek');if(seekInp)seekInp.value=String(songNoteIdx);
    autoPianoTimer=setTimeout(stepAutoPiano,stepMs);
  };

  const startAutoPiano=(resetToStart=false)=>{
    if(!soundOn){soundOn=true;if(typeof soundLabel==='function')soundLabel();}
    unlockAudio();
    clearTimeout(autoPianoTimer);
    const song=PIANO_SONGS[activeSongIdx];
    if(!song)return;
    isAutoPlayingPiano=true;
    const btn=document.getElementById('qcPianoPlayBtn');
    if(btn){btn.textContent='❚❚';btn.classList.add('is-playing');}

    if(song.kind==='audio'){
      if(!bgAudioEl){
        bgAudioEl=new Audio();
        bgAudioEl.addEventListener('ended',()=>{
          if(!isPianoLoopEnabled){
            if(PIANO_SONGS.length>1){
              activeSongIdx=(activeSongIdx+1)%PIANO_SONGS.length;songNoteIdx=0;saveMusicLibrary();
              const nextName=PIANO_SONGS[activeSongIdx].name;
              const nextMsg=t('music.autoNextToast',{name:nextName});
              startAutoPiano(true);toast(nextMsg!=='music.autoNextToast'?nextMsg:('Tự chuyển bài: '+nextName));
            }else{
              const curName=PIANO_SONGS[activeSongIdx]?.name||'';
              const endMsg=t('music.endedToast',{name:curName});
              stopAutoPiano();toast(endMsg!=='music.endedToast'?endMsg:('Đã phát hết: '+curName));
            }
          }
        });
      }
      if(bgAudioEl.src!==song.audioUrl){bgAudioEl.src=song.audioUrl;resetToStart=true;}
      if(resetToStart)bgAudioEl.currentTime=0;
      bgAudioEl.loop=isPianoLoopEnabled;
      bgAudioEl.playbackRate=playbackRate;
      bgAudioEl.volume=bgVolume;
      bgAudioEl.play().then(()=>{renderPopoverUI();startBgAudioVisualizer(song);}).catch(()=>{stopAutoPiano();toast('Không thể phát tệp âm thanh này.');});
      return;
    }

    stopBgAudio(true);
    if(resetToStart)songNoteIdx=0;
    renderPopoverUI();
    stepAutoPiano();
  };

  const pianoDock=document.getElementById('qcPianoDock');
  const pianoBtn=document.getElementById('qcPianoPlayBtn');
  if(pianoBtn){
    pianoBtn.addEventListener('click',()=>{
      if(isAutoPlayingPiano)stopAutoPiano();
      else{openPopover(true);startAutoPiano(false);}
    });
  }
  if(pianoDock){
    pianoDock.addEventListener('mouseenter',()=>openPopover());
    pianoDock.addEventListener('mouseleave',closePopoverDelayed);
  }

  const SEVEN_PIANO_NOTES=[523.25,587.33,659.25,698.46,783.99,880.00,987.77,1046.50,1174.66,1318.51];

  const headerHoverSel='.topbar button,.topbar select,.topbar .save-status,.site-nav-link,.qc-floating-sky-clock,.qc-ambient-astronaut,.qc-ambient-balloon,.qc-celestial-orbit,.qc-ambient-saturn,.qc-ambient-satellite';
  document.addEventListener('pointerover',e=>{
    if(e.pointerType&&e.pointerType!=='mouse')return;
    const target=e.target.closest(headerHoverSel);
    if(!target||target.disabled||target===lastHoveredEl)return;
    lastHoveredEl=target;
    const now=Date.now();
    if(now-lastHoverSoundAt<320)return;
    lastHoverSoundAt=now;
    if(target.matches('[data-celestial="sun"]'))return qcPlayUiSound('sky-sun');
    if(target.matches('[data-celestial="moon"]'))return qcPlayUiSound('sky-moon');
    if(target.matches('.qc-ambient-balloon'))return qcPlayUiSound('sky-balloon');
    if(target.matches('.qc-ambient-astronaut,.qc-ambient-saturn,.qc-ambient-satellite'))return qcPlayUiSound('sky-space');
    if(target.matches('.qc-floating-sky-clock'))return qcPlayUiSound('sky-clock');
    qcPlayUiSound('hover');
  },true);
  document.addEventListener('pointerout',e=>{
    if(!lastHoveredEl)return;
    const to=e.relatedTarget?.closest?.(headerHoverSel);
    if(to!==lastHoveredEl)lastHoveredEl=null;
  },true);
})();
function soundLabel(){el.settingsSoundBtn.textContent=t(soundOn?'actions.soundOn':'actions.soundOff');}
function questionCounts(){return TYPES.reduce((o,type)=>(o[type]=questions.filter(q=>q.type===type).length,o),{});}
window.questionCounts=questionCounts;
function pointField(type){return el['point'+(type==='truefalse'?'Truefalse':type[0].toUpperCase()+type.slice(1))];}
function createProjectId(){
  const random=window.crypto&&typeof crypto.randomUUID==='function'?crypto.randomUUID().replace(/-/g,''):Date.now().toString(36)+Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2);
  return 'project-'+random;
}
function createUniqueAssignmentId(){
  const random=window.crypto&&typeof crypto.randomUUID==='function'?crypto.randomUUID().replace(/-/g,'').toUpperCase():Date.now().toString(36).toUpperCase()+Math.random().toString(36).slice(2,12).toUpperCase()+Math.random().toString(36).slice(2,12).toUpperCase();
  return 'QC-'+random;
}
function isDuplicateExamIdError(message){return /trùng|duplicate|already\s+(?:exists|in\s+use|used)|\bexists\b|đã tồn tại|đã được sử dụng|mã đề.*tồn tại/i.test(String(message||''));}
function qcParseNum(v,fb=0){
  const n=Number(String(v??'').replace(',','.').trim());
  return Number.isFinite(n)?n:fb;
}
function readExportPoints(){
  return Object.fromEntries(TYPES.map(type=>[type,Math.max(0,qcParseNum(pointField(type).value,0))]));
}
function allocatedExportPoints(values,counts=questionCounts()){
  return TYPES.reduce((sum,type)=>sum+(counts[type]||0)*qcParseNum(values[type],0),0);
}
function writePointValue(type,value){
  const safe=Math.max(0,Number.isFinite(value)?value:0);
  pointField(type).value=String(Number(safe.toFixed(6)));
}
function syncPointInputsState(){
  const counts=questionCounts();
  TYPES.forEach(type=>{
    const inp=pointField(type);
    const hasQ=(counts[type]||0)>0;
    inp.disabled=!hasQ;
    const lbl=inp.closest('label');
    if(lbl){
      lbl.style.opacity=hasQ?'1':'0.42';
      lbl.style.filter=hasQ?'none':'grayscale(1)';
    }
    if(!hasQ)inp.value='0';
  });
  const tfBtn=document.getElementById('toggleTfDetailBtn');
  if(tfBtn)tfBtn.disabled=(counts.truefalse||0)===0;
  if((counts.truefalse||0)===0&&document.getElementById('tfDetailBox'))document.getElementById('tfDetailBox').hidden=true;
}
function syncTfBreakdownWithMain(newTfPoint){
  const p=Math.max(0,Number(newTfPoint)||0);
  const ratio=[0.1,0.25,0.5,1];
  [1,2,3,4].forEach((k,idx)=>{
    const inp=document.getElementById('tfPoint'+k);
    if(inp)inp.value=String(Number((p*ratio[idx]).toFixed(4)));
  });
}

let exportDraftSaveTimer=0,qcHydratingExportModal=false;
function persistExportModalDraft(){
  if(qcHydratingExportModal||!el.exportModal||el.exportModal.hidden)return;
  const title=String(el.exportTitleInput?.value||'').trim();
  const classCode=String(el.exportClassInput?.value||'').normalize('NFC').trim();
  const teacherDisplayName=String(el.teacherDisplayNameInput?.value||'').normalize('NFC').trim();
  const savedExamPassword=String(el.examPasswordInput?.value||'');
  const lockMode=['LOCKED','LOCKED_NOW'].includes(el.examLockModeInput?.value)?el.examLockModeInput.value:'UNLOCKED';
  const useExcelEl=document.getElementById('useExcelRosterInput');
  const excelHost=document.getElementById('excelRosterClassChecklist');
  const selectedExcelClasses=excelHost?[...excelHost.querySelectorAll('input:checked')].map(i=>i.value):(settings.selectedExcelClasses||[]);
  const effectiveUseExcel=!!useExcelEl?.checked&&selectedExcelClasses.length>0;
  settings={
    ...settings,
    exportTitle:title,
    classCode:classCode,
    useExcelRoster:effectiveUseExcel,
    selectedExcelClasses:selectedExcelClasses,
    teacherDisplayName:teacherDisplayName,
    savedExamPassword:savedExamPassword,
    accessMode:el.examAccessModeInput?.value==='PRIVATE'?'PRIVATE':'PUBLIC',
    lockMode:lockMode,
    lockAt:lockMode==='LOCKED'?String(el.examLockUntilInput?.value||''):'',
    duration:Math.max(0,Math.min(600,qcParseNum(el.durationInput?.value,0))),
    maxScore:Math.max(0.1,qcParseNum(el.maxScoreInput?.value,10)),
    answerReveal:['per-question','none'].includes(el.answerRevealMode?.value)?el.answerRevealMode.value:'submit',
    allowRetake:!$('disallowRetakeInput')?.checked,
    retakeTargetEnabled:false,
    retakeTargetScore:8,
    perQuestionTimerEnabled:!!$('perQuestionTimerEnableInput')?.checked,
    perQuestionSeconds:qcReadPerQSecs(),
     trackQuestionSpeed:!!$('trackQuestionSpeedInput')?.checked,
    afkWarnEnabled:!!$('afkWarnEnableInput')?.checked,
    afkWarnSeconds:Math.max(10,Math.floor(Number($('afkWarnSecondsInput')?.value)||45)),
    strictBan4Enabled:!!(el.antiCheatInput?.checked&&$('strictBan4Input')?.checked),
    shuffle:!!$('shuffleExamInput')?.checked,
    antiCheat:!!el.antiCheatInput?.checked,
    antiCopy:!!el.antiCopyInput?.checked,
    antiScreenshot:!!el.antiScreenshotInput?.checked,
    antiScreenshotWatermark:!!document.getElementById('antiScreenshotWatermarkInput')?.checked,antiScreenshotSpotlight:!!document.getElementById('antiScreenshotSpotlightInput')?.checked,
    tfBreakdown:{
      1:Math.max(0,Number(document.getElementById('tfPoint1')?.value)||0),
      2:Math.max(0,Number(document.getElementById('tfPoint2')?.value)||0),
      3:Math.max(0,Number(document.getElementById('tfPoint3')?.value)||0),
      4:Math.max(0,Number(document.getElementById('tfPoint4')?.value)||0)
    },
    tfBreakdownMode:window.QCLiveScoreController?.getMode?.()||settings.tfBreakdownMode||'bgd',
    points:readExportPoints()
  };
  clearTimeout(exportDraftSaveTimer);
  exportDraftSaveTimer=setTimeout(()=>{save();},120);
}
window.__qcFlushExportDraft=()=>{
  if(exportDraftSaveTimer){
    clearTimeout(exportDraftSaveTimer);
    exportDraftSaveTimer=0;
  }
  if(el.exportModal&&!el.exportModal.hidden)persistExportModalDraft();
  save();
};
function rebalance(editedType,skipTfBreakdownSync=false){
  const index=TYPES.indexOf(editedType);
  if(index<0)return;
  const counts=questionCounts();
  if(!counts[editedType])return;
  const values=readExportPoints();
  if(editedType==='truefalse'&&!skipTfBreakdownSync)syncTfBreakdownWithMain(values.truefalse);
  const maxScore=Math.max(0.1,qcParseNum(el.maxScoreInput.value,10));
  const fixedBefore=TYPES.slice(0,index).reduce((sum,type)=>sum+(counts[type]||0)*values[type],0);
  const editedCount=counts[editedType];
  const downstream=TYPES.slice(index+1).filter(type=>counts[type]>0);
  const fixedThroughEdited=fixedBefore+editedCount*values[editedType];
  if(!downstream.length){
    updateMaxScoreFromPoints();
    return;
  }
  if(fixedThroughEdited>maxScore){
    downstream.forEach(type=>{
      writePointValue(type,0);
      if(type==='truefalse')syncTfBreakdownWithMain(0);
    });
    updateMaxScoreFromPoints();
    return;
  }
  const remaining=Math.max(0,maxScore-fixedThroughEdited);
  const totalDownstreamQuestions=downstream.reduce((sum,type)=>sum+counts[type],0);
  const equalPointPerQuestion=totalDownstreamQuestions>0?(remaining/totalDownstreamQuestions):0;
  downstream.forEach(type=>{
    writePointValue(type,equalPointPerQuestion);
    if(type==='truefalse')syncTfBreakdownWithMain(equalPointPerQuestion);
  });
}

function updateMaxScoreFromPoints(){
  const counts=questionCounts();
  const vals=readExportPoints();
  const total=TYPES.reduce((sum,t)=>{
    const inp=pointField(t);
    const cnt=counts[t]||(inp&&!inp.disabled?1:0);
    return sum+cnt*vals[t];
  },0);
  el.maxScoreInput.value=String(Number(Math.max(0.1,total).toFixed(4)));
}
function syncLockScheduleUI(){
  const isLocked=!!el.examLockModeInput&&el.examLockModeInput.value==='LOCKED';
  if(el.examLockScheduleField)el.examLockScheduleField.hidden=!isLocked;
  if(el.examLockUntilInput){el.examLockUntilInput.disabled=!isLocked;el.examLockUntilInput.required=isLocked;}
}
function toLocalDateTimeInput(value){
  if(!value)return '';
  const d=new Date(value);if(Number.isNaN(d.getTime()))return '';
  return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);
}
function parseScheduledLock(lockMode,raw){
  if(lockMode!=='LOCKED')return '';
  if(!raw)throw new Error('Hãy chọn thời điểm tự động khóa.');
  const d=new Date(raw);
  if(Number.isNaN(d.getTime()))throw new Error('Thời điểm khóa không hợp lệ.');
  if(d.getTime()<=Date.now())throw new Error('Thời điểm khóa phải ở tương lai.');
  return d.toISOString();
}
function renderMultiExportProjects(){
  if(!el.multiExportList)return;
  el.multiExportList.replaceChildren();
  const eligible=projects.map(project=>({project,items:exportableQuestionList(project.questions)})).filter(entry=>entry.items.length>0);
  const eligibleIds=new Set(eligible.map(entry=>String(entry.project.id)));
  const restoredIds=new Set();
  if(eligibleIds.has(String(activeProjectId)))restoredIds.add(String(activeProjectId));
  if(!eligible.length){
    const empty=document.createElement('p');empty.className='field-help';empty.style.margin='8px';
    empty.textContent='Chưa có dự án nào chứa câu hỏi hợp lệ để xuất.';
    el.multiExportList.append(empty);
  }
  const kw=String(document.getElementById('multiExportSearchInput')?.value||'').trim().toLocaleLowerCase();
  const filtered=kw?eligible.filter(({project})=>String(project.name||project.meta?.title||'').toLocaleLowerCase().includes(kw)):eligible;
  if(!filtered.length&&eligible.length){
    const noMatch=document.createElement('p');noMatch.className='field-help';noMatch.style.cssText='grid-column:1/-1;margin:8px;text-align:center';
    noMatch.textContent='Không tìm thấy đề nào khớp từ khóa.';
    el.multiExportList.append(noMatch);
  }
  filtered.forEach(({project,items})=>{
    const isCur=String(project.id)===String(activeProjectId);
    const label=document.createElement('label');label.className='qc-multi-card'+(isCur?' is-current':'');
    const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.className='multi-export-project-check';checkbox.value=String(project.id);checkbox.checked=restoredIds.has(String(project.id));
    const body=document.createElement('div');body.className='qc-multi-card-body';
    const title=document.createElement('strong');title.textContent=project.name||project.meta?.title||'Dự án không tên';
    const metaRow=document.createElement('div');metaRow.className='qc-multi-card-meta';
    const countTag=document.createElement('span');countTag.className='qc-multi-badge';countTag.textContent=items.length+' câu';
    metaRow.append(countTag);
    if(isCur){const curTag=document.createElement('span');curTag.className='qc-multi-badge is-active';curTag.textContent='Đang mở';metaRow.append(curTag);}
    body.append(title,metaRow);
    label.append(checkbox,body);el.multiExportList.append(label);
  });
  updateMultiExportCount();
}
function updateMultiExportCount(){
  if(!el.multiExportList||!el.multiExportCount)return;
  const boxes=[...el.multiExportList.querySelectorAll('.multi-export-project-check')];
  const selected=boxes.filter(box=>box.checked).length;
  if(el.multiExportSelectAll){el.multiExportSelectAll.checked=boxes.length>0&&selected===boxes.length;el.multiExportSelectAll.indeterminate=false;}
  el.multiExportCount.textContent=boxes.length
    ?'Đã chọn '+selected+' / '+boxes.length+' đề. '+(selected>=1?'Sẵn sàng xuất '+selected+' đề trong một file.':'Chọn ít nhất 1 đề để xuất.')
    :'Không có đề nào đủ nội dung để xuất.';
  if(el.saveSettingsBtnExport&&el.multiExportModeInput?.checked)el.saveSettingsBtnExport.textContent=selected>=1?'Xuất '+selected+' đề trong một file':'Xuất đề đã chọn';
  if(el.exportProjectJsonBtn){
    el.exportProjectJsonBtn.textContent=el.multiExportModeInput?.checked
      ?(selected>=1?'Xuất JSON gồm '+selected+' đề':'Xuất JSON các đề đã chọn')
      :'Xuất JSON để chuyển dự án';
  }
  ['copyDirectPlayLinkBtn','createQuickQrBtn'].forEach(btnId=>{
    const b=document.getElementById(btnId);
    if(!b)return;
    b.style.opacity='1';
    b.title='';
  });
}
function selectedMultiExportProjects(){
  const ids=new Set(el.multiExportList?[...el.multiExportList.querySelectorAll('.multi-export-project-check:checked')].map(box=>String(box.value)):[]);
  return projects.filter(project=>ids.has(String(project.id))&&exportableQuestionList(project.questions).length>0);
}
let qcLastFocusedMultiProjectId='';
const qcExportBtnCache={};
function qcEnsureExportButtons(){
  const map={
    htmlBtn:['saveSettingsBtnExport','Tải file học sinh','button button-primary button-wide'],
    linkBtn:['copyDirectPlayLinkBtn','🔗 Sao chép liên kết','button button-ghost'],
    qrBtn:['createQuickQrBtn','📱 Tạo mã QR','button button-ghost'],
    drvBtn:['switchDriveAccountBtn','🔄 Đổi tài khoản Google Drive','button button-ghost'],
    jsonBtn:['exportProjectJsonBtn','Xuất JSON để chuyển dự án','button button-ghost']
  };
  Object.entries(map).forEach(([key,[id,label,cls]])=>{
    let btn=document.getElementById(id)||qcExportBtnCache[key];
    if(!btn){
      btn=document.createElement('button');
      btn.type='button';
      btn.id=id;
      btn.className=cls;
      btn.textContent=label;
    }
    qcExportBtnCache[key]=btn;
  });
  return qcExportBtnCache;
}
function qcDockExportButtons(toSideDrawer){
  const pane3=el.exportModal?.querySelector('[data-export-pane="3"]');
  const footer3=pane3?.querySelector('.export-step-footer');
  if(!pane3)return;
  const {htmlBtn,linkBtn,qrBtn,drvBtn,jsonBtn}=qcEnsureExportButtons();
  let grp=document.getElementById('qcTab3ExportActionGroup');
  if(!grp){
    grp=document.createElement('div');
    grp.id='qcTab3ExportActionGroup';
  }
  const allBtns=[htmlBtn,linkBtn,qrBtn,drvBtn,jsonBtn].filter(Boolean);
  [grp,...allBtns].forEach(n=>{n.hidden=false;n.style.display='';});
  if(toSideDrawer){
    const slot=document.getElementById('qcSideDrawerExportSlot');
    if(!slot)return;
    slot.hidden=false;
    slot.style.display='block';
    slot.style.flex='none';
    grp.replaceChildren();
    if(linkBtn){
      linkBtn.className='button button-primary button-wide';
      linkBtn.style.cssText='min-height:44px;font-size:13.5px;font-weight:850;box-shadow:0 8px 22px color-mix(in srgb,var(--primary) 32%,transparent)';
      const topWrap=document.createElement('div');
      topWrap.id='qcSideTopLink';
      topWrap.append(linkBtn);
      grp.append(topWrap);
    }
    const midBtns=[drvBtn,qrBtn].filter(Boolean);
    if(midBtns.length){
      const midRow=document.createElement('div');
      midRow.id='qcSideMidRow';
      midRow.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:8px';
      midBtns.forEach(b=>{b.style.cssText='min-height:38px;padding:0 8px;font-size:11.5px;font-weight:750;margin:0';midRow.append(b);});
      if(drvBtn){drvBtn.style.borderColor='rgba(56,189,248,.45)';drvBtn.style.color='#7dd3fc';}
      if(qrBtn){qrBtn.style.borderColor='rgba(52,211,153,.45)';qrBtn.style.color='#6ee7b7';}
      grp.append(midRow);
    }
    const botBtns=[htmlBtn,jsonBtn].filter(Boolean);
    if(botBtns.length){
      const botRow=document.createElement('div');
      botRow.id='qcSideBotRow';
      botRow.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:7px';
      if(htmlBtn)htmlBtn.className='button button-ghost';
      botBtns.forEach(b=>{b.style.cssText='min-height:36px;padding:0 8px;font-size:11px;font-weight:750;margin:0;border-color:var(--line);color:var(--ink)';botRow.append(b);});
      grp.append(botRow);
    }
    slot.append(grp);
  }else{
    grp.replaceChildren();
    if(htmlBtn){htmlBtn.className='button button-primary button-wide';htmlBtn.style.cssText='';grp.append(htmlBtn);}
    if(linkBtn||qrBtn){
      const pair=document.createElement('div');pair.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:9px';
      if(linkBtn){linkBtn.className='button button-ghost';linkBtn.style.cssText='min-height:42px;padding:0 10px;border-color:var(--primary);color:var(--primary);font-size:12px';pair.append(linkBtn);}
      if(qrBtn){qrBtn.className='button button-ghost';qrBtn.style.cssText='min-height:42px;padding:0 10px;border-color:#34d399;color:#6ee7b7;font-size:12px';pair.append(qrBtn);}
      grp.append(pair);
    }
    if(drvBtn){drvBtn.style.cssText='margin-top:9px;border-color:rgba(56,189,248,.45);color:#7dd3fc;font-size:12px';grp.append(drvBtn);}
    if(jsonBtn){jsonBtn.style.cssText='margin-top:9px';grp.append(jsonBtn);}
    if(footer3)pane3.insertBefore(grp,footer3);
    else pane3.append(grp);
  }
}
function qcBuildQuestionDetailHtml(q){
  const blocks=[];
  const imgs=(q.mediaItems?.length?q.mediaItems:[q.media]).map(validMedia).filter(m=>m.url&&m.type==='image');
  if(imgs.length){
    blocks.push(`<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${imgs.map(m=>`<img src="${escapeHtml(m.url)}" style="max-height:110px;border-radius:8px;border:1px solid var(--line)">`).join('')}</div>`);
  }
  if(q.type==='multiple'){
    const opts=(q.options||[]).map((opt,idx)=>{
      const isAns=idx===Number(q.answer);
      const txt=cleanOptionLabel(opt,idx)||'Ảnh lựa chọn';
      return `<div style="padding:5px 8px;border-radius:7px;font-size:12px;border:1px solid ${isAns?'rgba(52,211,153,.45)':'var(--line)'};background:${isAns?'var(--success-soft)':'var(--paper)'};color:${isAns?'#6ee7b7':'var(--ink)'};font-weight:${isAns?'750':'500'}"><b>${LETTERS[idx]}.</b> ${renderRichText(txt)} ${isAns?'✓':''}</div>`;
    }).join('');
    blocks.push(`<div style="display:grid;gap:4px;margin-top:7px">${opts}</div>`);
  }else if(q.type==='truefalse'){
    const sts=(q.statements||[]).filter(s=>s.text).map((s,idx)=>`<div style="padding:5px 8px;border-radius:7px;font-size:12px;border:1px solid var(--line);background:var(--paper);display:flex;justify-content:space-between;gap:8px"><span><b>${TF_LETTERS[idx]})</b> ${renderRichText(s.text)}</span><b style="color:${s.correct?'#34d399':'#f87171'};white-space:nowrap">${s.correct?'Đúng':'Sai'}</b></div>`).join('');
    blocks.push(`<div style="display:grid;gap:4px;margin-top:7px">${sts}</div>`);
  }else if(q.answer){
    blocks.push(`<div style="margin-top:7px;padding:6px 9px;border-radius:7px;background:var(--success-soft);color:#6ee7b7;font-size:12px;font-weight:750">Đáp án: ${renderRichText(q.answer)}</div>`);
  }
  if(q.explanation){
    blocks.push(`<div style="margin-top:6px;font-size:11.5px;color:var(--muted);line-height:1.45">💡 <i>${renderRichText(q.explanation)}</i></div>`);
  }
  return blocks.join('');
}
function renderMultiProjectSidePreview(projectId){
  let targetId=String(projectId||qcLastFocusedMultiProjectId||'');
  const selectedList=selectedMultiExportProjects();
  const hideTab3ActionGrp=()=>{const g=document.getElementById('qcTab3ExportActionGroup');if(g)g.hidden=true;};
  if(!selectedList.length){
    hideTab3ActionGrp();
    const shell=window.__qcEnsureExportShell?.();
    if(!shell)return;
    ['qcExpandExcelRosterModal','qcMultiScoreModal'].forEach(id=>document.getElementById(id)?.remove());
    let drawer=document.getElementById('qcExportSideDrawerHost');
    if(!drawer){drawer=document.createElement('section');drawer.id='qcExportSideDrawerHost';drawer.className='settings-card export-side-drawer';shell.append(drawer);}
    drawer.style.cssText='display:flex !important;flex-direction:column !important;max-height:84vh !important;overflow:hidden !important';
    drawer.dataset.sourceId='multiEmptyNotice';
    drawer.innerHTML=`
      <div style="flex:1;display:grid;place-items:center;text-align:center;padding:24px 16px">
        <div style="max-width:290px;display:grid;gap:12px;justify-items:center">
          <div style="width:58px;height:58px;border-radius:18px;display:grid;place-items:center;font-size:28px;background:color-mix(in srgb,var(--primary) 15%,var(--surface));border:1.5px solid color-mix(in srgb,var(--primary) 40%,var(--line))">📦</div>
          <h3 style="margin:0;font-size:17px;font-weight:800;color:var(--ink)">Vui lòng chọn ít nhất 1 đề</h3>
          <p style="margin:0;font-size:12.5px;line-height:1.55;color:var(--muted)">Tích vào ô chọn ở danh sách đề bên trái để xem chi tiết câu hỏi và mở khóa các tùy chọn xuất bài.</p>
          <button type="button" id="qcPickAllFromEmptyBtn" class="button button-primary" style="min-height:40px;padding:0 18px;font-size:12.5px">☑️ Chọn tất cả đề</button>
        </div>
      </div>`;
    drawer.querySelector('#qcPickAllFromEmptyBtn')?.addEventListener('click',()=>{
      if(el.multiExportSelectAll){el.multiExportSelectAll.checked=true;el.multiExportSelectAll.dispatchEvent(new Event('change'));}
    });
    return;
  }
  const proj=selectedList.find(p=>String(p.id)===targetId)||selectedList[0];
  targetId=String(proj.id);
  qcLastFocusedMultiProjectId=targetId;
  const items=exportableQuestionList(proj.questions);
  const totalSelectedQ=selectedList.reduce((s,p)=>s+exportableQuestionList(p.questions).length,0);
  const counts=TYPES.reduce((o,tp)=>(o[tp]=items.filter(q=>typeOf(q)===tp).length,o),{});
  const title=String(proj.meta?.title||proj.name||'Dự án không tên').trim();
  const isPicked=selectedList.some(p=>String(p.id)===targetId);
  const typeTags=[
    counts.multiple?`🔘 Trắc nghiệm: <b>${counts.multiple}</b>`:'',
    counts.truefalse?`⚖️ Đúng / Sai: <b>${counts.truefalse}</b>`:'',
    counts.short?`✏️ Trả lời ngắn: <b>${counts.short}</b>`:'',
    counts.essay?`📝 Tự luận: <b>${counts.essay}</b>`:''
  ].filter(Boolean);
  const sampleHtml=items.map((q,i)=>{
    const prompt=cleanQuestionPrompt(q.prompt)||'Câu hỏi bằng hình ảnh';
    return `<div class="qc-side-q-card" data-q-idx="${i}" role="button" tabindex="0" style="cursor:pointer;padding:9px 11px;border-radius:10px;background:var(--surface);border:1px solid var(--line);font-size:12.5px;line-height:1.48;transition:border-color .16s,background .16s">
      <div class="qc-side-q-clamp" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;text-overflow:ellipsis;overflow-wrap:anywhere">
        <span style="color:var(--primary);font-weight:800">Câu ${i+1}:</span> <span style="color:var(--ink)">${renderRichText(prompt)}</span>
      </div>
      <div class="qc-side-q-detail" hidden style="margin-top:6px;padding-top:6px;border-top:1px dashed var(--line)">${qcBuildQuestionDetailHtml(q)}</div>
    </div>`;
  }).join('');

  const shell=window.__qcEnsureExportShell?.();
  if(!shell)return;
  ['qcExpandExcelRosterModal','qcMultiScoreModal'].forEach(id=>document.getElementById(id)?.remove());
  let drawer=document.getElementById('qcExportSideDrawerHost');
  if(!drawer){
    drawer=document.createElement('section');
    drawer.id='qcExportSideDrawerHost';
    drawer.className='settings-card export-side-drawer';
    drawer.setAttribute('role','region');
    shell.append(drawer);
  }
  if(drawer.dataset.returnParentId){
    const oldBody=drawer.querySelector('.qc-drawer-body');
    const child=oldBody?.firstElementChild;
    let park=document.getElementById('qcHiddenDrawerStorage');
    if(!park){
      park=document.createElement('div');
      park.id='qcHiddenDrawerStorage';
      park.hidden=true;
      el.exportModal?.append(park);
    }
    if(child){child.hidden=true;park.append(child);}
    delete drawer.dataset.returnParentId;
  }
  drawer.style.cssText='display:flex !important;flex-direction:column !important;max-height:84vh !important;overflow:hidden !important';
  drawer.dataset.sourceId='multiProjectPreview:'+targetId;
  drawer.innerHTML=`
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:3px;padding-right:34px">
      <span style="font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--primary)">📄 Chi tiết đề &amp; Xuất</span>
      <span style="padding:2px 9px;border-radius:99px;font-size:11px;font-weight:800;background:${isPicked?'var(--success-soft)':'var(--soft)'};color:${isPicked?'var(--success)':'var(--muted)'}">${isPicked?'✓ Đã tích chọn':'Chưa tích'}</span>
    </div>
    <h2 style="font-family:'Be Vietnam Pro',sans-serif;font-size:16.5px;margin:0 0 8px;color:var(--ink);line-height:1.3;overflow-wrap:anywhere">${escapeHtml(title)}</h2>
    <div class="qc-drawer-body" style="flex:1;min-height:0;overflow-y:auto;display:grid;gap:8px;align-content:start;padding-right:4px">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px">
        <div style="padding:8px 11px;border-radius:11px;background:var(--surface);border:1px solid var(--line)">
          <span style="display:block;font-size:10.5px;color:var(--muted)">Số câu đề này</span>
          <strong style="font-size:15px;color:var(--primary)">${items.length} câu</strong>
        </div>
        <div style="padding:8px 11px;border-radius:11px;background:var(--surface);border:1px solid var(--line)">
          <span style="display:block;font-size:10.5px;color:var(--muted)">Tổng gộp (${selectedList.length} đề)</span>
          <strong style="font-size:15px;color:var(--ink)">${totalSelectedQ} câu</strong>
        </div>
      </div>
      <div style="padding:8px 11px;border-radius:11px;background:var(--surface);border:1px solid var(--line);display:flex;flex-wrap:wrap;gap:5px 11px;font-size:11.5px;color:var(--ink)">
        ${typeTags.length?typeTags.map(t=>`<span>${t}</span>`).join(''):'<span style="color:var(--muted)">Chưa có câu hỏi</span>'}
      </div>
      <div style="font-size:11px;font-weight:800;color:var(--muted)">Danh sách câu hỏi (${items.length} câu · bấm vào từng câu để xem chi tiết):</div>
      <div style="display:grid;gap:6px">${sampleHtml}</div>
    </div>
    <div id="qcSideDrawerExportSlot" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line)"></div>`;
  qcDockExportButtons(true);
  drawer.querySelectorAll('.qc-side-q-card').forEach(card=>{
    const toggle=()=>{
      const detail=card.querySelector('.qc-side-q-detail');
      const clamp=card.querySelector('.qc-side-q-clamp');
      if(!detail||!clamp)return;
      const open=detail.hidden;
      detail.hidden=!open;
      clamp.style.display=open?'block':'-webkit-box';
      card.style.borderColor=open?'var(--primary)':'var(--line)';
      card.style.background=open?'color-mix(in srgb,var(--primary) 8%,var(--surface))':'var(--surface)';
    };
    card.addEventListener('click',toggle);
    card.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle();}});
  });
}
let qcMultiPointOverrides={};
window.__qcResetMultiPointOverrides=()=>{qcMultiPointOverrides={};};
const REVERSE_PRIORITY=['essay','short','truefalse','multiple'];

function qcProjectTypeCounts(project){
  const items=exportableQuestionList(project.questions);
  return TYPES.reduce((acc,tKey)=>(acc[tKey]=items.filter(q=>typeOf(q)===tKey).length,acc),{});
}

function qcCalcProjectTotal(project,basePoints,targetMax){
  const counts=qcProjectTypeCounts(project);
  const ov=qcMultiPointOverrides[String(project.id)];
  const pts=ov?{...basePoints,...ov.points}:basePoints;
  const raw=TYPES.reduce((s,tKey)=>s+(counts[tKey]||0)*(Number(pts[tKey])||0),0);
  return Number(raw.toFixed(4));
}

function getMultiScoreMismatches(){
  if(!el.multiExportModeInput?.checked)return [];
  const selected=selectedMultiExportProjects();
  if(selected.length<2)return [];
  const targetMax=Math.max(0.1,Number(el.maxScoreInput?.value)||10);
  const basePoints=readExportPoints();
  return selected.map(proj=>{
    const total=qcCalcProjectTotal(proj,basePoints,targetMax);
    const diff=Number((targetMax-total).toFixed(4));
    return {project:proj,total,targetMax,diff,counts:qcProjectTypeCounts(proj)};
  }).filter(item=>Math.abs(item.diff)>0.001);
}

function checkMultiScoreMismatches(){
  const box=document.getElementById('multiScoreMismatchBox');
  const txt=document.getElementById('multiScoreMismatchText');
  if(!box||!txt)return;
  const mismatches=getMultiScoreMismatches();
  if(!mismatches.length){
    box.hidden=true;
    return;
  }
  box.hidden=false;
  const summary=mismatches.map(m=>`• ${m.project.name||m.project.meta?.title||'Đề'}: ${m.total}/${m.targetMax}đ (${m.diff>0?'thiếu '+m.diff:'thừa '+Math.abs(m.diff)}đ)`).join(' | ');
  txt.textContent=summary;
}

function autoBalanceSingleProject(proj,targetMax,basePoints){
  const counts=qcProjectTypeCounts(proj);
  const pts={...basePoints};
  const baseTf={
    1:Math.max(0,Number(document.getElementById('tfPoint1')?.value)||0),
    2:Math.max(0,Number(document.getElementById('tfPoint2')?.value)||0),
    3:Math.max(0,Number(document.getElementById('tfPoint3')?.value)||0),
    4:Math.max(0,Number(document.getElementById('tfPoint4')?.value)||0)
  };
  let tfBreakdown={...baseTf};
  let currentTotal=TYPES.reduce((s,tKey)=>s+(counts[tKey]||0)*(Number(pts[tKey])||0),0);
  let diff=targetMax-currentTotal;
  if(Math.abs(diff)<=0.0001)return;

  for(const tKey of REVERSE_PRIORITY){
    const cnt=counts[tKey]||0;
    if(!cnt)continue;
    const oldVal=Number(pts[tKey])||0;
    const neededPerQ=oldVal+(diff/cnt);
    if(neededPerQ>=0){
      pts[tKey]=Number(neededPerQ.toFixed(6));
      if(tKey==='truefalse'){
        const ratio=[0.1,0.25,0.5,1];
        [1,2,3,4].forEach((k,i)=>{tfBreakdown[k]=Number((pts.truefalse*ratio[i]).toFixed(4));});
      }
      diff=0;
      break;
    }else{
      diff+=oldVal*cnt;
      pts[tKey]=0;
      if(tKey==='truefalse')[1,2,3,4].forEach(k=>{tfBreakdown[k]=0;});
    }
  }
  qcMultiPointOverrides[String(proj.id)]={points:pts,tfBreakdown};
}

function autoBalanceMultiScores(){
  const mismatches=getMultiScoreMismatches();
  if(!mismatches.length)return toast('Tất cả các đề đã khớp thang điểm chuẩn!');
  const targetMax=Math.max(0.1,Number(el.maxScoreInput?.value)||10);
  const basePoints=readExportPoints();
  mismatches.forEach(m=>autoBalanceSingleProject(m.project,targetMax,basePoints));
  checkMultiScoreMismatches();
  toast('Đã tự động san điểm từ cuối đề lên (Tự luận → Trả lời ngắn → Đúng/Sai → Trắc nghiệm) cho '+mismatches.length+' đề!');
}

function openMultiScoreEditorModal(){
  const selected=selectedMultiExportProjects();
  if(!selected.length)return toast('Hãy chọn ít nhất 1 đề trước.');
  const targetMax=Math.max(0.1,Number(el.maxScoreInput?.value)||10);
  const basePoints=readExportPoints();
  const baseTf={
    1:Math.max(0,Number(document.getElementById('tfPoint1')?.value)||0),
    2:Math.max(0,Number(document.getElementById('tfPoint2')?.value)||0),
    3:Math.max(0,Number(document.getElementById('tfPoint3')?.value)||0),
    4:Math.max(0,Number(document.getElementById('tfPoint4')?.value)||0)
  };

  const shell=window.__qcEnsureExportShell?.()||el.exportModal||document.body;
  document.getElementById('qcExportSideDrawerHost')?.remove();
  document.getElementById('qcMultiScoreModal')?.remove();
  const ov=document.createElement('section');
  ov.id='qcMultiScoreModal';
  ov.dataset.sourceId='multiScore';
  ov.className='settings-card export-side-drawer';
  ov.setAttribute('role','dialog');
  ov.innerHTML=`
      <button type="button" class="modal-close" aria-label="Đóng">×</button>
      <h2 style="font-family:'Be Vietnam Pro',sans-serif;font-size:18px;margin-bottom:4px;color:var(--primary)">Chỉnh điểm riêng từng đề</h2>
      <p class="auth-intro" style="margin-bottom:10px;font-size:12px">Thang điểm chuẩn: <strong>${targetMax} điểm</strong>. Chỉnh điểm bên dưới để tổng mỗi đề bằng đúng ${targetMax}.</p>
      <div id="qcMultiScoreBody" style="flex:1;overflow-y:auto;display:grid;gap:12px;padding-right:4px"></div>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px;padding-top:10px;border-top:1px solid var(--line);flex-wrap:wrap">
        <button type="button" class="button button-ghost" id="qcMultiAutoAllBtn" style="min-height:36px;padding:0 12px;font-size:11.5px">⚡ Cân bằng tất cả</button>
        <button type="button" class="button button-primary" id="qcMultiDoneBtn" style="min-height:36px;padding:0 14px;font-size:12px">Xong & Áp dụng</button>
      </div>
  `;
  (window.__qcAnimateExportShellShift||(fn=>fn()))(()=>{
    el.exportModal?.classList.add('has-side-drawer');
    shell.append(ov);
  });
  const body=ov.querySelector('#qcMultiScoreBody');
  const typeLabels={multiple:'Trắc nghiệm',truefalse:'Đúng / Sai',short:'Trả lời ngắn',essay:'Tự luận'};

  const renderRows=()=>{
    body.replaceChildren();
    selected.forEach(proj=>{
      const counts=qcProjectTypeCounts(proj);
      const ovData=qcMultiPointOverrides[String(proj.id)]||{points:{...basePoints},tfBreakdown:{...baseTf}};
      const pts={...basePoints,...ovData.points};
      const tfB={...baseTf,...ovData.tfBreakdown};

      const card=document.createElement('div');
      card.style.cssText='padding:14px;border:1px solid var(--line);border-radius:14px;background:var(--paper)';

      const calcSum=()=>TYPES.reduce((s,tKey)=>s+(counts[tKey]||0)*(Number(pts[tKey])||0),0);
      const header=document.createElement('div');
      header.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap';
      const titleEl=document.createElement('strong');
      titleEl.style.fontSize='13.5px';
      titleEl.textContent=proj.name||proj.meta?.title||'Đề thi';
      const badge=document.createElement('span');
      badge.className='count-pill';
      const updateBadge=()=>{
        const sum=Number(calcSum().toFixed(4));
        const ok=Math.abs(sum-targetMax)<=0.001;
        badge.textContent=`Tổng: ${sum} / ${targetMax}đ ${ok?'✓':'⚠️'}`;
        badge.style.background=ok?'var(--success-soft)':'var(--danger-soft)';
        badge.style.color=ok?'var(--success)':'var(--danger)';
      };
      updateBadge();
      header.append(titleEl,badge);

      const grid=document.createElement('div');
      grid.className='points-grid';
      const tfDetailBox=document.createElement('div');
      tfDetailBox.hidden=true;
      tfDetailBox.style.cssText='margin-top:10px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--surface)';

      let tfMainInp=null;
      const tfStepInps={};

      TYPES.forEach(tKey=>{
        const cnt=counts[tKey]||0;
        const lbl=document.createElement('label');
        lbl.style.opacity=cnt?'1':'0.45';
        if(tKey==='truefalse'){
          const topRow=document.createElement('span');
          topRow.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:6px';
          const txtSpan=document.createElement('span');
          txtSpan.textContent=`${typeLabels[tKey]} (${cnt} câu)`;
          const toggleBtn=document.createElement('button');
          toggleBtn.type='button';
          toggleBtn.textContent='Chi tiết ý ▾';
          toggleBtn.disabled=!cnt;
          toggleBtn.style.cssText='padding:2px 7px;font-size:10.5px;border-radius:6px;border:1px solid var(--line);background:var(--soft);color:var(--primary);font-weight:700';
          toggleBtn.addEventListener('click',()=>{
            tfDetailBox.hidden=!tfDetailBox.hidden;
            toggleBtn.textContent=tfDetailBox.hidden?'Chi tiết ý ▾':'Thu gọn ▴';
          });
          topRow.append(txtSpan,toggleBtn);
          lbl.append(topRow);
        }else{
          lbl.textContent=`${typeLabels[tKey]} (${cnt} câu)`;
        }
        const inp=document.createElement('input');
        inp.type='number';inp.min='0';inp.step='0.01';
        inp.disabled=!cnt;
        inp.value=cnt?String(Number((Number(pts[tKey])||0).toFixed(4))):'0';
        if(tKey==='truefalse')tfMainInp=inp;
        inp.addEventListener('input',()=>{
          pts[tKey]=Math.max(0,Number(inp.value)||0);
          if(tKey==='truefalse'){
            const ratio=[0.1,0.25,0.5,1];
            [1,2,3,4].forEach((k,i)=>{
              tfB[k]=Number((pts.truefalse*ratio[i]).toFixed(4));
              if(tfStepInps[k])tfStepInps[k].value=String(tfB[k]);
            });
          }
          qcMultiPointOverrides[String(proj.id)]={points:{...pts},tfBreakdown:{...tfB}};
          updateBadge();
        });
        lbl.append(inp);grid.append(lbl);
      });

      if(counts.truefalse>0){
        const tfHead=document.createElement('div');
        tfHead.style.cssText='display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:8px';
        tfHead.innerHTML='<strong style="font-size:11.5px;color:var(--primary)">Thang điểm theo số ý đúng (Đúng / Sai)</strong>';
        const splitBtn=document.createElement('button');
        splitBtn.type='button';splitBtn.className='button button-ghost';
        splitBtn.style.cssText='min-height:26px;padding:0 9px;font-size:10.5px';
        splitBtn.textContent='Chia đều';
        splitBtn.addEventListener('click',()=>{
          const totalTf=Math.max(0,Number(pts.truefalse)||0);
          [1,2,3,4].forEach(k=>{
            tfB[k]=Number(((totalTf*k)/4).toFixed(4));
            if(tfStepInps[k])tfStepInps[k].value=String(tfB[k]);
          });
          qcMultiPointOverrides[String(proj.id)]={points:{...pts},tfBreakdown:{...tfB}};
        });
        tfHead.append(splitBtn);
        const tfGrid=document.createElement('div');
        tfGrid.className='points-grid';
        [1,2,3,4].forEach(k=>{
          const sLbl=document.createElement('label');
          sLbl.textContent=`Đúng ${k} ý`;
          const sInp=document.createElement('input');
          sInp.type='number';sInp.min='0';sInp.step='0.01';
          sInp.value=String(Number((Number(tfB[k])||0).toFixed(4)));
          tfStepInps[k]=sInp;
          sInp.addEventListener('input',()=>{
            tfB[k]=Math.max(0,Number(sInp.value)||0);
            if(k===4){
              pts.truefalse=tfB[4];
              if(tfMainInp)tfMainInp.value=String(Number(pts.truefalse.toFixed(4)));
            }else{
              const startVal=tfB[k];
              const endVal=Math.max(startVal,Number(tfB[4])||0);
              if((Number(tfB[4])||0)<startVal){
                tfB[4]=endVal;
                pts.truefalse=endVal;
                if(tfMainInp)tfMainInp.value=String(Number(endVal.toFixed(4)));
                if(tfStepInps[4])tfStepInps[4].value=String(Number(endVal.toFixed(4)));
              }
              const span=4-k;
              for(let step=k+1;step<4;step++){
                const interp=Number((startVal+(endVal-startVal)*((step-k)/span)).toFixed(4));
                tfB[step]=interp;
                if(tfStepInps[step])tfStepInps[step].value=String(interp);
              }
            }
            qcMultiPointOverrides[String(proj.id)]={points:{...pts},tfBreakdown:{...tfB}};
            updateBadge();
          });
          sLbl.append(sInp);tfGrid.append(sLbl);
        });
        tfDetailBox.append(tfHead,tfGrid);
      }

      const autoOneBtn=document.createElement('button');
      autoOneBtn.type='button';autoOneBtn.className='button button-ghost';
      autoOneBtn.style.cssText='min-height:32px;padding:0 10px;font-size:11px;margin-top:10px';
      autoOneBtn.textContent='⚡ Tự cân bằng riêng đề này';
      autoOneBtn.addEventListener('click',()=>{
        autoBalanceSingleProject(proj,targetMax,pts);
        renderRows();
      });

      card.append(header,grid,tfDetailBox,autoOneBtn);
      body.append(card);
    });
  };
  renderRows();

  const close=()=>{
    checkMultiScoreMismatches();
    window.__qcCloseExportSideDrawer?.();
  };
  ov.querySelector('.modal-close').onclick=close;
  ov.querySelector('#qcMultiDoneBtn').onclick=()=>{close();toast('Đã lưu thiết lập điểm riêng cho các đề.');};
  ov.querySelector('#qcMultiAutoAllBtn').onclick=()=>{
    selected.forEach(p=>autoBalanceSingleProject(p,targetMax,basePoints));
    renderRows();
    toast('Đã tự động cân bằng tất cả các đề.');
  };
}
function qcNormalizeDob(raw){
  if(raw===null||raw===undefined||raw==='')return '';
  const now=new Date(),currentYear=now.getFullYear();
  const format=(year,month,day)=>{
    year=Number(year);month=Number(month);day=Number(day);
    if(!Number.isInteger(year)||!Number.isInteger(month)||!Number.isInteger(day)||year<1900||year>currentYear||month<1||month>12||day<1||day>31)return '';
    const date=new Date(year,month-1,day);
    if(date.getFullYear()!==year||date.getMonth()!==month-1||date.getDate()!==day)return '';
    const today=new Date(currentYear,now.getMonth(),now.getDate());
    if(date>today)return '';
    return String(day).padStart(2,'0')+'/'+String(month).padStart(2,'0')+'/'+String(year);
  };

  // Excel cells may be provided as Date objects or as serial day numbers.
  if(raw instanceof Date&&!Number.isNaN(raw.getTime())){
    return format(raw.getFullYear(),raw.getMonth()+1,raw.getDate());
  }
  if(typeof raw==='number'&&Number.isFinite(raw)){
    const serial=Math.floor(raw);
    if(serial>=20000&&serial<=80000){
      const date=new Date(Date.UTC(1899,11,30)+serial*86400000);
      return format(date.getUTCFullYear(),date.getUTCMonth()+1,date.getUTCDate());
    }
    return '';
  }

  const s=String(raw).trim();
  if(!s)return '';
  // ISO date and ISO datetime strings (often produced when a spreadsheet Date is serialized).
  let m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s].*)?$/);
  if(m)return format(m[1],m[2],m[3]);
  m=s.match(/^(\d{4})[\/\.](\d{1,2})[\/\.](\d{1,2})$/);
  if(m)return format(m[1],m[2],m[3]);
  // Vietnamese day/month/year, with an optional time suffix.
  m=s.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})(?:[ T].*)?$/);
  if(m){
    const year=m[3].length===2?(Number(m[3])>30?'19'+m[3]:'20'+m[3]):m[3];
    return format(year,m[2],m[1]);
  }
  // Numeric Excel serials are sometimes stored in localStorage as strings.
  if(/^\d{5}(?:[.,]\d+)?$/.test(s)){
    const serial=Math.floor(Number(s.replace(',','.')));
    if(serial>=20000&&serial<=80000){
      const date=new Date(Date.UTC(1899,11,30)+serial*86400000);
      return format(date.getUTCFullYear(),date.getUTCMonth()+1,date.getUTCDate());
    }
  }
  return '';
}

function qcNormalizeExcelStudentKey(value){
  return String(value||'').normalize('NFC').trim().replace(/\s+/g,' ').toLocaleLowerCase();
}

function qcFindLinkedExcelExtra(extras,studentName,classCode){
  if(!extras||typeof extras!=='object')return {};
  const nameKey=qcNormalizeExcelStudentKey(studentName);
  const classKey=qcNormalizeExcelStudentKey(classCode||'CHƯA RÕ LỚP');
  const direct=extras[String(studentName||'').normalize('NFC').trim().toLocaleLowerCase()+'|'+String(classCode||'CHƯA RÕ LỚP')];
  if(direct&&typeof direct==='object')return direct;
  for(const [key,value] of Object.entries(extras)){
    const parts=String(key).split('|');
    if(qcNormalizeExcelStudentKey(parts.shift())===nameKey&&qcNormalizeExcelStudentKey(parts.join('|'))===classKey&&value&&typeof value==='object')return value;
  }
  return {};
}

function qcGetLinkedExcelDob(extraRow){
  if(!extraRow||typeof extraRow!=='object')return '';
  const direct=qcNormalizeDob(extraRow._dob);
  if(direct)return direct;
  const entries=Object.entries(extraRow);
  const byHeader=entries.find(([column])=>/(sinh|birth|dob)/i.test(String(column||'')));
  if(byHeader){const normalized=qcNormalizeDob(byHeader[1]);if(normalized)return normalized;}
  // Fallback for older sheets whose date column was not named consistently.
  for(const [column,value] of entries){
    if(/^(stt|số thứ tự|id|mã học sinh|số báo danh)$/i.test(String(column||'').trim()))continue;
    const normalized=qcNormalizeDob(value);
    if(normalized)return normalized;
  }
  return '';
}

function qcReadPerQSecs(){
  return {
    multiple:Math.max(0,Math.floor(Number(document.getElementById('perQSecMultiple')?.value)||0)),
    truefalse:Math.max(0,Math.floor(Number(document.getElementById('perQSecTruefalse')?.value)||0)),
    short:Math.max(0,Math.floor(Number(document.getElementById('perQSecShort')?.value)||0)),
    essay:Math.max(0,Math.floor(Number(document.getElementById('perQSecEssay')?.value)||0))
  };
}

function qcCalcTotalPerQSeconds(secs=qcReadPerQSecs(),counts=questionCounts()){
  return TYPES.reduce((sum,tp)=>sum+(counts[tp]||0)*(Number(secs[tp])||0),0);
}

function qcSyncPerQInputsState(){
  const counts=questionCounts();
  const map={multiple:'perQSecMultiple',truefalse:'perQSecTruefalse',short:'perQSecShort',essay:'perQSecEssay'};
  TYPES.forEach(tp=>{
    const inp=document.getElementById(map[tp]);
    if(!inp)return;
    const hasQ=(counts[tp]||0)>0;
    inp.disabled=!hasQ;
    const lbl=inp.closest('label');
    if(lbl){lbl.style.opacity=hasQ?'1':'0.42';lbl.style.filter=hasQ?'none':'grayscale(1)';}
    if(!hasQ)inp.value='0';
  });
  qcUpdatePerQSummary();
}

function qcUpdatePerQSummary(){
  const txt=document.getElementById('perQTimerSummaryText');
  if(!txt)return;
  const totalSec=qcCalcTotalPerQSeconds();
  const durMin=Math.max(0,Number(el.durationInput?.value)||0);
  const maxSec=durMin*60;
  const fmt=s=>Math.floor(s/60)+' phút '+String(s%60).padStart(2,'0')+' giây';
  if(totalSec<=0){
    txt.textContent='Đang đặt 0s: không giới hạn riêng từng câu (chạy theo thời gian tổng).';
    return;
  }
  txt.textContent=maxSec>0
    ?`Tổng thời gian các câu: ${fmt(totalSec)} / Trần tổng thời gian: ${fmt(maxSec)}`
    :`Tổng thời gian dự kiến của cả đề: ${fmt(totalSec)} (thời gian tổng đang mở không giới hạn).`;
}

function qcHandlePerQInput(editedType){
  const counts=questionCounts();
  const map={multiple:'perQSecMultiple',truefalse:'perQSecTruefalse',short:'perQSecShort',essay:'perQSecEssay'};
  const secs=qcReadPerQSecs();

  if(editedType==='default'){
    const allowed=Math.max(0,Math.floor(Number(document.getElementById('perQSecDefault')?.value)||0));
    TYPES.forEach(tp=>{
      const inp=document.getElementById(map[tp]);
      if(inp)inp.value=(counts[tp]||0)>0?String(allowed):'0';
    });
  }else{
    const activeVals=TYPES.filter(tp=>(counts[tp]||0)>0).map(tp=>secs[tp]);
    const dInp=document.getElementById('perQSecDefault');
    if(dInp&&activeVals.length){
      const allEqual=activeVals.every(v=>v===activeVals[0]);
      dInp.value=allEqual?String(activeVals[0]):'';
    }
  }
  qcUpdatePerQSummary();
}

function qcGetLinkedExcelData(){
  const tid=currentTeacherSession()?.teacherId||'default';
  let rosters={},extras={};
  try{rosters=JSON.parse(localStorage.getItem('qc-teacher-class-rosters-v1:'+tid)||'{}')||{};}catch(e){}
  try{
    const ex=JSON.parse(localStorage.getItem('qc-teacher-student-extras-v1:'+tid)||'{}');
    const candidates=[ex&&ex.studentExtras,ex&&ex.extras,ex&&ex.data,ex].filter(value=>value&&typeof value==='object'&&!Array.isArray(value));
    extras=candidates.find(value=>Object.keys(value).length>0)||candidates[0]||{};
  }catch(e){}
  return {rosters,extras};
}

function qcRenderExportExcelChecklist(){
  const useChk=document.getElementById('useExcelRosterInput');
  const box=document.getElementById('excelRosterExpandBox');
  const host=document.getElementById('excelRosterClassChecklist');
  const statusEl=document.getElementById('exportRosterStatusText');
  const dupEl=document.getElementById('exportRosterDupNotice');
  if(!useChk||!box||!host)return;

  const {rosters,extras}=qcGetLinkedExcelData();
  const classes=Object.keys(rosters).filter(c=>Array.isArray(rosters[c])&&rosters[c].length>0).sort((a,b)=>a.localeCompare(b,'vi'));

  if(!classes.length){
    box.hidden=!useChk.checked;
    host.replaceChildren();
    if(statusEl){
      statusEl.innerHTML='Chưa có file Excel nào trong máy (hệ thống sẽ cho học sinh nhập tự do). <a href="stats.html" target="_blank" rel="noopener noreferrer" class="button button-primary" style="display:inline-flex;align-items:center;gap:5px;min-height:30px;padding:0 11px;margin-top:6px;font-size:11.5px;text-decoration:none">📥 Nhập danh sách lớp Excel tại Sổ điểm ↗</a>';
    }
    if(dupEl)dupEl.hidden=true;
    el.exportClassInput.readOnly=false;
    return;
  }

  box.hidden=!useChk.checked;
  if(!useChk.checked){
    el.exportClassInput.readOnly=false;
    el.exportClassInput.placeholder='Điền lớp để thống kê riêng cho lớp này';
    if(dupEl)dupEl.hidden=true;
    return;
  }

  const prevChecked=new Set([...host.querySelectorAll('input:checked')].map(i=>i.value));
  const savedChecked=new Set(Array.isArray(settings.selectedExcelClasses)?settings.selectedExcelClasses:[]);
  host.replaceChildren();

  classes.forEach((cls,idx)=>{
    const lbl=document.createElement('label');
    lbl.className='multi-check-item';
    lbl.style.margin='0';
    const cb=document.createElement('input');
    cb.type='checkbox';cb.value=cls;
    cb.style.cssText='width:17px;height:17px;margin:0;flex:0 0 17px;accent-color:var(--primary);cursor:pointer';
    cb.checked=prevChecked.size?prevChecked.has(cls):(savedChecked.size?savedChecked.has(cls):(idx===0));
    cb.addEventListener('change',qcUpdateExportExcelSummary);
    const sp=document.createElement('span');
    sp.textContent=(cls?'Lớp '+cls:'Chưa gắn lớp')+' ('+rosters[cls].length+' HS)';
    lbl.append(cb,sp);host.append(lbl);
  });
  if(!window.__qcRosterFocusBound){window.__qcRosterFocusBound=true;window.addEventListener('focus',()=>{if(el.exportModal&&!el.exportModal.hidden)qcRenderExportExcelChecklist();});}
  const pullDrvBtn=document.getElementById('pullRosterFromDriveBtn');
  if(pullDrvBtn&&!pullDrvBtn.dataset.bound){
    pullDrvBtn.dataset.bound='1';
    pullDrvBtn.addEventListener('click',async()=>{
      const orig=pullDrvBtn.textContent;pullDrvBtn.disabled=true;pullDrvBtn.textContent='⏳ Đang tải...';
      try{
        const token=await qcEnsureDriveToken(true);
        const tid=currentTeacherSession()?.teacherId||'GV';
        const q=encodeURIComponent(`name='QuizCraft_SoDiem_${tid}.json' and trashed=false`);
        const r=await fetch(GD_API+'/drive/v3/files?q='+q+'&fields=files(id)',{headers:{Authorization:'Bearer '+token}});
        const j=await r.json();const fId=j.files?.[0]?.id;
        if(!fId)throw new Error('Chưa thấy file sổ điểm trên Drive. Hãy bấm "Lưu mây" ở trang Sổ điểm Excel trước.');
        const dataRes=await fetch(GD_API+'/drive/v3/files/'+fId+'?alt=media',{headers:{Authorization:'Bearer '+token}});
        const data=await dataRes.json();
        if(data?.classRosters){
          const cur=qcGetLinkedExcelData();
          localStorage.setItem('qc-teacher-class-rosters-v1:'+tid,JSON.stringify({...data.classRosters,...cur.rosters}));
          localStorage.setItem('qc-teacher-student-extras-v1:'+tid,JSON.stringify({headers:data.extraColHeaders||[],data:{...(data.studentExtras||{}),...cur.extras}}));
          qcRenderExportExcelChecklist();
          toast('✅ Đã tải danh sách lớp từ Google Drive về máy này!');
        }
      }catch(err){toast(err.message||'Không tải được danh sách lớp từ Drive.');}
      finally{pullDrvBtn.disabled=false;pullDrvBtn.textContent=orig;}
    });
  }
  const expBtn=document.getElementById('openExpandRosterModalBtn');
  if(expBtn&&!expBtn.dataset.bound){
    expBtn.dataset.bound='1';
    expBtn.addEventListener('click',openExpandExcelRosterModal);
  }
  qcUpdateExportExcelSummary();
}

function openExpandExcelRosterModal(){
  if(window.__qcCloseExportSideDrawer?.('excelRoster'))return;
  const {rosters,extras}=qcGetLinkedExcelData();
  const classes=Object.keys(rosters).filter(c=>Array.isArray(rosters[c])&&rosters[c].length>0).sort((a,b)=>a.localeCompare(b,'vi'));
  if(!classes.length)return toast('Chưa có danh sách lớp Excel nào trong máy.');
  const host=document.getElementById('excelRosterClassChecklist');
  const draft=new Set([...(host?.querySelectorAll('input:checked')||[])].map(i=>i.value));
  const getGrade=c=>{const m=String(c||'').trim().match(/^(\d{1,2})/);return m?m[1]:'';};
  const grades=[...new Set(classes.map(getGrade).filter(Boolean))].sort((a,b)=>Number(a)-Number(b));
  const tr=(k,fb,v={})=>{const res=t(k,v);return res===k?fb:res;};
  const gradeOptsLocalized='<option value="">'+escapeHtml(tr('exportModal.rosterGradeAll','Tất cả khối'))+'</option>'+grades.map(g=>`<option value="${g}">${escapeHtml(tr('exportModal.rosterGradeItem','Khối '+g,{grade:g}))}</option>`).join('');

  window.__qcCloseExportSideDrawer?.('excelRoster',true);
  const ov=document.createElement('section');
  ov.id='qcExpandExcelRosterModal';
  ov.dataset.sourceId='excelRoster';
  ov.className='settings-card export-side-drawer';
  ov.setAttribute('role','dialog');
  ov.setAttribute('aria-label',tr('exportModal.rosterPickerTitle','Chọn lớp từ danh sách Excel'));
  ov.innerHTML=`
    <button type="button" class="modal-close" aria-label="Đóng">×</button>
    <h2 style="font-family:'Be Vietnam Pro',sans-serif;font-size:19px;margin-bottom:4px">${escapeHtml(tr('exportModal.rosterPickerTitle','Chọn lớp từ danh sách Excel'))}</h2>
    <p class="auth-intro" style="margin-bottom:10px;font-size:12px">${escapeHtml(tr('exportModal.rosterPickerIntro','Tích chọn 1 hoặc nhiều lớp tham gia làm bài thi này.'))}</p>
    <div style="display:flex;gap:7px;align-items:center;margin-bottom:9px;flex-wrap:wrap">
      <select id="qcExpRosterGrade" aria-label="Lọc theo khối" style="width:auto;min-width:118px;height:36px;margin:0;padding:0 26px 0 10px;font-size:12px;font-weight:750">${gradeOptsLocalized}</select>
      <input id="qcExpRosterSearch" type="search" placeholder="${escapeHtml(tr('exportModal.rosterSearchPlaceholder','Tìm tên lớp, học sinh...'))}" style="flex:1;min-width:140px;height:36px;margin:0;padding:0 11px;font-size:12px"/>
    </div>
    <div style="display:flex;gap:7px;align-items:center;justify-content:space-between;margin-bottom:9px;flex-wrap:wrap">
      <label class="button button-ghost" style="min-height:34px;padding:0 10px;font-size:11.5px;display:inline-flex;align-items:center;gap:6px;margin:0;cursor:pointer">
        <input id="qcExpRosterAll" type="checkbox" style="width:15px;height:15px;margin:0;accent-color:var(--primary)"/><span>${escapeHtml(tr('exportModal.rosterSelectAll','Chọn tất cả'))}</span>
      </label>
      <button type="button" class="button button-ghost" id="qcExpRosterDelBtn" style="min-height:34px;padding:0 10px;font-size:11.5px;border-color:rgba(239,68,68,.5);color:#fca5a5">${escapeHtml(tr('exportModal.rosterDeleteBtn','🗑️ Xóa lớp'))}</button>
    </div>
    <div id="qcExpRosterGrid" style="flex:1;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(195px,1fr));gap:8px;padding-right:4px"></div>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:12px;padding-top:10px;border-top:1px solid var(--line)">
      <span class="count-pill" id="qcExpRosterCount" style="font-size:11.5px"></span>
      <button type="button" class="button button-primary" id="qcExpRosterDoneBtn" style="min-height:38px;padding:0 16px;font-size:12.5px">${escapeHtml(tr('exportModal.rosterConfirmBtn','Xác nhận'))}</button>
    </div>`;
  const shell=window.__qcEnsureExportShell?.()||el.exportModal||document.body;
  (window.__qcAnimateExportShellShift||(fn=>fn()))(()=>{
    el.exportModal?.classList.add('has-side-drawer');
    shell.append(ov);
  });
  const grid=ov.querySelector('#qcExpRosterGrid'),gSel=ov.querySelector('#qcExpRosterGrade'),sInp=ov.querySelector('#qcExpRosterSearch'),allChk=ov.querySelector('#qcExpRosterAll'),delBtn=ov.querySelector('#qcExpRosterDelBtn'),cntEl=ov.querySelector('#qcExpRosterCount');
  const getFilteredClasses=()=>{
    const kw=String(sInp.value||'').trim().toLocaleLowerCase();
    const gr=gSel?gSel.value:'';
    return classes.filter(c=>(!gr||getGrade(c)===gr)&&(!kw||c.toLocaleLowerCase().includes(kw)||(rosters[c]||[]).some(n=>String(n).toLocaleLowerCase().includes(kw))));
  };
  const render=()=>{
    const filtered=getFilteredClasses();
    allChk.checked=filtered.length>0&&filtered.every(c=>draft.has(c));
    allChk.indeterminate=false;
    cntEl.textContent=tr('exportModal.rosterSelectedCount',`Đã chọn: ${draft.size} / ${classes.length} lớp`,{selected:draft.size,total:classes.length});
    if(delBtn){
      delBtn.disabled=draft.size===0;
      delBtn.style.opacity=draft.size===0?'0.45':'1';
      delBtn.textContent=draft.size>0?tr('exportModal.rosterDeleteBtnCount',`🗑️ Xóa lớp (${draft.size})`,{count:draft.size}):tr('exportModal.rosterDeleteBtn','🗑️ Xóa lớp');
    }
    grid.replaceChildren();
    if(!filtered.length){grid.innerHTML='<p class="field-help" style="grid-column:1/-1;text-align:center;padding:20px">'+escapeHtml(tr('exportModal.rosterEmptySearch','Không tìm thấy lớp phù hợp.'))+'</p>';return;}
    filtered.forEach(cls=>{
      const checked=draft.has(cls),names=rosters[cls]||[];
      const card=document.createElement('label');
      card.style.cssText='display:flex;align-items:flex-start;gap:10px;padding:12px;margin:0;border:1px solid '+(checked?'var(--primary)':'var(--line)')+';border-radius:12px;background:'+(checked?'color-mix(in srgb,var(--primary) 10%,var(--paper))':'var(--paper)')+';cursor:pointer';
      const cb=document.createElement('input');cb.type='checkbox';cb.checked=checked;
      cb.style.cssText='width:17px;height:17px;margin:2px 0 0;flex:none;accent-color:var(--primary)';
      cb.onchange=()=>{if(cb.checked)draft.add(cls);else draft.delete(cls);render();};
      const info=document.createElement('div');info.style.cssText='min-width:0;flex:1';
      const clsTitle=cls?tr('exportModal.rosterClassLabel','Lớp '+cls,{name:cls}):tr('exportModal.rosterUnassigned','Chưa gắn lớp');
      const stuCnt=tr('exportModal.rosterStudentsCount',names.length+' học sinh',{count:names.length});
      info.innerHTML='<strong style="display:block;font-size:13px;color:var(--ink)">'+escapeHtml(clsTitle)+'</strong><small style="display:block;margin-top:3px;color:var(--muted);font-size:11px">'+escapeHtml(stuCnt)+'</small>';
      card.append(cb,info);grid.append(card);
    });
  };
  render();
  sInp.addEventListener('input',render);
  gSel?.addEventListener('change',render);
  allChk.addEventListener('change',()=>{
    const filtered=getFilteredClasses();
    filtered.forEach(c=>allChk.checked?draft.add(c):draft.delete(c));
    render();
  });
  delBtn?.addEventListener('click',async()=>{
    const targets=[...draft];
    if(!targets.length)return;
    const ok=await new Promise(resolve=>{
      const cOv=document.createElement('div');cOv.className='modal';cOv.style.zIndex='275000';
      const listHtml=targets.map(c=>{
        const cName=c?tr('exportModal.rosterClassLabel','Lớp '+c,{name:c}):tr('exportModal.rosterUnassigned','Chưa gắn lớp');
        const cStu=tr('exportModal.rosterStudentsCount',(rosters[c]?.length||0)+' học sinh',{count:rosters[c]?.length||0});
        return '<p>• '+escapeHtml(cName)+' ('+escapeHtml(cStu)+')</p>';
      }).join('');
      cOv.innerHTML='<div class="modal-backdrop"></div><section class="settings-card project-delete-card" role="dialog" aria-modal="true" style="max-width:450px"><button type="button" class="modal-close" aria-label="Đóng">×</button><h2>'+escapeHtml(tr('rosterDelete.modalTitle','Xác nhận xóa lớp Excel'))+'</h2><p class="project-delete-intro">'+escapeHtml(tr('rosterDelete.intro',`Bạn đang chọn ${targets.length} lớp để xóa khỏi danh sách Excel:`,{count:targets.length}))+'</p><div class="project-delete-confirm-list">'+listHtml+'</div><p class="project-delete-warning">'+escapeHtml(tr('rosterDelete.warning','Thao tác này sẽ xóa toàn bộ danh sách học sinh của các lớp trên và không thể hoàn tác.'))+'</p><div class="project-delete-actions"><button type="button" class="button button-ghost" id="qcDelClsBack">'+escapeHtml(tr('rosterDelete.cancelBtn','Hủy bỏ'))+'</button><button type="button" class="button button-primary" id="qcDelClsOk" disabled style="background:#dc2626;border-color:#ef4444;color:#fff;opacity:.45;cursor:not-allowed">'+escapeHtml(tr('rosterDelete.confirmCountdown','Xác nhận xóa (5s)',{sec:5}))+'</button></div></section>';
      document.body.append(cOv);
      const okBtn=cOv.querySelector('#qcDelClsOk');let sec=5;
      const tId=setInterval(()=>{
        sec--;
        if(sec>0)okBtn.textContent=tr('rosterDelete.confirmCountdown','Xác nhận xóa ('+sec+'s)',{sec});
        else{clearInterval(tId);okBtn.disabled=false;okBtn.style.opacity='1';okBtn.style.cursor='pointer';okBtn.textContent=tr('rosterDelete.confirmReady','Xác nhận xóa');okBtn.focus();}
      },1000);
      const done=v=>{clearInterval(tId);cOv.remove();resolve(v);};
      cOv.querySelector('.modal-close').onclick=()=>done(false);
      cOv.querySelector('.modal-backdrop').onclick=()=>done(false);
      cOv.querySelector('#qcDelClsBack').onclick=()=>done(false);
      okBtn.onclick=()=>{if(!okBtn.disabled)done(true);};
    });
    if(!ok)return;
    const tid=currentTeacherSession()?.teacherId||'default';
    const rKey='qc-teacher-class-rosters-v1:'+tid;
    const eKey='qc-teacher-student-extras-v1:'+tid;
    targets.forEach(c=>{
      delete rosters[c];
      draft.delete(c);
      const idx=classes.indexOf(c);
      if(idx>=0)classes.splice(idx,1);
    });
    try{
      localStorage.setItem(rKey,JSON.stringify(rosters));
      const rawEx=JSON.parse(localStorage.getItem(eKey)||'null');
      if(rawEx&&rawEx.data){
        const targetSet=new Set(targets.map(c=>c||'CHƯA RÕ LỚP'));
        Object.keys(rawEx.data).forEach(k=>{
          const clsPart=k.split('|')[1]||'';
          if(targetSet.has(clsPart))delete rawEx.data[k];
        });
        localStorage.setItem(eKey,JSON.stringify(rawEx));
      }
    }catch(e){}
    if(Array.isArray(settings.selectedExcelClasses)){
      settings.selectedExcelClasses=settings.selectedExcelClasses.filter(c=>!targets.includes(c));
    }
    qcRenderExportExcelChecklist();
    if(!classes.length){close();toast('Đã xóa hết các lớp khỏi danh sách Excel.');return;}
    render();
    toast(`Đã xóa ${targets.length} lớp khỏi danh sách Excel.`);
  });
  const close=()=>window.__qcCloseExportSideDrawer?.();
  ov.querySelector('.modal-close').onclick=close;
  ov.querySelector('#qcExpRosterDoneBtn').onclick=()=>{
    if(host)host.querySelectorAll('input[type="checkbox"]').forEach(b=>b.checked=draft.has(b.value));
    qcUpdateExportExcelSummary();close();
  };
}

function qcUpdateExportExcelSummary(){
  const host=document.getElementById('excelRosterClassChecklist');
  const statusEl=document.getElementById('exportRosterStatusText');
  const dupEl=document.getElementById('exportRosterDupNotice');
  const useChk=document.getElementById('useExcelRosterInput');
  if(!host||!useChk?.checked)return;

  const {rosters,extras}=qcGetLinkedExcelData();
  const picked=[...host.querySelectorAll('input:checked')].map(i=>i.value);
  settings.selectedExcelClasses=picked;
  if(picked.length){
    const embRosters={},embExtras={};
    picked.forEach(cls=>{
      if(Array.isArray(rosters[cls])&&rosters[cls].length){
        embRosters[cls]=rosters[cls].slice();
        rosters[cls].forEach(rawN=>{
          const k=String(rawN||'').normalize('NFC').trim().toLocaleLowerCase()+'|'+(cls||'CHƯA RÕ LỚP');
          const ex=qcFindLinkedExcelExtra(extras,rawN,cls);
          if(ex&&Object.keys(ex).length)embExtras[k]=ex;
        });
      }
    });
    if(Object.keys(embRosters).length)settings.embeddedExcel={rosters:embRosters,extras:embExtras};
  }

  if(!picked.length){
    el.exportClassInput.readOnly=false;
    if(statusEl)statusEl.textContent='Chưa tích lớp nào (sẽ xuất như không chọn Excel).';
    if(dupEl)dupEl.hidden=true;
    return;
  }

  let totalStu=0,dupList=[];
  picked.forEach(cls=>{
    const names=rosters[cls]||[];
    totalStu+=names.length;
    const seen=new Map();
    names.forEach((n,i)=>{
      const k=String(n||'').normalize('NFC').trim().toLocaleLowerCase();
      if(!seen.has(k))seen.set(k,[]);
      const extraRow=qcFindLinkedExcelExtra(extras,n,cls);
      const dob=qcGetLinkedExcelDob(extraRow);
      seen.get(k).push({stt:i+1,name:n,dob});
    });
    seen.forEach(arr=>{
      if(arr.length>1){
        const tag=arr.map((item,idx)=>`${item.stt}. ${item.name}${item.dob?' ('+item.dob+')':''} ${String.fromCharCode(65+idx)}`).join(' | ');
        dupList.push((cls?`[Lớp ${cls}] `:'')+tag);
      }
    });
  });

  if(picked.length===1){
    el.exportClassInput.value=picked[0];
    el.exportClassInput.readOnly=true;
    if(statusEl)statusEl.textContent=`✅ Đã chọn 1 lớp: "${picked[0]}" (${totalStu} HS — tự điền lớp khi học sinh vào).`;
  }else{
    el.exportClassInput.value='';
    el.exportClassInput.placeholder=`Đã chọn ${picked.length} lớp Excel: ${picked.join(', ')}`;
    el.exportClassInput.readOnly=true;
    if(statusEl)statusEl.textContent=`✅ Đã chọn ${picked.length} lớp (${picked.join(', ')}) · Tổng ${totalStu} HS (học sinh sẽ chọn lớp từ menu).`;
  }

  if(dupEl){
    if(dupList.length){
      dupEl.hidden=false;
      dupEl.textContent=`⚠️ Phát hiện trùng tên trong lớp (sẽ hiện bảng chọn STT + ngày sinh): ${dupList.join(' ; ')}`;
    }else dupEl.hidden=true;
  }
}

async function openExportModal(){
  flushEditorAutosave();
  await save();
  const activeQuestionCount=exportableQuestionList(questions).length;
  const exportableProjectCount=projects.filter(project=>exportableQuestionList(project.questions).length>0).length;
  if(activeQuestionCount===0&&exportableProjectCount<1)return toast('Chưa có đề nào chứa câu hỏi hợp lệ để xuất. Hãy thêm ít nhất một câu hỏi.');
  qcHydratingExportModal=true;
  el.exportModal.hidden=false;
  try{
  const forceMultiExport=activeQuestionCount===0;
  const multiModeOn=true;
  if(el.multiExportModeInput)el.multiExportModeInput.checked=true;
  if(el.multiExportPanel)el.multiExportPanel.hidden=false;
  const currentHeroTitle=String(el.quizTitle?.textContent||'').trim();
  const syncedTitle=currentHeroTitle||projectName||meta.title||t('export.defaultName');
  meta.title=syncedTitle;
  settings.exportTitle=syncedTitle;
  el.exportTitleInput.value=syncedTitle;
  el.exportClassInput.value=settings.classCode||'';
  const useExcelChk=document.getElementById('useExcelRosterInput');
  if(useExcelChk){
    const {rosters:availRosters}=qcGetLinkedExcelData();
    const validSavedCls=(Array.isArray(settings.selectedExcelClasses)?settings.selectedExcelClasses:[]).filter(c=>Array.isArray(availRosters[c])&&availRosters[c].length>0);
    if(settings.useExcelRoster&&!validSavedCls.length)settings.useExcelRoster=false;
    useExcelChk.checked=settings.useExcelRoster===true;
    const expandBox=document.getElementById('excelRosterExpandBox');
    if(expandBox)expandBox.hidden=!useExcelChk.checked;
    if(!useExcelChk.dataset.bound){
      useExcelChk.dataset.bound='1';
      useExcelChk.addEventListener('change',()=>{
        settings.useExcelRoster=useExcelChk.checked;
        qcRenderExportExcelChecklist();
      });
    }
    qcRenderExportExcelChecklist();
  }
  el.teacherDisplayNameInput.value=settings.teacherDisplayName!==undefined?settings.teacherDisplayName:((currentTeacherSession()||{}).name||'');
  const curNameEl=document.getElementById('exportCurTeacherName');
  if(curNameEl)curNameEl.textContent=currentTeacherSession()?.name||currentTeacherSession()?.email||'Chưa đăng nhập';
  el.examPasswordInput.value=settings.savedExamPassword||'';el.examPasswordInput.type='password';if(el.toggleTeacherExamPasswordBtn){el.toggleTeacherExamPasswordBtn.classList.remove('is-visible');el.toggleTeacherExamPasswordBtn.setAttribute('aria-label','Hiện mật khẩu');el.toggleTeacherExamPasswordBtn.title='Hiện mật khẩu';}
  el.examAccessModeInput.value=settings.accessMode==='PRIVATE'?'PRIVATE':'PUBLIC';
  el.examLockModeInput.value=['LOCKED','LOCKED_NOW'].includes(settings.lockMode)?settings.lockMode:'UNLOCKED';
  const rawLockAt=String(settings.lockAt||settings.lockedUntil||'');
  el.examLockUntilInput.value=el.examLockModeInput.value==='LOCKED'?(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(rawLockAt)?rawLockAt:toLocalDateTimeInput(rawLockAt)):'';
  syncLockScheduleUI();
  el.updateExamAccessBtn.hidden=false;
  // Keep the control clickable even when local project metadata lost its exam ID;
  // updateExamAccessOnly can recover the ID from Supabase using this project key.
  el.updateExamAccessBtn.disabled=false;
  el.updateExamAccessBtn.title='Cập nhật quyền truy cập và thời điểm khóa trên tất cả file đã xuất của dự án này.';
  el.saveSettingsBtnExport.textContent=settings.assignmentId?'Cập nhật đề và tải file học sinh':'Tải file học sinh';
  el.antiCheatInput.checked=!!settings.antiCheat;
  el.antiCopyInput.checked=!!settings.antiCopy;
  el.antiScreenshotInput.checked=!!settings.antiScreenshot;
  if($('antiScreenshotWatermarkInput'))$('antiScreenshotWatermarkInput').checked=!!settings.antiScreenshotWatermark;
  if($('antiScreenshotSpotlightInput'))$('antiScreenshotSpotlightInput').checked=!!settings.antiScreenshotSpotlight;
  el.durationInput.value=settings.duration;el.maxScoreInput.value=settings.maxScore;
  el.answerRevealMode.value=['per-question','none'].includes(el.answerRevealMode.value)?el.answerRevealMode.value:'submit';
  if(settings.allowRetake===undefined||settings.allowRetake===null)settings.allowRetake=true;
  if($('disallowRetakeInput'))$('disallowRetakeInput').checked=(settings.allowRetake===false);
  if($('perQuestionTimerEnableInput'))$('perQuestionTimerEnableInput').checked=!!settings.perQuestionTimerEnabled;
  const pqSecs=settings.perQuestionSeconds||{multiple:0,truefalse:0,short:0,essay:0};
  if($('perQSecMultiple'))$('perQSecMultiple').value=pqSecs.multiple||0;
  if($('perQSecTruefalse'))$('perQSecTruefalse').value=pqSecs.truefalse||0;
  if($('perQSecShort'))$('perQSecShort').value=pqSecs.short||0;
  if($('perQSecEssay'))$('perQSecEssay').value=pqSecs.essay||0;
  if($('trackQuestionSpeedInput'))$('trackQuestionSpeedInput').checked=!!settings.trackQuestionSpeed;
  if($('afkWarnEnableInput'))$('afkWarnEnableInput').checked=!!settings.afkWarnEnabled;
  if($('afkWarnSecondsInput'))$('afkWarnSecondsInput').value=settings.afkWarnSeconds||45;
  if($('strictBan4Input'))$('strictBan4Input').checked=!!(settings.antiCheat&&settings.strictBan4Enabled);
  $('shuffleExamInput').checked=!!settings.shuffle;
  qcSyncPerQInputsState();
  const syncExportHelpVisibility=(ev)=>{
    const changedId=ev?.target?.id||'';
    if(el.antiCheatInput&&!el.antiCheatInput.checked){
      if(changedId==='strictBan4Input'&&$('strictBan4Input')?.checked)el.antiCheatInput.checked=true;
      else if($('strictBan4Input'))$('strictBan4Input').checked=false;
    }
    if($('antiScreenshotHelp'))$('antiScreenshotHelp').hidden=!el.antiScreenshotInput?.checked;
    if($('antiScreenshotWatermarkHelp'))$('antiScreenshotWatermarkHelp').hidden=!$('antiScreenshotWatermarkInput')?.checked;
    if($('antiScreenshotSpotlightHelp'))$('antiScreenshotSpotlightHelp').hidden=!$('antiScreenshotSpotlightInput')?.checked;
    if(!qcHydratingExportModal){
      persistExportModalDraft();
      save();
    }
    [
      ['disallowRetakeInput','disallowRetakeExpandBox'],
      ['perQuestionTimerEnableInput','perQuestionTimerBox'],
      ['trackQuestionSpeedInput','trackQuestionSpeedHelp'],
      ['afkWarnEnableInput','afkWarnBox'],
      ['strictBan4Input','strictBan4Help'],
      ['shuffleExamInput','shuffleExamHelp'],
      ['antiCheatInput','antiCheatHelp'],
      ['antiCopyInput','antiCopyHelp'],
      ['antiScreenshotInput','antiScreenshotExpandBox'],
      ['antiScreenshotWatermarkInput','antiScreenshotWatermarkHelp'],
      ['antiScreenshotSpotlightInput','antiScreenshotSpotlightHelp'],
    ].forEach(([chkId,helpId])=>{
      const c=$(chkId),h=$(helpId);if(c&&h)h.hidden=!c.checked;
    });
  };
  syncExportHelpVisibility();
  if(!el.exportModal.dataset.helpSyncBound){
    el.exportModal.dataset.helpSyncBound='1';
    el.exportModal.addEventListener('change',syncExportHelpVisibility);
    document.getElementById('togglePerQDetailBtn')?.addEventListener('click',()=>{
      const b=document.getElementById('perQDetailBox');if(!b)return;
      const origParent=b.parentElement;
      if(!origParent.id)origParent.id='qcPerQDetailOrigParent';
      window.__qcOpenExportSideDrawer(
        'perQDetail',
        'Thời gian từng loại câu',
        'Cài đặt số giây làm bài riêng cho từng dạng câu hỏi (0s = không giới hạn riêng).',
        (body,drawer)=>{
          drawer.dataset.returnParentId=origParent.id;
          b.hidden=false;
          b.style.marginTop='0';
          b.style.borderTop='0';
          b.style.paddingTop='0';
          body.append(b);
        }
      );
    });
    document.getElementById('perQSecDefault')?.addEventListener('input',()=>qcHandlePerQInput('default'));
    ['Multiple','Truefalse','Short','Essay'].forEach(nm=>{
      const tp=nm==='Truefalse'?'truefalse':nm.toLowerCase();
      document.getElementById('perQSec'+nm)?.addEventListener('input',()=>qcHandlePerQInput(tp));
    });
    el.durationInput?.addEventListener('input',()=>{
      if($('perQuestionTimerEnableInput')?.checked)qcHandlePerQInput('default');
    });
    document.getElementById('perQDistributeBtn')?.addEventListener('click',()=>{
      const durMin=Math.max(0,Number(el.durationInput?.value)||0);
      const totalQ=TYPES.reduce((s,tp)=>s+(questionCounts()[tp]||0),0);
      if(!durMin||!totalQ)return toast('Hãy nhập Thời gian làm bài tổng (> 0 phút) trước khi chia đều.');
      const each=Math.max(1,Math.floor((durMin*60)/totalQ));
      const dInp=document.getElementById('perQSecDefault');
      if(dInp)dInp.value=String(each);
      qcHandlePerQInput('default');
      toast(`Đã chia đều ${each} giây / câu cho ${totalQ} câu hỏi.`);
    });
    document.getElementById('perQSyncTotalBtn')?.addEventListener('click',()=>{
      const totalSec=qcCalcTotalPerQSeconds();
      if(totalSec<=0)return toast('Thời gian từng câu đang là 0s.');
      const mins=Math.max(1,Math.ceil(totalSec/60));
      el.durationInput.value=String(mins);
      qcUpdatePerQSummary();
      persistExportModalDraft();
      toast(`Đã cập nhật Thời gian làm bài tổng thành ${mins} phút.`);
    });
  }
  TYPES.forEach(type=>pointField(type).value=settings.points[type]);
  syncPointInputsState();
  const counts=questionCounts();
  const firstActive=TYPES.find(type=>counts[type]>0);
  if(firstActive){
    const currentTotal=allocatedExportPoints(readExportPoints(),counts);
    const maxScore=Math.max(0.1,qcParseNum(el.maxScoreInput.value,10));
    if(Math.abs(currentTotal-maxScore)>0.001){
      const downstream=TYPES.slice(TYPES.indexOf(firstActive)+1).filter(type=>counts[type]>0);
      if(!downstream.length)writePointValue(firstActive,maxScore/counts[firstActive]);
      else rebalance(firstActive);
    }
  }
  const tfB=settings.tfBreakdown||{1:0.1,2:0.25,3:0.5,4:1};
  if(counts.truefalse>0&&Number(pointField('truefalse').value)>0&&Math.abs((Number(tfB[4])||0)-Number(pointField('truefalse').value))>0.001){
    syncTfBreakdownWithMain(pointField('truefalse').value);
  }else{
    [1,2,3,4].forEach(k=>{const inp=document.getElementById('tfPoint'+k);if(inp)inp.value=tfB[k]??0;});
  }
  window.QCLiveScoreController?.onModalReady();
  renderMultiExportProjects();
  checkMultiScoreMismatches();
  if(el.saveSettingsBtnExport)el.saveSettingsBtnExport.textContent=forceMultiExport?'Xuất bộ nhiều đề':(settings.assignmentId?'Cập nhật đề và tải file học sinh':'Tải file học sinh');
  window.__qcEnsureExportShell?.();
  if(multiModeOn)setTimeout(()=>renderMultiProjectSidePreview(activeProjectId),10);
  el.exportTitleInput.focus();
  }finally{
    qcHydratingExportModal=false;
  }
}
function saveExportSettings(delivery){
  if(!currentTeacherSession()){toast('Hãy đăng nhập tài khoản giáo viên trước khi xuất đề để liên kết đúng mã giáo viên và lưu thống kê.');return;}
  const title=el.exportTitleInput.value.trim()||String(el.quizTitle?.textContent||'').trim()||t('export.defaultName');
  meta.title=title;
  projectName=title;
  if(el.quizTitle)el.quizTitle.textContent=title;
  renderProjects();
  const exportClassCode=String(el.exportClassInput.value||'').normalize('NFC').trim();
  if(exportClassCode.length>30||/[\u0000-\u001f\u007f<>]/.test(exportClassCode)){toast('Tên lớp tối đa 30 ký tự và không chứa ký tự điều khiển.');el.exportClassInput.focus();return;}
  const lockMode=['LOCKED','LOCKED_NOW'].includes(el.examLockModeInput.value)?el.examLockModeInput.value:'UNLOCKED';
  let lockedUntil='';
  try{lockedUntil=parseScheduledLock(lockMode,String(el.examLockUntilInput.value||'').trim());}
  catch(error){toast(error.message);if(lockMode==='LOCKED')el.examLockUntilInput.focus();return;}
  const examPassword=String(el.examPasswordInput.value||'');
  if(examPassword.length>128)return toast('Mật khẩu tối đa 128 ký tự.');
  settings={...settings,exportTitle:title,savedExamPassword:examPassword,duration:Math.max(0,Math.min(600,Number(el.durationInput.value)||0)),
    maxScore:Math.max(1,Number(el.maxScoreInput.value)||10),
    answerReveal:['per-question','none'].includes(el.answerRevealMode.value)?el.answerRevealMode.value:'submit',
    allowRetake:!$('disallowRetakeInput')?.checked,
    retakeTargetEnabled:false,
    retakeTargetScore:8,
    perQuestionTimerEnabled:!!$('perQuestionTimerEnableInput')?.checked,
    perQuestionSeconds:qcReadPerQSecs(),
    trackQuestionSpeed:!!$('trackQuestionSpeedInput')?.checked,
    afkWarnEnabled:!!$('afkWarnEnableInput')?.checked,
    afkWarnSeconds:Math.max(10,Math.floor(Number($('afkWarnSecondsInput')?.value)||45)),
    strictBan4Enabled:!!(el.antiCheatInput.checked&&$('strictBan4Input')?.checked),
    shuffle:$('shuffleExamInput').checked,
    classCode:exportClassCode,teacherDisplayName:String(el.teacherDisplayNameInput.value||'').normalize('NFC').trim(),accessMode:el.examAccessModeInput.value==='PRIVATE'?'PRIVATE':'PUBLIC',
    lockMode:lockMode,lockAt:lockedUntil,antiCheat:!!el.antiCheatInput.checked,
    antiCopy:!!el.antiCopyInput.checked,antiScreenshot:!!el.antiScreenshotInput.checked,antiScreenshotWatermark:!!document.getElementById('antiScreenshotWatermarkInput')?.checked,antiScreenshotSpotlight:!!document.getElementById('antiScreenshotSpotlightInput')?.checked,
        tfBreakdown:{
      1:Math.max(0,Number(document.getElementById('tfPoint1')?.value)||0),
      2:Math.max(0,Number(document.getElementById('tfPoint2')?.value)||0),
      3:Math.max(0,Number(document.getElementById('tfPoint3')?.value)||0),
      4:Math.max(0,Number(document.getElementById('tfPoint4')?.value)||0)
    },
    tfBreakdownMode:window.QCLiveScoreController?.getMode?.()||settings.tfBreakdownMode||'bgd',
    points:Object.fromEntries(TYPES.map(type=>[type,Math.max(0,Number(pointField(type).value)||0)]))};
  if(examPassword.length>128)return toast('Mật khẩu tối đa 128 ký tự.');
  const exportOptions={teacherDisplayName:settings.teacherDisplayName||'',examPassword:examPassword};
  if(el.multiExportModeInput&&el.multiExportModeInput.checked){
    if(delivery==='online'){toast('Chế độ nhiều đề hiện xuất thành một file HTML để tải về.');return;}
    const selected=selectedMultiExportProjects();
    if(selected.length<1){toast('Hãy chọn ít nhất 1 đề có nội dung hợp lệ để xuất.');return;}
    awaitExportMultiple(title,exportOptions,selected);
    return;
  }
  if(exportableQuestionList(questions).length===0){
    toast('Đề hiện tại chưa có câu hỏi hợp lệ nên không thể xuất. Hãy thêm ít nhất một câu hỏi có nội dung.');
    return;
  }
  awaitExport(title,delivery==='online'?'online':'download',exportOptions);
}
async function updateExamAccessOnly(){
  if(!currentTeacherSession())return toast('Hãy đăng nhập giáo viên trước.');
  const teacher=currentTeacherSession();
  let examId=String(settings.assignmentId||'').trim();
  const savedOwner=String(settings.assignmentOwnerId||'');
  let savedProjectKey=String(activeProjectId||settings.projectKey||'');
  if(savedOwner&&savedOwner!==String(teacher.teacherId||'')){
    return toast('Mã đề này thuộc tài khoản giáo viên khác. Không thể cập nhật.');
  }
  if(savedProjectKey&&savedProjectKey!==String(activeProjectId||'')){
    return toast('Mã đề đang liên kết với dự án khác. Hãy mở đúng dự án hoặc xuất đề mới cho dự án này.');
  }
  try{
    const lookup=await appsScriptJsonpDirect({action:'findProjectExam',teacherId:String(teacher.teacherId||''),projectKey:savedProjectKey,examId:examId});
    if(lookup&&!lookup.ok)throw new Error(lookup.error||'Không xác định được đúng đề cần cập nhật.');
    if(lookup&&lookup.ok&&lookup.found&&lookup.examId){
      const serverExamId=String(lookup.examId);
      if(examId&&examId!==serverExamId)console.warn('[Quiz Craft] Đồng bộ lại mã đề cục bộ theo mã chuẩn trên máy chủ.');
      examId=serverExamId;
      if(lookup.projectKey)savedProjectKey=String(lookup.projectKey);
      settings.assignmentId=examId;settings.assignmentOwnerId=String(teacher.teacherId||'');settings.projectKey=savedProjectKey;
      await save();
    }else if(!examId){
      return toast('Chưa tìm thấy đề đã đăng ký cho dự án đang mở. Hãy kiểm tra đã chọn đúng dự án và tài khoản giáo viên dùng khi xuất đề.');
    }
  }catch(error){
    return toast('Không tìm lại được mã đề trên máy chủ: '+(error&&error.message||'lỗi kết nối'));
  }
  if(!examId)return toast('Dự án này chưa có đề được đăng ký trên máy chủ. Hãy xuất đề một lần rồi cập nhật.');

  const mode=el.examAccessModeInput.value==='PRIVATE'?'PRIVATE':'PUBLIC';
  const lockMode=['LOCKED','LOCKED_NOW'].includes(el.examLockModeInput.value)?el.examLockModeInput.value:'UNLOCKED';
  let lockedUntil='';
  try{lockedUntil=parseScheduledLock(lockMode,String(el.examLockUntilInput.value||'').trim());}
  catch(error){toast(error.message);if(lockMode==='LOCKED')el.examLockUntilInput.focus();return;}
  const classCode=String(el.exportClassInput.value||'').normalize('NFC').trim();
  if(classCode.length>30||/[\u0000-\u001f\u007f<>]/.test(classCode)){toast('Tên lớp tối đa 30 ký tự và không chứa ký tự điều khiển.');el.exportClassInput.focus();return;}

  const originalText=el.updateExamAccessBtn.textContent;
  const register=()=>appsScriptJsonp(teacherApiParams({action:'registerExam',examId:examId,
    projectKey:savedProjectKey||activeProjectId,examTitle:el.exportTitleInput.value.trim()||meta.title||projectName,
    classCode:classCode,questionCount:questions.length,maxScore:settings.maxScore||10,
    teacherName:String(el.teacherDisplayNameInput.value||'').trim()||teacher.name||'',teacherEmail:teacher.email||'',
    accessMode:mode,lockMode:lockMode,lockAt:lockedUntil,lockAtMs:lockedUntil?Date.parse(lockedUntil):0,lockedUntil:'',clearLock:true,updateOnly:true}));
  try{
    el.updateExamAccessBtn.disabled=true;
    el.updateExamAccessBtn.textContent='Đang cập nhật...';
    const result=await register();
    if(!result||!result.ok)throw new Error(result&&result.error||'Máy chủ không xác nhận cập nhật.');
    if(String(result.examId||examId)!==examId)throw new Error('Máy chủ trả về mã đề khác. Đã dừng để tránh cập nhật nhầm đề.');
    settings.assignmentId=examId;settings.assignmentOwnerId=String(teacher.teacherId||'');
    settings.classCode=classCode;settings.accessMode=mode;settings.lockMode=lockMode;
    settings.lockAt=lockedUntil;delete settings.lockedUntil;settings.projectKey=String(result.projectKey||savedProjectKey||activeProjectId);
    settings.antiCopy=!!el.antiCopyInput.checked;settings.antiScreenshot=!!el.antiScreenshotInput.checked;
    await save();
    const updatedCount=Math.max(1,Number(result.updatedExamCount)||1);
    const updateMessage=lockMode==='LOCKED_NOW'?'Đã khóa đề ngay lập tức.':lockMode==='LOCKED'?'Đã cập nhật thời điểm tự động khóa đề.':'Đã cập nhật và gỡ lịch khóa đề.';
    toast(updateMessage+(updatedCount>1?' Đã áp dụng cho '+updatedCount+' file của đề.':''));
  }catch(e){toast(e.message||'Không cập nhật được đề.');}
  finally{
    el.updateExamAccessBtn.textContent=originalText||'Cập nhật';
    el.updateExamAccessBtn.disabled=false;
  }
}
async function awaitExport(title,delivery,exportOptions={}){
  window.__qcSetAllExportBtnsBusy?.(true,el.saveSettingsBtnExport);
  try{
    const items=exportableQuestionList(questions);
    if(!items.length)throw new Error('Đề chưa có câu hỏi hợp lệ nên không thể xuất.');
    await save();
    const result=await exportStudentFile(items,title,{...settings,...exportOptions,examPassword:delivery==='online'?'':String(exportOptions.examPassword||''),theme:document.body.dataset.theme||'dark',publishOnline:delivery==='online'});
    qcWriteExportSelection('single',[activeProjectId]);
    el.exportModal.hidden=true;
    if(delivery==='online'){
      try{await navigator.clipboard.writeText(result);}catch(e){}
      await window.prompt('Link bài tập trực tuyến (đã thử sao chép vào clipboard):',result);
      toast('Đã tạo link bài tập trực tuyến.');
    }else{showExportSuccessModal(title+' · gồm 1 đề · '+items.length+' câu hỏi');if(window.__qcExportRegistrationWarning){setTimeout(()=>toast(window.__qcExportRegistrationWarning),900);window.__qcExportRegistrationWarning='';}}
  }catch(e){toast((e&&e.message)?'Không xuất được: '+e.message:t('export.failed'));}
  finally{window.__qcSetAllExportBtnsBusy?.(false);}
}

