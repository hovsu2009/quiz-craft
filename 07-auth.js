/* ============================================================
   Quiz Craft — Đăng nhập, tài khoản giáo viên và cài đặt tài khoản
   Phần 07 / 12. Nạp theo đúng thứ tự trong README.md.
   ============================================================ */

/* ==================== Auth ==================== */
function authModeSet(mode){
  authMode=['register','forgot'].includes(mode)?mode:'login';
  const reg=authMode==='register',forgot=authMode==='forgot';
  el.authTitle.textContent=reg?'Tạo tài khoản giáo viên':forgot?'Khôi phục mật khẩu':'Đăng nhập bằng Email';
  el.authIntro.textContent=reg?'Tạo tài khoản giáo viên bằng tên, email và mật khẩu. Email cần xác minh OTP một lần.':forgot?'Nhập email để nhận OTP, sau đó đặt mật khẩu mới.':'Đăng nhập bằng email và mật khẩu. Tài khoản sẽ được ghi nhớ trên thiết bị này.';
  el.authSubmit.textContent=reg?'Xác minh và tạo tài khoản':forgot?'Xác minh OTP và đổi mật khẩu':'Đăng nhập';
  el.authSwitch.hidden=false;
  el.authSwitch.textContent=forgot?'Tôi đã nhớ mật khẩu':reg?'Đã có tài khoản? Đăng nhập':'Chưa có tài khoản? Đăng ký';
  el.nameField.hidden=!reg;el.authName.required=reg;
  el.otpField.hidden=!reg&&!forgot;el.sendOtpBtn.hidden=!reg&&!forgot;
  el.forgotPasswordBtn.hidden=reg;
  el.forgotPasswordBtn.textContent=forgot?'Đăng ký':'Quên mật khẩu?';
  el.forgotPasswordBtn.onclick=forgot?(e)=>{e.preventDefault();e.stopImmediatePropagation();authModeSet('register');}:(e)=>{e.preventDefault();e.stopImmediatePropagation();authModeSet('forgot');};
  const remWrap=document.getElementById('rememberMeWrap');if(remWrap)remWrap.hidden=reg||forgot;
  el.authPassword.required=true;
  el.authPasswordLabel.textContent=forgot?'Mật khẩu mới':'Mật khẩu';
  el.authPassword.autocomplete=authMode==='login'?'current-password':'new-password';
  el.authPassword.placeholder=forgot||reg?'Tối thiểu 8 ký tự':'Nhập mật khẩu';
  if(!reg&&!forgot&&!el.authEmail.value){try{el.authEmail.value=localStorage.getItem(AUTH_EMAIL_KEY)||'';}catch(e){}}
  el.authOtp.value='';el.authOtp.disabled=true;el.authOtp.style.opacity='0.45';el.authOtp.style.cursor='not-allowed';el.authOtp.placeholder='Bấm Gửi mã OTP trước';
  el.authPassword.value='';el.authPassword.type='password';const authEye=$('toggleAuthPasswordBtn');if(authEye){authEye.classList.remove('is-visible');authEye.setAttribute('aria-label','Hiện mật khẩu');authEye.title='Hiện mật khẩu';}if(el.authName)el.authName.value='';
  el.authError.hidden=true;otpRequestId='';
  if(typeof window.__qcResetHumanCaptcha==='function')window.__qcResetHumanCaptcha();
  (function renderAuthCaptcha(tries){
    if(window.turnstile){
      document.querySelectorAll('#authModal .cf-turnstile').forEach(w=>{
        if(!w.dataset.rendered){w.dataset.rendered='1';window.turnstile.render(w);}
        else{try{window.turnstile.reset(w);}catch(e){}}
      });
    }else if(tries<30){setTimeout(()=>renderAuthCaptcha(tries+1),200);}
  })(0);
  if(reg||forgot){
    const email=String(el.authEmail.value||'').trim().toLowerCase();
    const purpose=reg?'register':'reset_password';
    const saved=email?window.__qcOtpStore?.[email]:null;
    if(saved&&saved.purpose===purpose&&saved.exp>Date.now()&&saved.otpId){
      otpRequestId=saved.otpId;
      el.otpField.hidden=false;
      el.authOtp.disabled=false;el.authOtp.style.opacity='1';el.authOtp.style.cursor='text';el.authOtp.placeholder='Nhập mã gửi tới email';
    }
    if(getAuthOtpCooldown()>Date.now()&&!authOtpTimer)authOtpTimer=setInterval(updateAuthOtpBtn,1000);
    updateAuthOtpBtn();
  }
}
function authButton(session){el.authBtn.textContent=session?.name?session.name:t('auth.loginButton');}
function closeAuthModal(){
  pendingExportAfterAuth=false;
  el.authModal.hidden=true;
}
function requestExport(){
  if(currentTeacherSession())return openExportModal();
  pendingExportAfterAuth=true;
  el.exportModal.hidden=true;
  el.authForm.reset();
  authModeSet('login');
  el.authIntro.textContent='Bạn cần đăng nhập để xuất bài tập';
  el.authModal.hidden=false;
  el.closeAuthBtn.hidden=false;
  el.authEmail.focus();
}
function finishAuthSuccess(session,message){
  const resumeExport=pendingExportAfterAuth;
  pendingExportAfterAuth=false;
  authButton(session);
  el.authModal.hidden=true;
  el.closeAuthBtn.hidden=false;
  loadTeacherIntegrationState();
  toast(message);
  if(resumeExport){
    if(currentTeacherSession()){
      openExportModal().catch(error=>{
        console.error('[Quiz Craft] Không thể mở phần xuất sau đăng nhập:',error);
        toast('Đăng nhập thành công nhưng chưa thể mở phần xuất. Hãy nhấn “Xuất bài tập” lần nữa.');
      });
    }else{
      toast('Hãy đăng nhập bằng tài khoản giáo viên để xuất bài tập.');
    }
  }
}
function getGuestId(){try{let id=localStorage.getItem('quiz-craft-guest-id-v1');if(!id){id='GUEST-'+(crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random());localStorage.setItem('quiz-craft-guest-id-v1',id);}return id;}catch(e){return 'GUEST-'+Date.now().toString(36)+Math.random().toString(36).slice(2);}}
let authOtpTimer=0;
const AUTH_OTP_CD_KEY='qc-global-otp-cooldown-until';
function getAuthOtpCooldown(){try{return Number(localStorage.getItem(AUTH_OTP_CD_KEY)||0);}catch(e){return 0;}}
function setAuthOtpCooldown(until){try{localStorage.setItem(AUTH_OTP_CD_KEY,String(until));}catch(e){}}
function updateAuthOtpBtn(){
  if(!el.sendOtpBtn)return;
  const left=Math.ceil((getAuthOtpCooldown()-Date.now())/1000);
  if(left>0){el.sendOtpBtn.disabled=true;el.sendOtpBtn.textContent='Gửi mã OTP ('+left+'s)';}
  else{clearInterval(authOtpTimer);authOtpTimer=0;el.sendOtpBtn.disabled=false;el.sendOtpBtn.textContent='Gửi mã OTP';}
}
async function sendAuthOtp(){
  if(Date.now()<getAuthOtpCooldown())return;
  try{
    const email=el.authEmail.value.trim().toLowerCase(),name=el.authName.value.trim(),password=el.authPassword.value;
    if(!email)throw new Error('Hãy nhập email hợp lệ.');
    if(authMode==='register'&&!name)throw new Error('Hãy nhập tên hiển thị.');
    if(password.length<8||password.length>128)throw new Error('Mật khẩu phải có từ 8 đến 128 ký tự.');
    el.sendOtpBtn.disabled=true;el.sendOtpBtn.textContent='Đang gửi...';
    const purpose=authMode==='register'?'register':'reset_password';
    const result=await appsScriptJsonp({action:'requestOtp',email,role:'GIAOVIEN',purpose,displayName:name,guestId:getGuestId()});
    if(!result||!result.ok)throw new Error(result&&result.error||'Không gửi được OTP.');
    otpRequestId=result.otpId;
    el.otpField.hidden=false;
    el.authOtp.disabled=false;el.authOtp.style.opacity='1';el.authOtp.style.cursor='text';el.authOtp.placeholder='Nhập mã gửi tới email';
    setAuthOtpCooldown(Date.now()+120000);
    clearInterval(authOtpTimer);authOtpTimer=setInterval(updateAuthOtpBtn,1000);updateAuthOtpBtn();
    el.authOtp.focus();toast(`Đã gửi mã OTP tới ${email}. Nếu chưa thấy ở Hộp thư đến, hãy kiểm tra thêm mục Thư rác (Spam) nhé!`);
  }catch(e){updateAuthOtpBtn();el.authError.textContent=e.message||'Không gửi được OTP.';el.authError.hidden=false;}
}
async function qcSaveTeacherSession(session,remember=true){
  if(remember){
    try{sessionStorage.removeItem(SKEY);}catch(e){}
    await store.setItem(SKEY,JSON.stringify(session));
  }else{
    await store.removeItem(SKEY);
    try{sessionStorage.setItem(SKEY,JSON.stringify(session));}catch(e){}
  }
}
async function loadSession(){
  let saved=null,fromTemp=false;
  try{
    let raw=null;
    try{raw=sessionStorage.getItem(SKEY);}catch(e){}
    if(raw)fromTemp=true;
    else raw=await store.getItem(SKEY);
    saved=raw?JSON.parse(raw):null;
    if(saved&&saved.sessionToken){
      window.quizCraftSession=saved;
      if(saved.teacherId)TEACHER_CODE=saved.teacherId;
      authButton(saved);
      let live;
      try{live=await appsScriptJsonp({action:'session',sessionToken:saved.sessionToken,guestId:saved.guestId||''});}
      catch(networkError){return;}
      if(live&&live.ok&&live.authenticated){
        window.quizCraftSession={...saved,...live.session,sessionToken:saved.sessionToken};
        if(live.session.role==='GIAOVIEN')TEACHER_CODE=live.session.teacherId||TEACHER_CODE;
        await qcSaveTeacherSession(window.quizCraftSession,!fromTemp);authButton(window.quizCraftSession);return;
      }
      if(live&&live.ok&&live.authenticated===false&&!saved.isGoogle){
        await store.removeItem(SKEY);try{sessionStorage.removeItem(SKEY);}catch(e){}
        window.quizCraftSession=null;authButton(null);
      }
      return;
    }
    window.quizCraftSession=null;authButton(null);
  }catch(e){
    if(saved&&saved.sessionToken){window.quizCraftSession=saved;authButton(saved);return;}
    window.quizCraftSession=null;authButton(null);
  }
}
async function authSubmit(event){
  event.preventDefault();
  const email=el.authEmail.value.trim().toLowerCase(),password=el.authPassword.value,enteredName=el.authName.value.trim(),guestId=getGuestId();
  const remember=document.getElementById('authRememberMe')?.checked!==false;
  try{
    if(!email)throw new Error('Hãy nhập email.');
    if(!window.__qcHumanToken)throw new Error('Vui lòng tích chọn "Tôi không phải là người máy" trước khi tiếp tục.');
    if(authMode==='login'){
      if(!password)throw new Error('Hãy nhập mật khẩu.');
      const result=await appsScriptJsonp({action:'login',email,password,guestId});
      if(!result||!result.ok)throw new Error(result&&result.error||'Email hoặc mật khẩu không đúng.');
      const session={...result.session,sessionToken:result.sessionToken,guestId:result.session.guestId||guestId};
      await qcSaveTeacherSession(session,remember);window.quizCraftSession=session;
      try{if(remember)localStorage.setItem(AUTH_EMAIL_KEY,email);else localStorage.removeItem(AUTH_EMAIL_KEY);}catch(e){}
      if(session.role==='GIAOVIEN')TEACHER_CODE=session.teacherId||TEACHER_CODE;
      finishAuthSuccess(session,remember?'Đăng nhập thành công (đã ghi nhớ thiết bị).':'Đăng nhập thành công (tự thoát khi đóng trình duyệt).');return;
    }
    if(password.length<8||password.length>128)throw new Error('Mật khẩu phải có từ 8 đến 128 ký tự.');
    if(!otpRequestId)throw new Error('Hãy nhấn “Gửi mã OTP” trước.');
    const purpose=authMode==='register'?'register':'reset_password';
    const result=await appsScriptJsonp({action:'verifyOtp',email,role:'GIAOVIEN',purpose,otpId:otpRequestId,otp:el.authOtp.value.trim(),password,displayName:enteredName,guestId});
    if(!result||!result.ok)throw new Error(result&&result.error||'OTP không hợp lệ.');
    otpRequestId='';
    if(result.passwordReset){authModeSet('login');el.authEmail.value=email;toast('Đã đổi mật khẩu. Hãy đăng nhập bằng mật khẩu mới.');return;}
    const session={...result.session,sessionToken:result.sessionToken,guestId:result.session.guestId||guestId};
    await qcSaveTeacherSession(session,true);window.quizCraftSession=session;try{localStorage.setItem(AUTH_EMAIL_KEY,email);}catch(e){}
    if(session.role==='GIAOVIEN')TEACHER_CODE=session.teacherId||TEACHER_CODE;
    finishAuthSuccess(session,'Tạo tài khoản và đăng nhập thành công.');
  }catch(e){el.authError.textContent=e.message||'Không thể xác thực tài khoản.';el.authError.hidden=false;}
}
function onGoogleTeacherCredential(response){
  const credential=String(response&&response.credential||'');
  if(!credential){toast('Google không trả về mã xác thực.');return;}
  appsScriptJsonp({action:'googleLogin',idToken:credential,role:'GIAOVIEN',guestId:getGuestId()}).then(async result=>{
    if(!result||!result.ok)throw new Error(result&&result.error||'Đăng nhập Google thất bại.');
    const session={...result.session,sessionToken:result.sessionToken,guestId:result.session.guestId||getGuestId()};
    await qcSaveTeacherSession(session,true);window.quizCraftSession=session;
    try{if(session.email)localStorage.setItem(AUTH_EMAIL_KEY,String(session.email).trim().toLowerCase());}catch(e){}
    if(session.teacherId)TEACHER_CODE=session.teacherId;
    finishAuthSuccess(session,'Đăng nhập Google thành công (đã liên kết với tài khoản Email này).');
  }).catch(error=>{if(el.authError){el.authError.textContent=error.message||'Không thể đăng nhập Google.';el.authError.hidden=false;}});
}
function setupGoogleWaveButton(mountEl){
  if(!mountEl||mountEl.parentElement?.classList.contains('qc-g-btn-shell'))return;
  const shell=document.createElement('div');shell.className='qc-g-btn-shell';
  const visual=document.createElement('div');visual.className='qc-g-visual';visual.setAttribute('aria-hidden','true');
  const charsHtml=Array.from('Tiếp tục sử dụng dịch vụ bằng Google').map(ch=>`<span class="qc-g-char">${ch===' '?'&nbsp;':ch}</span>`).join('');
  visual.innerHTML=`<span class="qc-g-logo"><svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg></span><span class="qc-g-text">${charsHtml}</span>`;
  mountEl.parentNode.insertBefore(shell,mountEl);shell.append(visual,mountEl);
  const logoEl=visual.querySelector('.qc-g-logo'),textEl=visual.querySelector('.qc-g-text'),charEls=Array.from(visual.querySelectorAll('.qc-g-char')),total=charEls.length;
  let progress=0,target=0,lastTs=0,rafId=0;
  const renderFrame=(ts)=>{
    if(!lastTs)lastTs=ts;const dt=Math.min(0.05,(ts-lastTs)/1000);lastTs=ts;const step=dt/1.75;
    if(target>progress)progress=Math.min(1,progress+step);else if(target<progress)progress=Math.max(0,progress-step);
    const maxTravel=Math.max(220,(shell.offsetWidth||360)-48);
    if(logoEl)logoEl.style.transform=`translateX(${(progress*maxTravel).toFixed(2)}px) rotate(${(progress*360).toFixed(1)}deg)`;
    if(textEl)textEl.style.transform=`translateX(${(-progress*18).toFixed(2)}px)`;
    const dir=target===1?1:-1;
    for(let i=0;i<total;i++){
      const dist=Math.abs(progress-(0.08+((i+0.5)/total)*0.84)),radius=0.085;
      if(progress>0.001&&progress<0.999&&dist<radius){const lift=Math.cos((dist/radius)*(Math.PI/2));charEls[i].style.transform=`translateY(${(-lift*5.5).toFixed(2)}px)`;charEls[i].style.color=dir===1?'#38bdf8':'#10b981';}
      else{charEls[i].style.transform='';charEls[i].style.color='';}
    }
    if(Math.abs(target-progress)>0.0005)rafId=requestAnimationFrame(renderFrame);else{rafId=0;lastTs=0;}
  };
  const startSync=(nt)=>{target=nt;if(!rafId){lastTs=0;rafId=requestAnimationFrame(renderFrame);}};
  shell.addEventListener('mouseenter',()=>startSync(1));shell.addEventListener('mouseleave',()=>startSync(0));
}
function initGoogleTeacherAuth(){
  if(!el.googleAuthMount||!el.googleAuthNote)return;
  setupGoogleWaveButton(el.googleAuthMount);
  if(!GOOGLE_CLIENT_ID||GOOGLE_CLIENT_ID.indexOf('.apps.googleusercontent.com')<0){el.googleAuthNote.textContent='Login';return;}
  const render=()=>{
    if(!window.google||!google.accounts||!google.accounts.id)return false;
    const isDark=['dark','cyber','matrix','nebula','graphite','custom'].includes(document.body.dataset.theme||'dark');
    el.googleAuthMount.replaceChildren();
    google.accounts.id.initialize({client_id:GOOGLE_CLIENT_ID,callback:onGoogleTeacherCredential,auto_select:false});
    google.accounts.id.renderButton(el.googleAuthMount,{type:'standard',shape:'pill',theme:isDark?'filled_black':'outline',size:'large',text:'continue_with',locale:'vi',width:360});
    el.googleAuthNote.textContent='Đăng nhập an toàn bằng tài khoản Google.';return true;
  };
  let attempts=0;const wait=()=>{if(render()||attempts++>30)return;setTimeout(wait,250);};wait();
}

let accPassOtpId='',accOtpTimer=0;
const ACC_OTP_CD_KEY='qc-global-otp-cooldown-until';
function getAccOtpCooldown(){try{return Number(localStorage.getItem(ACC_OTP_CD_KEY)||0);}catch(e){return 0;}}
function setAccOtpCooldown(until){try{localStorage.setItem(ACC_OTP_CD_KEY,String(until));}catch(e){}}
function restoreSavedAccOtp(){
  const email=String(window.quizCraftSession?.email||'').trim().toLowerCase();
  const saved=email?window.__qcOtpStore?.[email]:null;
  if(saved&&saved.purpose==='change_password'&&saved.exp>Date.now()&&saved.otpId){
    accPassOtpId=saved.otpId;
    return true;
  }
  accPassOtpId='';
  return false;
}
function setAccOtpInputState(unlocked){
  const inp=$('accChangePassOtpInput');if(!inp)return;
  inp.disabled=!unlocked;
  inp.style.opacity=unlocked?'1':'0.45';
  inp.style.cursor=unlocked?'text':'not-allowed';
  inp.placeholder=unlocked?'Nhập mã 6 số từ Email':'Bấm Gửi mã OTP trước';
}
function updateAccOtpBtn(){
  const btn=$('accSendPassOtpBtn');if(!btn)return;
  const left=Math.ceil((getAccOtpCooldown()-Date.now())/1000);
  if(left>0){btn.disabled=true;btn.textContent='Gửi mã OTP ('+left+'s)';}
  else{clearInterval(accOtpTimer);accOtpTimer=0;btn.disabled=false;btn.textContent='Gửi mã OTP';}
}
function openAccountSettingsModal(){
  const s=window.quizCraftSession;if(!s)return;
  const modal=$('accountSettingsModal');
  $('accEmailDisplay').textContent='Email: '+(s.email||'')+(s.teacherId?' · Mã GV: '+s.teacherId:'');
  $('accNewNameInput').value=s.name||'';
  ['accOldPassInput','accNewPassInput','accConfirmPassInput'].forEach(id=>{const inp=$(id);if(inp){inp.value='';inp.type='password';}});
  if($('accChangePassOtpInput'))$('accChangePassOtpInput').value='';
  setAccOtpInputState(restoreSavedAccOtp());
  modal.querySelectorAll('.acc-pass-eye').forEach(btn=>{btn.classList.remove('is-visible');btn.setAttribute('aria-label','Hiện mật khẩu');btn.title='Hiện mật khẩu';});
  if(getAccOtpCooldown()>Date.now()&&!accOtpTimer)accOtpTimer=setInterval(updateAccOtpBtn,1000);
  updateAccOtpBtn();
  $('accDeleteConfirmBox').hidden=true;$('accDeletePhraseInput').value='';
  const delBtn=$('accConfirmDeleteBtn');delBtn.disabled=true;delBtn.style.opacity='0.45';delBtn.style.cursor='not-allowed';
  if(typeof window.__qcResetHumanCaptcha==='function')window.__qcResetHumanCaptcha();
  modal.hidden=false;
}
function bindAccountSettingsEvents(){

  const modal=$('accountSettingsModal');if(!modal||modal.dataset.bound)return;modal.dataset.bound='1';
  $('closeAccountSettingsBtn')?.addEventListener('click',()=>modal.hidden=true);
  modal.addEventListener('click',e=>{if(e.target.dataset.closeAccount!==undefined)modal.hidden=true;});
  modal.querySelectorAll('.acc-pass-eye').forEach(btn=>{
    btn.addEventListener('click',()=>{
      const inp=$(btn.dataset.target);if(!inp)return;
      const reveal=inp.type==='password';
      inp.type=reveal?'text':'password';
      btn.classList.toggle('is-visible',reveal);
      btn.setAttribute('aria-label',reveal?'Ẩn mật khẩu':'Hiện mật khẩu');
      btn.title=reveal?'Ẩn mật khẩu':'Hiện mật khẩu';
    });
  });
  $('saveAccountNameBtn')?.addEventListener('click',async()=>{
    const s=window.quizCraftSession,newName=$('accNewNameInput').value.trim();
    if(!newName)return toast('Tên hiển thị không được để trống.');
    if(newName===s.name)return toast('Tên mới giống tên hiện tại.');
    const btn=$('saveAccountNameBtn');btn.disabled=true;btn.textContent='Đang lưu...';
    try{
      const res=await appsScriptJsonpDirect({action:'updateAccount',uuid:s.uuid,newName});
      if(!res||!res.ok)throw new Error(res?.error||'Không thể cập nhật tên.');
      s.name=res.name;await store.setItem(SKEY,JSON.stringify(s));authButton(s);
      toast('Đã đổi tên hiển thị thành công!');
    }catch(err){toast(err.message||'Lỗi khi đổi tên.');}
    finally{btn.disabled=false;btn.textContent='Lưu tên mới';}
  });
  $('accSendPassOtpBtn')?.addEventListener('click',async()=>{
    const s=window.quizCraftSession;if(!s||!s.email)return toast('Không tìm thấy Email của tài khoản.');
    const oldPassword=$('accOldPassInput')?.value||'',newPassword=$('accNewPassInput')?.value||'',confirmPassword=$('accConfirmPassInput')?.value||'';
    if(!oldPassword)return toast('Vui lòng nhập mật khẩu cũ trước khi gửi mã OTP.');
    if(newPassword.length<8)return toast('Mật khẩu mới phải có ít nhất 8 ký tự.');
    if(newPassword!==confirmPassword)return toast('Mật khẩu nhập lại không khớp.');
    if(oldPassword===newPassword)return toast('Mật khẩu mới phải khác mật khẩu cũ.');
    if(!window.__qcHumanToken)return toast('Vui lòng tích chọn "Tôi không phải là người máy" trước khi gửi mã OTP.');
    if(Date.now()<getAccOtpCooldown())return;
    const btn=$('accSendPassOtpBtn');btn.disabled=true;btn.textContent='Đang gửi...';
    try{
      const res=await appsScriptJsonpDirect({action:'requestOtp',email:s.email,purpose:'change_password'});
      if(!res||!res.ok)throw new Error(res?.error||'Không gửi được mã OTP.');
      accPassOtpId=res.otpId;
      if(window.__qcResetHumanCaptcha)window.__qcResetHumanCaptcha();
      setAccOtpInputState(true);
      setAccOtpCooldown(Date.now()+120000);
      clearInterval(accOtpTimer);
      accOtpTimer=setInterval(updateAccOtpBtn,1000);
      updateAccOtpBtn();
      $('accChangePassOtpInput')?.focus();
      toast(`Đã gửi mã OTP xác nhận đổi mật khẩu tới ${s.email}. Nhớ kiểm tra cả mục Thư rác (Spam) nếu chưa thấy nhé!`);
    }catch(err){
      toast(err.message||'Không thể gửi mã OTP.');
      updateAccOtpBtn();
    }
  });
  $('saveAccountPassBtn')?.addEventListener('click',async()=>{
    const s=window.quizCraftSession,oldPassword=$('accOldPassInput').value,newPassword=$('accNewPassInput').value,confirmPassword=$('accConfirmPassInput').value,otp=$('accChangePassOtpInput').value.trim();
    if(!oldPassword)return toast('Vui lòng nhập mật khẩu cũ.');
    if(newPassword.length<8)return toast('Mật khẩu mới phải có ít nhất 8 ký tự.');
    if(newPassword!==confirmPassword)return toast('Mật khẩu nhập lại không khớp.');
    if(oldPassword===newPassword)return toast('Mật khẩu mới phải khác mật khẩu cũ.');
    if(!accPassOtpId||otp.length<6)return toast('Vui lòng nhấn "Gửi mã OTP" và nhập đủ 6 số OTP từ Email.');
    const btn=$('saveAccountPassBtn');btn.disabled=true;btn.textContent='Đang xử lý...';
    try{
      const res=await appsScriptJsonpDirect({action:'updateAccount',uuid:s.uuid,oldPassword,newPassword,otp,otpId:accPassOtpId});
      if(!res||!res.ok)throw new Error(res?.error||'Đổi mật khẩu thất bại.');
      accPassOtpId='';
      setAccOtpInputState(false);
      ['accOldPassInput','accNewPassInput','accConfirmPassInput'].forEach(id=>{const inp=$(id);if(inp){inp.value='';inp.type='password';}});
      if($('accChangePassOtpInput'))$('accChangePassOtpInput').value='';
      modal.querySelectorAll('.acc-pass-eye').forEach(btn=>{btn.classList.remove('is-visible');btn.setAttribute('aria-label','Hiện mật khẩu');btn.title='Hiện mật khẩu';});
      toast('Đổi mật khẩu thành công!');
    }catch(err){toast(err.message||'Lỗi khi đổi mật khẩu.');}
    finally{btn.disabled=false;btn.textContent='Xác nhận';}
  });
  $('accLogoutBtn')?.addEventListener('click',async()=>{modal.hidden=true;await logout();});
  $('accOpenDeleteBoxBtn')?.addEventListener('click',()=>{
    $('accDeleteConfirmBox').hidden=false;$('accDeletePhraseInput').value='';
    const delBtn=$('accConfirmDeleteBtn');delBtn.disabled=true;delBtn.style.opacity='0.45';delBtn.style.cursor='not-allowed';
    $('accDeletePhraseInput').focus();
  });
  $('accCancelDeleteBtn')?.addEventListener('click',()=>{$('accDeleteConfirmBox').hidden=true;$('accDeletePhraseInput').value='';});
  $('accDeletePhraseInput')?.addEventListener('input',e=>{
    const matched=e.target.value.trim()==='TÔI MUỐN XÓA TÀI KHOẢN';
    const delBtn=$('accConfirmDeleteBtn');delBtn.disabled=!matched;delBtn.style.opacity=matched?'1':'0.45';delBtn.style.cursor=matched?'pointer':'not-allowed';
  });
  $('accConfirmDeleteBtn')?.addEventListener('click',async()=>{
    const s=window.quizCraftSession;
    if(!s||$('accDeletePhraseInput').value.trim()!=='TÔI MUỐN XÓA TÀI KHOẢN')return;
    const btn=$('accConfirmDeleteBtn');btn.disabled=true;btn.textContent='Đang xử lý...';
    try{
      appsScriptJsonpDirect({action:'deleteAccountDomino',uuid:s.uuid}).catch(()=>{});
      await store.removeItem(SKEY);
      try{sessionStorage.removeItem(SKEY);}catch(_){}
      window.quizCraftSession=null;authButton(null);modal.hidden=true;loadTeacherIntegrationState();
      toast('Đã đăng xuất và đang dọn sạch dữ liệu tài khoản ở chế độ nền.');
    }catch(err){toast(err.message||'Lỗi khi xóa tài khoản.');}
    finally{btn.disabled=false;btn.textContent='Xóa';}
  });
}
async function logout(){if(!await window.confirm('Bạn có chắc chắn muốn đăng xuất khỏi tài khoản này không?'))return;try{const s=window.quizCraftSession;if(s&&s.sessionToken)await appsScriptJsonp({action:'logout',sessionToken:s.sessionToken,guestId:s.guestId||''});await store.removeItem(SKEY);try{sessionStorage.removeItem(SKEY);}catch(e){}window.quizCraftSession=null;authButton(null);if(el.settingsModal)el.settingsModal.hidden=true;loadTeacherIntegrationState();toast(t('auth.loggedOut'));}catch(e){toast(t('auth.failed'));}}

