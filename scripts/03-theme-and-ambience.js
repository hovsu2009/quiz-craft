/* ============================================================
   Quiz Craft — Chủ đề, đồng hồ, thời tiết, cảnh nền và hiệu ứng giao diện
   Phần 03 / 12. Nạp theo đúng thứ tự trong README.md.
   ============================================================ */

function applyMeta(){el.quizTitle.textContent=meta.title;el.quizDescription.textContent=meta.description;}
const QC_CUSTOM_BG_KEY='quiz-craft-custom-theme-bg-v1';
let qcCustomThemeBg='',qcThemeMode='dark',qcAutoThemeTimer=0,qcRealtimeWeather=null;
try{qcCustomThemeBg=localStorage.getItem(QC_CUSTOM_BG_KEY)||'';}catch(e){}
function buildRealMoonPhaseSvg(date=new Date()){
  const synodic=29.53058867;
  const daysSinceNew=(date.getTime()-Date.UTC(2000,0,6,18,14,0))/86400000;
  const phase=((daysSinceNew%synodic)+synodic)%synodic/synodic;
  const r=42,cx=50,cy=50,waxing=phase<=0.5,k=Math.cos(phase*2*Math.PI);
  const rx=Math.max(0.5,Math.abs(k)*r);
  const sweepOuter=waxing?1:0,sweepInner=(phase<0.25||(phase>0.5&&phase<0.75))?0:1;
  const path=(phase<0.02||phase>0.98)?'':`M ${cx} ${cy-r} A ${r} ${r} 0 0 ${sweepOuter} ${cx} ${cy+r} A ${rx} ${r} 0 0 ${sweepInner} ${cx} ${cy-r} Z`;
  return `<svg viewBox="0 0 100 100" width="100%" height="100%"><defs><radialGradient id="qcMoonLit" cx="38%" cy="32%" r="68%"><stop offset="0%" stop-color="#ffffff"/><stop offset="32%" stop-color="#fef9c3"/><stop offset="72%" stop-color="#fde047"/><stop offset="100%" stop-color="#eab308"/></radialGradient><clipPath id="qcMoonClip">${path?`<path d="${path}"/>`:'<circle cx="0" cy="0" r="0"/>'}</clipPath></defs><circle cx="${cx}" cy="${cy}" r="${r}" fill="rgba(254,240,138,0.045)"/><g clip-path="url(#qcMoonClip)"><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#qcMoonLit)"/><ellipse cx="38" cy="36" rx="9" ry="6" transform="rotate(-20 38 36)" fill="rgba(180,83,9,0.14)"/><ellipse cx="64" cy="48" rx="11" ry="8" transform="rotate(15 64 48)" fill="rgba(180,83,9,0.13)"/><circle cx="52" cy="68" r="6" fill="rgba(180,83,9,0.16)"/><circle cx="72" cy="34" r="4.5" fill="rgba(180,83,9,0.15)"/><circle cx="28" cy="56" r="5" fill="rgba(180,83,9,0.14)"/><circle cx="58" cy="24" r="3.5" fill="rgba(255,255,255,0.45)"/></g>${path?`<path d="${path}" fill="none" stroke="rgba(255,251,235,0.65)" stroke-width="0.9"/>`:''}</svg>`;
}
let qcBreakTargetMs=Number(localStorage.getItem('qc-teacher-break-ms')||0)||0;
function qcWeatherBadge(code,isDay){
  if(code>=95&&code<=99)return '⛈️';
  if((code>=51&&code<=67)||(code>=80&&code<=82))return '🌧️';
  if(code===45||code===48)return '🌫️';
  if(code>=1&&code<=3)return isDay?'⛅':'☁️';
  return isDay?'☀️':'🌙';
}
function playChillBreakMelody(){
  if(!soundOn)return()=>{};
  try{
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return()=>{};
    const ctx=new C();
    // Hợp âm Lo-fi / Music Box ấm áp (Fmaj7 -> Em7 -> Dm7 -> Cmaj7) lặp lại nhẹ nhàng
    const progression=[
      [349.23,440.00,523.25,659.25],
      [329.63,392.00,493.88,587.33],
      [293.66,349.23,440.00,523.25],
      [261.63,329.63,392.00,493.88]
    ];
    let step=0,stopped=false;
    const playChord=()=>{
      if(stopped)return;
      const chord=progression[step%progression.length];
      step++;
      const now=ctx.currentTime;
      chord.forEach((freq,idx)=>{
        const at=now+idx*0.26;
        const osc=ctx.createOscillator(),gain=ctx.createGain();
        osc.type='sine';
        osc.frequency.setValueAtTime(freq,at);
        gain.gain.setValueAtTime(0.0001,at);
        gain.gain.exponentialRampToValueAtTime(0.055,at+0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001,at+2.4);
        osc.connect(gain);gain.connect(ctx.destination);
        osc.start(at);osc.stop(at+2.5);
      });
    };
    playChord();
    const iv=setInterval(playChord,3200);
    return()=>{stopped=true;clearInterval(iv);try{ctx.close();}catch(e){}};
  }catch(e){return()=>{};}
}
function showTeacherBreakModal(){
  if(document.getElementById('qcBreakAlarmModal'))return;
  const stopMusic=playChillBreakMelody();
  const overlay=document.createElement('div');overlay.id='qcBreakAlarmModal';overlay.className='modal';overlay.style.zIndex='250000';
  overlay.innerHTML=`<div class="modal-backdrop"></div><section class="settings-card" role="dialog" aria-modal="true" style="text-align:center;max-width:430px">
    <div style="font-size:42px;margin-bottom:8px">☕🌿</div>
    <h2 style="font-family:'Be Vietnam Pro',sans-serif;margin-bottom:8px">Đã đến giờ nghỉ ngơi rồi!</h2>
    <p class="auth-intro" style="margin-bottom:18px">Thầy/cô đã làm việc tập trung rồi. Hãy đứng dậy vươn vai, uống một ngụm nước và thư giãn mắt vài phút nhé!</p>
    <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
      <button type="button" class="button button-ghost" id="qcSnoozeBreakBtn">Nhắc lại sau 10 phút</button>
      <button type="button" class="button button-primary" id="qcDismissBreakBtn">Đã hiểu, cảm ơn!</button>
    </div>
  </section>`;
  document.body.append(overlay);
  const close=()=>{stopMusic();overlay.remove();};
  overlay.querySelector('#qcDismissBreakBtn').addEventListener('click',close);
  overlay.querySelector('#qcSnoozeBreakBtn').addEventListener('click',()=>{
    qcBreakTargetMs=Date.now()+10*60000;
    try{localStorage.setItem('qc-teacher-break-ms',String(qcBreakTargetMs));}catch(e){}
    close();toast('Đã hẹn nhắc nghỉ ngơi lại sau 10 phút.');
  });
}
let qcBreakDraftTime='';
function openTeacherBreakSetupModal(){
  const old=document.getElementById('qcBreakSetupModal');if(old)old.remove();
  const overlay=document.createElement('div');overlay.id='qcBreakSetupModal';overlay.className='modal';overlay.style.zIndex='240000';
  const defDate=new Date(Math.max(Date.now()+15*60000,qcBreakTargetMs||0));
  const fallbackTime=String(defDate.getHours()).padStart(2,'0')+':'+String(defDate.getMinutes()).padStart(2,'0');
  const defTime=qcBreakDraftTime||fallbackTime;
  overlay.innerHTML=`<div class="modal-backdrop"></div><section class="settings-card" role="dialog" aria-modal="true" style="max-width:420px">
    <button type="button" class="modal-close" aria-label="Đóng">×</button>
    <h2 style="font-family:'Be Vietnam Pro',sans-serif">Hẹn giờ nghỉ ngơi</h2>
    <p class="auth-intro">Chọn thời điểm trong tương lai để hệ thống nhắc bạn tạm dừng soạn đề và thư giãn.</p>
    <div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:14px">
      <button type="button" class="button button-ghost" data-add-min="15" style="min-height:34px;padding:0 10px;font-size:11.5px">+15 phút</button>
      <button type="button" class="button button-ghost" data-add-min="30" style="min-height:34px;padding:0 10px;font-size:11.5px">+30 phút</button>
      <button type="button" class="button button-ghost" data-add-min="45" style="min-height:34px;padding:0 10px;font-size:11.5px">+45 phút</button>
      <button type="button" class="button button-ghost" data-add-min="60" style="min-height:34px;padding:0 10px;font-size:11.5px">+1 giờ</button>
    </div>
    <label for="qcBreakTimeInput">Giờ nhắc nghỉ ngơi (hôm nay / ngày mai)</label>
    <input id="qcBreakTimeInput" type="time" value="${defTime}" style="height:44px;margin-top:7px;padding:0 12px"/>
    <div style="display:flex;gap:9px;margin-top:18px">
      ${qcBreakTargetMs>Date.now()?'<button type="button" class="button button-ghost" id="qcClearBreakBtn" style="flex:1;color:var(--danger);border-color:var(--danger)">Tắt hẹn giờ</button>':''}
      <button type="button" class="button button-primary" id="qcSaveBreakBtn" style="flex:1">Lưu giờ nghỉ</button>
    </div>
  </section>`;
  document.body.append(overlay);
  const timeInp=overlay.querySelector('#qcBreakTimeInput');
  timeInp.addEventListener('input',()=>{qcBreakDraftTime=timeInp.value;});
  const close=()=>overlay.remove();
  overlay.querySelector('.modal-close').addEventListener('click',close);
  overlay.querySelector('.modal-backdrop').addEventListener('click',close);
  overlay.querySelectorAll('[data-add-min]').forEach(b=>b.addEventListener('click',()=>{
    const d=new Date(Date.now()+Number(b.dataset.addMin)*60000);
    timeInp.value=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
    qcBreakDraftTime=timeInp.value;
  }));
  overlay.querySelector('#qcClearBreakBtn')?.addEventListener('click',()=>{
    qcBreakTargetMs=0;qcBreakDraftTime='';try{localStorage.removeItem('qc-teacher-break-ms');}catch(e){}
    close();toast('Đã tắt hẹn giờ nghỉ ngơi.');
  });
  overlay.querySelector('#qcSaveBreakBtn').addEventListener('click',()=>{
    const val=overlay.querySelector('#qcBreakTimeInput').value;
    if(!val)return toast('Hãy chọn giờ hợp lệ.');
    const [hh,mm]=val.split(':').map(Number);
    const target=new Date();target.setHours(hh,mm,0,0);
    if(target.getTime()<=Date.now())target.setDate(target.getDate()+1);
    qcBreakTargetMs=target.getTime();
    try{localStorage.setItem('qc-teacher-break-ms',String(qcBreakTargetMs));}catch(e){}
    close();toast('Đã hẹn giờ nghỉ ngơi lúc '+String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0')+'!');
  });
}
let qcClockSpeechIdx=0,qcClockHovered=false;
function buildClockSpeechLines(now){
  const h=now.getHours(),m=now.getMinutes(),s=now.getSeconds();
  const hh=String(h).padStart(2,'0'),mm=String(m).padStart(2,'0'),ss=String(s).padStart(2,'0');
  const nextH=(h+1)%24,minsToNextH=60-m;
  const qCount=Array.isArray(questions)?questions.length:0;

  const generalLines=[
    `Còn ${minsToNextH} phút nữa thôi là tới ${String(nextH).padStart(2,'0')}:00 rồi nè ⏳`,
    `Bây giờ là ${hh}:${mm}:${ss} rồi đó ⏰`,
    `Cần tui làm gì giúp không? Bấm vào tui để hẹn giờ nghỉ nhé ✨`,
    `Mẹo hay: Bạn có thể chọn "Giao diện: Tùy chọn" để cài ảnh hoặc cả VIDEO làm nền web đó! 🎬`,
    `Bật mí: Nếu dùng video nền, nút loa lắc lư bên trái giúp chỉnh âm lượng và ấn đúp để tắt tiếng 🔊`,
    `Mẹo nhỏ: Đặt con trỏ vào ô câu hỏi, đáp án A/B/C/D hoặc từng ý Đúng/Sai rồi nhấn Ctrl+V là dán ảnh siêu tốc! 🖼️`,
    `Bạn biết chưa? Khi học sinh nộp bài xong và treo máy 10 giây, các con số điểm sẽ nhảy xuống ngắm sao băng vui lắm 🌠`,
    `Bật mí: Bấm nút "Xem nhanh đáp án" ở cột bên phải để xem bảng tổng hợp đáp án 10 câu/hàng cực gọn 📋`,
    `Mẹo hay: Ở mục "Nhập đề tự động (JSON)", gửi file PDF cho ChatGPT/Gemini là tự tách thành từng mã đề riêng luôn 🤖`,
    `Bạn có thể gõ thẳng công thức như H2O, x^2, 1/2 hay -> và web sẽ tự định dạng hóa học/toán học đẹp mắt 🧪`,
    `Bật mí: Bấm vào từng ô trong bảng chi tiết học sinh (ở mục Thống kê) sẽ mở rộng giải thích từng chỉ số đó 📊`,
    `Mẹo nhỏ: Khi xuất bài tập, bạn có thể tích "Chọn nhiều đề để xuất chung" để gộp nhiều mã đề vào 1 file duy nhất 📦`,
    `Bạn biết chưa? Hình dáng Mặt trăng ở góc trên bên phải luôn khớp với tuần trăng thật ngoài đời vào đúng đêm nay 🌕`,
    `Mẹo hay: Bấm trực tiếp vào tiêu đề lớn của đề thi ở phía trên để sửa tên đề ngay tại chỗ ✏️`,
    `Bật mí: Trong phần Xuất bài tập, bấm "Chi tiết ý ▾" ở mục Đúng/Sai để tùy chỉnh điểm từng nấc 1–2–3–4 ý đúng 🎯`,
    `Thầy/cô soạn đề tập trung quá, nhớ uống ngụm nước nha 💧`,
    `Muốn đặt chuông nhắc giải lao có nhạc Lo-fi chill thì cứ bấm vào đồng hồ nhé ☕🎶`,
    `Ngồi lâu dễ mỏi vai gáy lắm, vươn vai nhẹ một cái nào 🙆‍♂️`,
    `Chớp mắt 5 giây cho đỡ mỏi mắt nhìn màn hình nha 👀`,
    `Tui đang lơ lửng canh giờ cho thầy/cô đây 🛸`,
    `Một tách trà ấm hay ly nước lọc lúc này là hết sảy 🍵`,
    `Đừng quên lưu ý cân đối mức độ Nhận biết – Thông hiểu – Vận dụng nhé 📊`,
    `Cứ bình tĩnh soạn từng câu, chất lượng quan trọng hơn số lượng mà 🌟`,
    `Hít sâu một hơi rồi thở ra thật chậm nào... thư giãn chưa? 🌿`,
    `Đang có ${qCount} câu hỏi trong bộ đề rồi, cố lên nhé! 💪`,
    `Tui không biết mệt đâu, nhưng thầy/cô thì nhớ giữ sức khỏe nha 💙`,
    `Mỗi đề thi hay là một hành trình khám phá kiến thức thú vị 🚀`,
    `Nếu thấy mỏi tay thì đặt hẹn giờ 15 phút nữa nghỉ giải lao đi nào ⏱️`,
    `Thời gian trôi nhanh thật, mới đó đã ${hh} giờ ${mm} phút rồi ⌛`,
    `Bầu trời hôm nay đẹp nhỉ, thử di chuột chạm vào phi hành gia hay mặt trăng xem! ✨`,
    `Tui luôn ở góc phải này đồng hành cùng thầy/cô 🫡`,
    `Thẳng lưng lên nào, ngồi đúng tư thế để bảo vệ cột sống nhé 🪑`,
    `Cần tui đếm ngược tới giờ nghỉ không? Bấm vào đây chọn giờ nhé 🔔`,
    `Làm một ngụm nước đi nào, não bộ rất thích nước đó 🧠💦`,
    `Sắp hết ${minsToNextH} phút nữa là tròn ${String(nextH).padStart(2,'0')} giờ rồi đó! 🎯`
  ];

  const timeMoodLines=[];
  if(h>=5&&h<11){
    timeMoodLines.push(
      `Chào buổi sáng! Chúc thầy/cô một ngày tràn đầy năng lượng 🌅`,
      `Sáng sớm tinh mơ soạn đề là đầu óc minh mẫn nhất luôn ☀️`,
      `Thầy/cô đã ăn sáng chưa đó? Đừng để bụng đói làm việc nha 🥖`,
      `Nắng ban mai lên rồi, chúc cả ngày dạy tốt học tốt nhé 🌻`
    );
  }else if(h>=11&&h<14){
    timeMoodLines.push(
      `Đã ${hh}:${mm} trưa rồi, sắp tới giờ ăn trưa và chợp mắt nghỉ ngơi đó 🍱`,
      `Buổi trưa nắng gắt, nhớ nghỉ ngơi chút lấy sức cho buổi chiều nha ☀️`,
      `Bụng réo chưa thầy/cô ơi? Đặt hẹn giờ nghỉ trưa đi nào 🍜`,
      `Ngủ trưa 15–20 phút giúp buổi chiều tỉnh táo gấp đôi luôn 😴`
    );
  }else if(h>=14&&h<18){
    timeMoodLines.push(
      `Buổi chiều êm ả rồi, làm thêm vài câu nữa là hoàn thành mục tiêu 🌇`,
      `Chiều tà gió mát, vừa nhâm nhi chút gì đó vừa soạn đề thì tuyệt 🧋`,
      `Cố gắng hoàn thiện nốt bộ đề trước khi trời tối nhé thầy/cô 🌤️`,
      `Đàn chim ngoài trời cũng sắp bay về tổ rồi kìa 🕊️`
    );
  }else if(h>=18&&h<22){
    timeMoodLines.push(
      `Tối rồi đó (${hh}:${mm}), thầy/cô đã ăn tối chưa? 🍲`,
      `Màn đêm buông xuống rồi, bật chế độ giao diện tối cho dịu mắt nhé 🌙`,
      `Buổi tối yên tĩnh rất hợp để tập trung, nhưng đừng thức khuya quá nha ✨`,
      `Ngắm sao băng bay ngoài nền trời một chút cho thư giãn nào 🌠`
    );
  }else{
    timeMoodLines.push(
      `Khuya rồi (${hh}:${mm})! Thầy/cô nhớ nghỉ ngơi sớm giữ gìn sức khỏe nhé 🌌`,
      `Phi hành gia ngoài vũ trụ cũng chuẩn bị đi ngủ rồi đó 🧑‍🚀💤`,
      `Đêm muộn rồi, bấm vào tui đặt chuông 10 phút nữa đi ngủ thôi nào 🛌`,
      `Thức khuya hại mắt lắm, hoàn thành nốt câu này rồi nghỉ ngơi nha 🌙`,
      `Cả vũ trụ đang ngủ say, chỉ còn tui với thầy/cô thức thôi 🤫✨`
    );
  }

  const pool=[...timeMoodLines,...generalLines];
  if(qcBreakTargetMs>Date.now()){
    const remainMin=Math.max(1,Math.ceil((qcBreakTargetMs-Date.now())/60000));
    const bd=new Date(qcBreakTargetMs);
    const bTime=`${String(bd.getHours()).padStart(2,'0')}:${String(bd.getMinutes()).padStart(2,'0')}`;
    pool.unshift(
      `Còn ${remainMin} phút nữa là tới giờ nghỉ ngơi (${bTime}) rồi ☕🌿`,
      `Ráng thêm ${remainMin} phút nữa thôi, chuông giải lao lúc ${bTime} sắp reo rồi! 🎶`,
      `Mục tiêu nghỉ ngơi lúc ${bTime} chỉ còn cách ${remainMin} phút nữa thôi 💪☕`
    );
  }
  return pool;
}
function getDayPartBadge(hour){
  if(hour>=5&&hour<11)return '🌅 Buổi sáng';
  if(hour>=11&&hour<14)return '☀️ Buổi trưa';
  if(hour>=14&&hour<18)return '🌇 Buổi chiều';
  if(hour>=18&&hour<22)return '🌙 Buổi tối';
  return '🌌 Nửa đêm';
}
function updateSkyClockPill(){
  const c=document.getElementById('qcLiveClock'),dpEl=document.getElementById('qcDayPartBadge'),bEl=document.getElementById('qcBreakBadge'),spEl=document.getElementById('qcClockSpeech');
  if(!c)return;
  const now=new Date();
  c.textContent=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0')+':'+String(now.getSeconds()).padStart(2,'0');
  if(dpEl)dpEl.textContent=getDayPartBadge(now.getHours());
  if(spEl&&qcClockHovered){
    const lines=buildClockSpeechLines(now);
    spEl.textContent=lines[qcClockSpeechIdx%lines.length];
  }
  if(qcBreakTargetMs>0){
    if(Date.now()>=qcBreakTargetMs){
      qcBreakTargetMs=0;try{localStorage.removeItem('qc-teacher-break-ms');}catch(e){}
      if(bEl)bEl.hidden=true;
      showTeacherBreakModal();
    }else if(bEl){
      const bd=new Date(qcBreakTargetMs);
      bEl.hidden=false;
      bEl.textContent='☕ Nghỉ lúc '+String(bd.getHours()).padStart(2,'0')+':'+String(bd.getMinutes()).padStart(2,'0');
    }
  }else if(bEl)bEl.hidden=true;
}
setInterval(()=>{if(!document.hidden)updateSkyClockPill();},1000);
async function syncRealtimeWeather(){
  updateSkyClockPill();
  try{
    let lat=21.0285,lon=105.8542;
    if(navigator.geolocation){
      const pos=await new Promise(res=>navigator.geolocation.getCurrentPosition(res,()=>res(null),{timeout:3500,maximumAge:600000}));
      if(pos&&pos.coords){lat=pos.coords.latitude;lon=pos.coords.longitude;}
    }
    const apiHost = 'api.open-meteo' + '.com';
    const r = await fetch('https://' + apiHost + '/v1/forecast?latitude=' + lat.toFixed(3) + '&longitude=' + lon.toFixed(3) + '&current=temperature_2m,weather_code,is_day');
    if(!r.ok)return;
    const data=await r.json();
    qcRealtimeWeather={temp:Number(data?.current?.temperature_2m),code:Number(data?.current?.weather_code??0),isDay:data?.current?.is_day===1};
    updateSkyClockPill();
    applyWeatherEffects();
  }catch(e){}
}
function applyWeatherEffects(){
  let layer=document.getElementById('qcWeatherLayer');
  if(!layer){layer=document.createElement('div');layer.id='qcWeatherLayer';layer.className='qc-weather-layer';layer.setAttribute('aria-hidden','true');document.body.prepend(layer);}
  layer.replaceChildren();
  ['sun','moon'].forEach(cel=>{
    const orbit=document.querySelector(`[data-celestial="${cel}"]`);
    if(orbit&&!orbit.querySelector('.qc-sun-rain-cloud')){
      const rc=document.createElement('div');rc.className='qc-sun-rain-cloud';orbit.append(rc);
    }
  });
  if(qcThemeMode!=='auto'||!qcRealtimeWeather){
    layer.classList.remove('is-active');
    document.body.classList.remove('qc-is-raining');
    return;
  }
  const code=qcRealtimeWeather.code,isRain=(code>=51&&code<=67)||(code>=80&&code<=82)||(code>=95&&code<=99),isThunder=(code>=95&&code<=99);
  document.body.classList.toggle('qc-is-raining',isRain||isThunder);
  document.body.classList.toggle('qc-is-thunder',isThunder);
  if(isRain){for(let i=0;i<60;i++){const drop=document.createElement('span');drop.className='qc-rain-drop';drop.style.cssText=`--left:${(Math.random()*105).toFixed(1)}%;--dur:${(0.65+Math.random()*0.42).toFixed(2)}s;--del:${(-Math.random()*2).toFixed(2)}s`;layer.append(drop);}}
  if(isThunder){
    const flash=document.createElement('div');flash.className='qc-lightning-flash';layer.append(flash);
    [22,68].forEach((pos,idx)=>{
      const bolt=document.createElement('div');bolt.className='qc-lightning-bolt';
      bolt.style.cssText=`--bx:${pos}%;animation-delay:${idx*4.5}s`;
      bolt.innerHTML='<svg viewBox="0 0 90 280" width="100%" height="100%" fill="none"><path d="M48 0 L28 98 L52 104 L22 215 L44 218 L18 280" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M36 100 L64 152 L54 185" stroke="#bae6fd" stroke-width="1.8" stroke-linecap="round"/></svg>';
      layer.append(bolt);
    });
  }
  layer.classList.toggle('is-active',isRain||isThunder);
}
function updateCelestialRealtimeArc(host,isDark){
  const sun=host.querySelector('[data-celestial="sun"]'),moon=host.querySelector('[data-celestial="moon"]');
  if(!sun||!moon)return;
  if(qcThemeMode!=='auto'){sun.style.left='';sun.style.right='';sun.style.top='';moon.style.left='';moon.style.right='';moon.style.top='';return;}
  const now=new Date(),h=now.getHours()+now.getMinutes()/60;
  if(!isDark){
    const prog=Math.max(0,Math.min(1,(h-6)/12)),leftPct=6+prog*80,arcY=240-Math.sin(prog*Math.PI)*125;
    sun.style.left=leftPct.toFixed(1)+'%';sun.style.right='auto';sun.style.top=arcY.toFixed(0)+'px';
  }else{
    const nightH=h>=18?(h-18):(h+6),prog=Math.max(0,Math.min(1,nightH/12)),rightPct=6+prog*80,arcY=240-Math.sin(prog*Math.PI)*125;
    moon.style.right=rightPct.toFixed(1)+'%';moon.style.left='auto';moon.style.top=arcY.toFixed(0)+'px';
  }
}
function openSkyCompanionModal(source='astro'){
  const old=document.getElementById('qcSkyCompanionModal');if(old)old.remove();
  const overlay=document.createElement('div');overlay.id='qcSkyCompanionModal';overlay.className='modal';overlay.style.zIndex='245000';
  const isAstro=source==='astro';
  let activeGameTimer=0,activeGameTimeout=0;
  const clearGameTimers=()=>{clearInterval(activeGameTimer);clearTimeout(activeGameTimeout);activeGameTimer=0;activeGameTimeout=0;};

  overlay.innerHTML=`
    <div class="modal-backdrop"></div>
    <section class="qc-toy-modal-card" role="dialog" aria-modal="true">
      <div class="qc-toy-head">
        <h2>${isAstro?'🧑‍🚀 Trạm Vũ Trụ Quiz Craft':'🎈 Đài Quan Sát Trên Mây'}</h2>
        <button type="button" class="modal-close" style="position:static" aria-label="Đóng">×</button>
      </div>
      <div class="qc-toy-tabs">
        <button type="button" class="qc-toy-tab is-active" data-tab="tips">💡 Tính năng & Mẹo</button>
        <button type="button" class="qc-toy-tab" data-tab="games">🎮 6 Minigame</button>
        <button type="button" class="qc-toy-tab" data-tab="about">🚀 Giới thiệu</button>
      </div>
      <div class="qc-toy-body" id="qcToyModalBody"></div>
    </section>
  `;
  const card=overlay.querySelector('.qc-toy-modal-card');
  card.style.webkitUserSelect='none';
  card.style.userSelect='none';
  card.addEventListener('selectstart', event => event.preventDefault());
  qcAttachSmartBorderGlow(card);
  const body=overlay.querySelector('#qcToyModalBody');

  const renderTips=()=>{
    clearGameTimers();
    const tips=[
      ['🖼️ Dán ảnh siêu tốc (Ctrl + V)','Đặt con trỏ vào ô câu hỏi, đáp án A/B/C/D hoặc từng ý Đúng/Sai rồi nhấn Ctrl + V để dán trực tiếp nhiều ảnh cùng lúc mà không cần lưu về máy.'],
      ['🤖 Nhập đề tự động bằng AI (JSON)','Chuyển sang "Nhập đề tự động (JSON)", sao chép câu lệnh mẫu gửi cho ChatGPT/Gemini kèm file PDF/Word để tự động tách thành từng mã đề riêng.'],
      ['🧪 Tự động định dạng Toán & Hóa','Gõ trực tiếp H2O, Fe2(SO4)3, x^2, 1/2 hoặc ->, hệ thống tự chuyển thành chỉ số dưới, số mũ, phân số và mũi tên phản ứng chuẩn đẹp.'],
      ['🎧 Nhạc nền & Hẹn giờ nghỉ Lo-fi','Bấm ▶ trên thanh công cụ để bật nhạc nền và hiệu ứng ánh sáng; bấm vào đồng hồ góc phải dưới để hẹn giờ giải lao có nhạc Lo-fi thư giãn.'],
      ['📦 Xuất đề Offline & Chống gian lận','Xuất 1 file HTML độc lập chạy cả khi mất mạng, hỗ trợ gộp nhiều mã đề, đặt mật khẩu SHA-256 và cảnh báo 4 mức độ khi rời tab.']
    ];
    body.innerHTML=tips.map(([t,d])=>`<div class="qc-toy-tip-card"><div class="qc-toy-tip-head"><span>${t}</span><span>▾</span></div><div class="qc-toy-tip-more">${d}</div></div>`).join('');
    body.querySelectorAll('.qc-toy-tip-card').forEach(c=>c.addEventListener('click',()=>c.classList.toggle('is-open')));
  };

  const renderAbout=()=>{
    clearGameTimers();
    const chipCss='padding:4px 9px;border-radius:8px;border:1px solid rgba(125,211,252,.28);background:rgba(15,23,42,.85);color:#7dd3fc;font-size:11px;font-weight:750;text-decoration:none';
    body.innerHTML=`
      <div style="padding:12px 14px;border-radius:15px;background:linear-gradient(135deg,rgba(14,165,233,.22),rgba(16,185,129,.16));border:1px solid rgba(103,221,255,.38);margin-bottom:8px">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px">
          <div style="width:36px;height:36px;border-radius:11px;background:linear-gradient(145deg,#36a78a,#155b4d);color:#fff;font:800 19px Georgia,serif;display:grid;place-items:center;flex:none;box-shadow:0 4px 14px rgba(54,167,138,.4)">Q</div>
          <div>
            <div style="font-weight:850;font-size:14.5px;color:#f8fafc">Quiz Craft <span style="padding:2px 7px;border-radius:99px;background:rgba(52,211,153,.2);color:#6ee7b7;font-size:10px;margin-left:4px">100% Free</span></div>
            <div style="font-size:11px;color:#93c5fd;font-weight:700">Học tập · Sáng tạo · Chinh phục</div>
          </div>
        </div>
        <p style="margin:0;font-size:12px;color:#e2e8f0;line-height:1.45">Nền tảng soạn đề và tổ chức bài tập trực tuyến miễn phí trọn đời, cam kết <b>tuyệt đối không quảng cáo</b> ở hiện tại lẫn tương lai.</p>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px;font-size:11px">
        <div style="padding:8px 10px;border-radius:11px;background:rgba(30,41,59,.68);border:1px solid rgba(148,163,184,.2)"><b style="color:#7dd3fc;display:block">🤖 AI Nhập đề JSON</b><span style="color:#cbd5e1">Tự tách mã đề từ PDF/Word</span></div>
        <div style="padding:8px 10px;border-radius:11px;background:rgba(30,41,59,.68);border:1px solid rgba(148,163,184,.2)"><b style="color:#6ee7b7;display:block">📱 QR & Link 56 ký tự</b><span style="color:#cbd5e1">Siêu thoáng, đủ ảnh & video</span></div>
        <div style="padding:8px 10px;border-radius:11px;background:rgba(30,41,59,.68);border:1px solid rgba(148,163,184,.2)"><b style="color:#fde047;display:block">🛡️ Chống gian lận 4 cấp</b><span style="color:#cbd5e1">Khóa tab, mật khẩu SHA-256</span></div>
        <div style="padding:8px 10px;border-radius:11px;background:rgba(30,41,59,.68);border:1px solid rgba(148,163,184,.2)"><b style="color:#f472b6;display:block">📊 Thống kê & Excel</b><span style="color:#cbd5e1">Xếp hạng & biểu đồ tự động</span></div>
      </div>

      <div style="padding:10px 12px;border-radius:13px;background:rgba(30,41,59,.55);border:1px solid rgba(148,163,184,.22);margin-bottom:9px">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px">
          <strong style="font-size:12.5px;color:#f8fafc">👨‍💻 Tác giả: Hồ Viết Sử (hovsu2009)</strong>
          <span style="font-size:10px;color:#94a3b8">Ra mắt: 29/11/2026</span>
        </div>
        <p style="margin:0 0 8px;font-size:11.5px;color:#cbd5e1;line-height:1.4">Phát triển độc lập với mong muốn mang lại công cụ dạy & học nhẹ nhàng, sáng tạo và không rào cản cho thầy cô cùng học sinh.</p>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <a href="${'https://' + 'www.facebook.com/hovsu2009'}" target="_blank" rel="noopener noreferrer" style="${chipCss}">📘 Facebook</a>
          <a href="${'https://' + 'www.youtube.com/@hovsu2009'}" target="_blank" rel="noopener noreferrer" style="${chipCss}">▶️ YouTube</a>
          <a href="${'https://' + 'www.tiktok.com/@hovsu2009'}" target="_blank" rel="noopener noreferrer" style="${chipCss}">🎵 TikTok</a>
          <a href="feedback.html" target="_blank" rel="noopener noreferrer" style="${chipCss}">💬 Gửi góp ý</a>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr 1.15fr;gap:7px">
        <a class="button button-ghost" href="guide.html" target="_blank" style="min-height:36px;padding:0 8px;font-size:11.5px;text-decoration:none;display:inline-flex;align-items:center;justify-content:center">📖 Hướng dẫn</a>
        <a class="button button-ghost" href="about.html" target="_blank" style="min-height:36px;padding:0 8px;font-size:11.5px;text-decoration:none;display:inline-flex;align-items:center;justify-content:center">ℹ️ Chi tiết</a>
        <button type="button" class="button button-primary" id="qcToyDonateBtn" style="min-height:36px;padding:0 10px;font-size:11.5px;background:linear-gradient(135deg,#facc15,#f59e0b);color:#0f172a;border:0">🧋 Ủng hộ (QR)</button>
      </div>
    `;
    body.querySelector('#qcToyDonateBtn')?.addEventListener('click',()=>{
      const qrFull='https://hxcyjzjzkjxkaodrxlvm.'+'supabase.co/storage/v1/object/sign/donate/donate.jpg?token=eyJraWQiOiI5ODQzNTYyZi1iYTM2LTQyYTgtYmZhNi1hYzM3OTJmYzI1YzQiLCJhbGciOiJFUzI1NiJ9.'+'eyJ1cmwiOiJkb25hdGUvZG9uYXRlLmpwZyIsInNjb3BlIjoiZG93bmxvYWQiLCJpYXQiOjE3OTYzOTkxMzcsImV4cCI6MzMzMzIzOTkxMzd9.'+'iiO9R-vRLVFl5wXsZCGpB_uThG1lMpKoIRrE4XTfaw3eFWyIZsuERPSLFQW93hBvi1Ur8eHN2DnUO0ijl-77LA';
      openDonateQrZoomModal(qrFull);
    });
  };

  const renderGameMenu=()=>{
    clearGameTimers();
    body.innerHTML=`
      <div class="qc-game-grid">
        <button type="button" class="qc-game-pick" data-game="math"><span>🔢</span><b>1. Tính nhẩm nhanh</b><small>30s · Đúng +5s · Sai -3s</small></button>
        <button type="button" class="qc-game-pick" data-game="rps"><span>✌️</span><b>2. Oẳn tù tì</b><small>Đấu tay đôi cực vui</small></button>
        <button type="button" class="qc-game-pick" data-game="memory"><span>🧠</span><b>3. Lật thẻ trí nhớ</b><small>Tìm 6 cặp hình giống nhau</small></button>
        <button type="button" class="qc-game-pick" data-game="caro"><span>⭕</span><b>4. Cờ caro</b><small>Đấu 5 quân liền hàng</small></button>
        <button type="button" class="qc-game-pick" data-game="reflex"><span>🎨</span><b>5. Đo phản xạ màu</b><small>Xanh & Hồng đánh lừa</small></button>
        <button type="button" class="qc-game-pick" data-game="catch"><span>🎁</span><b>6. Hứng quà rơi</b><small>Hứng quà né bom 20s</small></button>
      </div>
    `;
    body.querySelectorAll('[data-game]').forEach(btn=>btn.addEventListener('click',()=>startMiniGame(btn.dataset.game)));
  };

  const startMiniGame=(id)=>{
    clearGameTimers();
    const botLabel=isAstro?'Phi hành gia':'Khinh khí cầu';
    if(id==='math'){
      let score=0,sec=30,ans=0;
      body.innerHTML=`<div class="qc-game-stage"><div class="qc-game-bar"><button type="button" class="button button-ghost" id="qcGmBack" style="min-height:30px;padding:0 10px;font-size:11px">← Chọn trò khác</button><span>Điểm: <b id="qcMathScore">0</b></span><span style="position:relative">⏱️ <b id="qcMathTime">30s</b><span id="qcMathDelta" style="position:absolute;right:0;top:-16px;font-size:11.5px;font-weight:900;pointer-events:none;opacity:0;transition:opacity .25s,transform .35s"></span></span></div><h3 id="qcMathQ" style="font-size:26px;margin:14px 0;color:#fde047"></h3><div id="qcMathOpts" style="display:grid;grid-template-columns:1fr 1fr;gap:8px"></div></div>`;
      body.querySelector('#qcGmBack').addEventListener('click',renderGameMenu);
      const endMathGame=()=>{
        clearGameTimers();
        const tm=body.querySelector('#qcMathTime');if(tm)tm.textContent='0s';
        body.querySelector('#qcMathQ').textContent=`Hết giờ! Bạn trả lời đúng ${score} câu 🏆`;
        body.querySelector('#qcMathOpts').innerHTML='<button type="button" class="button button-primary" style="grid-column:1/-1" id="qcMathRe">Chơi lại</button>';
        body.querySelector('#qcMathRe')?.addEventListener('click',()=>startMiniGame('math'));
      };
      const flashDelta=(txt,color)=>{
        const dEl=body.querySelector('#qcMathDelta');
        if(!dEl)return;
        dEl.textContent=txt;dEl.style.color=color;
        dEl.style.opacity='1';dEl.style.transform='translateY(-3px)';
        clearTimeout(activeGameTimeout);
        activeGameTimeout=setTimeout(()=>{dEl.style.opacity='0';dEl.style.transform='translateY(4px)';},650);
      };
      const nextQ=()=>{
        const a=2+Math.floor(Math.random()*16),b=2+Math.floor(Math.random()*12),op=Math.random()<0.5?'+':'×';
        ans=op==='+'?(a+b):(a*Math.min(9,b));
        body.querySelector('#qcMathQ').textContent=op==='+'?`${a} + ${b} = ?`:`${a} × ${Math.min(9,b)} = ?`;
        const choices=new Set([ans]);
        while(choices.size<4)choices.add(Math.max(1,ans+(Math.floor(Math.random()*11)-5)));
        const host=body.querySelector('#qcMathOpts');host.replaceChildren();
        [...choices].sort(()=>Math.random()-0.5).forEach(v=>{
          const btn=document.createElement('button');btn.type='button';btn.className='button button-ghost';btn.style.fontWeight='800';btn.textContent=String(v);
          btn.addEventListener('click',()=>{
            if(sec<=0)return;
            if(v===ans){
              score++;sec+=5;
              body.querySelector('#qcMathScore').textContent=String(score);
              flashDelta('+5s','#4ade80');
            }else{
              sec=Math.max(0,sec-3);
              flashDelta('-3s','#fb7185');
            }
            const tm=body.querySelector('#qcMathTime');if(tm)tm.textContent=sec+'s';
            if(sec<=0){endMathGame();return;}
            nextQ();
          });
          host.append(btn);
        });
      };
      nextQ();
      activeGameTimer=setInterval(()=>{
        sec--;const tm=body.querySelector('#qcMathTime');if(tm)tm.textContent=Math.max(0,sec)+'s';
        if(sec<=0)endMathGame();
      },1000);
    }else if(id==='rps'){
      let win=0,lose=0,streak=0,busy=false;
      const items=[{k:'✊',n:'Búa'},{k:'✌️',n:'Kéo'},{k:'🖐️',n:'Bao'}];
      body.innerHTML=`<div class="qc-game-stage">
        <div class="qc-game-bar">
          <button type="button" class="button button-ghost" id="qcGmBack" style="min-height:30px;padding:0 10px;font-size:11px">← Đổi trò</button>
          <span>Bạn <b id="qcRpsW" style="color:#38bdf8">0</b> : <b id="qcRpsL" style="color:#fb7185">0</b> ${botLabel}</span>
          <span id="qcRpsStreak" style="color:#fde047">🔥 0</span>
        </div>
        <div class="qc-rps-arena">
          <div class="qc-rps-fighter">
            <div class="qc-rps-orb" id="qcRpsMyHand">✊</div>
            <small style="color:#7dd3fc;font-weight:800">Bạn</small>
          </div>
          <div class="qc-rps-vs">VS</div>
          <div class="qc-rps-fighter is-bot">
            <div class="qc-rps-orb" id="qcRpsBotHand">✊</div>
            <small style="color:#fb7185;font-weight:800">${botLabel}</small>
          </div>
        </div>
        <div id="qcRpsRes" style="min-height:24px;margin:8px 0 12px;font-size:13px;font-weight:800;color:#cbd5e1">Chọn chiêu thức bên dưới để khai chiến!</div>
        <div class="qc-rps-btns">${items.map(it=>`<button type="button" class="qc-rps-pick" data-rps="${it.k}"><span>${it.k}</span><b>${it.n}</b></button>`).join('')}</div>
      </div>`;
      body.querySelector('#qcGmBack').addEventListener('click',renderGameMenu);
      const picks=[...body.querySelectorAll('[data-rps]')];
      picks.forEach(btn=>btn.addEventListener('click',()=>{
        if(busy)return;busy=true;
        picks.forEach(p=>p.disabled=true);
        const u=btn.dataset.rps,botObj=items[Math.floor(Math.random()*3)],bot=botObj.k;
        const myH=body.querySelector('#qcRpsMyHand'),botH=body.querySelector('#qcRpsBotHand'),resEl=body.querySelector('#qcRpsRes');
        myH.className='qc-rps-orb is-shake';botH.className='qc-rps-orb is-shake';
        myH.textContent='✊';botH.textContent='✊';
        resEl.style.color='#fde047';resEl.textContent='Oẳn... tù... tì... ⚡';
        activeGameTimeout=setTimeout(()=>{
          myH.classList.remove('is-shake');botH.classList.remove('is-shake');
          myH.textContent=u;botH.textContent=bot;
          const uName=items.find(x=>x.k===u)?.n||'';
          if(u===bot){
            resEl.style.color='#fde047';
            resEl.textContent=`Cùng ra ${uName} — Bất phân thắng bại! 🤝`;
          }else if((u==='✊'&&bot==='✌️')||(u==='✌️'&&bot==='🖐️')||(u==='🖐️'&&bot==='✊')){
            win++;streak++;
            myH.classList.add('is-win');botH.classList.add('is-lose');
            resEl.style.color='#38bdf8';
            resEl.textContent=`${uName} hạ gục ${botObj.n} — Bạn thắng! 🏆`;
          }else{
            lose++;streak=0;
            botH.classList.add('is-win');myH.classList.add('is-lose');
            resEl.style.color='#fb7185';
            resEl.textContent=`${botObj.n} khắc chế ${uName} — ${botLabel} thắng! 💥`;
          }
          body.querySelector('#qcRpsW').textContent=String(win);
          body.querySelector('#qcRpsL').textContent=String(lose);
          body.querySelector('#qcRpsStreak').textContent=`🔥 ${streak}`;
          picks.forEach(p=>p.disabled=false);
          busy=false;
        },560);
      }));
    }else if(id==='memory'){
      const deck=['🚀','🌙','🪐','🎈','🧪','🏆','🚀','🌙','🪐','🎈','🧪','🏆'].sort(()=>Math.random()-0.5);
      let opened=[],matched=0,moves=0,lock=false;
      body.innerHTML=`<div class="qc-game-stage"><div class="qc-game-bar"><button type="button" class="button button-ghost" id="qcGmBack" style="min-height:30px;padding:0 10px;font-size:11px">← Đổi trò</button><span>Lượt lật: <b id="qcMemMoves" style="color:#38bdf8">0</b></span><span>Ghép: <b id="qcMemMatch" style="color:#4ade80">0/6</b></span></div><div class="qc-mem-grid" id="qcMemGrid"></div></div>`;
      body.querySelector('#qcGmBack').addEventListener('click',renderGameMenu);
      const grid=body.querySelector('#qcMemGrid');
      deck.forEach(icon=>{
        const c=document.createElement('button');c.type='button';c.className='qc-mem-card';
        c.innerHTML=`<span class="qc-mem-face qc-mem-front">✦</span><span class="qc-mem-face qc-mem-back">${icon}</span>`;
        c.addEventListener('click',()=>{
          if(lock||c.classList.contains('is-open'))return;
          c.classList.add('is-open');opened.push({c,icon});
          if(opened.length===2){
            moves++;body.querySelector('#qcMemMoves').textContent=String(moves);lock=true;
            const [a,b]=opened;opened=[];
            if(a.icon===b.icon){
              matched++;
              a.c.classList.add('is-matched');b.c.classList.add('is-matched');
              body.querySelector('#qcMemMatch').textContent=matched+'/6';lock=false;
              if(matched===6)activeGameTimeout=setTimeout(()=>{
                grid.innerHTML=`<div style="grid-column:1/-1;padding:24px 10px"><h3 style="color:#fde047;margin:0 0 10px">Hoàn thành sau ${moves} lượt lật! 🏆</h3><button type="button" class="button button-primary" id="qcMemRe">Chơi lại</button></div>`;
                grid.querySelector('#qcMemRe')?.addEventListener('click',()=>startMiniGame('memory'));
              },550);
            }else{
              setTimeout(()=>{
                a.c.classList.add('is-wrong');b.c.classList.add('is-wrong');
              },240);
              setTimeout(()=>{
                a.c.classList.remove('is-open','is-wrong');b.c.classList.remove('is-open','is-wrong');lock=false;
              },680);
            }
          }
        });
        grid.append(c);
      });
    }else if(id==='caro'){
      let N=Number(window.__qcCaroSize)||3;
      const winLenFor=sz=>sz===3?3:(sz===5?4:5);
      let WIN_LEN=winLenFor(N),userScore=0,botScore=0;

      const renderCaroBoard=()=>{
        clearTimeout(activeGameTimeout);
        WIN_LEN=winLenFor(N);
        const grid=Array.from({length:N},()=>Array(N).fill('')),cells=[];
        let over=false,botThinking=false,movesCount=0;
        const xSvg='<svg class="qc-caro-svg" viewBox="0 0 24 24"><line class="qc-caro-x-line" x1="5" y1="5" x2="19" y2="19"/><line class="qc-caro-x-line is-second" x1="19" y1="5" x2="5" y2="19"/></svg>';
        const oSvg='<svg class="qc-caro-svg" viewBox="0 0 24 24"><circle class="qc-caro-o-circle" cx="12" cy="12" r="7.5"/></svg>';

        const getWinLine=(r,c,mark)=>{
          for(const [dr,dc] of [[1,0],[0,1],[1,1],[1,-1]]){
            const line=[[r,c]];
            for(let s=1;s<WIN_LEN;s++){const nr=r+dr*s,nc=c+dc*s;if(nr<0||nr>=N||nc<0||nc>=N||grid[nr][nc]!==mark)break;line.push([nr,nc]);}
            for(let s=1;s<WIN_LEN;s++){const nr=r-dr*s,nc=c-dc*s;if(nr<0||nr>=N||nc<0||nc>=N||grid[nr][nc]!==mark)break;line.unshift([nr,nc]);}
            if(line.length>=WIN_LEN)return line;
          }
          return null;
        };

        const botPick=()=>{
          let best=null,bestScore=-1;
          const center=(N-1)/2;
          for(let r=0;r<N;r++)for(let c=0;c<N;c++){
            if(grid[r][c])continue;
            let sc=Math.random()*2 - (Math.abs(r-center)+Math.abs(c-center))*0.15;
            [[1,0],[0,1],[1,1],[1,-1]].forEach(([dr,dc])=>{
              let oCnt=0,xCnt=0;
              for(let s=1;s<WIN_LEN;s++){const nr=r+dr*s,nc=c+dc*s;if(nr>=0&&nr<N&&nc>=0&&nc<N&&grid[nr][nc]==='O')oCnt++;else break;}
              for(let s=1;s<WIN_LEN;s++){const nr=r-dr*s,nc=c-dc*s;if(nr>=0&&nr<N&&nc>=0&&nc<N&&grid[nr][nc]==='O')oCnt++;else break;}
              for(let s=1;s<WIN_LEN;s++){const nr=r+dr*s,nc=c+dc*s;if(nr>=0&&nr<N&&nc>=0&&nc<N&&grid[nr][nc]==='X')xCnt++;else break;}
              for(let s=1;s<WIN_LEN;s++){const nr=r-dr*s,nc=c-dc*s;if(nr>=0&&nr<N&&nc>=0&&nc<N&&grid[nr][nc]==='X')xCnt++;else break;}
              if(oCnt>=WIN_LEN-1)sc+=1200;
              if(xCnt>=WIN_LEN-1)sc+=950;
              if(xCnt===WIN_LEN-2)sc+=140;
              if(oCnt===WIN_LEN-2)sc+=110;
              sc+=(oCnt+xCnt)*14;
            });
            if(sc>bestScore){bestScore=sc;best=[r,c];}
          }
          return best;
        };

        body.innerHTML=`<div class="qc-game-stage">
          <div class="qc-game-bar" style="flex-wrap:wrap;gap:6px">
            <button type="button" class="button button-ghost" id="qcGmBack" style="min-height:30px;padding:0 10px;font-size:11px">← Đổi trò</button>
            <select id="qcCaroSizeSel" aria-label="Kích cỡ bàn cờ" style="width:auto;height:30px;margin:0;padding:0 24px 0 8px;font-size:11px;font-weight:800">
              <option value="3" ${N===3?'selected':''}>3 × 3 (3 quân)</option>
              <option value="5" ${N===5?'selected':''}>5 × 5 (4 quân)</option>
              <option value="8" ${N===8?'selected':''}>8 × 8 (5 quân)</option>
              <option value="10" ${N===10?'selected':''}>10 × 10 (5 quân)</option>
              <option value="12" ${N===12?'selected':''}>12 × 12 (5 quân)</option>
            </select>
            <button type="button" class="button button-ghost" id="qcCaroRe" style="min-height:30px;padding:0 9px;font-size:11px">Ván mới</button>
          </div>
          <div id="qcCaroMsg" style="margin:0 0 8px;font-size:12.5px;font-weight:800;color:#7dd3fc">Lượt bạn (X) · Cần ${WIN_LEN} quân thẳng hàng</div>
          <div class="qc-caro-arena">
            <div class="qc-caro-side" id="qcCaroUserCard">
              <span class="qc-caro-side-mark">✕</span>
              <span class="qc-caro-side-tag">Bạn</span>
              <b class="qc-caro-side-num" id="qcCaroUserScore">${userScore}</b>
            </div>
            <div class="qc-caro-wrap" id="qcCaroWrap">
              <div class="qc-caro-board" id="qcCaroGrid" style="--caro-n:${N}"></div>
            </div>
            <div class="qc-caro-side is-bot" id="qcCaroBotCard">
              <span class="qc-caro-side-mark">◯</span>
              <span class="qc-caro-side-tag">${botLabel}</span>
              <b class="qc-caro-side-num" id="qcCaroBotScore">${botScore}</b>
            </div>
          </div>
        </div>`;

        const addCaroPoint=(isBot)=>{
          const card=body.querySelector(isBot?'#qcCaroBotCard':'#qcCaroUserCard');
          const numEl=body.querySelector(isBot?'#qcCaroBotScore':'#qcCaroUserScore');
          if(isBot)botScore++;else userScore++;
          if(numEl)numEl.textContent=String(isBot?botScore:userScore);
          if(card){
            card.classList.remove('is-bump');void card.offsetWidth;card.classList.add('is-bump');
            const plus=document.createElement('span');plus.className='qc-caro-plus';plus.textContent='+1';
            card.append(plus);
            setTimeout(()=>{plus.remove();card.classList.remove('is-bump');},950);
          }
        };

        body.querySelector('#qcGmBack').addEventListener('click',renderGameMenu);
        body.querySelector('#qcCaroRe').addEventListener('click',()=>resetRoundSmoothly());
        body.querySelector('#qcCaroSizeSel').addEventListener('change',e=>{
          N=Number(e.target.value)||10;
          window.__qcCaroSize=N;
          renderCaroBoard();
        });

        const wrap=body.querySelector('#qcCaroWrap'),host=body.querySelector('#qcCaroGrid'),msgEl=body.querySelector('#qcCaroMsg');

        const drawWinStrike=(line,isBot,lastMove)=>{
          if(!line||line.length<2)return;
          line.forEach(([lr,lc])=>cells[lr*N+lc]?.classList.add('is-win',isBot?'is-bot-win':'is-user-win'));
          const pA=line[0],pB=line[line.length-1];
          let startPt=pA,endPt=pB;
          if(lastMove){
            const distA=Math.hypot(pA[0]-lastMove[0],pA[1]-lastMove[1]);
            const distB=Math.hypot(pB[0]-lastMove[0],pB[1]-lastMove[1]);
            if(distA>=distB){startPt=pA;endPt=pB;}
            else{startPt=pB;endPt=pA;}
          }
          const W=wrap.clientWidth||292,step=W/N;
          const x1=(startPt[1]+0.5)*step,y1=(startPt[0]+0.5)*step;
          const x2=(endPt[1]+0.5)*step,y2=(endPt[0]+0.5)*step;
          const len=Math.hypot(x2-x1,y2-y1);
          const deg=Math.atan2(y2-y1,x2-x1)*180/Math.PI;
          const bar=document.createElement('div');
          bar.className='qc-caro-strike-bar'+(isBot?' is-bot':'');
          bar.style.left=x1.toFixed(1)+'px';
          bar.style.top=y1.toFixed(1)+'px';
          bar.style.width=len.toFixed(1)+'px';
          bar.style.height=Math.max(4,Math.round(28/N))+'px';
          bar.style.setProperty('--ang',deg.toFixed(2)+'deg');
          wrap.append(bar);
        };

        const resetRoundSmoothly=()=>{
          if(!wrap.isConnected)return;
          wrap.classList.add('is-clearing');
          activeGameTimeout=setTimeout(()=>{
            if(!wrap.isConnected)return;
            for(let r=0;r<N;r++)for(let c=0;c<N;c++)grid[r][c]='';
            cells.forEach(cell=>{
              cell.classList.remove('is-filled','is-last','is-win','is-bot-win','is-user-win');
              cell.replaceChildren();
            });
            wrap.querySelectorAll('.qc-caro-strike-bar').forEach(b=>b.remove());
            wrap.classList.remove('is-clearing');
            movesCount=0;
            botThinking=false;
            over=false;
            msgEl.style.color='#7dd3fc';
            msgEl.textContent=`Lượt bạn (X) · Cần ${WIN_LEN} quân thẳng hàng`;
          },430);
        };

        const scheduleNextRound=(text,color,delayMs=2600)=>{
          over=true;
          if(color)msgEl.style.color=color;
          msgEl.textContent=text+' · Qua ván mới...';
          activeGameTimeout=setTimeout(resetRoundSmoothly,delayMs);
        };

        const placeMark=(r,c,mark)=>{
          grid[r][c]=mark;
          movesCount++;
          cells.forEach(btn=>btn.classList.remove('is-last'));
          const cell=cells[r*N+c];
          cell.classList.add('is-filled','is-last');
          cell.innerHTML=mark==='X'?xSvg:oSvg;
        };

        for(let r=0;r<N;r++)for(let c=0;c<N;c++){
          const cell=document.createElement('button');cell.type='button';cell.className='qc-caro-cell';
          cell.addEventListener('click',()=>{
            if(over||botThinking||grid[r][c])return;
            placeMark(r,c,'X');
            const winX=getWinLine(r,c,'X');
            if(winX){
              addCaroPoint(false);
              drawWinStrike(winX,false,[r,c]);
              scheduleNextRound(`Bạn thắng (${WIN_LEN} quân thẳng hàng)! 🏆`,'#38bdf8',2600);
              return;
            }
            if(movesCount>=N*N){scheduleNextRound('Hòa cờ! 🤝','#fde047',900);return;}
            botThinking=true;
            msgEl.textContent='🤖 '+botLabel+' đang suy nghĩ...';
            activeGameTimeout=setTimeout(()=>{
              botThinking=false;
              const mv=botPick();
              if(!mv){scheduleNextRound('Hòa cờ! 🤝','#fde047',900);return;}
              placeMark(mv[0],mv[1],'O');
              const winO=getWinLine(mv[0],mv[1],'O');
              if(winO){
                addCaroPoint(true);
                drawWinStrike(winO,true,mv);
                scheduleNextRound(`${botLabel} thắng rồi (${WIN_LEN} quân thẳng hàng)! 😎`,'#fb7185',2600);
                return;
              }
              if(movesCount>=N*N){scheduleNextRound('Hòa cờ! 🤝','#fde047',900);return;}
              msgEl.textContent=`Lượt bạn (X) · Cần ${WIN_LEN} quân thẳng hàng`;
            },320);
          });
          cells.push(cell);host.append(cell);
        }
      };
      renderCaroBoard();
    }else if(id==='reflex'){
      const TOTAL_ROUNDS=10;
      let round=0,totalMs=0,correctCount=0,wrongCount=0,startAt=0;
      const palette=[
        {name:'ĐỎ',bg:'#fca5a5',ink:'#991b1b'},
        {name:'XANH LÁ',bg:'#86efac',ink:'#166534'},
        {name:'XANH DƯƠNG',bg:'#93c5fd',ink:'#1e40af'},
        {name:'VÀNG',bg:'#fde047',ink:'#854d0e'},
        {name:'TÍM',bg:'#d8b4fe',ink:'#6b21a8'},
        {name:'HỒNG',bg:'#f9a8d4',ink:'#9d174d'}
      ];
      const nextRound=()=>{
        round++;
        if(round>TOTAL_ROUNDS){
          const avgMs=Math.round(totalMs/TOTAL_ROUNDS);
          const speedBonus=correctCount>0?Math.max(0,Math.round((1200-Math.min(1200,avgMs))/24)):0;
          const finalPoints=correctCount*10+speedBonus;
          body.innerHTML=`
            <div class="qc-game-stage">
              <div class="qc-game-bar">
                <button type="button" class="button button-ghost" id="qcGmBack" style="min-height:30px;padding:0 10px;font-size:11px">← Đổi trò</button>
                <span>Tổng kết 10 hiệp</span>
              </div>
              <h3 style="color:#fde047;font-size:22px;margin:10px 0 6px">Tổng điểm: ${finalPoints} điểm 🏆</h3>
              <p style="color:#6ee7b7;font-size:13px;font-weight:800;margin:0 0 4px">Đúng: ${correctCount}/${TOTAL_ROUNDS} · Sai: ${wrongCount}</p>
              <p style="color:#cbd5e1;font-size:12px;margin:0 0 14px">Tốc độ phản xạ TB: <b>${avgMs} ms</b> (Thưởng tốc độ: +${speedBonus}đ)</p>
              <button type="button" class="button button-primary" id="qcRefRe">Chơi lại</button>
            </div>`;
          body.querySelector('#qcGmBack').addEventListener('click',renderGameMenu);
          body.querySelector('#qcRefRe').addEventListener('click',()=>startMiniGame('reflex'));
          return;
        }
        const idxA=Math.floor(Math.random()*palette.length);
        let idxB=Math.floor(Math.random()*(palette.length-1));
        if(idxB>=idxA)idxB++;
        const colA=palette[idxA],colB=palette[idxB];

        // 50% hiệp NGHỊCH (tráo màu chữ & nền để lừa) — 50% hiệp THUẬN (đúng màu thật để troll lại người quen bấm ngược)
        const isCongruent=Math.random()<0.5;
        const promptInk=isCongruent?colA.bg:colB.bg;
        const targetText=isCongruent?colA.name:colB.name;
        const targetInk=isCongruent?colA.ink:colB.ink;
        const decoyText=isCongruent?colB.name:colA.name;
        const decoyInk=isCongruent?colB.ink:colA.ink;

        const targetPane=`<div class="qc-reflex-pane" data-ok="1" style="background:${colA.bg};color:${targetInk};text-shadow:0 1px 0 rgba(255,255,255,.5)">${targetText}</div>`;
        const decoyPane=`<div class="qc-reflex-pane" data-ok="0" style="background:${colB.bg};color:${decoyInk};text-shadow:0 1px 0 rgba(255,255,255,.5)">${decoyText}</div>`;
        const targetLeft=Math.random()<0.5;

        body.innerHTML=`
          <div class="qc-game-stage">
            <div class="qc-game-bar">
              <button type="button" class="button button-ghost" id="qcGmBack" style="min-height:30px;padding:0 10px;font-size:11px">← Đổi trò</button>
              <span>Hiệp ${round}/${TOTAL_ROUNDS} · Đúng: <b style="color:#4ade80">${correctCount}</b></span>
            </div>
            <div style="margin-bottom:10px;font-size:14px;font-weight:800">Chọn ô màu: <b style="color:${promptInk};font-size:16px;text-decoration:underline">${colA.name}</b></div>
            <div class="qc-reflex-split">${targetLeft?targetPane+decoyPane:decoyPane+targetPane}</div>
          </div>`;
        body.querySelector('#qcGmBack').addEventListener('click',renderGameMenu);
        startAt=performance.now();
        body.querySelectorAll('.qc-reflex-pane').forEach(p=>p.addEventListener('pointerdown',()=>{
          totalMs+=Math.round(performance.now()-startAt);
          if(p.dataset.ok==='1')correctCount++;
          else wrongCount++;
          nextRound();
        }));
      };
      nextRound();
    }else if(id==='catch'){
      let score=0,sec=20,basketX=50,raf=0,drops=[],lastSpawn=0;
      body.innerHTML=`<div class="qc-game-stage"><div class="qc-game-bar"><button type="button" class="button button-ghost" id="qcGmBack" style="min-height:30px;padding:0 10px;font-size:11px">← Đổi trò</button><span>Điểm: <b id="qcCatchScore">0</b></span><span>⏱️ <b id="qcCatchTime">20s</b></span></div><div class="qc-catch-arena" id="qcCatchArena"><div class="qc-catch-basket" id="qcCatchBasket" style="left:50%">🧺</div></div><small style="display:block;margin-top:6px;color:#94a3b8">Di chuột hoặc vuốt ngang để hứng 🎁 🌟 (+1/+3) và né 💣 (-2)</small></div>`;
      const stopCatch=()=>{cancelAnimationFrame(raf);clearInterval(activeGameTimer);};
      body.querySelector('#qcGmBack').addEventListener('click',()=>{stopCatch();renderGameMenu();});
      const arena=body.querySelector('#qcCatchArena'),basket=body.querySelector('#qcCatchBasket');
      const spawnCatchPop=(xPct,pts)=>{
        const p=document.createElement('span');p.className='qc-catch-pop';
        p.style.left=xPct+'%';p.style.bottom='38px';
        p.style.color=pts<0?'#fb7185':(pts>=3?'#fde047':'#4ade80');
        p.textContent=pts>0?`+${pts}`:`${pts} 💥`;
        arena.append(p);setTimeout(()=>p.remove(),720);
      };
      const moveBasket=(clientX)=>{
        const r=arena.getBoundingClientRect();
        const nextX=Math.max(8,Math.min(92,((clientX-r.left)/r.width)*100));
        const tilt=Math.max(-18,Math.min(18,(nextX-basketX)*2.4));
        basketX=nextX;
        basket.style.left=basketX+'%';
        basket.style.transform=`rotate(${tilt.toFixed(1)}deg) scale(1.06)`;
        clearTimeout(basket._tiltT);
        basket._tiltT=setTimeout(()=>{basket.style.transform='rotate(0deg) scale(1)';},110);
      };
      arena.addEventListener('pointermove',e=>moveBasket(e.clientX));
      arena.addEventListener('pointerdown',e=>moveBasket(e.clientX));
      const loop=(now)=>{
        if(!arena.isConnected||sec<=0)return;
        if(now-lastSpawn>480){
          lastSpawn=now;
          const roll=Math.random();
          const kind=roll<0.22?{icon:'💣',pts:-2}:roll<0.45?{icon:'🌟',pts:3}:{icon:'🎁',pts:1};
          const elDrop=document.createElement('span');elDrop.className='qc-catch-drop';elDrop.textContent=kind.icon;
          const x=8+Math.random()*84;elDrop.style.left=x+'%';elDrop.style.top='0px';
          arena.append(elDrop);
          drops.push({el:elDrop,x,y:0,vy:2.1+Math.random()*1.5,rot:0,vrot:(Math.random()*6-3),pts:kind.pts});
        }
        const h=arena.clientHeight||225;
        drops=drops.filter(d=>{
          d.y+=d.vy;d.rot+=d.vrot;
          d.el.style.top=d.y+'px';
          d.el.style.transform=`rotate(${d.rot.toFixed(0)}deg)`;
          if(d.y>=h-44&&d.y<=h-8&&Math.abs(d.x-basketX)<11.5){
            score=Math.max(0,score+d.pts);
            const sc=body.querySelector('#qcCatchScore');if(sc)sc.textContent=String(score);
            spawnCatchPop(basketX,d.pts);
            if(d.pts<0){arena.classList.remove('is-boom');void arena.offsetWidth;arena.classList.add('is-boom');}
            d.el.remove();return false;
          }
          if(d.y>h){d.el.remove();return false;}
          return true;
        });
        raf=requestAnimationFrame(loop);
      };
      raf=requestAnimationFrame(loop);
      activeGameTimer=setInterval(()=>{
        sec--;const tm=body.querySelector('#qcCatchTime');if(tm)tm.textContent=sec+'s';
        if(sec<=0){stopCatch();arena.innerHTML=`<div style="padding-top:68px"><h3 style="color:#fde047;margin-bottom:8px">Hết giờ! Bạn hứng được ${score} điểm 🎁</h3><button type="button" class="button button-primary" id="qcCatchRe">Chơi lại</button></div>`;arena.querySelector('#qcCatchRe')?.addEventListener('click',()=>startMiniGame('catch'));}
      },1000);
    }
  };

  overlay.querySelectorAll('.qc-toy-tab').forEach(tab=>{
    tab.addEventListener('click',()=>{
      overlay.querySelectorAll('.qc-toy-tab').forEach(t=>t.classList.remove('is-active'));
      tab.classList.add('is-active');
      if(tab.dataset.tab==='tips')renderTips();
      else if(tab.dataset.tab==='games')renderGameMenu();
      else renderAbout();
    });
  });

  const close=()=>{clearGameTimers();document.removeEventListener('keydown',onKey);overlay.classList.add('is-closing');setTimeout(()=>overlay.remove(),210);};
  const onKey=e=>{if(e.key==='Escape')close();};
  overlay.querySelector('.modal-close').addEventListener('click',close);
  overlay.querySelector('.modal-backdrop').addEventListener('click',close);
  document.addEventListener('keydown',onKey);
  document.body.append(overlay);
  renderTips();
}

function ensureAmbientLayers(){
  let host=document.getElementById('qcAmbientScene');
  if(!host){host=document.createElement('div');host.id='qcAmbientScene';host.className='qc-ambient-scene';host.setAttribute('aria-hidden','true');document.body.prepend(host);}
  if(host.dataset.built)return host;
  host.dataset.built='1';

  let globalSkyTip=document.getElementById('qcGlobalSkyTip');
  if(!globalSkyTip){globalSkyTip=document.createElement('div');globalSkyTip.id='qcGlobalSkyTip';globalSkyTip.className='qc-sky-toy-tip';document.body.append(globalSkyTip);}
  let globalSkyTipTimer=0;
  const getWeatherQuotes=(role)=>{
    if(qcThemeMode!=='auto'||!qcRealtimeWeather)return [];
    const c=qcRealtimeWeather.code,t=qcRealtimeWeather.temp;
    const isThunder=(c>=95&&c<=99);
    const isRain=(c>=51&&c<=67)||(c>=80&&c<=82)||isThunder;
    const isCloudy=(c>=1&&c<=3)||c===45||c===48;
    const list=[];
    if(isThunder){
      if(role==='sun')list.push('⛈️ Ngoài trời đang sấm sét đùng đoàng, tui phải núp kỹ sau đám mây đây!','⚡ Trời dông bão rồi, thầy/cô nhớ kiểm tra ổ cắm điện và lưu bài nhé!');
      else if(role==='moon')list.push('⛈️ Đêm nay có sấm chớp ngoài trời kìa, ngồi trong nhà soạn đề là an toàn nhất!','⚡ Sấm rền vang cả bầu trời đêm, cẩn thận kẻo giật mình nha!');
      else if(role==='balloon')list.push('⛈️ Gió giật sấm chớp ghê quá, tui phải hạ độ cao né sét đây! ⚡🎈','🌩️ Thời tiết ngoài trời đang có dông, thầy/cô hạn chế ra đường lúc này nha!');
      else if(role==='astro')list.push('⚡ Radar báo khu vực của bạn đang có mưa dông sấm sét!','🛸 Trạm vũ trụ nhắc nhở: Trời đang sét, nhớ giữ an toàn thiết bị nhé!');
      else list.push('⚡ Sấm sét ngoài trời đang hoạt động mạnh, tín hiệu vẫn ổn định!');
    }else if(isRain){
      if(role==='sun')list.push('🌧️ Ngoài trời chỗ bạn đang mưa rồi, tui tạm trốn sau đám mây cho mát nhé!','☔ Trời mưa rả rích thế này ngồi nhâm nhi tách trà soạn đề là hết sảy!');
      else if(role==='moon')list.push('🌧️ Đêm mưa rơi tí tách ngoài hiên, nghe tiếng mưa soạn bài chill cực kỳ!','☔ Ngoài trời đang mưa đêm, thầy/cô nhớ đóng cửa sổ kẻo lạnh nha!');
      else if(role==='balloon')list.push('🌧️ Mưa ướt hết cả khinh khí cầu rồi, may mà có cái dù vô hình! ☔🎈','🌦️ Ngoài trời chỗ bạn đang mưa đó, đi đâu nhớ mang theo áo mưa nha!');
      else if(role==='astro')list.push('🌧️ Cảm biến khí quyển báo ngoài trời đang mưa! Ngồi trong nhà là chuẩn bài!','☔ Mưa rơi làm dịu mát cả bầu trời, chúc thầy/cô làm việc thật tập trung!');
      else list.push('🌧️ Vệ tinh ghi nhận ngoài trời đang có mưa, độ ẩm tăng cao!');
    }else if(isCloudy){
      if(role==='sun')list.push('⛅ Hôm nay trời nhiều mây mát mẻ, không bị nắng gắt chút nào!');
      else if(role==='balloon')list.push('☁️ Bay xuyên qua mấy tầng mây bồng bềnh thích thật đó!');
    }else{
      if(role==='sun')list.push('☀️ Ngoài trời đang nắng ráo đẹp tuyệt, rất hợp để hoàn thành mục tiêu hôm nay!');
      else if(role==='moon')list.push('✨ Bầu trời ngoài kia đang quang đãng đầy sao, nhìn lên cửa sổ thử xem!');
    }
    if(Number.isFinite(t)){
      if(t<=18)list.push(`🥶 Ngoài trời đang se lạnh (${t}°C) đó, thầy/cô nhớ mặc thêm áo ấm nhé!`);
      else if(t>=35)list.push(`🥵 Ngoài trời đang nắng nóng (${t}°C), nhớ uống nhiều nước lọc nha!`);
    }
    return list;
  };
  const bindSkyQuotes=(el,quotes,role='space')=>{
    if(!el||!quotes.length)return;
    let idx=Math.floor(Math.random()*quotes.length),enterTimer=0;
    el.querySelector('.qc-sky-toy-tip')?.remove();
    el.addEventListener('mouseenter',()=>{
      clearTimeout(globalSkyTipTimer);clearTimeout(enterTimer);
      enterTimer=setTimeout(()=>{
        const wQuotes=getWeatherQuotes(role);
        const merged=wQuotes.length?[...wQuotes,...quotes]:quotes;
        globalSkyTip.textContent=merged[idx%merged.length];
        idx++;
        const r=el.getBoundingClientRect();
        globalSkyTip.classList.add('is-visible');
        const tipW=globalSkyTip.offsetWidth||220,tipH=globalSkyTip.offsetHeight||40;
        const left=Math.max(14,Math.min(window.innerWidth-tipW-14,r.left+r.width/2-tipW/2));
        const top=r.top>tipH+24?(r.top-tipH-10):(r.bottom+10);
        globalSkyTip.style.left=left.toFixed(0)+'px';
        globalSkyTip.style.top=top.toFixed(0)+'px';
      },260);
    });
    el.addEventListener('mouseleave',()=>{
      clearTimeout(enterTimer);clearTimeout(globalSkyTipTimer);
      globalSkyTipTimer=setTimeout(()=>globalSkyTip.classList.remove('is-visible'),500);
    });
  };
  const night=document.createElement('div');night.className='qc-ambient-layer is-hidden';night.dataset.layer='night';
  const aurora=document.createElement('div');aurora.className='qc-ambient-aurora';night.append(aurora);
  const moonOrbit=document.createElement('div');moonOrbit.className='qc-celestial-orbit is-set';moonOrbit.dataset.celestial='moon';
  const moon=document.createElement('div');moon.className='qc-ambient-moon';moonOrbit.append(moon);
  moonOrbit.insertAdjacentHTML('beforeend','<span class="qc-sky-toy-tip">🌙 Tuần trăng thực tế</span>');
  bindSkyQuotes(moonOrbit,[
    '🌙 Hình dáng của tui y hệt Mặt Trăng ngoài trời đêm nay đó!',
    '🌕 Ánh trăng dịu nhẹ giúp mắt thầy/cô đỡ mỏi hơn nè',
    '✨ Đêm nay trăng thanh gió mát, soạn đề cực chill luôn!',
    '🐰 Chú Cuội và Thỏ Ngọc gửi lời chúc thầy/cô ngủ ngon nha',
    '🌌 Tui đang soi sáng cho những câu hỏi tâm huyết của bạn đó!',
    '🌠 Thử ước một điều đi, biết đâu sao băng nghe thấy thì sao!'
  ],'moon');
  night.append(moonOrbit);
  const saturn=document.createElement('div');saturn.className='qc-ambient-saturn';saturn.style.pointerEvents='auto';saturn.style.cursor='pointer';
  saturn.innerHTML='<span class="qc-sky-toy-tip">🪐 Sao Thổ xin chào!</span><svg viewBox="0 0 96 60" width="100%" height="100%"><defs><radialGradient id="qcSatG" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#fffbeb"/><stop offset="45%" stop-color="#fde047"/><stop offset="100%" stop-color="#d97706"/></radialGradient></defs><ellipse cx="48" cy="30" rx="42" ry="10" fill="none" stroke="rgba(186,230,253,0.45)" stroke-width="5" transform="rotate(-18 48 30)"/><circle cx="48" cy="30" r="15.5" fill="url(#qcSatG)" stroke="#fef9c3" stroke-width="1.2"/><path d="M34 26 Q48 31 62 26 M33 32 Q48 37 63 32" fill="none" stroke="rgba(180,83,9,0.35)" stroke-width="1.8"/><path d="M 8 42 A 42 10 -18 0 0 88 18" fill="none" stroke="#bae6fd" stroke-width="3.2" stroke-linecap="round"/><path d="M 14 40 A 35 8 -18 0 0 82 20" fill="none" stroke="#fef08a" stroke-width="1.4" stroke-linecap="round"/></svg>';
  bindSkyQuotes(saturn,[
    '🪐 Vành đai của tui làm từ hàng tỷ mảnh băng lấp lánh đó!',
    '💫 Bay từ Sao Thổ tới đây chỉ để cổ vũ thầy/cô soạn đề!',
    '🔭 Hệ Mặt Trời rộng lớn, nhưng tri thức còn bao la hơn!',
    '✨ Đừng quên lưu bài thường xuyên nhé, tui canh giùm cho!'
  ]);
  night.append(saturn);
  const sat=document.createElement('div');sat.className='qc-ambient-satellite';sat.style.pointerEvents='auto';sat.style.cursor='pointer';
  sat.innerHTML='<span class="qc-sky-toy-tip">🛰️ Đang truyền tín hiệu...</span><svg viewBox="0 0 44 44" width="100%" height="100%" fill="none"><rect x="17" y="16" width="10" height="12" rx="2.5" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/><rect x="3" y="18" width="12" height="8" rx="1.5" fill="#0ea5e9" stroke="#bae6fd" stroke-width="1.4"/><rect x="29" y="18" width="12" height="8" rx="1.5" fill="#0ea5e9" stroke="#bae6fd" stroke-width="1.4"/><path d="M22 16 V10 M19 10 H25" stroke="#fde047" stroke-width="1.8" stroke-linecap="round"/><circle cx="22" cy="8" r="2" fill="#fde047"/></svg>';
  bindSkyQuotes(sat,[
    '🛰️ Tín hiệu Quiz Craft đang phủ sóng toàn vũ trụ! Bíp bíp!',
    '📡 Đang quét radar: Phát hiện một người thầy/cô siêu tâm huyết!',
    '⚡ Tốc độ đồng bộ dữ liệu đạt chuẩn ánh sáng!'
  ]);
  night.append(sat);
  for(let i=0;i<55;i++){
    const s=document.createElement('span');s.className='qc-ambient-star';
    const sz=(1.4+Math.random()*2.5).toFixed(1)+'px';
    s.style.cssText=`width:${sz};height:${sz};left:${(Math.random()*98).toFixed(1)}%;top:${(Math.random()*92).toFixed(1)}%;--dur:${(2.2+Math.random()*3.6).toFixed(1)}s;--del:${(Math.random()*3).toFixed(1)}s`;
    night.append(s);
  }
  const meteorStyles=[
    {len:250,thick:4.2,dx:-540,dy:310,dur:12.5,del:0.6,peak:1,s0:0.45,s1:1.05,col:'rgba(125,211,252,.85)',top:9,left:74},     // 1. Chéo từ phải trên xuống trái
    {len:215,thick:3.6,dx:520,dy:240,dur:14.0,del:4.2,peak:.95,s0:0.4,s1:1.0,col:'rgba(253,224,71,.78)',top:14,left:18},      // 2. Chéo ngược từ trái sang phải
    {len:290,thick:4.8,dx:195,dy:290,dur:15.5,del:8.0,peak:1,s0:0.06,s1:1.3,col:'rgba(110,231,183,.8)',top:22,left:44},       // 3. Từ sâu trong không gian lao thẳng ra trước (3D)
    {len:160,thick:2.6,dx:-460,dy:75,dur:11.0,del:11.5,peak:.85,s0:0.65,s1:0.75,col:'rgba(167,139,250,.75)',top:7,left:64}    // 4. Lướt ngang tầng cao ở phía xa
  ];
  meteorStyles.forEach(ms=>{
    const sh=document.createElement('span');sh.className='qc-ambient-shooting';
    const ang=(Math.atan2(ms.dy,ms.dx)*180/Math.PI+180).toFixed(1);
    sh.style.cssText=`--len:${ms.len}px;--thick:${ms.thick}px;--dx:${ms.dx}px;--dy: ${ms.dy}px;--ang:${ang}deg;--s0:${ms.s0};--s1:${ms.s1};--peak:${ms.peak};--tail-col:${ms.col};--top:${ms.top}%;--left:${ms.left}%;--dur:${ms.dur}s;--del:${ms.del}s`;
    night.append(sh);
  });
  const astro=document.createElement('div');astro.className='qc-ambient-astronaut';
  astro.title='Bấm vào Phi hành gia để mở Trạm khám phá & Minigame';
  astro.innerHTML='<span class="qc-sky-toy-tip">🧑‍🚀 Bấm vào tui để khám phá & chơi minigame!</span><svg viewBox="0 0 96 96" width="100%" height="100%"><g fill="none" stroke="#ffffff" stroke-width="2.6"><rect x="22" y="33" width="11" height="26" rx="5" fill="#64748b"/><path d="M32 42 L19 50 M64 42 L76 33 M40 64 L35 81 M56 64 L63 80" stroke-linecap="round" stroke-width="6.5" stroke="#ffffff"/><rect x="32" y="32" width="32" height="32" rx="11" fill="#ffffff"/><circle cx="48" cy="23" r="15.5" fill="#ffffff"/><rect x="37" y="16" width="22" height="14" rx="7" fill="#071326" stroke="#38bdf8" stroke-width="2.4"/><path d="M41 19.5 Q47 18 53 20" stroke="#bae6fd" stroke-width="1.8" stroke-linecap="round"/><circle cx="48" cy="46" r="4.5" fill="#38bdf8" stroke="none"/><rect x="41" y="53" width="14" height="4" rx="2" fill="#facc15" stroke="none"/></g></svg>';
  bindSkyQuotes(astro,[
    '🧑‍🚀 Bấm vào tui để mở Trạm vũ trụ & Minigame giải lao nhé!',
    '🚀 Bộ đề này chất lượng ngang tầm tên lửa Apollo luôn đó!',
    '🌌 Lơ lửng ngoài này mát lắm, bấm vào tui chơi thử 1 ván đi!',
    '🛸 Tui đang canh gác góc trái màn hình cho thầy/cô nè!',
    '⭐ Mỗi câu hỏi hay là một ngôi sao sáng cho học sinh!'
  ],'astro');
  astro.addEventListener('click',()=>openSkyCompanionModal('astro'));
  night.append(astro);

  const day=document.createElement('div');day.className='qc-ambient-layer is-hidden';day.dataset.layer='day';
  const sunOrbit=document.createElement('div');sunOrbit.className='qc-celestial-orbit is-set';sunOrbit.dataset.celestial='sun';
  const sun=document.createElement('div');sun.className='qc-ambient-sun';sunOrbit.append(sun);
  sunOrbit.insertAdjacentHTML('beforeend','<span class="qc-sky-toy-tip">☀️ Chúc một ngày tốt lành!</span>');
  bindSkyQuotes(sunOrbit,[
    '☀️ Chúc thầy/cô một ngày tràn đầy năng lượng và niềm vui!',
    '🌻 Nắng ấm lên rồi, soạn một bộ đề thật xuất sắc nào!',
    '😎 Đừng nhìn tui lâu quá kẻo chói mắt nha, lo soạn bài đi!',
    '🌤️ Thời tiết hôm nay đẹp tuyệt để chinh phục kiến thức mới!',
    '💛 Gửi chút vitamin D ấm áp tới góc làm việc của bạn!'
  ],'sun');
  day.append(sunOrbit);
  [0,1,2,3,4].forEach(c=>{
    const cloud=document.createElement('div');cloud.className='qc-ambient-cloud';
    cloud.style.cssText=`top:${(120+c*78)}px;transform:scale(${(0.68+c*0.14).toFixed(2)});opacity:${(0.75-c*0.08).toFixed(2)};--dur:${(40+c*11)}s;--del:${(-c*12)}s`;
    day.append(cloud);
  });
  [0,1,2,3,4,5].forEach(b=>{
    const bird=document.createElement('div');bird.className='qc-ambient-bird';
    bird.style.cssText=`top:${(138+b*38)}px;--dur:${(22+b*6)}s;--del:${(-b*7.5)}s`;
    bird.innerHTML='<svg viewBox="0 0 36 16" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M2 12 Q10 2 18 11 Q26 2 34 12"/></svg>';
    day.append(bird);
  });
  let dayFlyTurn=0;
  const triggerDaySkyFlyer=()=>{
    if(document.hidden||qcThemeMode==='custom'||(document.body.dataset.graphics||'high')==='low')return;
    const isDark=['dark','cyber','matrix','nebula','graphite'].includes(document.body.dataset.theme||'dark');
    if(isDark)return;
    if(dayFlyTurn%2===0){
      const jet=document.createElement('div');jet.className='qc-ambient-jet';
      jet.style.cssText=`top:${(150+Math.random()*120).toFixed(0)}px;scale:1.1;--dur:36s`;
      jet.innerHTML='<svg viewBox="0 0 36 24" width="36" height="24" fill="currentColor"><path d="M2 14 L14 12 L22 3 L25 3 L20 12 L31 11 L34 8 L36 8 L34 13 L36 17 L34 17 L31 14 L20 14 L25 22 L22 22 L14 14 L2 14 Z"/></svg><span class="qc-ambient-jet-trail"></span>';
      day.append(jet);
      setTimeout(()=>jet.remove(),36500);
    }else{
      const plane=document.createElement('div');plane.className='qc-ambient-plane';
      plane.style.cssText=`top:${(175+Math.random()*150).toFixed(0)}px;--dur:28s`;
      plane.innerHTML='<svg viewBox="0 0 36 22" width="100%" height="100%" fill="currentColor" style="transform:scaleX(-1)"><path d="M2 11 L34 2 L24 19 L17 13 L11 18 L12 12 Z" opacity="0.92"/><path d="M12 12 L34 2 L17 13 Z" fill="rgba(255,255,255,0.45)"/></svg>';
      day.append(plane);
      setTimeout(()=>plane.remove(),28500);
    }
    dayFlyTurn++;
  };
  setTimeout(triggerDaySkyFlyer,12000);
  setInterval(triggerDaySkyFlyer,300000);
  const balloon=document.createElement('div');balloon.className='qc-ambient-balloon';
  balloon.title='Bấm vào Khinh khí cầu để mở Đài quan sát & Minigame';
  balloon.innerHTML='<span class="qc-sky-toy-tip">🎈 Bấm vào tui để xem mẹo hay & chơi minigame!</span><svg viewBox="0 0 80 105" width="100%" height="100%"><path d="M40 8 C18 8 10 26 10 42 C10 58 26 70 32 76 L48 76 C54 70 70 58 70 42 C70 26 62 8 40 8 Z" fill="#f97316"/><path d="M40 8 C28 8 24 26 24 42 C24 58 32 70 36 76 L44 76 C48 70 56 58 56 42 C56 26 52 8 40 8 Z" fill="#facc15"/><path d="M33 76 L35 84 M47 76 L45 84" stroke="#78350f" stroke-width="2"/><rect x="33" y="84" width="14" height="10" rx="2" fill="#92400e"/></svg>';
  bindSkyQuotes(balloon,[
    '🎈 Bấm vào tui để mở Đài quan sát & 5 Minigame thư giãn nhé!',
    '🌤️ Gió nhẹ hiu hiu, lơ lửng trên mây thích thật đó!',
    '🧭 Thầy/cô muốn đi du lịch đâu không? Lên giỏ tui chở đi!',
    '🌈 Ngắm toàn cảnh Quiz Craft từ trên cao đẹp lắm luôn!',
    '🍃 Nhớ nghỉ giải lao uống nước cho mát người nha!'
  ],'balloon');
  balloon.addEventListener('click',()=>openSkyCompanionModal('balloon'));
  day.append(balloon);
  for(let p=0;p<14;p++){
    const petal=document.createElement('span');petal.className='qc-ambient-petal';
    petal.style.cssText=`--left:${(5+p*6.8).toFixed(1)}%;--dur:${(13+Math.random()*6).toFixed(1)}s;--del:${(-p*2.1).toFixed(1)}s`;
    day.append(petal);
  }
  for(let d=0;d<28;d++){
    const dust=document.createElement('span');dust.className='qc-ambient-dust';
    const sz=(3.5+Math.random()*4.5).toFixed(1)+'px';
    dust.style.cssText=`width:${sz};height:${sz};left:${(Math.random()*96).toFixed(1)}%;top:${(16+Math.random()*78).toFixed(1)}%;--dx:${((Math.random()*80)-40).toFixed(0)}px;--dy:${(-25-Math.random()*60).toFixed(0)}px;--dur:${(8+Math.random()*7).toFixed(1)}s;--del:${(Math.random()*4).toFixed(1)}s`;
    day.append(dust);
  }

  host.append(night,day);

  // Thiên thạch: lúc chỉ bay ngang qua bầu trời, lúc rơi xuống phát nổ tạo sóng xung kích (5 phút / lần)
  const METEOR_INTERVAL_MS = 300000;
  let lastMeteorWasFlyby=true;
  const triggerSkyMeteorEvent=()=>{
    if(document.hidden||qcThemeMode==='custom')return;
    const isDark=['dark','cyber','matrix','nebula','graphite'].includes(document.body.dataset.theme||'dark');
    const isFlyby=!lastMeteorWasFlyby;
    lastMeteorWasFlyby=isFlyby;


    // Tạo model thiên thạch SVG 3D có miệng hố va chạm và rãnh dung nham
    const uid='m'+Date.now()+Math.floor(Math.random()*999);
    const meteor=document.createElement('div');
    meteor.className='qc-sky-meteor '+(isDark?'is-night':'is-day');
    meteor.innerHTML=`
      <div class="qc-sky-meteor-tail"></div>
      <svg class="qc-sky-meteor-head" viewBox="0 0 80 80">
        <defs>
          <radialGradient id="${uid}g" cx="35%" cy="32%" r="68%">
            <stop offset="0%" stop-color="${isDark?'#fef08a':'#d6d3d1'}"/>
            <stop offset="45%" stop-color="${isDark?'#ea580c':'#78716c'}"/>
            <stop offset="100%" stop-color="${isDark?'#451a03':'#292524'}"/>
          </radialGradient>
        </defs>
        <path d="M40 6 L58 12 L72 28 L70 50 L54 68 L32 72 L14 60 L8 38 L18 18 Z" fill="url(#${uid}g)" stroke="${isDark?'#fde047':'#1c1917'}" stroke-width="2.5" stroke-linejoin="round"/>
        <polygon points="18,18 40,6 46,24 24,30" fill="rgba(255,255,255,${isDark?'0.32':'0.24'})"/>
        <ellipse cx="32" cy="44" rx="8" ry="6" fill="rgba(0,0,0,0.34)"/>
        <circle cx="52" cy="36" r="5.5" fill="rgba(0,0,0,0.3)"/>
        <circle cx="44" cy="56" r="4" fill="rgba(0,0,0,0.28)"/>
        <path d="M24 30 L36 38 L52 36 M36 38 L42 54" fill="none" stroke="${isDark?'#fef08a':'#f97316'}" stroke-width="2" stroke-linecap="round" opacity="${isDark?'0.9':'0.65'}"/>
      </svg>`;

    let startX,startY,endX,endY,dur;
    if(isFlyby){
      // Bay trọn vẹn từ ngoài mép phải sang hết mép trái màn hình (kèm cả đuôi 300px)
      startX=window.innerWidth+360;
      startY=window.innerHeight*(0.06+Math.random()*0.22);
      endX=-460;
      endY=startY+window.innerHeight*(0.22+Math.random()*0.20);
      dur=7600;
    }else{
      startX=window.innerWidth*(0.62+Math.random()*0.32);
      startY=-110;
      endX=window.innerWidth*(0.28+Math.random()*0.36);
      endY=window.innerHeight*(0.38+Math.random()*0.28);
      dur=5200;
    }
    const deg=Math.atan2(endY-startY,endX-startX)*180/Math.PI;

    meteor.style.transform=`translate(calc(${startX.toFixed(1)}px - 100% + 27px), calc(${startY.toFixed(1)}px - 50%)) rotate(${deg.toFixed(1)}deg)`;
    host.append(meteor);

    let lastEmberAt=0;
    const t0=performance.now();
    const fly=(now)=>{
      const p=Math.min(1,(now-t0)/dur);
      const ease=isFlyby?p:p*(0.45+0.55*p);
      const headX=startX+(endX-startX)*ease;
      const headY=startY+(endY-startY)*ease;
      meteor.style.transform=`translate(calc(${headX.toFixed(1)}px - 100% + 27px), calc(${headY.toFixed(1)}px - 50%)) rotate(${deg.toFixed(1)}deg)`;
      if(isFlyby&&p>0.92)meteor.style.opacity=String(Math.max(0,(1-p)/0.08));

      // Rải hạt tàn lửa nhỏ lấp lánh ngay tại đầu thiên thạch
      if(now-lastEmberAt>85&&p<0.98){
        lastEmberAt=now;
        const em=document.createElement('span');
        em.className='qc-meteor-ember';
        const px=headX+(Math.random()*14-7);
        const py=headY+(Math.random()*14-7);
        const ecol=isDark?['#ffffff','#fde047','#fb923c'][Math.floor(Math.random()*3)]:['#f97316','#ea580c','#78716c'][Math.floor(Math.random()*3)];
        em.style.cssText=`left:${px.toFixed(0)}px;top:${py.toFixed(0)}px;--esz:${(3+Math.random()*4).toFixed(1)}px;--ecol:${ecol};--ex:${((Math.random()-0.5)*44).toFixed(0)}px;--ey:${(-14-Math.random()*24).toFixed(0)}px`;
        host.append(em);
        setTimeout(()=>em.remove(),1000);
      }

      if(p<1){
        requestAnimationFrame(fly);
      }else{
        meteor.remove();
        if(isFlyby)return;

        // 1. Vụ nổ 4 lớp ngay đúng tâm đầu thiên thạch (endX, endY)
        const boomCore=document.createElement('div');
        boomCore.className='qc-meteor-boom-core';
        boomCore.style.left=endX+'px';boomCore.style.top=endY+'px';

        const boomFire=document.createElement('div');
        boomFire.className='qc-meteor-boom-fire';
        boomFire.style.left=endX+'px';boomFire.style.top=endY+'px';

        const smoke1=document.createElement('div');
        smoke1.className='qc-meteor-smoke';
        smoke1.style.left=endX+'px';smoke1.style.top=endY+'px';

        const smoke2=document.createElement('div');
        smoke2.className='qc-meteor-smoke is-upper';
        smoke2.style.left=endX+'px';smoke2.style.top=endY+'px';

        host.append(smoke1,smoke2,boomFire,boomCore);
        setTimeout(()=>{boomCore.remove();boomFire.remove();smoke1.remove();smoke2.remove();},4100);

        const debrisColors=isDark?['#ffffff','#fde047','#fb923c','#ef4444','#94a3b8']:['#ea580c','#f59e0b','#78716c','#44403c','#1c1917'];
        for(let i=0;i<28;i++){
          const sp=document.createElement('span');
          sp.className='qc-meteor-debris';
          const ang=(Math.PI*2*i/28)+(Math.random()*0.24-0.12);
          const travel=60+Math.random()*165;
          const dx=Math.cos(ang)*travel;
          const dy=Math.sin(ang)*travel+28;
          const ddur=(1.2+Math.random()*0.9).toFixed(2);
          sp.style.cssText=`left:${endX.toFixed(0)}px;top:${endY.toFixed(0)}px;--dsz:${(4+Math.random()*6).toFixed(1)}px;--dcol:${debrisColors[i%debrisColors.length]};--dx:${dx.toFixed(0)}px;--dy:${dy.toFixed(0)}px;--ddur:${ddur}s`;
          host.append(sp);
          setTimeout(()=>sp.remove(),Number(ddur)*1000+150);
        }

        // 2. 3 làn sóng xung kích trắng mờ có đuôi lan rộng toàn màn hình: làn 1 chưa thổi kịp thì làn 2, làn 3 tiếp tục đẩy tỏa tròn 360°
        const wave1=document.createElement('div');
        wave1.className='qc-meteor-shockwave';
        wave1.style.left=endX+'px';wave1.style.top=endY+'px';

        const wave2=document.createElement('div');
        wave2.className='qc-meteor-shockwave is-secondary';
        wave2.style.left=endX+'px';wave2.style.top=endY+'px';

        const wave3=document.createElement('div');
        wave3.className='qc-meteor-shockwave is-tertiary';
        wave3.style.left=endX+'px';wave3.style.top=endY+'px';

        host.append(wave1,wave2,wave3);

        const hitWaveMap=new WeakMap();
        const maxRadius=Math.hypot(window.innerWidth,window.innerHeight)*1.25;
        const waveStart=performance.now(),waveDur=6800;

        const expandWave=(now)=>{
          const wp=Math.min(1,(now-waveStart)/waveDur);
          const easeW=1-Math.pow(1-wp,1.45);
          const r1=easeW*maxRadius;
          const r2=Math.max(0,r1-135);
          const r3=Math.max(0,r1-270);
          const alpha=Math.max(0,1-wp*1.02);

          [
            {el:wave1,r:r1,op:alpha},
            {el:wave2,r:r2,op:alpha*0.76},
            {el:wave3,r:r3,op:alpha*0.56}
          ].forEach(w=>{
            const d=w.r*2;
            w.el.style.width=d.toFixed(0)+'px';
            w.el.style.height=d.toFixed(0)+'px';
            w.el.style.opacity=w.op.toFixed(2);
          });

          const liveTargets=[
            ...document.querySelectorAll('.qc-ambient-astronaut,.qc-ambient-balloon,.qc-celestial-orbit.is-risen,.qc-ambient-saturn,.qc-ambient-satellite,.qc-floating-note')
          ];
          const waveRadii=[r1,r2,r3];
          liveTargets.forEach(el=>{
            if(!el.isConnected)return;
            const r=el.getBoundingClientRect();
            if(!r.width&&!r.height)return;
            const cx=r.left+r.width/2,cy=r.top+r.height/2;
            const dx=cx-endX,dy=cy-endY;
            const dist=Math.hypot(dx,dy)||1;
            const hitCount=hitWaveMap.get(el)||0;

            if(hitCount<3&&waveRadii[hitCount]>=dist){
              const waveIdx=hitCount+1;
              hitWaveMap.set(el,waveIdx);
              const isNote=el.classList.contains('qc-floating-note');

              if(isNote){
                // Mỗi làn sóng chạm tới đều cộng dồn lực đẩy tỏa tròn 360° ra mép ngoài vòng tròn vụ nổ
                const prevX=parseFloat(el.style.getPropertyValue('--blast-x'))||0;
                const prevY=parseFloat(el.style.getPropertyValue('--blast-y'))||0;
                const boost=waveIdx===1?1:(waveIdx===2?0.72:0.55);
                const push=Math.max(150,Math.min(290,44000/dist))*boost;
                const pushX=prevX+(dx/dist)*push;
                const rawY=(dy/dist)*push;
                const pushY=prevY+(rawY<0?rawY*1.32:rawY);
                el.style.setProperty('--blast-x',`${pushX.toFixed(0)}px`);
                el.style.setProperty('--blast-y',`${pushY.toFixed(0)}px`);
                return;
              }

              // Nhân vật bầu trời: nếu chưa bị làn 1 đẩy thì làn 2/3 đẩy ra; nếu đã bị đẩy thì đẩy dạt thêm chút rồi từ từ trôi về
              const prevX=parseFloat(el.style.getPropertyValue('--blast-x'))||0;
              const prevY=parseFloat(el.style.getPropertyValue('--blast-y'))||0;
              const mult=waveIdx===1?1:0.35;
              const push=Math.max(125,Math.min(240,40000/dist))*mult;
              const pushX=prevX+(dx/dist)*push;
              const pushY=prevY+(dy/dist)*push;
              const spin=(dx>=0?1:-1)*(20+Math.random()*24);

              el.classList.remove('is-returning');
              el.classList.add('qc-blast-target');
              el.style.setProperty('--blast-x',`${pushX.toFixed(0)}px`);
              el.style.setProperty('--blast-y',`${pushY.toFixed(0)}px`);
              el.style.setProperty('--blast-rot',`${spin.toFixed(0)}deg`);

              clearTimeout(el._qcBlastReturnTimer);
              clearTimeout(el._qcBlastCleanTimer);
              el._qcBlastReturnTimer=setTimeout(()=>{
                if(!el.isConnected)return;
                el.classList.add('is-returning');
                el.style.setProperty('--blast-x','0px');
                el.style.setProperty('--blast-y','0px');
                el.style.setProperty('--blast-rot','0deg');
                el._qcBlastCleanTimer=setTimeout(()=>{
                  if(el.isConnected){
                    el.classList.remove('qc-blast-target','is-returning');
                    el.style.removeProperty('--blast-x');
                    el.style.removeProperty('--blast-y');
                    el.style.removeProperty('--blast-rot');
                  }
                },8000);
              },1600);
            }
          });

          if(wp<1){
            requestAnimationFrame(expandWave);
          }else{
            wave1.remove();wave2.remove();wave3.remove();
          }
        };
        requestAnimationFrame(expandWave);
      }
    };
    requestAnimationFrame(fly);
  };

  const spawnOneSanta=(fromRight,yRatio,scale=1,dur=19500)=>{
    if(document.hidden||qcThemeMode==='custom')return;
    const isDark=['dark','cyber','matrix','nebula','graphite'].includes(document.body.dataset.theme||'dark');
    if(!isDark)return;
    const sleigh=document.createElement('div');
    sleigh.className='qc-santa-sleigh';
    sleigh.style.left='0px';
    sleigh.style.top=(window.innerHeight*yRatio).toFixed(0)+'px';
    sleigh.innerHTML=`<svg viewBox="0 0 320 105" fill="none">
      <path d="M5 76 Q45 66 85 75" stroke="#fde047" stroke-width="2.5" stroke-dasharray="4 6" stroke-linecap="round" opacity="0.75"/>
      <circle cx="16" cy="68" r="2.2" fill="#fef08a"/><circle cx="34" cy="82" r="1.8" fill="#7dd3fc"/><circle cx="52" cy="64" r="2.5" fill="#fde047"/>
      <path d="M58 84 Q95 92 136 82 Q144 79 146 72" stroke="#facc15" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M76 84 L80 72 M116 84 L114 72" stroke="#facc15" stroke-width="2.5"/>
      <path d="M66 56 L126 56 L120 74 L74 74 Z" fill="#dc2626" stroke="#fca5a5" stroke-width="1.5"/>
      <circle cx="78" cy="48" r="12" fill="#15803d"/>
      <rect x="85" y="42" width="11" height="11" rx="2" fill="#38bdf8" transform="rotate(-12 85 42)"/>
      <circle cx="108" cy="46" r="11" fill="#dc2626"/>
      <circle cx="109" cy="33" r="7" fill="#fed7aa"/>
      <path d="M106 36 Q113 44 117 36 Z" fill="#ffffff"/>
      <path d="M102 30 Q108 17 116 28 Z" fill="#dc2626"/>
      <circle cx="101" cy="29" r="3" fill="#ffffff"/>
      <path d="M114 44 L125 41" stroke="#dc2626" stroke-width="4" stroke-linecap="round"/>
      <path d="M125 41 Q165 55 204 42 M125 41 Q215 58 268 40" stroke="#fde047" stroke-width="1.5" opacity="0.85"/>
      <g transform="translate(182, 26)">
        <ellipse cx="22" cy="30" rx="14" ry="7" fill="#92400e"/>
        <path d="M31 27 L36 16 L43 17 L41 22 L34 29 Z" fill="#92400e"/>
        <path d="M36 16 L34 7 M35 11 L31 9 M39 16 L41 8" stroke="#fde68a" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M12 34 L6 45 M18 35 L16 47 M28 34 L34 45 M32 33 L40 42" stroke="#78350f" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="43" cy="18" r="2" fill="#fef08a"/>
      </g>
      <g transform="translate(246, 22)">
        <ellipse cx="22" cy="30" rx="15" ry="7.5" fill="#b45309"/>
        <path d="M32 27 L38 15 L46 17 L43 22 L35 29 Z" fill="#b45309"/>
        <path d="M38 15 L36 5 M37 10 L32 8 M41 15 L44 6" stroke="#fde68a" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M11 34 L4 46 M18 35 L15 48 M29 34 L36 46 M33 33 L42 42" stroke="#78350f" stroke-width="2.5" stroke-linecap="round"/>
        <circle cx="46" cy="18" r="3" fill="#ef4444"/>
        <circle cx="46" cy="18" r="6" fill="rgba(239,68,68,0.45)"/>
      </g>
    </svg>`;
    host.append(sleigh);

    const startX=fromRight?(window.innerWidth+300):-300;
    const endX=fromRight?-300:(window.innerWidth+300);
    const dirSign=fromRight?-1:1;
    const t0=performance.now();
    const flySleigh=(now)=>{
      const p=Math.min(1,(now-t0)/dur);
      const x=startX+(endX-startX)*p;
      const waveY=Math.sin(p*Math.PI*2.5)*22-p*28;
      sleigh.style.transform=`translate(${x.toFixed(1)}px, ${waveY.toFixed(1)}px) scaleX(${dirSign}) scale(${scale}) rotate(-3deg)`;
      if(p<1)requestAnimationFrame(flySleigh);
      else sleigh.remove();
    };
    requestAnimationFrame(flySleigh);
  };

  const playSkyWhistleSound=(dur=1.4)=>{
    if(!soundOn)return;
    try{
      const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
      const ctx=new C(),now=ctx.currentTime;
      const osc=ctx.createOscillator(),gain=ctx.createGain();
      osc.type='sine';
      osc.frequency.setValueAtTime(1150,now);
      osc.frequency.exponentialRampToValueAtTime(2850,now+dur*0.55);
      osc.frequency.exponentialRampToValueAtTime(1450,now+dur);
      gain.gain.setValueAtTime(0.001,now);
      gain.gain.linearRampToValueAtTime(0.065,now+0.12);
      gain.gain.exponentialRampToValueAtTime(0.0008,now+dur);
      osc.connect(gain);gain.connect(ctx.destination);
      osc.start(now);osc.stop(now+dur+0.03);
      setTimeout(()=>{try{ctx.close();}catch(e){}},(dur+0.3)*1000);
    }catch(e){}
  };

  const playSkyFireworkPop=(mode='normal')=>{
    if(!soundOn)return;
    try{
      const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
      const ctx=new C(),now=ctx.currentTime;
      const isFinale=mode==='finale',isGiant=mode==='giant';
      const boomDur=isGiant?1.55:(isFinale?1.15:0.75);
      const bSize=Math.floor(ctx.sampleRate*boomDur),bBuf=ctx.createBuffer(1,bSize,ctx.sampleRate),bData=bBuf.getChannelData(0);
      for(let i=0;i<bSize;i++)bData[i]=(Math.random()*2-1)*Math.exp(-i/(ctx.sampleRate*(isGiant?0.36:isFinale?0.26:0.17)));
      const bSrc=ctx.createBufferSource();bSrc.buffer=bBuf;
      const bFilter=ctx.createBiquadFilter();bFilter.type='lowpass';bFilter.frequency.setValueAtTime(isGiant?460:(isFinale?520:360),now);bFilter.frequency.exponentialRampToValueAtTime(42,now+boomDur);
      const bGain=ctx.createGain();bGain.gain.setValueAtTime(isGiant?0.42:(isFinale?0.34:0.22),now);bGain.gain.exponentialRampToValueAtTime(0.001,now+boomDur);
      bSrc.connect(bFilter);bFilter.connect(bGain);bGain.connect(ctx.destination);
      bSrc.start(now);bSrc.stop(now+boomDur);

      if(isFinale||isGiant){
        const sStart=now+0.55,sDur=1.2;
        const sSize=Math.floor(ctx.sampleRate*sDur),sBuf=ctx.createBuffer(1,sSize,ctx.sampleRate),sData=sBuf.getChannelData(0);
        for(let i=0;i<sSize;i++){
          const env=Math.sin(Math.min(1,i/sSize)*Math.PI);
          const popSpike=Math.random()<0.08?(Math.random()*2-1)*1.4:0;
          sData[i]=((Math.random()*2-1)*0.45+popSpike)*env;
        }
        const sSrc=ctx.createBufferSource();sSrc.buffer=sBuf;
        const sFilter=ctx.createBiquadFilter();sFilter.type='bandpass';sFilter.frequency.setValueAtTime(3400,sStart);sFilter.Q.setValueAtTime(1.2,sStart);
        const sGain=ctx.createGain();sGain.gain.setValueAtTime(0.001,sStart);sGain.gain.linearRampToValueAtTime(0.24,sStart+0.18);sGain.gain.exponentialRampToValueAtTime(0.001,sStart+sDur);
        sSrc.connect(sFilter);sFilter.connect(sGain);sGain.connect(ctx.destination);
        sSrc.start(sStart);sSrc.stop(sStart+sDur);
      }
      setTimeout(()=>{try{ctx.close();}catch(e){}},2200);
    }catch(e){}
  };

  let fwShowRunning=false;
  const triggerSkyFireworksShow=()=>{
    if(fwShowRunning||document.hidden||qcThemeMode==='custom')return;
    const isDark=['dark','cyber','matrix','nebula','graphite'].includes(document.body.dataset.theme||'dark');
    if(!isDark)return;
    fwShowRunning=true;

    const canvas=document.createElement('canvas');
    canvas.className='qc-fw-canvas';
    const dpr=Math.min(2,window.devicePixelRatio||1);
    const resize=()=>{canvas.width=window.innerWidth*dpr;canvas.height=window.innerHeight*dpr;canvas.style.width=window.innerWidth+'px';canvas.style.height=window.innerHeight+'px';};
    resize();
    host.append(canvas);
    const ctx=canvas.getContext('2d');
    ctx.scale(dpr,dpr);

    const rockets=[],particles=[],flashes=[];
    const palettes=[
      ['#ff4d6d','#ffbe0b','#3a86ff','#06d6a0'],
      ['#f72585','#7209b7','#4cc9f0','#fde047'],
      ['#fb5607','#ffbe0b','#8338ec','#3a86ff'],
      ['#10b981','#38bdf8','#f43f5e','#facc15'],
      ['#e879f9','#38bdf8','#34d399','#fb7185']
    ];

    const spawnRocket=(sx,tx,ty,pal,opts={})=>{
      const kind=opts.kind||'normal';
      const flightFrames=opts.frames||(kind==='giant'?150:54);
      const g=kind==='giant'?0.030:0.13;
      const vx=(tx-sx)/flightFrames;
      const vy=(ty-window.innerHeight-0.5*g*flightFrames*flightFrames)/flightFrames;
      rockets.push({
        x:sx,y:window.innerHeight+8,px:sx,py:window.innerHeight+8,
        sx,sy:window.innerHeight+8,tx,ty,
        bx:sx,by:window.innerHeight+8,
        vx,vy,g,pal,kind,
        phase:Math.random()*Math.PI*2,
        spinDir:Math.random()<0.5?1:-1,
        startTime:0,
        durMs:kind==='whistler'?1850:0,
        whistlePlayed:false,
        withFlash:!!opts.withFlash
      });
    };

    const burstAt=(x,y,pal,kind,withFlash)=>{
      if(kind==='whistler')return;
      const isGiant=kind==='giant',isFinale=kind==='finale';
      playSkyFireworkPop(kind);

      if(isGiant||isFinale||withFlash){
        flashes.push({
          x,y,
          r:isGiant?320:(isFinale?180:210),
          alpha:isGiant?0.42:(isFinale?0.18:0.28),
          col:isGiant?'#fef08a':pal[0]
        });
      }

      const count=isGiant?130:(isFinale?72:58);
      const baseSpeed=isGiant?7.6:(isFinale?5.6:4.4);
      for(let i=0;i<count;i++){
        const ang=(Math.PI*2*i/count)+(Math.random()*0.07-0.035);
        const speed=baseSpeed*(isGiant?(0.55+Math.random()*0.55):(0.68+Math.random()*0.46));
        const col=pal[i%pal.length];
        particles.push({
          x,y,px:x,py:y,
          vx:Math.cos(ang)*speed,
          vy:Math.sin(ang)*speed,
          drag:isGiant?0.968:0.962,
          g:isGiant?0.052:0.068,
          alpha:1,
          decay:isGiant?(0.0075+Math.random()*0.004):(isFinale?(0.011+Math.random()*0.005):(0.013+Math.random()*0.006)),
          size:isGiant?2.8:(isFinale?2.3:2.0),
          col,
          crackle:isGiant?(Math.random()<0.72):(isFinale?(Math.random()<0.65):(Math.random()<0.25)),
          crackled:false
        });
      }
      const coreCount=isGiant?42:(isFinale?22:16);
      for(let k=0;k<coreCount;k++){
        const ang=(Math.PI*2*k/coreCount);
        const spd=(isGiant?2.8:2.0)+Math.random()*1.1;
        particles.push({x,y,px:x,py:y,vx:Math.cos(ang)*spd,vy:Math.sin(ang)*spd,drag:0.95,g:0.05,alpha:1,decay:isGiant?0.014:0.022,size:2.0,col:'#ffffff',crackle:false});
      }
    };

    const W=window.innerWidth,H=window.innerHeight;
    const baseX=W*(0.32+Math.random()*0.36);

    // 1. Mở màn: 3 quả pháo đại bay cực chậm — quả này bay lên nổ xong mới phóng quả tiếp theo (mỗi quả cách nhau 2.9 giây)
    [-85,0,85].forEach((dx,gIdx)=>{
      setTimeout(()=>{
        if(!canvas.isConnected)return;
        const tx=Math.max(110,Math.min(W-110,baseX+dx));
        const ty=H*(0.16+(gIdx%2)*0.05);
        spawnRocket(baseX,tx,ty,palettes[gIdx%palettes.length],{kind:'giant',frames:150});
      },gIdx*2900);
    });

    // 2. Thân màn (bắt đầu sau khi quả pháo đại thứ 3 vừa nổ ~8.8s): 10 quả pháo thường + 2 quả pháo rít xen kẽ (tổng 12 quả)
    const midStart=8800;
    for(let i=0;i<12;i++){
      setTimeout(()=>{
        if(!canvas.isConnected)return;
        const isWhistler=(i===3||i===8);
        const tx=baseX+(isWhistler?(Math.random()*160-80):(Math.random()*28-14));
        const ty=H*(0.16+Math.random()*0.20);
        spawnRocket(baseX,tx,ty,palettes[(i+1)%palettes.length],{kind:isWhistler?'whistler':'normal'});
      },midStart+i*920);
    }

    // 3. Kết màn (sau khi loạt 12 quả xong ~20.2s): 5 quả nổ gần nhau cùng lúc + tự bốc cháy lần 2 kêu xèo xèo
    setTimeout(()=>{
      if(!canvas.isConnected)return;
      const offsets=[-95,-48,0,48,95];
      offsets.forEach((dx,idx)=>{
        const tx=Math.max(90,Math.min(W-90,baseX+dx));
        const ty=H*(0.15+(idx%2)*0.05);
        spawnRocket(baseX,tx,ty,palettes[idx%palettes.length],{kind:'finale',frames:58});
      });
    },20200);

    let lastSpawnedDone=false;
    setTimeout(()=>{lastSpawnedDone=true;},22000);

    const loop=(now)=>{
      if(!canvas.isConnected)return;
      ctx.globalCompositeOperation='destination-out';
      ctx.fillStyle='rgba(0,0,0,0.20)';
      ctx.fillRect(0,0,window.innerWidth,window.innerHeight);
      ctx.globalCompositeOperation='lighter';

      for(let f=flashes.length-1;f>=0;f--){
        const fl=flashes[f];
        ctx.save();
        ctx.globalAlpha=Math.max(0,fl.alpha);
        const grad=ctx.createRadialGradient(fl.x,fl.y,0,fl.x,fl.y,fl.r);
        grad.addColorStop(0,'#ffffff');
        grad.addColorStop(0.28,fl.col||'#fde047');
        grad.addColorStop(1,'rgba(0,0,0,0)');
        ctx.fillStyle=grad;
        ctx.beginPath();ctx.arc(fl.x,fl.y,fl.r,0,Math.PI*2);ctx.fill();
        ctx.restore();
        fl.alpha-=0.022;
        if(fl.alpha<=0)flashes.splice(f,1);
      }

      for(let r=rockets.length-1;r>=0;r--){
        const rk=rockets[r];
        if(!rk.startTime)rk.startTime=now;
        rk.px=rk.x;rk.py=rk.y;

        if(rk.kind==='whistler'){
          if(!rk.whistlePlayed){rk.whistlePlayed=true;setTimeout(()=>playSkyWhistleSound(Math.max(0.4,(rk.durMs-700)/1000)),700);}
          const p=Math.min(1,(now-rk.startTime)/rk.durMs);
          const ease=1-Math.pow(1-p,1.65);
          const curBx=rk.sx+(rk.tx-rk.sx)*ease;
          const curBy=rk.sy+(rk.ty-rk.sy)*ease;
          const spinAngle=p*Math.PI*11*rk.spinDir+rk.phase;
          const radius=Math.sin(p*Math.PI)*38;
          rk.x=curBx+Math.cos(spinAngle)*radius;
          rk.y=curBy+Math.sin(spinAngle)*radius*0.65;
          ctx.strokeStyle='#e0f2fe';
          ctx.lineWidth=2.5;
          ctx.beginPath();ctx.moveTo(rk.px,rk.py);ctx.lineTo(rk.x,rk.y);ctx.stroke();
          particles.push({x:rk.x,y:rk.y,px:rk.x,py:rk.y,vx:-Math.cos(spinAngle)*1.2,vy:-Math.sin(spinAngle)*1.2+0.4,drag:0.92,g:0.03,alpha:0.95,decay:0.042,size:1.7,col:rk.pal[Math.floor(p*20)%rk.pal.length],crackle:false});
          if(p>=1)rockets.splice(r,1);
          continue;
        }

        rk.bx+=rk.vx;rk.by+=rk.vy;rk.vy+=rk.g;
        rk.x=rk.bx;rk.y=rk.by;
        ctx.strokeStyle=rk.kind==='giant'?'#fef08a':rk.pal[0];
        ctx.lineWidth=rk.kind==='giant'?3.6:2.6;
        ctx.beginPath();ctx.moveTo(rk.px,rk.py);ctx.lineTo(rk.x,rk.y);ctx.stroke();

        if(rk.kind==='giant'||Math.random()<0.65){
          const sparkCnt=rk.kind==='giant'?2:1;
          for(let s=0;s<sparkCnt;s++){
            particles.push({x:rk.x,y:rk.y,px:rk.x,py:rk.y,vx:(Math.random()-0.5)*(rk.kind==='giant'?1.6:0.8),vy:0.7,drag:0.95,g:0.04,alpha:0.9,decay:rk.kind==='giant'?0.028:0.045,size:rk.kind==='giant'?1.8:1.3,col:rk.kind==='giant'?'#fde047':rk.pal[1],crackle:false});
          }
        }
        if(rk.vy>=0||rk.y<=rk.ty){
          burstAt(rk.x,rk.y,rk.pal,rk.kind,rk.withFlash);
          rockets.splice(r,1);
        }
      }

      for(let p=particles.length-1;p>=0;p--){
        const pt=particles[p];
        pt.px=pt.x;pt.py=pt.y;
        pt.vx*=pt.drag;pt.vy=pt.vy*pt.drag+pt.g;
        pt.x+=pt.vx;pt.y+=pt.vy;
        pt.alpha-=pt.decay;

        if(pt.crackle&&!pt.crackled&&pt.alpha<0.46){
          pt.crackled=true;
          const subCols=['#fde047','#38bdf8','#fb7185','#34d399','#c084fc','#ffffff'];
          for(let s=0;s<6;s++){
            const ca=(Math.PI*2*s/6)+(Math.random()*0.4-0.2);
            const cs=1.4+Math.random()*1.9;
            particles.push({
              x:pt.x,y:pt.y,px:pt.x,py:pt.y,
              vx:pt.vx*0.25+Math.cos(ca)*cs,
              vy:pt.vy*0.25+Math.sin(ca)*cs,
              drag:0.91,g:0.045,
              alpha:1,decay:0.046+Math.random()*0.018,
              size:1.4,
              col:s%2===0?pt.col:subCols[(s+Math.floor(Math.random()*subCols.length))%subCols.length],
              crackle:false
            });
          }
        }

        if(pt.alpha<=0){particles.splice(p,1);continue;}
        ctx.globalAlpha=Math.max(0,pt.alpha)*0.82;
        ctx.strokeStyle=pt.col;
        ctx.lineWidth=pt.size;
        ctx.lineCap='round';
        ctx.beginPath();ctx.moveTo(pt.px,pt.py);ctx.lineTo(pt.x,pt.y);ctx.stroke();
      }
      ctx.globalAlpha=1;

      if(lastSpawnedDone&&!rockets.length&&!particles.length&&!flashes.length){
        canvas.remove();
        fwShowRunning=false;
        return;
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  };

  setTimeout(triggerSkyFireworksShow,120000);
  setInterval(triggerSkyFireworksShow,900000);


  let skyEventTurn=0;
  const triggerAlternatingSkyEvent=()=>{
    if(skyEventTurn%2===0){
      triggerSkyMeteorEvent();
    }else{
      const fromRight=Math.random()<0.5;
      const yRatio=0.10+Math.random()*0.16;
      const scale=0.85+Math.random()*0.2;
      spawnOneSanta(fromRight,yRatio,scale,19500);
    }
    skyEventTurn++;
  };
  setTimeout(triggerAlternatingSkyEvent,40000);
  setInterval(triggerAlternatingSkyEvent,210000);

  return host;
}
function renderAmbientScene(theme){
  const host=ensureAmbientLayers();
  const night=host.querySelector('[data-layer="night"]'),day=host.querySelector('[data-layer="day"]');
  const moon=host.querySelector('[data-celestial="moon"]'),sun=host.querySelector('[data-celestial="sun"]');
  const moonGraphic=host.querySelector('.qc-ambient-moon');
  if(moonGraphic)moonGraphic.innerHTML=buildRealMoonPhaseSvg(new Date());
  if(theme==='custom'){
    night?.classList.add('is-hidden');day?.classList.add('is-hidden');
    moon?.classList.replace('is-risen','is-set');sun?.classList.replace('is-risen','is-set');
    applyWeatherEffects();
    return;
  }
  const isDark=['dark','cyber','matrix','nebula','graphite'].includes(theme);
  updateCelestialRealtimeArc(host,isDark);
  requestAnimationFrame(()=>{
    night?.classList.toggle('is-hidden',!isDark);
    day?.classList.toggle('is-hidden',isDark);
    if(moon){moon.classList.toggle('is-risen',isDark);moon.classList.toggle('is-set',!isDark);}
    if(sun){sun.classList.toggle('is-risen',!isDark);sun.classList.toggle('is-set',isDark);}
    applyWeatherEffects();
  });
}
function resolveRealtimeTheme(){
  const h=new Date().getHours();
  return (h>=6&&h<18)?'mint':'dark';
}
function applyTheme(theme){
  const validThemes=['mint','sunset','ocean','lavender','mono','dark','cyber','matrix','nebula','graphite','custom','auto'];
  qcThemeMode=validThemes.includes(theme)?theme:'dark';
  clearInterval(qcAutoThemeTimer);qcAutoThemeTimer=0;
  let actual=qcThemeMode;
  if(qcThemeMode==='auto'){
    actual=resolveRealtimeTheme();
    syncRealtimeWeather();
    qcAutoThemeTimer=setInterval(()=>{
      if(qcThemeMode==='auto'){
        const rt=resolveRealtimeTheme();
        document.body.dataset.theme=rt;
        renderAmbientScene(rt);
      }
    },60000);
  }else if(qcThemeMode==='custom'){
    if(qcCustomThemeBg){
      let bgVid=document.getElementById('qcCustomBgVideo');
      const audioDock=document.getElementById('qcVideoAudioDock'),muteBtn=document.getElementById('qcVideoMuteBtn');
      if(qcCustomThemeBg.startsWith('data:video/')){
        document.body.classList.add('has-custom-video');
        document.body.style.removeProperty('--qc-custom-bg');
        if(!bgVid){
          bgVid=document.createElement('video');bgVid.id='qcCustomBgVideo';bgVid.className='qc-custom-bg-video';
          bgVid.autoplay=true;bgVid.loop=true;bgVid.muted=true;bgVid.playsInline=true;
          document.body.prepend(bgVid);
        }
        if(bgVid.src!==qcCustomThemeBg)bgVid.src=qcCustomThemeBg;
        bgVid.play().catch(()=>{bgVid.muted=true;bgVid.play().catch(()=>{});if(muteBtn){muteBtn.textContent='🔇';muteBtn.classList.add('is-muted');}});
        if(audioDock)audioDock.hidden=false;
        if(muteBtn){muteBtn.textContent=bgVid.muted?'🔇':'🔊';muteBtn.classList.toggle('is-muted',bgVid.muted);}
      }else{
        document.body.classList.remove('has-custom-video');
        if(bgVid)bgVid.remove();
        if(audioDock)audioDock.hidden=true;
        document.body.style.setProperty('--qc-custom-bg','url("'+qcCustomThemeBg.replace(/"/g,'\\"')+'")');
      }
    }else{qcThemeMode='dark';actual='dark';}
  }
  if(qcThemeMode!=='custom'){
    document.body.classList.remove('has-custom-video');
    document.body.style.removeProperty('--qc-custom-bg');
    document.getElementById('qcCustomBgVideo')?.remove();
    const audioDock=document.getElementById('qcVideoAudioDock');if(audioDock)audioDock.hidden=true;
  }
  document.body.dataset.theme=actual;
  if(el.themeSelect)el.themeSelect.value=qcThemeMode;
  renderAmbientScene(actual);
}
function mediaType(file){return file?.type?.startsWith('image/')?'image':file?.type?.startsWith('video/')?'video':file?.type?.startsWith('audio/')?'audio':'none';}
function fileData(file){
  return new Promise((resolve,reject)=>{
    const type=mediaType(file);if(type==='none')return reject(new Error('unsupported'));
    const reader=new FileReader();reader.onerror=()=>reject(new Error('read'));
    reader.onload=()=>{if(type!=='image'||file.name==='qc-auto-geo.png')return resolve(reader.result);
      const img=new Image();img.onload=()=>{const sc=Math.min(1,1400/img.width,1400/img.height),c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.width*sc));c.height=Math.max(1,Math.round(img.height*sc));const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);resolve(c.toDataURL('image/jpeg',.82));};img.onerror=()=>reject(new Error('read'));img.src=reader.result;};reader.readAsDataURL(file);
  });
}
function preview(img,url,remove){if(url)img.src=url;else img.removeAttribute('src');img.hidden=!url;if(remove)remove.hidden=!url;}
function appendMedia(container,media,cls='media-preview'){const m=validMedia(media);if(!m.url)return;let node;if(m.type==='video'){node=document.createElement('video');node.controls=true;node.preload='metadata';}else if(m.type==='audio'){node=document.createElement('audio');node.controls=true;node.preload='metadata';}else{node=document.createElement('img');node.alt=t('media.alt');}node.className=cls;node.src=m.url;container.append(node);}
function choiceText(q,idx){const t0=cleanOptionLabel(q.options?.[idx],idx);const hasImg=validMedia(q.optionMedia?.[idx]).url;if(t0&&hasImg)return t0+' + ảnh';if(hasImg)return t('bank.imageChoice');return t0||t('bank.emptyChoice');}

