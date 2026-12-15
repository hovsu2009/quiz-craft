
(function(){
  var nav=document.getElementById('siteNav'),toggle=document.getElementById('siteNavToggle');
  var modal=document.getElementById('qcTeacherNavConfirm'),cancelButton=document.getElementById('qcTeacherNavCancel'),continueButton=document.getElementById('qcTeacherNavContinue');
  var timer=0,pendingAction=null,backBypass=false,backGuardArmed=false,performingExit=false;
  function saving(){
    return (typeof qcSaveInFlight!=='undefined'&&qcSaveInFlight>0)||
      (typeof editorDirty!=='undefined'&&editorDirty)||
      (typeof draftTimer!=='undefined'&&draftTimer>0);
  }
  function armBackGuard(){
    if(backGuardArmed)return;
    try{history.pushState({qcTeacherSaveGuard:true},'',location.href);backGuardArmed=true;}catch(error){}
  }
  function disarmBackGuard(){
    backGuardArmed=false;
  }
  function syncBackGuard(){if(saving())armBackGuard();}
  function closeDialog(){
    if(timer){clearInterval(timer);timer=0;}
    pendingAction=null;if(modal)modal.hidden=true;
    syncBackGuard();
  }
  function ask(action){
    if(!saving()){action();return;}
    if(pendingAction)return;
    pendingAction=action;if(!modal||!continueButton)return;
    modal.hidden=false;var seconds=3;continueButton.disabled=true;continueButton.textContent='Tiếp tục (3)';
    if(timer)clearInterval(timer);
    timer=setInterval(function(){seconds--;if(seconds>0){continueButton.textContent='Tiếp tục ('+seconds+')';}
      else{clearInterval(timer);timer=0;continueButton.textContent='Tiếp tục';continueButton.disabled=false;}},1000);
    cancelButton&&cancelButton.focus();
  }
  async function continueNavigation(){
    if(!continueButton||continueButton.disabled||!pendingAction)return;
    var action=pendingAction;pendingAction=null;performingExit=true;
    if(timer){clearInterval(timer);timer=0;}if(modal)modal.hidden=true;
    try{if(typeof flushEditorAutosave==='function')flushEditorAutosave();if(typeof save==='function')await save();}catch(error){}
    action();
  }
  if(cancelButton)cancelButton.addEventListener('click',closeDialog);
  if(modal)modal.addEventListener('click',function(event){if(event.target&&event.target.hasAttribute('data-qc-teacher-cancel'))closeDialog();});
  if(continueButton)continueButton.addEventListener('click',continueNavigation);
  document.addEventListener('keydown',function(event){if(event.key==='Escape'&&modal&&!modal.hidden)closeDialog();});
  document.addEventListener('click',function(event){
    if(!saving())return;
    var link=event.target&&event.target.closest?event.target.closest('a[href]'):null;
    if(!link||link.target==='_blank'||link.hasAttribute('download')||event.defaultPrevented)return;
    if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    var href=link.href;if(!href)return;
    event.preventDefault();event.stopPropagation();ask(function(){window.location.assign(href);});
  },true);
  window.addEventListener('popstate',function(){
    if(backBypass){backBypass=false;return;}
    if(!backGuardArmed)return;
    if(pendingAction){try{history.pushState({qcTeacherSaveGuard:true},'',location.href);}catch(error){}return;}
    if(!saving()){
      backGuardArmed=false;backBypass=true;
      try{history.back();}catch(error){backBypass=false;}
      return;
    }
    try{history.pushState({qcTeacherSaveGuard:true},'',location.href);backGuardArmed=true;}catch(error){}
    ask(function(){backBypass=true;history.go(-2);});
  });
  /* Keep one same-page history entry only while an auto-save is pending. */
  if(typeof scheduleDraftSave==='function'){
    var originalSchedule=scheduleDraftSave;
    scheduleDraftSave=function(){var result=originalSchedule.apply(this,arguments);armBackGuard();return result;};
  }
  if(typeof autosaveEditorQuestion==='function'){
    var originalAutosave=autosaveEditorQuestion;
    autosaveEditorQuestion=function(){var result=originalAutosave.apply(this,arguments);syncBackGuard();return result;};
  }
  if(typeof flushEditorAutosave==='function'){
    var originalFlush=flushEditorAutosave;
    flushEditorAutosave=function(){var result=originalFlush.apply(this,arguments);syncBackGuard();return result;};
  }
  if(typeof save==='function'){
    var originalSave=save;
    save=async function(){armBackGuard();try{return await originalSave.apply(this,arguments);}finally{syncBackGuard();}};
  }
  function syncNav(){
    if(!nav||!toggle)return;
    if(window.matchMedia&&window.matchMedia('(max-width:820px)').matches){
      nav.classList.add('is-collapsed');toggle.hidden=false;toggle.textContent='Hiện điều hướng';toggle.setAttribute('aria-expanded','false');
    }else{nav.classList.remove('is-collapsed');toggle.hidden=true;toggle.setAttribute('aria-expanded','true');}
  }
  if(toggle&&nav)toggle.addEventListener('click',function(){var collapsed=nav.classList.toggle('is-collapsed');toggle.textContent=collapsed?'Hiện điều hướng':'Ẩn điều hướng';toggle.setAttribute('aria-expanded',String(!collapsed));});
  syncNav();window.addEventListener('resize',syncNav,{passive:true});
  var tb=document.getElementById('workspaceToolbar'),tbBtn=document.getElementById('toolbarMobileToggle');
  if(tb&&tbBtn){
    if(window.matchMedia&&window.matchMedia('(max-width:820px)').matches){tb.classList.add('is-collapsed');tbBtn.textContent='Hiện công cụ';tbBtn.setAttribute('aria-expanded','false');}
    tbBtn.addEventListener('click',function(){var c=tb.classList.toggle('is-collapsed');tbBtn.textContent=c?'Hiện công cụ':'Ẩn công cụ';tbBtn.setAttribute('aria-expanded',String(!c));});
  }
})();
