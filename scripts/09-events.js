/* ============================================================
   Quiz Craft — Gắn sự kiện cho các nút, biểu mẫu và thao tác trên giao diện
   Phần 09 / 12. Nạp theo đúng thứ tự trong README.md.
   ============================================================ */

/* ==================== Events ==================== */
function events(){
  el.manualModeBtn.addEventListener('click',()=>setCreationMode('manual'));
  el.autoModeBtn.addEventListener('click',()=>setCreationMode('auto'));
  let copyPromptResetTimer=0;
  el.copyJsonPromptBtn?.addEventListener('click',async()=>{
    const btn=el.copyJsonPromptBtn;
    const promptText=el.jsonPromptText.textContent.trim();
    let copied=false;
    try{await navigator.clipboard.writeText(promptText);copied=true;}
    catch(e){
      const fallback=document.createElement('textarea');fallback.value=promptText;fallback.setAttribute('readonly','');fallback.style.position='fixed';fallback.style.opacity='0';document.body.append(fallback);fallback.select();copied=document.execCommand('copy');fallback.remove();
    }
    if(copied){
      clearTimeout(copyPromptResetTimer);
      btn.textContent='✓ Đã sao chép';
      btn.classList.add('is-copied');
      toast('Đã sao chép câu lệnh AI.');
      copyPromptResetTimer=setTimeout(()=>{
        btn.textContent='📋 Sao chép lệnh AI';
        btn.classList.remove('is-copied');
      },2500);
    }else{
      toast('Trình duyệt không cho phép sao chép tự động.');
    }
  });
  el.previewJsonBtn.addEventListener('click',parseJsonImport);
  el.applyJsonImportBtn.addEventListener('click',applyJsonImport);
  el.jsonImportFile.addEventListener('change',async()=>{const file=el.jsonImportFile.files?.[0];if(!file)return;if(file.size>150*1024*1024){toast('Tệp JSON quá lớn (giới hạn 150 MB).');el.jsonImportFile.value='';return;}el.jsonImportStatus.hidden=false;el.jsonImportStatus.classList.remove('error');el.jsonImportStatus.innerHTML='<span class="qc-loading-status"><span class="qc-spinner" aria-hidden="true"></span><span>Đang đọc và phân tích tệp JSON...</span></span>';await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,20)));try{el.jsonImportText.value=await file.text();parseJsonImport();}catch(e){toast('Không đọc được tệp JSON.');}});
  el.questionForm.addEventListener('submit',submitQuestion);
  el.questionForm.addEventListener('input',scheduleDraftSave);
  el.questionForm.addEventListener('change',scheduleDraftSave);
  el.questionType.addEventListener('change',updateType);
  el.textAnswer.addEventListener('input',()=>{if(el.questionType.value==='short')el.textAnswer.value=el.textAnswer.value.replace(/[^0-9,.-]/g,'').replace(/(?!^)-/g,'').replace(/([.,])(?=.*[.,])/g,'');});
  el.questionLevel.addEventListener('change',updateLevel);
  el.prevQuestionBtn.addEventListener('click',()=>navigateEditor(-1));
  el.nextQuestionBtn.addEventListener('click',()=>navigateEditor(1));
  el.questionJump.addEventListener('change',()=>{const q=questions.find(x=>x.id===el.questionJump.value);if(q)fill(q);else resetForm();});
  el.resetFormBtn.addEventListener('click',()=>{persistDraft();resetForm();});
  el.cancelEditBtn.addEventListener('click',()=>{persistDraft();resetForm();});
  el.questionMediaFile.addEventListener('change',async()=>{
    const input=el.questionMediaFile;
    const token=(input._qcChangeToken||0)+1;input._qcChangeToken=token;
    const readTask=(async()=>{
      const items=questionMediaList();
      const files=Array.from(input.files||[]);
      for(const file of files){
        try{
          const type=mediaType(file);
          if(type!=='none'){
            const url=await fileData(file);
            if(!items.some(item=>item.url===url))items.push({type,url});
          }
        }catch(e){toast(t('media.fileFailed'));}
      }
      // Reset/editor change can happen while FileReader is running. Ignore stale reads.
      if(token!==input._qcChangeToken)return;
      writeMediaList(input,items);input.dataset.mediaUrl=items[0]?.url||'';input.value='';
      preview(el.questionMediaPreview,items[0]?.type==='image'?items[0]?.url||'':'',el.clearQuestionMediaBtn);
      renderQuestionMediaPreview();scheduleDraftSave();
    })();
    input._qcMediaReadPromise=readTask;
    try{await readTask;}finally{if(input._qcMediaReadPromise===readTask)input._qcMediaReadPromise=null;}
  });
  el.clearQuestionMediaBtn.addEventListener('click',()=>{el.questionMediaFile._qcChangeToken=(el.questionMediaFile._qcChangeToken||0)+1;window.QCGeo?.Media?.clearStandaloneCard?.({removeFile:true});el.questionMediaFile.value='';el.questionMediaFile.dataset.mediaUrl='';writeMediaList(el.questionMediaFile,[]);preview(el.questionMediaPreview,'',el.clearQuestionMediaBtn);el.questionMediaListPreview.replaceChildren();scheduleDraftSave();});
  el.questionList.addEventListener('click',event=>{
    if(event.target.closest('.q-dots-wrap'))return;
    const item=event.target.closest('.question-item');
    const adv=window.__qcBankAdvState;
    if(item&&adv&&adv.selectMode){
      if(event.target.classList.contains('q-select-check'))return;
      const qId=item.dataset.questionId,idx=Number(item.dataset.qIndex);
      if(event.shiftKey&&adv.lastClickedIdx>=0&&idx>=0){
        const start=Math.min(adv.lastClickedIdx,idx),end=Math.max(adv.lastClickedIdx,idx);
        for(let k=start;k<=end;k++)if(questions[k])adv.selectedIds.add(questions[k].id);
      }else{
        if(adv.selectedIds.has(qId))adv.selectedIds.delete(qId);else adv.selectedIds.add(qId);
      }
      adv.lastClickedIdx=idx;
      qcSyncBulkSelectionUI();
      return;
    }
    const editButton=event.target.closest('[data-edit-id]'),deleteButton=event.target.closest('[data-delete-id]');
    const itemIndex=Number(item?.dataset.qIndex);
    const itemQuestion=Number.isInteger(itemIndex)&&itemIndex>=0?questions[itemIndex]:null;
    if(editButton){const editItem=editButton.closest('.question-item');const idx=Number(editItem?.dataset.qIndex);const q=Number.isInteger(idx)&&idx>=0?questions[idx]:null;if(q&&q.id===editButton.dataset.editId)fill(q);return;}
    if(deleteButton){const id=deleteButton.dataset.deleteId;questions=questions.filter(q=>q.id!==id);if(editingId===id)resetForm();save();renderBank();toast(t('messages.deleted'));return;}
    if(item&&itemQuestion&&itemQuestion.id===item.dataset.questionId){fill(itemQuestion);el.questionForm.scrollIntoView({behavior:'auto',block:'nearest'});el.questionText.focus({preventScroll:true});}
  });
  el.questionList.addEventListener('keydown',event=>{if((event.key==='Enter'||event.key===' ')&&event.target.classList.contains('question-item')){event.preventDefault();const idx=Number(event.target.dataset.qIndex);const q=Number.isInteger(idx)&&idx>=0?questions[idx]:null;if(q&&q.id===event.target.dataset.questionId){fill(q);el.questionForm.scrollIntoView({behavior:'auto',block:'nearest'});el.questionText.focus({preventScroll:true});}}});
  el.quizCard.addEventListener('click',quizClick);
  el.startQuizBtnEmpty?.addEventListener('click',()=>view('quiz'));
  el.newProjectBtn.addEventListener('click',createProject);
  el.deleteProjectBtn.addEventListener('click',deleteCurrentProject);
  el.toggleTeacherExamPasswordBtn.addEventListener('click',()=>{const reveal=el.examPasswordInput.type==='password';el.examPasswordInput.type=reveal?'text':'password';el.toggleTeacherExamPasswordBtn.classList.toggle('is-visible',reveal);el.toggleTeacherExamPasswordBtn.setAttribute('aria-label',reveal?'Ẩn mật khẩu':'Hiện mật khẩu');el.toggleTeacherExamPasswordBtn.title=reveal?'Ẩn mật khẩu':'Hiện mật khẩu';});
  $('toggleAuthPasswordBtn')?.addEventListener('click',()=>{const btn=$('toggleAuthPasswordBtn'),reveal=el.authPassword.type==='password';el.authPassword.type=reveal?'text':'password';btn.classList.toggle('is-visible',reveal);btn.setAttribute('aria-label',reveal?'Ẩn mật khẩu':'Hiện mật khẩu');btn.title=reveal?'Ẩn mật khẩu':'Hiện mật khẩu';});
  el.projectSelect.addEventListener('change',()=>switchProject(el.projectSelect.value));
  el.quizPrevBtn.addEventListener('click',()=>moveQuiz(-1));
  el.quizNextBtn.addEventListener('click',()=>{if(current>=questions.length-1)submitQuiz();else moveQuiz(1);});
  el.quizJump.addEventListener('change',()=>{capture();stopQuestionMedia();current=Number(el.quizJump.value)||0;revealed=false;renderQuiz();scheduleProgressSave();});
  el.goEditorBtn.addEventListener('click',()=>view('editor'));
  el.goEditorBtn2.addEventListener('click',()=>view('editor'));
  el.retryBtn.addEventListener('click',async()=>{await clearProgress();startQuiz();});
  document.querySelectorAll('.tab').forEach(tab=>tab.addEventListener('click',()=>view(tab.dataset.view)));
  el.exportBtn.addEventListener('click',()=>{
    el.exportModal.querySelectorAll('[data-export-tab]').forEach(t=>t.classList.toggle('is-active',t.dataset.exportTab==='1'));
    el.exportModal.querySelectorAll('[data-export-pane]').forEach(p=>p.classList.toggle('is-active',p.dataset.exportPane==='1'));
    requestExport();
  });
  el.closeExportBtn.addEventListener('click',()=>{window.__qcFlushExportDraft?.();window.__qcCloseExportSideDrawer?.();el.exportModal.hidden=true;});
  el.exportModal.addEventListener('click',e=>{
    const tabBtn=e.target.closest('[data-export-tab]');
    if(tabBtn){
      const idx=tabBtn.dataset.exportTab;
      el.exportModal.querySelectorAll('.export-nav-tab').forEach(t=>t.classList.toggle('is-active',t.dataset.exportTab===idx));
      el.exportModal.querySelectorAll('[data-export-pane]').forEach(p=>{
        const active=p.dataset.exportPane===idx;
        p.classList.toggle('is-active',active);
        if(active)p.scrollTop=0;
      });
      if(idx==='3'){
        if(el.multiExportModeInput)el.multiExportModeInput.checked=true;
        if(el.multiExportPanel)el.multiExportPanel.hidden=false;
        renderMultiExportProjects();
        updateMultiExportCount();
        checkMultiScoreMismatches();
        renderMultiProjectSidePreview(qcLastFocusedMultiProjectId||activeProjectId);
      }else if(idx==='2'){
        window.__qcRenderAntiCheatSummarySidePanel?.();
      }else if(idx==='1'&&(questionCounts().truefalse||0)>0){
        document.getElementById('toggleTfDetailBtn')?.click();
      }
      return;
    }
    if(e.target.dataset.closeExport!==undefined){window.__qcFlushExportDraft?.();window.__qcCloseExportSideDrawer?.();el.exportModal.hidden=true;}
    if(e.target.dataset.duration!==undefined){el.durationInput.value=e.target.dataset.duration;persistExportModalDraft();}
  });
  el.exportModal.addEventListener('input',persistExportModalDraft);
  el.exportModal.addEventListener('change',(e)=>{
    if(e.target?.id==='antiScreenshotInput'||e.target?.id==='antiScreenshotSpotlightInput'||e.target?.id==='antiScreenshotWatermarkInput'){
      settings.antiScreenshot=!!document.getElementById('antiScreenshotInput')?.checked;
      settings.antiScreenshotWatermark=!!document.getElementById('antiScreenshotWatermarkInput')?.checked;
      settings.antiScreenshotSpotlight=!!document.getElementById('antiScreenshotSpotlightInput')?.checked;
      save();
    }
    persistExportModalDraft();
  });
  window.__qcAnimateExportShellShift=(fn)=>{if(typeof fn==='function')fn();};
  window.__qcRenderDefaultExportSidePanel=()=>{
    if(typeof qcDockExportButtons==='function')qcDockExportButtons(false);
    const shell=window.__qcEnsureExportShell();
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
    drawer.dataset.sourceId='defaultSummary';
    const counts=questionCounts();
    const totalQ=TYPES.reduce((s,k)=>s+(counts[k]||0),0);
    const maxSc=Number(el.maxScoreInput?.value)||settings.maxScore||10;
    const dur=Number(el.durationInput?.value)||0;
    const acOn=!!el.antiCheatInput?.checked;
    const clsName=String(el.exportClassInput?.value||'').trim()||'Tự do (Học sinh tự nhập)';
    drawer.innerHTML=`
      <h2 style="font-family:'Be Vietnam Pro',sans-serif;font-size:18px;margin-bottom:4px;color:var(--primary)">📋 Tóm tắt cấu hình đề</h2>
      <p class="auth-intro" style="margin-bottom:12px;font-size:12px">Bảng chi tiết bên phải luôn sẵn sàng khi bạn bấm chỉnh điểm, chọn lớp Excel hoặc xem ví dụ chống gian lận.</p>
      <div class="qc-drawer-body" style="flex:1;overflow-y:auto;display:grid;gap:9px;align-content:start;padding-right:4px">
        <div style="padding:11px 13px;border-radius:12px;background:var(--surface);border:1px solid var(--line);display:flex;justify-content:space-between;align-items:center">
          <span style="font-size:12.5px;color:var(--muted)">Tổng số câu hỏi</span>
          <strong style="font-size:14px;color:var(--ink)">${totalQ} câu</strong>
        </div>
        <div style="padding:11px 13px;border-radius:12px;background:var(--surface);border:1px solid var(--line);display:flex;justify-content:space-between;align-items:center">
          <span style="font-size:12.5px;color:var(--muted)">Thang điểm tối đa</span>
          <strong style="font-size:14px;color:var(--primary)">${maxSc} điểm</strong>
        </div>
        <div style="padding:11px 13px;border-radius:12px;background:var(--surface);border:1px solid var(--line);display:flex;justify-content:space-between;align-items:center">
          <span style="font-size:12.5px;color:var(--muted)">Thời gian làm bài</span>
          <strong style="font-size:14px;color:var(--ink)">${dur>0?dur+' phút':'Không giới hạn'}</strong>
        </div>
        <div style="padding:11px 13px;border-radius:12px;background:var(--surface);border:1px solid var(--line);display:flex;justify-content:space-between;align-items:center">
          <span style="font-size:12.5px;color:var(--muted)">Đối tượng / Lớp</span>
          <strong style="font-size:13px;color:var(--ink);text-align:right;max-width:210px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(clsName)}</strong>
        </div>
        <div style="padding:11px 13px;border-radius:12px;background:var(--surface);border:1px solid var(--line);display:flex;justify-content:space-between;align-items:center">
          <span style="font-size:12.5px;color:var(--muted)">Chống gian lận</span>
          <strong style="font-size:13px;color:${acOn?'#34d399':'var(--muted)'}">${acOn?'🛡️ Đang bật':'Đang tắt'}</strong>
        </div>
        <div style="margin-top:4px;padding:11px 13px;border-radius:12px;background:color-mix(in srgb,var(--primary) 9%,var(--surface));border:1px dashed color-mix(in srgb,var(--primary) 35%,var(--line));font-size:12px;line-height:1.5;color:var(--muted)">
          💡 <strong style="color:var(--ink)">Mẹo nhanh:</strong> Bấm vào <strong style="color:var(--primary)">Chi tiết ý ▾</strong> ở mục Đúng/Sai hoặc bật <strong style="color:var(--primary)">Chống gian lận</strong> để tùy chỉnh và xem trực tiếp tại khung này.
        </div>
      </div>`;
  };
  window.__qcEnsureExportShell=()=>{
    if(!el.exportModal)return null;
    let shell=el.exportModal.querySelector('.export-unified-shell');
    if(!shell){
      shell=document.createElement('div');
      shell.className='export-unified-shell qc-orbit-card';
      qcAttachSmartBorderGlow(shell);
      const card=el.exportModal.querySelector('.export-tabbed-card');
      if(card){
        card.classList.remove('qc-orbit-card');
        el.exportModal.append(shell);
        shell.append(card);
      }
    }
    if(el.closeExportBtn&&el.closeExportBtn.parentElement!==shell){
      el.closeExportBtn.style.zIndex='20';
      shell.append(el.closeExportBtn);
    }
    if(!shell.querySelector('.export-side-drawer')){
      setTimeout(()=>window.__qcRenderDefaultExportSidePanel?.(),0);
    }
    return shell;
  };
  window.__qcCloseExportSideDrawer=(keepTargetId='')=>{
    const host=document.getElementById('qcExportSideDrawerHost');
    const wasSame=!!(keepTargetId&&host&&host.dataset.sourceId===keepTargetId);
    if(wasSame){
      window.__qcRenderDefaultExportSidePanel();
      return true;
    }
    if(!keepTargetId){
      window.__qcRenderDefaultExportSidePanel();
    }
    return false;
  };
  window.__qcOpenExportSideDrawer=(sourceId,titleText,subText,buildFn)=>{
    if(typeof qcDockExportButtons==='function')qcDockExportButtons(false);
    if(window.__qcCloseExportSideDrawer(sourceId))return null;
    const shell=window.__qcEnsureExportShell()||el.exportModal;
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
    drawer.dataset.sourceId=sourceId;
    drawer.innerHTML=`
      <h2 style="font-family:'Be Vietnam Pro',sans-serif;font-size:18px;margin-bottom:4px;padding-right:30px;color:var(--primary)">${escapeHtml(titleText)}</h2>
      ${subText?`<p class="auth-intro" style="margin-bottom:12px;font-size:12px">${subText}</p>`:''}
      <div class="qc-drawer-body" style="flex:1;overflow-y:auto;padding-right:4px"></div>
      <div style="display:flex;justify-content:flex-end;margin-top:12px;padding-top:10px;border-top:1px solid var(--line)">
        <button type="button" class="button button-primary qc-drawer-done" style="min-height:38px;padding:0 18px;font-size:12.5px">Xong</button>
      </div>`;
    const closeFn=()=>window.__qcRenderDefaultExportSidePanel();
    drawer.querySelector('.qc-drawer-done').onclick=closeFn;
    if(typeof buildFn==='function')buildFn(drawer.querySelector('.qc-drawer-body'),drawer,closeFn);
    return drawer;
  };

  document.getElementById('toggleTfDetailBtn')?.addEventListener('click',()=>{
    const box=document.getElementById('tfDetailBox');
    if(!box)return;
    const origParent=box.parentElement;
    if(!origParent.id)origParent.id='qcTfDetailOrigParent';
    window.__qcOpenExportSideDrawer(
      'tfDetail',
      'Thang điểm Đúng / Sai',
      'Thiết lập điểm chi tiết theo số ý trả lời đúng (1 đến 4 ý).',
      (body,drawer)=>{
        drawer.dataset.returnParentId=origParent.id;
        box.hidden=false;
        box.style.marginTop='0';
        const oldSmallSplit=document.getElementById('splitTfEqualBtn');
        if(oldSmallSplit)oldSmallSplit.hidden=true;
        body.append(box);

        let presetBar=document.getElementById('qcTfPresetActions');
        if(!presetBar){
          presetBar=document.createElement('div');
          presetBar.id='qcTfPresetActions';
          presetBar.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px';
          presetBar.innerHTML=`
            <button type="button" class="button button-ghost" id="qcTfEqualBigBtn" style="min-height:44px;font-size:13px;font-weight:800">⚖️ Chia đều</button>
            <button type="button" class="button button-ghost" id="qcTfBgdBigBtn" style="min-height:44px;font-size:13px;font-weight:800">🎓 Chia theo BGD</button>
          `;
        }
        body.append(presetBar);
      }
    );
  });
  el.loadExamStatsBtn.addEventListener('click',loadTeacherStats);
  const statsLayoutSel=document.getElementById('statsLayoutSelect');
  const applyStatsLayout=(mode)=>{
    const grid=document.getElementById('statsWorkspaceGrid');
    const ctrlPanel=grid?.querySelector('.sheet-analytics-controls-panel');
    const resPanel=grid?.querySelector('.sheet-results-panel');
    if(!grid||!ctrlPanel||!resPanel)return;
    const valid=['horizontal','vertical','focus'].includes(mode)?mode:'horizontal';
    if(statsLayoutSel)statsLayoutSel.value=valid;
    ctrlPanel.hidden=(valid==='focus');
    if(valid==='horizontal'){
      grid.style.gridTemplateColumns='minmax(0,.88fr) minmax(0,1.12fr)';
    }else{
      grid.style.gridTemplateColumns='minmax(0,1fr)';
    }
    try{localStorage.setItem('qc-stats-layout-mode-v1',valid);}catch(e){}
  };
  if(statsLayoutSel){
    let savedLayout='horizontal';
    try{savedLayout=localStorage.getItem('qc-stats-layout-mode-v1')||'horizontal';}catch(e){}
    applyStatsLayout(savedLayout);
    statsLayoutSel.addEventListener('change',()=>applyStatsLayout(statsLayoutSel.value));
  }
  // classStatsSelect is retained as a hidden compatibility element.
  if(el.teacherExamMulti)el.teacherExamMulti.addEventListener('change',()=>{captureTeacherExamSelection();teacherClassSelectionInitialized=false;if(currentTeacherSession())loadTeacherStats();});
  [el.teacherSortSelect,el.teacherChartSelect,el.teacherCompareBy,el.teacherClassMulti].forEach(node=>node&&node.addEventListener('change',()=>{if(currentTeacherSession())loadTeacherStats();}));
  [el.teacherExamClassFilter,el.teacherExamSort].forEach(node=>node&&node.addEventListener('change',renderTeacherExamOptions));
  document.getElementById('teacherExamQuickSearch')?.addEventListener('input',renderTeacherExamOptions);
  document.getElementById('openTeacherExamPickerBtn')?.addEventListener('click',openExpandedExamPickerModal);
  if(el.multiExportModeInput)el.multiExportModeInput.addEventListener('change',()=>{
    if(el.multiExportPanel)el.multiExportPanel.hidden=!el.multiExportModeInput.checked;
    updateMultiExportCount();checkMultiScoreMismatches();
    const ids=el.multiExportList?[...el.multiExportList.querySelectorAll('.multi-export-project-check:checked')].map(box=>box.value):[];
    qcWriteExportSelection(el.multiExportModeInput.checked?'multi':'single',ids.length?ids:[activeProjectId]);
    if(el.multiExportModeInput.checked){
      const firstId=qcLastFocusedMultiProjectId||ids[ids.length-1]||activeProjectId;
      renderMultiProjectSidePreview(firstId);
    }else{
      el.saveSettingsBtnExport.textContent=settings.assignmentId?'Cập nhật đề và tải file học sinh':'Tải file học sinh';
      qcDockExportButtons(false);
      window.__qcRenderDefaultExportSidePanel?.();
    }
  });
  document.getElementById('multiExportSearchInput')?.addEventListener('input',()=>{
    const prevChecked=new Set(el.multiExportList?[...el.multiExportList.querySelectorAll('.multi-export-project-check:checked')].map(b=>b.value):[]);
    renderMultiExportProjects();
    el.multiExportList?.querySelectorAll('.multi-export-project-check').forEach(b=>{b.checked=prevChecked.has(b.value);});
    updateMultiExportCount();
  });
  if(el.multiExportList)el.multiExportList.addEventListener('change',(e)=>{
    const cb=e.target;
    if(cb?.classList?.contains('multi-export-project-check')){
      if(!cb.checked)delete qcMultiPointOverrides[String(cb.value)];
      updateMultiExportCount();checkMultiScoreMismatches();
      const ids=[...el.multiExportList.querySelectorAll('.multi-export-project-check:checked')].map(box=>box.value);
      if(el.multiExportModeInput?.checked)qcWriteExportSelection('multi',ids);
      const previewTargetId=cb.checked?cb.value:(ids[ids.length-1]||qcLastFocusedMultiProjectId||activeProjectId);
      if(previewTargetId)renderMultiProjectSidePreview(previewTargetId);
    }
  });
  if(el.multiExportSelectAll)el.multiExportSelectAll.addEventListener('change',()=>{
    if(!el.multiExportSelectAll.checked)qcMultiPointOverrides={};
    const boxes=el.multiExportList?[...el.multiExportList.querySelectorAll('.multi-export-project-check')]:[];
    boxes.forEach(box=>box.checked=el.multiExportSelectAll.checked);
    updateMultiExportCount();checkMultiScoreMismatches();
    const ids=boxes.filter(b=>b.checked).map(b=>b.value);
    if(el.multiExportModeInput?.checked)qcWriteExportSelection('multi',ids);
    const lastBox=boxes[boxes.length-1];
    const targetAfterAll=(el.multiExportSelectAll.checked&&lastBox)?lastBox.value:(qcLastFocusedMultiProjectId||activeProjectId);
    if(targetAfterAll)renderMultiProjectSidePreview(targetAfterAll);
  });
  el.exportModal.addEventListener('input',()=>setTimeout(checkMultiScoreMismatches,0));
  el.exportModal.addEventListener('change',()=>setTimeout(checkMultiScoreMismatches,0));
  document.getElementById('autoBalanceMultiScoreBtn')?.addEventListener('click',autoBalanceMultiScores);
  document.getElementById('openMultiScoreEditorBtn')?.addEventListener('click',openMultiScoreEditorModal);
  el.saveSettingsBtnExport.addEventListener('click',saveExportSettings);
  if(el.exportProjectJsonBtn)el.exportProjectJsonBtn.addEventListener('click',downloadProjectJson);
  const QC_GDRIVE_KEY='qc-gdrive-state-v1';
  function qcGetDriveState(){try{return JSON.parse(localStorage.getItem(QC_GDRIVE_KEY)||'{}')||{};}catch(e){return {};}}
  function qcSetDriveState(patch){try{localStorage.setItem(QC_GDRIVE_KEY,JSON.stringify({...qcGetDriveState(),...patch}));}catch(e){}}
  let qcDriveToken=qcGetDriveState().token||'',qcDriveTokenExp=Number(qcGetDriveState().tokenExp)||0;
  const GD_API='https://www.'+'googleapis.com';
  let qcPageLeaving=false;
  let qcDriveGestureUntil=0;
  // Only a fresh, trusted click on a Drive/export control may start OAuth. This
  // prevents background sync, timer callbacks and page-exit handlers from flashing
  // Google's account chooser unexpectedly.
  document.addEventListener('click',event=>{
    if(!event.isTrusted)return;
    const target=event.target instanceof Element?event.target:null;
    if(!target)return;
    const control=target.closest('#switchDriveAccountBtn,#syncCloudProjectsBtn,#pullRosterFromDriveBtn,#qcDriveSaveCurrentBtn,#qcDriveSaveBackupBtn,#exportBtn,#exportProjectJsonBtn,#publishExamBtn,#qcPublicShareGenerateBtn,#qcInlinePublicShareGenerateBtn,#qcDriveConnectConfirmBtn,[data-qc-drive-action],[id*="Drive"],[id*="drive"],[id*="Drv"],[id*="drv"]');
    const textControl=target.closest('button,a,[role="button"]');
    if(control||(textControl&&/google\s*drive|drive|lưu mây|sao lưu mây|kết nối mây/i.test(textControl.textContent||''))) qcDriveGestureUntil=Date.now()+20000;
  },true);
  window.addEventListener('pagehide',()=>{qcPageLeaving=true;});
  window.addEventListener('beforeunload',()=>{qcPageLeaving=true;});
  window.addEventListener('pageshow',()=>{qcPageLeaving=false;});
  function qcEnsureDriveToken(interactive=true,forceSelect=false){
    return new Promise((resolve,reject)=>{
      if(qcPageLeaving||document.visibilityState==='hidden')return reject(new Error('Đang rời trang; đã bỏ qua yêu cầu đăng nhập Drive.'));
      if(!forceSelect&&qcDriveToken&&Date.now()<qcDriveTokenExp-30000)return resolve(qcDriveToken);
      // Background/autosave/list refresh must never open Google's auth flow. Expired
      // tokens are reported to the caller and the next explicit user action reconnects.
      if(!interactive)return reject(new Error('Google Drive cần kết nối lại. Hãy bấm nút kết nối Drive.'));
      const hasFreshGesture=Date.now()<qcDriveGestureUntil||window.navigator?.userActivation?.isActive===true;
      if(!hasFreshGesture)return reject(new Error('Để tránh tự bật cửa sổ Google, hãy bấm trực tiếp nút Drive để kết nối hoặc đồng bộ.'));
      if(!GOOGLE_CLIENT_ID||!GOOGLE_CLIENT_ID.endsWith('.apps.googleusercontent.com'))return reject(new Error('Chưa cấu hình Google Client ID trong config.js.'));
      if(!window.google?.accounts?.oauth2)return reject(new Error('Thư viện Google chưa tải xong, hãy thử lại sau 2 giây.'));
      let settled=false;
      const fail=(msg)=>{if(settled)return;settled=true;reject(new Error(msg));};
      const st=qcGetDriveState();
      const client=google.accounts.oauth2.initTokenClient({
        client_id:GOOGLE_CLIENT_ID,
        scope:GD_API+'/auth/drive.file',
        hint:(!forceSelect&&st.driveHint)?st.driveHint:undefined,
        callback:(resp)=>{
          if(settled)return;
          if(qcPageLeaving||document.visibilityState==='hidden')return fail('Đã bỏ qua phản hồi Drive vì trang đang đóng.');
          if(resp?.error||!resp?.access_token)return fail('Đăng nhập Google Drive thất bại hoặc đã bị hủy.');
          settled=true;
          qcDriveToken=resp.access_token;
          qcDriveTokenExp=Date.now()+(Number(resp.expires_in)||3500)*1000;
          qcSetDriveState({linked:true,token:qcDriveToken,tokenExp:qcDriveTokenExp,driveHint:st.driveHint||currentTeacherSession()?.email||'',linkedAt:Date.now()});
          resolve(qcDriveToken);
        },
        error_callback:(err)=>{
          fail(err?.type==='popup_closed'?'Đã hủy đăng nhập Google Drive.':'Đăng nhập Google Drive thất bại.');
        }
      });
      client.requestAccessToken({prompt:forceSelect?'select_account':''});
    });
  }
  // Share-flow integration: called synchronously from the user's public-share button.
  // The auth popup is only requested after a trusted click, never during page startup.
  window.__qcEnsureDriveToken = (interactive=true, forceSelect=false) => qcEnsureDriveToken(interactive, forceSelect);
  window.__qcHasDriveToken = () => !!(qcDriveToken && qcDriveTokenExp && Date.now() < qcDriveTokenExp - 30000);
  document.getElementById('switchDriveAccountBtn')?.addEventListener('click',async()=>{
    const btn=document.getElementById('switchDriveAccountBtn'),orig=btn.textContent;
    btn.disabled=true;btn.textContent='⏳ Đang mở chọn tài khoản Drive...';
    try{
      qcDriveToken='';qcDriveTokenExp=0;
      qcSetDriveState({token:'',tokenExp:0,folderId:'',files:{},backups:{},driveHint:''});
      await qcEnsureDriveToken(true,true);
      toast('✅ Đã đổi sang tài khoản Google Drive mới!');
    }catch(err){
      toast(err.message||'Đã hủy đổi tài khoản Google Drive.');
    }finally{
      btn.disabled=false;btn.textContent=orig;
    }
  });
  async function qcGetOrCreateDriveFolder(token,forceRefresh=false){
    const st=qcGetDriveState();
    if(!forceRefresh&&st.folderId)return st.folderId;
    const q=encodeURIComponent("name='Quiz Craft' and mimeType='application/vnd.google-apps.folder' and trashed=false");
    const listRes=await fetch(GD_API+'/drive/v3/files?q='+q+'&fields=files(id)',{headers:{Authorization:'Bearer '+token}});
    if(listRes.ok){const list=await listRes.json();if(list.files?.[0]?.id){qcSetDriveState({folderId:list.files[0].id});return list.files[0].id;}}
    const createRes=await fetch(GD_API+'/drive/v3/files',{
      method:'POST',
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify({name:'Quiz Craft',mimeType:'application/vnd.google-apps.folder'})
    });
    if(!createRes.ok)throw new Error('Không tạo được thư mục Quiz Craft trên Google Drive.');
    const created=await createRes.json();
    qcSetDriveState({folderId:created.id});
    return created.id;
  }
  async function qcUploadExamToDrive(projectKey,payloadObj,interactive=true){
    const token=await qcEnsureDriveToken(interactive);
    const st=qcGetDriveState(),fileMap=st.files||{};
    let fileId=fileMap[projectKey]||'';
    const sendMultipart=async(targetId,folderId)=>{
      const meta={name:'qc_'+String(projectKey).replace(/[^a-zA-Z0-9_-]/g,'_')+'.json',mimeType:'application/json'};
      if(!targetId)meta.parents=[folderId];
      const boundary='-------qcDriveBoundary'+Date.now();
      const body='--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(meta)+'\r\n--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(payloadObj)+'\r\n--'+boundary+'--';
      const upUrl=targetId
        ?(GD_API+'/upload/drive/v3/files/'+encodeURIComponent(targetId)+'?uploadType=multipart&fields=id,modifiedTime')
        :(GD_API+'/upload/drive/v3/files?uploadType=multipart&fields=id,modifiedTime');
      return fetch(upUrl,{
        method:targetId?'PATCH':'POST',
        headers:{Authorization:'Bearer '+token,'Content-Type':'multipart/related; boundary='+boundary},
        body
      });
    };
    let upRes=fileId?await sendMultipart(fileId,''):null;
    if(!upRes||!upRes.ok){
      fileId='';
      let folderId=await qcGetOrCreateDriveFolder(token,false);
      upRes=await sendMultipart('',folderId);
      if(!upRes.ok){folderId=await qcGetOrCreateDriveFolder(token,true);upRes=await sendMultipart('',folderId);}
    }
    if(!upRes.ok)throw new Error('Lỗi tải đề lên Google Drive ('+upRes.status+').');
    const savedFile=await upRes.json();
    fileId=savedFile.id;
    // Đây là bản nháp riêng của giáo viên: không cấp quyền anyone/public ở đây.
    fileMap[projectKey]=fileId;
    const modTimes={...(st.modTimes||{}),[fileId]:savedFile.modifiedTime||''};
    qcSetDriveState({linked:true,files:fileMap,modTimes});
    return fileId;
  }
  window.__qcUploadExamToDrive=(pk,obj)=>qcGetDriveState().linked?qcUploadExamToDrive(pk,obj,Date.now()<qcDriveGestureUntil):Promise.resolve('');

  let qcAutoDraftTimer=null,qcAutoDraftBusy=false;
  const stopDriveBackgroundWork=()=>{
    qcPageLeaving=true;
    clearTimeout(qcAutoDraftTimer);
    qcAutoDraftTimer=null;
  };
  window.addEventListener('pagehide',stopDriveBackgroundWork,{once:true});
  window.addEventListener('beforeunload',stopDriveBackgroundWork,{once:true});
  window.__qcScheduleDriveAutoDraft=()=>{
    if(!qcGetDriveState().linked)return;
    clearTimeout(qcAutoDraftTimer);
    qcAutoDraftTimer=setTimeout(async()=>{
      if(qcAutoDraftBusy||!qcGetDriveState().linked)return;
      const teacher=currentTeacherSession();
      const activeProj=projects.find(p=>p.id===activeProjectId);
      if(!teacher||!activeProj||!Array.isArray(activeProj.questions)||!activeProj.questions.length)return;
      qcAutoDraftBusy=true;
      try{
        const token=await qcEnsureDriveToken(false);
        const folderId=await qcGetOrCreateDriveFolder(token);
        const st=qcGetDriveState(),fileMap=st.files||{};
        let fileId=fileMap[activeProj.id]||'';
        const pSet=activeProj.settings||{};
        let autoEr=null,autoRc=[],autoRd=false;
        if(pSet.useExcelRoster&&pSet.embeddedExcel&&pSet.embeddedExcel.rosters){
          const rMap=pSet.embeddedExcel.rosters,eMap=pSet.embeddedExcel.extras||{};
          const clss=Object.keys(rMap).filter(c=>Array.isArray(rMap[c])&&rMap[c].length>0);
          if(clss.length){
            autoEr={};autoRc=clss.length>1?clss:[];
            clss.forEach(cls=>{
              const cNorm=cls.normalize('NFC').trim().toLocaleLowerCase();
              const cH=qcPasswordFallbackHash('QC-CLS|'+cNorm);
              const byN=new Map();
              rMap[cls].forEach((rn,idx)=>{
                const cn=String(rn||'').normalize('NFC').trim().replace(/\s+/g,' '),nk=cn.toLocaleLowerCase();
                if(!nk)return;
                const dob=qcGetLinkedExcelDob(qcFindLinkedExcelExtra(eMap,cn,cls));
                if(dob)autoRd=true;
                if(!byN.has(nk))byN.set(nk,[]);
                byN.get(nk).push({stt:idx+1,name:cn,dob});
              });
              const bucket={};
              for(const [nk,arr] of byN.entries()){
                bucket[qcPasswordFallbackHash('QC-NAME|'+cNorm+'|'+nk)]=arr.map((it,i)=>{
                  const ltr=arr.length>1?String.fromCharCode(65+i):'';
                  const val=ltr?`${it.name} ${ltr}`:it.name;
                  const dobH=it.dob?qcPasswordFallbackHash('QC-DOB|'+cNorm+'|'+nk+'|'+it.dob):'';
                  const lbl=arr.length>1?`${it.stt}. ${it.name}${it.dob?' ('+it.dob+')':''} ${ltr}`:it.name;
                  return {label:lbl,val,dobHash:dobH};
                });
              }
              autoEr[cH]=bucket;
            });
          }
        }
        const pqAuto=pSet.perQuestionTimerEnabled&&pSet.perQuestionSeconds?pSet.perQuestionSeconds:{multiple:0,truefalse:0,short:0,essay:0};
        const hasPqAuto=Object.values(pqAuto).some(v=>Number(v)>0);
        const autoFl=(pSet.allowRetake?1:0)|(pSet.retakeTargetEnabled?2:0)|(hasPqAuto?4:0)|(pSet.trackQuestionSpeed?8:0)|(pSet.afkWarnEnabled?16:0)|(pSet.shuffle?32:0)|(pSet.antiCheat?64:0)|(pSet.antiCopy?128:0)|(pSet.antiScreenshot?256:0)|((pSet.antiScreenshot&&pSet.antiScreenshotWatermark)?512:0)|((pSet.antiScreenshot&&pSet.antiScreenshotSpotlight)?2048:0);
        const pkg={
          v:1,pk:activeProj.id,id:String(pSet.assignmentId||activeProj.id),n:activeProj.name||'Đề chưa đặt tên',
          c:autoRc.length>1?'':(autoRc[0]||String(pSet.classCode||'')),tn:String(pSet.teacherDisplayName||''),
          d:Number(pSet.duration)||0,m:Number(pSet.maxScore)||10,r:pSet.answerReveal||'submit',
          fl:autoFl,rts:Number(pSet.retakeTargetScore)||8,pqt:hasPqAuto?pqAuto:null,afk:Number(pSet.afkWarnSeconds)||45,
          p:pSet.points||settings.points,tf:pSet.tfBreakdown||{1:0.1,2:0.25,3:0.5,4:1},
          er:autoEr,rc:autoRc,rd:autoRd,
          tid:String(teacher.teacherId||TEACHER_CODE),
          q:activeProj.questions.map(normalize).filter(valid),
          savedAt:Date.now()
        };
        const meta={name:'qc_draft_'+String(activeProj.id).replace(/[^a-zA-Z0-9_-]/g,'_')+'.json',mimeType:'application/json'};
        if(!fileId)meta.parents=[folderId];
        const boundary='-------qcDriveBoundary'+Date.now();
        const body='--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(meta)+'\r\n--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(pkg)+'\r\n--'+boundary+'--';
        const upUrl=fileId
          ?(GD_API+'/upload/drive/v3/files/'+encodeURIComponent(fileId)+'?uploadType=multipart&fields=id')
          :(GD_API+'/upload/drive/v3/files?uploadType=multipart&fields=id');
        const upRes=await fetch(upUrl,{
          method:fileId?'PATCH':'POST',
          headers:{Authorization:'Bearer '+token,'Content-Type':'multipart/related; boundary='+boundary},
          body
        });
        if(upRes.ok){
          const savedFile=await upRes.json();
          fileMap[activeProj.id]=savedFile.id;
          qcSetDriveState({linked:true,files:fileMap});
        }
      }catch(e){}
      finally{qcAutoDraftBusy=false;}
    },15000);
  };
  async function qcSaveBackupToDrive(projectKey,payloadObj){
    const token=await qcEnsureDriveToken(true);
    const folderId=await qcGetOrCreateDriveFolder(token);
    const st=qcGetDriveState(),bkMap=st.backups||{};
    const fileName='qc_bk_'+String(projectKey).replace(/[^a-zA-Z0-9_-]/g,'_')+'.json';
    let fileId=bkMap[projectKey]||'';
    if(fileId){
      const chk=await fetch(GD_API+'/drive/v3/files/'+encodeURIComponent(fileId)+'?fields=id,trashed',{headers:{Authorization:'Bearer '+token}});
      if(!chk.ok)fileId='';else{const d=await chk.json();if(d.trashed)fileId='';}
    }
    if(!fileId){
      const qFind=encodeURIComponent("'"+folderId+"' in parents and name='"+fileName+"' and trashed=false");
      const findRes=await fetch(GD_API+'/drive/v3/files?q='+qFind+'&fields=files(id)',{headers:{Authorization:'Bearer '+token}});
      if(findRes.ok){const fd=await findRes.json();if(fd.files?.[0]?.id)fileId=fd.files[0].id;}
    }
    const now=new Date();
    const timeTag=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0')+' '+String(now.getDate()).padStart(2,'0')+'/'+String(now.getMonth()+1).padStart(2,'0');
    const bkPayload={...payloadObj,isBackup:true,backupAt:timeTag,pk:projectKey+'-backup',n:(payloadObj.n||'Đề thi')+' [Backup '+timeTag+']'};
    const meta={name:fileName,mimeType:'application/json'};
    if(!fileId)meta.parents=[folderId];
    const boundary='-------qcDriveBoundary'+Date.now();
    const body='--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(meta)+'\r\n--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(bkPayload)+'\r\n--'+boundary+'--';
    const upUrl=fileId
      ?(GD_API+'/upload/drive/v3/files/'+encodeURIComponent(fileId)+'?uploadType=multipart&fields=id')
      :(GD_API+'/upload/drive/v3/files?uploadType=multipart&fields=id');
    const upRes=await fetch(upUrl,{
      method:fileId?'PATCH':'POST',
      headers:{Authorization:'Bearer '+token,'Content-Type':'multipart/related; boundary='+boundary},
      body
    });
    if(!upRes.ok)throw new Error('Lỗi lưu bản Backup lên Google Drive ('+upRes.status+').');
    const savedFile=await upRes.json();
    bkMap[projectKey]=savedFile.id;
    qcSetDriveState({linked:true,backups:bkMap});
    return savedFile.id;
  }
  function qcConfirmDriveDelete(label){
    return new Promise(resolve=>{
      document.getElementById('qcDriveDelModal')?.remove();
      const ov=document.createElement('div');ov.id='qcDriveDelModal';ov.className='modal';ov.style.zIndex='310000';
      ov.innerHTML='<div class="modal-backdrop"></div><section class="settings-card" role="dialog" aria-modal="true" style="max-width:440px;border:1.5px solid #ef4444;box-shadow:0 24px 70px rgba(0,0,0,.75),0 0 30px rgba(239,68,68,.24)"><h2 style="font-family:\'Be Vietnam Pro\',sans-serif;margin-bottom:8px;color:#f87171;font-size:21px">⚠️ Xóa tệp trên Google Drive</h2><p class="auth-intro" style="margin-bottom:18px;color:#e2e8f0;font-size:13.5px">Xóa vĩnh viễn <b style="color:#fde047">'+escapeHtml(label)+'</b> khỏi Drive cá nhân?<br><small style="color:#94a3b8">(Dữ liệu đang lưu trên máy tính này vẫn được giữ nguyên).</small></p><div style="display:flex;justify-content:flex-end;gap:10px"><button type="button" class="button button-ghost" id="qcDrvDelNo">Hủy bỏ</button><button type="button" class="button" id="qcDrvDelYes" disabled style="min-width:140px;background:#991b1b;border:1px solid #ef4444;color:#fecaca;opacity:.55;cursor:not-allowed;font-weight:850">Xác nhận (3s)</button></div></section>';
      document.body.append(ov);
      const yes=ov.querySelector('#qcDrvDelYes');
      const stopCd=window.__qcRunConfirmCountdown(yes,'Xác nhận',yes.parentElement,btn=>{
        btn.style.background='linear-gradient(135deg,#ef4444,#dc2626)';
        btn.style.color='#fff';
        btn.style.boxShadow='0 8px 22px rgba(239,68,68,.45)';
      });
      const done=v=>{stopCd();ov.remove();resolve(v);};
      ov.querySelector('.modal-backdrop').onclick=()=>done(false);
      ov.querySelector('#qcDrvDelNo').onclick=()=>done(false);
      yes.onclick=e=>{e.preventDefault();if(!yes.disabled)done(true);};
    });
  }
  async function qcDeleteDriveFileById(fileId){
    if(!fileId)return;
    const token=await qcEnsureDriveToken(true);
    const res=await fetch(GD_API+'/drive/v3/files/'+encodeURIComponent(fileId),{
      method:'DELETE',
      headers:{Authorization:'Bearer '+token}
    });
    if(!res.ok&&res.status!==404)throw new Error('Không xóa được tệp trên Google Drive ('+res.status+').');
    const st=qcGetDriveState();
    ['files','backups','modTimes','cachedExams'].forEach(k=>{
      if(!st[k])return;
      if(k==='modTimes'||k==='cachedExams')delete st[k][fileId];
      else Object.keys(st[k]).forEach(pk=>{if(st[k][pk]===fileId)delete st[k][pk];});
    });
    qcSetDriveState(st);
  }
  async function qcFetchExamsFromDrive(interactive=false){
    const token=await qcEnsureDriveToken(interactive);
    const folderId=await qcGetOrCreateDriveFolder(token,false);
    if(!folderId)return [];
    const qFiles=encodeURIComponent("'"+folderId+"' in parents and mimeType='application/json' and trashed=false");
    const lRes=await fetch(GD_API+'/drive/v3/files?q='+qFiles+'&pageSize=100&fields=files(id,name,modifiedTime)',{headers:{Authorization:'Bearer '+token}});
    const lData=lRes.ok?await lRes.json():{};
    const files=Array.isArray(lData.files)?lData.files:[];
    const st=qcGetDriveState(),timeCache=st.modTimes||{},examCache=st.cachedExams||{},nextTimeCache={},nextExamCache={};
    const results=await Promise.all(files.map(async f=>{
      nextTimeCache[f.id]=f.modifiedTime;
      if(timeCache[f.id]===f.modifiedTime&&Array.isArray(examCache[f.id])){
        nextExamCache[f.id]=examCache[f.id];
        return examCache[f.id];
      }
      const isBk=String(f.name||'').startsWith('qc_bk_');
      try{
        const dRes=await fetch(GD_API+'/drive/v3/files/'+encodeURIComponent(f.id)+'?alt=media',{headers:{Authorization:'Bearer '+token}});
        if(!dRes.ok)return [];
        const p=await dRes.json();
        const bkFlag=isBk||!!p?.isBackup;
        const list=(p?.multi&&Array.isArray(p.exams))?p.exams:(Array.isArray(p?.q)?[p]:[]);
        const mapped=list.map(sub=>{
          const qList=(sub.q||[]).map(normalize).filter(valid);if(!qList.length)return null;
          const pKey=String(sub.pk||sub.id||('gd-'+f.id));
          return {...sub,q:qList,pk:pKey,short_id:bkFlag?'Backup':'Drive',fromDrive:true,isBackup:bkFlag,driveFileId:f.id};
        }).filter(Boolean);
        nextExamCache[f.id]=mapped;
        return mapped;
      }catch(e){return [];}
    }));
    qcSetDriveState({modTimes:nextTimeCache,cachedExams:nextExamCache});
    return results.flat();
  }
  window.__qcFetchExamsFromDrive=qcFetchExamsFromDrive;
  window.__qcDeleteDriveFileById=qcDeleteDriveFileById;
  window.__qcDeleteProjectDriveAssets=async(projectKey)=>{
    if(!projectKey)return;
    const st=qcGetDriveState();
    const draftId=st.files?.[projectKey]||'';
    const backupId=st.backups?.[projectKey]||'';
    const ids=[...new Set([draftId,backupId].filter(Boolean))];
    if(!ids.length)return;
    await Promise.all(ids.map(fId=>qcDeleteDriveFileById(fId).catch(()=>{})));
  };

  const qcUpsertToSb2=async(examId,projectKey,payloadObj)=>{
    const sb2=window.__QC_SB2||{},teacher=currentTeacherSession();
    const tid=String(teacher?.teacherId||TEACHER_CODE);
    let finalPayload=payloadObj;
    const isDriveRef=Boolean(payloadObj?.gd&&!Array.isArray(payloadObj?.q));
    if(!isDriveRef){
      const token=await qcEnsureDriveToken(true);
      const driveFileId=await qcUploadExamToDrive(String(projectKey||examId||'default'),payloadObj,true);
      if(!driveFileId)throw new Error('Không lưu được tệp đề lên Google Drive.');
      const permUrl=GD_API+'/drive/v3/files/'+encodeURIComponent(driveFileId)+'/permissions';
      const authHeaders={Authorization:'Bearer '+token};
      let hasReader=false;
      const chkPerm=await fetch(permUrl+'?fields=permissions(id,type,role)',{headers:authHeaders});
      if(chkPerm.ok){
        const pData=await chkPerm.json();
        hasReader=Array.isArray(pData.permissions)&&pData.permissions.some(x=>x.type==='anyone'&&x.role==='reader');
      }
      if(!hasReader){
        const addPerm=await fetch(permUrl,{
          method:'POST',
          headers:{...authHeaders,'Content-Type':'application/json'},
          body:JSON.stringify({role:'reader',type:'anyone'})
        });
        hasReader=addPerm.ok||addPerm.status===409;
      }
      if(!hasReader)throw new Error('Đã lưu lên Drive nhưng chưa bật được quyền đọc công khai cho học sinh.');
      finalPayload={
        gd:driveFileId,
        pk:String(projectKey||''),
        id:String(payloadObj?.id||examId||''),
        tid,
        n:String(payloadObj?.n||payloadObj?.title||''),
        c:String(payloadObj?.c||''),
        m:payloadObj?.m||10,
        d:payloadObj?.d||0,
        fl:payloadObj?.fl||0,
        ...(payloadObj?.multi?{multi:true}:{})
      };
    }
    const clusters=window.QUIZ_CRAFT_CONFIG?.clusters||{};
    const pool=['acc1','acc2','acc3','acc4','acc5'].map((k,i)=>clusters[k]?.url?{idx:i+1,url:clusters[k].url,key:clusters[k].key}:null).filter(Boolean);
    const hashExam=(s)=>{let h=0,str=String(s||'default');for(let i=0;i<str.length;i++){h=((h<<5)-h)+str.charCodeAt(i);h|=0;}return Math.abs(h);};
    const targetCluster=pool.length?pool[hashExam(examId)%pool.length]:{idx:0,url:sb2.url,key:sb2.key};
    const chars='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
    for(let retry=0;retry<5;retry++){
      let rand5='';for(let k=0;k<5;k++)rand5+=chars[Math.floor(Math.random()*chars.length)];
      const sid=(targetCluster.idx?String(targetCluster.idx):'')+rand5;
      const ctrl=new AbortController();
      const tm=setTimeout(()=>ctrl.abort(),30000);
      let res;
      try{
        res=await fetch(targetCluster.url+'/rest/v1/rpc/qc_upsert_stored_exam',{
          method:'POST',
          headers:{'apikey':targetCluster.key,'Authorization':'Bearer '+targetCluster.key,'Content-Type':'application/json'},
          body:JSON.stringify({p_short_id:sid,p_exam_id:examId,p_teacher_id:tid,p_project_key:String(projectKey||''),p_payload:finalPayload}),
          signal:ctrl.signal
        });
      }catch(fetchErr){
        if(fetchErr?.name==='AbortError')throw new Error('Máy chủ phản hồi quá lâu (>15s). Hãy kiểm tra mạng hoặc giảm bớt ảnh nặng trong đề.');
        throw fetchErr;
      }finally{clearTimeout(tm);}
      if(!res.ok)throw new Error('Lỗi lưu đề lên kho QR ('+res.status+').');
      const data=await res.json();
      if(data&&data.ok&&data.short_id){
        return {sid:data.short_id,updated:!!data.updated,qrUrl:'https://hovsu2009.'+'github.io/quiz-craft/play.html?id='+data.short_id};
      }
      if(!data?.conflict)throw new Error(data?.error||'Không lưu được đề lên kho QR.');
    }
    throw new Error('Không tạo được mã ngắn 5 ký tự.');
  };

  const qcRenderLabeledQrPng=async(qrApiUrl,examTitle,shortId)=>{
    const resp=await fetch(qrApiUrl,{mode:'cors'});
    if(!resp.ok)throw new Error('Không tải được ảnh QR.');
    const blob=await resp.blob();
    const imgUrl=URL.createObjectURL(blob);
    try{
      const img=await new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=imgUrl;});
      const W=540,pad=36,qrSize=360,boxPad=18;
      const canvas=document.createElement('canvas');
      const ctx=canvas.getContext('2d');
      const roundRect=(x,y,w,h,r)=>{
        ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
      };
      ctx.font='800 24px system-ui,-apple-system,sans-serif';
      const words=String(examTitle||'Bài thi Quiz Craft').split(/\s+/),lines=[];
      let line='';
      for(const w of words){
        const test=line?(line+' '+w):w;
        if(ctx.measureText(test).width>W-pad*2&&line){lines.push(line);line=w;}
        else line=test;
      }
      if(line)lines.push(line);
      const headerH=lines.length*32+54;
      const qrBoxSize=qrSize+boxPad*2;
      canvas.width=W;
      canvas.height=headerH+qrBoxSize+66;

      // Nền tối giống hệt thẻ QR trên web
      const grad=ctx.createLinearGradient(0,0,W,canvas.height);
      grad.addColorStop(0,'#0b1120');grad.addColorStop(1,'#131c31');
      ctx.fillStyle=grad;ctx.fillRect(0,0,W,canvas.height);

      // Viền khung bo góc bên trong
      roundRect(14,14,W-28,canvas.height-28,24);
      ctx.fillStyle='#111827';ctx.fill();
      ctx.lineWidth=2;ctx.strokeStyle='#2c3a54';ctx.stroke();

      // Tiêu đề đề thi màu trắng sáng
      ctx.fillStyle='#f8fafc';ctx.textAlign='center';
      ctx.font='800 24px system-ui,-apple-system,sans-serif';
      lines.forEach((ln,idx)=>ctx.fillText(ln,W/2,54+idx*32));

      // Dòng mã đề màu xanh nhạt
      ctx.fillStyle='#7dd3fc';
      ctx.font='700 15px system-ui,-apple-system,sans-serif';
      ctx.fillText('Mã đề: '+shortId+' · Quét bằng Camera hoặc Zalo',W/2,54+lines.length*32+8);

      // Hộp trắng bo góc bọc mã QR ở giữa
      const bx=(W-qrBoxSize)/2,by=headerH+12;
      roundRect(bx,by,qrBoxSize,qrBoxSize,22);
      ctx.fillStyle='#ffffff';ctx.fill();
      ctx.drawImage(img,bx+boxPad,by+boxPad,qrSize,qrSize);

      // Dòng thương hiệu dưới cùng
      ctx.fillStyle='#94a3b8';
      ctx.font='700 13.5px system-ui,-apple-system,sans-serif';
      ctx.fillText('Quiz Craft — Học tập · Sáng tạo · Chinh phục',W/2,by+qrBoxSize+34);

      return await new Promise(res=>canvas.toBlob(res,'image/png'));
    }finally{URL.revokeObjectURL(imgUrl);}
  };

  const qcEnterExportEcoGraphics=()=>{
    if(!window.__qcUserGraphicsBeforeExport){
      window.__qcUserGraphicsBeforeExport=document.body.dataset.graphics||'high';
    }
    window.__qcExportingLockGraphics=true;
    document.body.classList.add('qc-export-eco-mode');
    if(window.QCPerfBoost&&typeof window.QCPerfBoost.applyMode==='function'){
      window.QCPerfBoost.applyMode('low',{persist:false});
    }
    document.body.dataset.graphics='low';
    if(el.graphicsSelect)el.graphicsSelect.value='low';
    if(el.graphicsSelectMobile)el.graphicsSelectMobile.value='low';
    if(!window.__qcGraphicsLockObserver){
      window.__qcGraphicsLockObserver=new MutationObserver(()=>{
        if(window.__qcExportingLockGraphics&&document.body.dataset.graphics!=='low'){
          document.body.dataset.graphics='low';
          if(el.graphicsSelect)el.graphicsSelect.value='low';
          if(el.graphicsSelectMobile)el.graphicsSelectMobile.value='low';
        }
      });
      window.__qcGraphicsLockObserver.observe(document.body,{attributes:true,attributeFilter:['data-graphics']});
    }
    document.dispatchEvent(new Event('qc-export-eco-mode-change'));
  };
  const qcRestoreExportGraphics=()=>{
    window.__qcExportingLockGraphics=false;
    document.body.classList.remove('qc-export-eco-mode');
    window.__qcSuspendHeavyWatchers=false;
    const g=window.__qcUserGraphicsBeforeExport||(()=>{try{return localStorage.getItem('qc-graphics-mode')||'';}catch(e){return '';}})()||'high';
    window.__qcUserGraphicsBeforeExport='';
    if(window.QCPerfBoost?.applyMode)window.QCPerfBoost.applyMode(g,{persist:false});
    else document.body.dataset.graphics=g;
    document.dispatchEvent(new Event('qc-export-eco-mode-change'));
  };
  window.__qcEnterExportEcoGraphics=qcEnterExportEcoGraphics;
  window.__qcRestoreExportGraphics=qcRestoreExportGraphics;
  const qcSetAllExportBtnsBusy=(busy,activeBtn=null)=>{
    if(!document.getElementById('qcExportWorkingAnimStyle')){
      const st=document.createElement('style');
      st.id='qcExportWorkingAnimStyle';
      st.textContent=`
        @keyframes qcHourglassFlip {
          0% { transform: rotate(0deg); }
          40% { transform: rotate(180deg); }
          50% { transform: rotate(180deg); }
          90% { transform: rotate(360deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes qcBtnShimmerSweep {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        body .qc-btn-working,
        body[data-graphics="low"] .qc-btn-working,
        body.qc-export-eco-mode .qc-btn-working {
          position: relative !important;
          overflow: hidden !important;
          display: inline-flex !important;
          align-items: center !important;
          justify-content: center !important;
          gap: 8px !important;
          background-image: linear-gradient(110deg, rgba(56,189,248,0.22) 25%, rgba(125,211,252,0.55) 50%, rgba(56,189,248,0.22) 75%) !important;
          background-size: 200% 100% !important;
          animation: qcBtnShimmerSweep 1.35s linear infinite !important;
          border-color: #38bdf8 !important;
          box-shadow: 0 0 18px rgba(56, 189, 248, 0.35) !important;
        }
        body .qc-hourglass-spin,
        body[data-graphics="low"] .qc-hourglass-spin,
        body.qc-export-eco-mode .qc-hourglass-spin {
          display: inline-flex !important;
          align-items: center !important;
          justify-content: center !important;
          flex: none !important;
          animation: qcHourglassFlip 1.4s cubic-bezier(.4, 0, .2, 1) infinite !important;
          transform-origin: center center !important;
        }
      `;
      document.head.appendChild(st);
    }
    if(busy)qcEnterExportEcoGraphics();
    else qcRestoreExportGraphics();
    const hgSvg='<span class="qc-hourglass-spin" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/></svg></span>';
    ['saveSettingsBtnExport','copyDirectPlayLinkBtn','createQuickQrBtn','exportProjectJsonBtn','switchDriveAccountBtn','updateExamAccessBtn'].forEach(id=>{
      const b=document.getElementById(id);
      if(!b)return;
      const isWorking=busy&&b===activeBtn;
      if(isWorking){
        if(!b._qcHgObs){
          b._qcHgObs=new MutationObserver(()=>{
            if(!b.classList.contains('qc-btn-working'))return;
            const rawTxt=(b.textContent||'').replace(/^⏳\s*/,'').trim();
            if(rawTxt&&!b.querySelector('.qc-hourglass-spin')){
              b.innerHTML=hgSvg+'<span>'+escapeHtml(rawTxt)+'</span>';
            }
          });
          b._qcHgObs.observe(b,{childList:true,characterData:true,subtree:true});
        }
        b.classList.add('qc-btn-working');
        const initTxt=(b.textContent||'').replace(/^⏳\s*/,'').trim()||'Đang xử lý...';
        b.innerHTML=hgSvg+'<span>'+escapeHtml(initTxt)+'</span>';
      }else{
        b.classList.remove('qc-btn-working');
      }
      b.disabled=busy;
      b.style.opacity=busy?(isWorking?'1':'0.38'):'';
      b.style.cursor=busy?(isWorking?'wait':'not-allowed'):'';
      b.style.pointerEvents=busy?'none':'';
    });
  };
  window.__qcSetAllExportBtnsBusy=qcSetAllExportBtnsBusy;
  document.getElementById('createQuickQrBtn')?.addEventListener('click',async()=>{
    const teacher=currentTeacherSession();
    if(!teacher)return toast('Hãy đăng nhập giáo viên trước khi tạo mã QR.');
    const isMulti=!!el.multiExportModeInput?.checked;
    const pickedProjects=isMulti?selectedMultiExportProjects():[];
    if(isMulti&&!pickedProjects.length)return toast('Hãy tích chọn ít nhất 1 đề trong danh sách bên trên.');
    const targets=(isMulti&&pickedProjects.length>0)
      ?pickedProjects.map(p=>({id:p.id,title:String(p.meta?.title||p.name||'Đề thi').trim(),questions:p.questions,settings:p.settings||{}}))
      :[{id:activeProjectId,title:(el.exportTitleInput.value.trim()||t('export.defaultName')),questions,settings}];
    if(!targets.some(x=>exportableQuestionList(x.questions).length>0))return toast('Chưa có câu hỏi hợp lệ để tạo mã QR.');

    const btn=document.getElementById('createQuickQrBtn'),orig=btn.textContent;
    qcSetAllExportBtnsBusy(true,btn);btn.textContent='⏳ Đang đồng bộ & tạo QR...';
    try{
      persistExportModalDraft();
      const qrItems=[];
      for(let i=0;i<targets.length;i++){
        const item=targets[i],its=exportableQuestionList(item.questions);
        if(!its.length)continue;
        btn.textContent='⏳ Đang xử lý '+(i+1)+'/'+targets.length+'...';
        const ov=qcMultiPointOverrides[String(item.id)];
        const effPoints=ov?{...settings.points,...ov.points}:settings.points;
        const projKey=String(item.id);
        const liveUseExcelQr=!!document.getElementById('useExcelRosterInput')?.checked;
const liveExcelClassesQr=document.getElementById('excelRosterClassChecklist')?[...document.querySelectorAll('#excelRosterClassChecklist input:checked')].map(x=>x.value):(settings.selectedExcelClasses||[]);
const liveClassCodeQr=String(el.exportClassInput?.value||settings.classCode||'').normalize('NFC').trim();
const liveAntiCheatQr=!!el.antiCheatInput?.checked;
const liveStrictBan4Qr=liveAntiCheatQr&&!!document.getElementById('strictBan4Input')?.checked;
const liveAntiSsQr=!!el.antiScreenshotInput?.checked;
const liveWmQr=liveAntiSsQr&&!!document.getElementById('antiScreenshotWatermarkInput')?.checked;
const liveSpotQr=liveAntiSsQr&&!!document.getElementById('antiScreenshotSpotlightInput')?.checked;
const syncedQr=await exportStudentFile(its,item.title,{...settings,...item.settings,antiCheat:liveAntiCheatQr,strictBan4Enabled:liveStrictBan4Qr,antiScreenshot:liveAntiSsQr,antiScreenshotWatermark:liveWmQr,antiScreenshotSpotlight:liveSpotQr,classCode:liveClassCodeQr,useExcelRoster:liveUseExcelQr,selectedExcelClasses:liveExcelClassesQr,assignmentId:item.settings?.assignmentId||settings.assignmentId||'',assignmentOwnerId:item.settings?.assignmentOwnerId||settings.assignmentOwnerId||'',savedProjectKey:item.settings?.projectKey||settings.projectKey||projKey,points:effPoints,returnHtml:true,payloadOnly:true,skipIosLinks:true,projectKey:projKey,examPassword:String(el.examPasswordInput.value||'')});

        const examId=syncedQr.assignmentId||'';
        if(examId){
          const targetProj=projects.find(p=>String(p.id)===projKey);
          if(targetProj){targetProj.settings={...(targetProj.settings||{}),assignmentId:examId,assignmentOwnerId:syncedQr.assignmentOwnerId||'',projectKey:projKey};}
          if(projKey===String(activeProjectId)){settings.assignmentId=examId;settings.assignmentOwnerId=syncedQr.assignmentOwnerId||'';settings.projectKey=projKey;await save();}
        }
        const fullPayload=syncedQr.payload;
        const {sid,updated,qrUrl}=await qcUpsertToSb2(examId,projKey,fullPayload);
        const qrApi='https://api.qrserver.'+'com/v1/create-qr-code/?size=420x420&ecc=M&margin=12&data='+encodeURIComponent(qrUrl);
        qrItems.push({title:item.title,examId,sid,updated,count:its.length,qrUrl,qrApi});
      }

      const old=document.getElementById('qcQuickQrModal');if(old)old.remove();
      const ov=document.createElement('div');ov.id='qcQuickQrModal';ov.className='modal';ov.style.zIndex='280000';
      const cardsHtml=qrItems.map((it,idx)=>'<div style="padding:14px;border:1px solid var(--line);border-radius:16px;background:var(--paper);text-align:center"><div style="font-weight:800;font-size:13.5px;color:var(--primary);margin-bottom:4px">'+(qrItems.length>1?'Đề '+(idx+1)+': ':'')+escapeHtml(it.title)+'</div><div style="font-size:11px;color:var(--muted);margin-bottom:8px">'+it.count+' câu · Mã: <b>'+it.sid+'</b> · <span style="color:'+(it.updated?'#34d399':'#38bdf8')+'">'+(it.updated?'Đã cập nhật mã cũ':'Tạo mới')+'</span></div><div style="padding:10px;background:#fff;border-radius:14px;display:inline-block"><img class="qc-qr-img" data-idx="'+idx+'" crossorigin="anonymous" src="'+it.qrApi+'" alt="QR" style="display:block;width:'+(qrItems.length>1?'185px':'235px')+';height:'+(qrItems.length>1?'185px':'235px')+'"></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:10px"><button type="button" class="button button-primary" data-dl-qr="'+idx+'" style="min-height:36px;padding:0 8px;font-size:11.5px">🖼️ Tải ảnh QR</button><button type="button" class="button button-ghost" data-cp-qr="'+idx+'" style="min-height:36px;padding:0 8px;font-size:11.5px">📋 Sao chép link</button></div></div>').join('');
      ov.innerHTML='<div class="modal-backdrop"></div><section class="settings-card" role="dialog" aria-modal="true" style="width:min(100%,'+(qrItems.length>1?'720px':'440px')+');max-height:88vh;overflow-y:auto;text-align:center;border:1px solid var(--primary);box-shadow:0 24px 60px rgba(0,0,0,.65)"><button type="button" class="modal-close">×</button><h2 style="font-family:\'Be Vietnam Pro\',sans-serif;margin-bottom:6px">📱 Mã QR mở nhanh ('+qrItems.length+' đề)</h2><p class="auth-intro" style="margin-bottom:12px">Cùng 1 dự án sẽ <b>tự động cập nhật nội dung mới lên mã QR cũ</b> mà không đổi link. Mã QR & liên kết sẽ tự động xóa nếu <b>30 ngày không có ai tương tác</b> (kể cả giáo viên lẫn học sinh).</p><div style="display:grid;grid-template-columns:'+(qrItems.length>1?'repeat(auto-fit,minmax(250px,1fr))':'1fr')+';gap:12px">'+cardsHtml+'</div><button type="button" class="button button-ghost button-wide" id="qcQrCloseBtn" style="margin-top:12px">Đóng</button></section>';
      document.body.append(ov);
      ov.querySelector('.modal-close').onclick=()=>ov.remove();
      ov.querySelector('.modal-backdrop').onclick=()=>ov.remove();
      ov.querySelector('#qcQrCloseBtn').onclick=()=>ov.remove();
      ov.querySelectorAll('[data-cp-qr]').forEach(b=>b.onclick=async()=>{
        const it=qrItems[Number(b.dataset.cpQr)];if(!it)return;
        try{await navigator.clipboard.writeText(it.qrUrl);toast('Đã sao chép link: '+it.qrUrl);}catch(e){await prompt('Sao chép liên kết:',it.qrUrl);}
      });
      ov.querySelectorAll('[data-dl-qr]').forEach(b=>b.onclick=async()=>{
        const idx=Number(b.dataset.dlQr),it=qrItems[idx];if(!it)return;
        const oldLbl=b.textContent;b.disabled=true;b.textContent='⏳ Đang ghép tên đề...';
        try{
          const labeledBlob=await qcRenderLabeledQrPng(it.qrApi,it.title,it.sid);
          const url=URL.createObjectURL(labeledBlob),a=document.createElement('a');
          a.href=url;a.download='QR-'+(String(it.title||'bai-thi').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').toLowerCase()||'bai-thi')+'.png';
          document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
          toast('Đã tải ảnh QR kèm tên đề: '+it.title);
        }catch(e){toast(e.message||'Không tải được ảnh QR.');}
        finally{b.disabled=false;b.textContent=oldLbl;}
      });
    }catch(err){toast(err.message||'Không tạo được mã QR.');}
    finally{qcSetAllExportBtnsBusy(false);btn.textContent=orig;}
  });
  document.getElementById('copyDirectPlayLinkBtn')?.addEventListener('click',async()=>{
    const teacher=currentTeacherSession();
    if(!teacher)return toast('Hãy đăng nhập giáo viên trước khi tạo liên kết.');
    const isMulti=!!el.multiExportModeInput?.checked;
    const picked=isMulti?selectedMultiExportProjects():[];
    if(isMulti&&!picked.length)return toast('Hãy tích chọn ít nhất 1 đề trong danh sách bên trên.');
    const targets=(isMulti&&picked.length>0)
      ?picked.map(p=>({id:p.id,title:String(p.meta?.title||p.name||'Đề thi').trim(),questions:p.questions,settings:p.settings||{}}))
      :[{id:activeProjectId,title:(el.exportTitleInput.value.trim()||t('export.defaultName')),questions,settings}];
    if(!targets.some(x=>exportableQuestionList(x.questions).length>0))return toast('Chưa có câu hỏi hợp lệ để tạo liên kết.');

    const btn=document.getElementById('copyDirectPlayLinkBtn'),origText=btn.textContent;
    qcSetAllExportBtnsBusy(true,btn);btn.textContent='⏳ Đang cập nhật link...';
    try{
      persistExportModalDraft();
      const packItems=[];
      for(let i=0;i<targets.length;i++){
        const item=targets[i],its=exportableQuestionList(item.questions);
        if(!its.length)continue;
        const ov=qcMultiPointOverrides[String(item.id)];
        const effPoints=ov?{...settings.points,...ov.points}:settings.points;
        const projKey=String(item.id);
        const liveUseExcel=!!document.getElementById('useExcelRosterInput')?.checked;
const liveExcelClasses=document.getElementById('excelRosterClassChecklist')?[...document.querySelectorAll('#excelRosterClassChecklist input:checked')].map(x=>x.value):(settings.selectedExcelClasses||[]);
const liveClassCode=String(el.exportClassInput?.value||settings.classCode||'').normalize('NFC').trim();
const liveAntiCheat=!!el.antiCheatInput?.checked;
const liveStrictBan4=liveAntiCheat&&!!document.getElementById('strictBan4Input')?.checked;
const liveAntiSs=!!el.antiScreenshotInput?.checked;
const liveWm=liveAntiSs&&!!document.getElementById('antiScreenshotWatermarkInput')?.checked;
const liveSpot=liveAntiSs&&!!document.getElementById('antiScreenshotSpotlightInput')?.checked;
const synced=await exportStudentFile(its,item.title,{...settings,...item.settings,antiCheat:liveAntiCheat,strictBan4Enabled:liveStrictBan4,antiScreenshot:liveAntiSs,antiScreenshotWatermark:liveWm,antiScreenshotSpotlight:liveSpot,classCode:liveClassCode,useExcelRoster:liveUseExcel,selectedExcelClasses:liveExcelClasses,assignmentId:item.settings?.assignmentId||settings.assignmentId||'',assignmentOwnerId:item.settings?.assignmentOwnerId||settings.assignmentOwnerId||'',savedProjectKey:item.settings?.projectKey||settings.projectKey||projKey,points:effPoints,returnHtml:true,payloadOnly:true,skipIosLinks:true,projectKey:projKey,examPassword:String(el.examPasswordInput.value||'')});
        if(synced.assignmentId){
          const targetProj=projects.find(p=>String(p.id)===projKey);
          if(targetProj){targetProj.settings={...(targetProj.settings||{}),assignmentId:synced.assignmentId,assignmentOwnerId:synced.assignmentOwnerId||'',projectKey:projKey};}
          if(projKey===String(activeProjectId)){settings.assignmentId=synced.assignmentId;settings.assignmentOwnerId=synced.assignmentOwnerId||'';settings.projectKey=projKey;await save();}
        }
        packItems.push(synced.payload);
      }
      const packTitle=el.exportTitleInput.value.trim()||packItems[0].n||t('export.defaultName');
      const isSingle=packItems.length===1;
      const fullPayload=isSingle?packItems[0]:{multi:true,title:packTitle,exams:packItems};
      const bundleKey=isSingle?packItems[0].pk:('MULTI:'+packItems.map(x=>x.pk).sort().join('+'));
      const saved=await qcUpsertToSb2(packItems[0].id,bundleKey,fullPayload);
      const finalUrl=saved.qrUrl;
      try{await navigator.clipboard.writeText(finalUrl);toast((saved.updated?'🔄 Đã cập nhật đề lên link cũ: ':'✅ Đã tạo & sao chép link mới: ')+finalUrl);}
      catch(e){await prompt('Sao chép liên kết thi trực tiếp bên dưới:',finalUrl);}
      if(el.exportModal)el.exportModal.hidden=true;
      showExportSuccessModal(packTitle+' · '+packItems.length+' đề · '+(saved.updated?'Đã cập nhật link cũ':'Link mới 56 ký tự'));
    }catch(err){toast(err.message||'Không thể tạo liên kết.');}
    finally{qcSetAllExportBtnsBusy(false);btn.textContent=origText;}
  });
  window.__qcOpenCloudSyncModal=(teacher,cloudExams)=>{
    const driveLinked=!!qcGetDriveState().linked;
    document.getElementById('qcCloudSyncModal')?.remove();
    const ov=document.createElement('div');ov.id='qcCloudSyncModal';ov.className='modal';ov.style.zIndex='275000';
    const driveBarHtml=driveLinked
      ?'<div class="qc-drive-bar"><span class="qc-drive-status"><i class="qc-drive-dot"></i>Google Drive · Đã kết nối</span><div style="display:flex;flex-wrap:wrap;gap:6px"><button type="button" class="button button-primary" id="qcDriveSaveCurrentBtn" style="min-height:32px;padding:0 12px;font-size:11.5px">⬆️ Lưu bản đang làm</button><button type="button" class="button button-ghost" id="qcDriveSaveBackupBtn" style="min-height:32px;padding:0 12px;font-size:11.5px">🛡️ Lưu Backup</button><button type="button" class="button button-ghost" id="qcDriveToggleLinkBtn" style="min-height:32px;padding:0 11px;font-size:11.5px">Ngắt kết nối</button></div></div>'
      :'<div class="qc-drive-bar"><span style="color:var(--muted);font-size:12.5px;font-weight:700">📁 Chưa kết nối Google Drive cá nhân</span><button type="button" class="button button-primary" id="qcDriveToggleLinkBtn" style="min-height:34px;padding:0 14px;font-size:12px">Kết nối Google Drive</button></div>';
    ov.innerHTML='<div class="modal-backdrop"></div><section class="settings-card qc-orbit-card qc-cloud-card" role="dialog" aria-modal="true"><button type="button" class="modal-close">×</button><h2 style="font-family:\'Be Vietnam Pro\',sans-serif;margin-bottom:4px">☁️ Đồng bộ từ đám mây</h2><p class="auth-intro" style="margin-bottom:8px">Tài khoản: <b>'+escapeHtml(teacher.name||teacher.email)+'</b> · Chọn đề từ đám mây hoặc Google Drive để tải về máy.</p>'+driveBarHtml+'<div class="export-check-row qc-cloud-selectall" id="qcSyncSelectAllBar" style="display:flex;align-items:center;justify-content:space-between;gap:8px" '+(cloudExams.length?'':'hidden')+'><label style="display:inline-flex;align-items:center;gap:10px;margin:0;cursor:pointer;flex:1"><input type="checkbox" id="qcSyncSelectAll"><span>Chọn tất cả ('+cloudExams.length+' đề)</span></label><button type="button" class="button button-ghost" id="qcDriveBulkDelBtn" hidden style="min-height:32px;padding:0 12px;font-size:11.5px;border-color:rgba(248,113,113,.5);color:#fca5a5">🗑️ Xóa trên Drive</button></div><div id="qcSyncListHost" style="display:block;flex:1;min-height:0;max-height:46vh;overflow-y:auto;overscroll-behavior:contain;padding:4px 8px 4px 2px"></div><div style="display:flex;justify-content:flex-end;gap:9px;margin-top:14px"><button type="button" class="button button-ghost" id="qcSyncCloseBtn">Đóng</button><button type="button" class="button button-primary" id="qcSyncConfirmBtn" '+(cloudExams.length?'':'hidden')+'>📥 Tải về máy</button></div></section>';
    document.body.append(ov);
    const cardEl=ov.querySelector('.qc-cloud-card');
    if(cardEl&&typeof qcAttachSmartBorderGlow==='function')qcAttachSmartBorderGlow(cardEl);
    const host=ov.querySelector('#qcSyncListHost'),selAll=ov.querySelector('#qcSyncSelectAll'),okBtn=ov.querySelector('#qcSyncConfirmBtn');
    const newGroup=[],existingGroup=[];
    cloudExams.forEach((ex,idx)=>{
      const localP=projects.find(p=>String(p.id)===ex.pk||String(p.settings?.assignmentId||'')===String(ex.id||''));
      if(localP)existingGroup.push({ex,idx,localP});
      else newGroup.push({ex,idx});
    });
    const groupSyncFns=[];
    const renderCloudSection=(titleText,subtitleText,items,defaultChecked,accentColor,bgGrad,glowColor,glowHover,badgeText,startCollapsed=false)=>{
      if(!items.length)return;
      const sec=document.createElement('div');
      sec.className='qc-cloud-sec'+(startCollapsed?' is-collapsed':'');
      sec.style.setProperty('--sec-accent',accentColor);
      sec.style.setProperty('--sec-bg',bgGrad);
      sec.style.setProperty('--sec-glow',glowColor);
      sec.style.setProperty('--sec-glow-hover',glowHover);
      const head=document.createElement('div');
      head.className='qc-cloud-head';
      const leftWrap=document.createElement('label');
      leftWrap.style.cssText='display:inline-flex;align-items:center;gap:11px;margin:0;cursor:pointer;flex:1;min-width:0';
      leftWrap.onclick=e=>e.stopPropagation();
      const groupChk=document.createElement('input');
      groupChk.type='checkbox';
      groupChk.checked=defaultChecked;
      groupChk.style.cssText='width:19px;height:19px;margin:0;accent-color:'+accentColor+';cursor:pointer;flex:none';
      const titleBox=document.createElement('div');
      titleBox.style.cssText='min-width:0;line-height:1.35';
      titleBox.innerHTML='<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><strong style="font-size:14.5px;color:'+accentColor+';letter-spacing:-0.01em">'+titleText+'</strong><span style="padding:2px 9px;border-radius:99px;background:'+accentColor+';color:#07111c;font-size:11.5px;font-weight:900">'+items.length+' đề</span></div><div style="font-size:11.5px;color:var(--muted);font-weight:600;margin-top:2px">'+subtitleText+'</div>';
      leftWrap.append(groupChk,titleBox);
      const toggleBadge=document.createElement('span');
      toggleBadge.className='qc-cloud-toggle';
      toggleBadge.innerHTML='<span class="qc-cloud-toggle-txt">'+(startCollapsed?'Mở rộng':'Thu gọn')+'</span><span class="qc-cloud-arrow">▾</span>';
      head.append(leftWrap,toggleBadge);
      const collapseWrap=document.createElement('div');
      collapseWrap.className='qc-cloud-collapse-wrap';
      const body=document.createElement('div');
      body.className='qc-cloud-body';
      const bodyInner=document.createElement('div');
      bodyInner.className='qc-cloud-body-inner';
      head.onclick=()=>{
        const collapsed=sec.classList.toggle('is-collapsed');
        const txtEl=toggleBadge.querySelector('.qc-cloud-toggle-txt');
        if(txtEl)txtEl.textContent=collapsed?'Mở rộng':'Thu gọn';
      };
      const itemBoxes=[];
      items.forEach(({ex,idx,localP})=>{
        const isDiff=localP&&(localP.questions.length!==ex.q.length||String(localP.name||'')!==String(ex.n||''));
        const statusHtml=ex.isBackup
          ?'<span class="qc-cloud-pill is-bk">🛡️ Backup</span>'
          :(isDiff?'<span class="qc-cloud-pill is-warn">⚠️ Khác trên máy ('+localP.questions.length+' câu)</span>':'<span class="qc-cloud-pill" style="color:'+accentColor+'">✓ '+badgeText+'</span>');
        const delDriveHtml=ex.fromDrive&&ex.driveFileId
          ?'<button type="button" class="qc-cloud-del-btn" data-del-drive-id="'+escapeHtml(ex.driveFileId)+'" data-del-drive-name="'+escapeHtml(ex.n||'tệp này')+'" title="Xóa tệp này trên Google Drive">🗑️</button>'
          :'';
        const row=document.createElement('label');row.className='multi-check-item qc-cloud-row';
        row.innerHTML='<input type="checkbox" value="'+idx+'" '+(defaultChecked?'checked':'')+'><div class="qc-cloud-info"><strong class="qc-cloud-name">'+escapeHtml(ex.n||'Đề trên mây')+'</strong><div class="qc-cloud-meta"><span class="qc-cloud-pill">'+ex.q.length+' câu</span><span class="qc-cloud-pill">Mã: '+escapeHtml(ex.short_id)+'</span>'+statusHtml+'</div></div>'+delDriveHtml;
        const cb=row.querySelector('input');
        if(cb)itemBoxes.push(cb);
        bodyInner.append(row);
      });
      body.append(bodyInner);
      collapseWrap.append(body);
      const syncGroupChk=()=>{
        const c=itemBoxes.filter(b=>b.checked).length;
        groupChk.checked=itemBoxes.length>0&&c===itemBoxes.length;
        groupChk.indeterminate=false;
      };
      groupChk.onchange=()=>{
        itemBoxes.forEach(b=>b.checked=groupChk.checked);
        host.dispatchEvent(new Event('change'));
      };
      groupSyncFns.push(syncGroupChk);
      syncGroupChk();
      sec.append(head,collapseWrap);
      host.append(sec);
    };
    renderCloudSection('✨ Chưa có trên máy','Sẵn sàng tải về thiết bị này',newGroup,true,'#34d399','linear-gradient(145deg,rgba(16,185,129,0.09),var(--paper))','rgba(16,185,129,0.10)','rgba(16,185,129,0.22)','Mới từ đám mây',true);
    renderCloudSection('🔄 Đã có trên máy','Tích ô bên trái để chọn nhanh · Bấm thanh này để mở danh sách',existingGroup,false,'#38bdf8','linear-gradient(145deg,rgba(56,189,248,0.08),var(--paper))','rgba(56,189,248,0.10)','rgba(56,189,248,0.22)','Đã đồng bộ',true);
    host.addEventListener('change',()=>groupSyncFns.forEach(fn=>fn()));
    const bulkDelBtn=ov.querySelector('#qcDriveBulkDelBtn');
    const getPickedDriveFiles=()=>{
      const seen=new Set(),list=[];
      host.querySelectorAll('input[type="checkbox"][value]:checked').forEach(b=>{
        const ex=cloudExams[Number(b.value)];
        if(ex?.fromDrive&&ex.driveFileId&&!seen.has(ex.driveFileId)){seen.add(ex.driveFileId);list.push({fId:ex.driveFileId,row:b.closest('.qc-cloud-row')});}
      });
      return list;
    };
    const updateCount=()=>{
      const boxes=[...host.querySelectorAll('input[type="checkbox"][value]')],n=boxes.filter(b=>b.checked).length;
      selAll.checked=boxes.length>0&&n===boxes.length;selAll.indeterminate=false;
      okBtn.disabled=n===0;okBtn.textContent='📥 Tải về máy ('+n+' đề)';
      const drvN=getPickedDriveFiles().length;
      if(bulkDelBtn){bulkDelBtn.hidden=drvN===0;bulkDelBtn.textContent='🗑️ Xóa trên Drive ('+drvN+')';}
    };
    updateCount();host.addEventListener('change',updateCount);
    selAll.onchange=()=>{host.querySelectorAll('input[type="checkbox"]').forEach(b=>b.checked=selAll.checked);updateCount();};
    ov.querySelector('#qcSyncSelectAllBar')?.addEventListener('click',e=>{
      if(e.target.closest('button,input,label'))return;
      selAll.checked=!selAll.checked;
      selAll.dispatchEvent(new Event('change'));
    });
    bulkDelBtn?.addEventListener('click',async()=>{
      const targets=getPickedDriveFiles();if(!targets.length)return;
      if(!await qcConfirmDriveDelete(targets.length+' tệp đã chọn'))return;
      bulkDelBtn.disabled=true;bulkDelBtn.textContent='⏳ Đang xóa...';
      await Promise.all(targets.map(t=>qcDeleteDriveFileById(t.fId).then(()=>t.row?.remove()).catch(()=>{})));
      bulkDelBtn.disabled=false;updateCount();
      toast('🗑️ Đã xóa '+targets.length+' tệp khỏi Google Drive.');
    });
    const close=()=>{
      if(ov.classList.contains('is-closing'))return;
      if((document.body.dataset.graphics||'high')==='low'){ov.remove();return;}
      ov.classList.add('is-closing');
      setTimeout(()=>ov.remove(),220);
    };
    if(!cloudExams.length){
      host.innerHTML='<p class="field-help" style="text-align:center;padding:18px 8px">Chưa có đề nào trên đám mây. Hãy bấm <b>Kết nối Google Drive</b> ở trên hoặc tạo Link/QR trong mục <b>Xuất bài tập</b>.</p>';
    }
    host.addEventListener('click',async(e)=>{
      const delBtn=e.target.closest('[data-del-drive-id]');
      if(!delBtn)return;
      e.preventDefault();e.stopPropagation();
      const fId=delBtn.dataset.delDriveId,fName=delBtn.dataset.delDriveName;
      if(!await qcConfirmDriveDelete('"'+fName+'"'))return;
      delBtn.disabled=true;delBtn.textContent='⏳';
      try{
        await qcDeleteDriveFileById(fId);
        delBtn.closest('.qc-cloud-row')?.remove();
        updateCount();
        toast('🗑️ Đã xóa "'+fName+'" khỏi Google Drive.');
      }catch(err){toast(err.message||'Không xóa được tệp.');delBtn.disabled=false;delBtn.textContent='🗑️';}
    });
    const pickClassesForDriveSave=(excelObj)=>{
      const rosters=excelObj?.rosters||{};
      const clsList=Object.keys(rosters).filter(c=>Array.isArray(rosters[c])&&rosters[c].length>0).sort((a,b)=>a.localeCompare(b,'vi'));
      if(clsList.length<=1)return Promise.resolve(excelObj);
      return new Promise(resolve=>{
        const m=document.createElement('div');m.className='modal';m.style.zIndex='295000';
        const picked=new Set(clsList);
        m.innerHTML='<div class="modal-backdrop"></div><section class="settings-card" role="dialog" aria-modal="true" style="max-width:440px"><h2 style="font-family:\'Be Vietnam Pro\',sans-serif;margin-bottom:6px">☁️ Chọn lớp kèm theo lên Drive</h2><p class="auth-intro">Chọn 1 lớp, nhiều lớp hoặc tất cả để lưu cùng đề thi lên Google Drive:</p><div id="drvClsList" style="max-height:230px;overflow-y:auto;display:grid;gap:7px;margin-bottom:14px"></div><div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="button button-ghost" id="drvClsSkipBtn">Chỉ lưu đề (0 lớp)</button><button type="button" class="button button-primary" id="drvClsOkBtn">Lưu kèm ('+clsList.length+' lớp)</button></div></section>';
        document.body.append(m);
        const listEl=m.querySelector('#drvClsList'),okBtn=m.querySelector('#drvClsOkBtn');
        const render=()=>{
          listEl.replaceChildren();
          okBtn.textContent=picked.size?'Lưu kèm ('+picked.size+' lớp)':'Chỉ lưu đề';
          clsList.forEach(c=>{
            const lbl=document.createElement('label');lbl.className='multi-check-item';
            const cb=document.createElement('input');cb.type='checkbox';cb.checked=picked.has(c);
            cb.onchange=()=>{if(cb.checked)picked.add(c);else picked.delete(c);render();};
            lbl.append(cb,Object.assign(document.createElement('span'),{textContent:(c?'Lớp '+c:'Chưa gắn lớp')+' ('+rosters[c].length+' HS)'}));
            listEl.append(lbl);
          });
        };
        render();
        m.querySelector('#drvClsSkipBtn').onclick=()=>{m.remove();resolve({rosters:{},extras:{}});};
        okBtn.onclick=()=>{
          const outR={},outE={};
          picked.forEach(c=>{outR[c]=rosters[c];});
          Object.entries(excelObj?.extras||{}).forEach(([k,v])=>{const clsPart=k.split('|')[1]||'';if(picked.has(clsPart))outE[k]=v;});
          m.remove();resolve({rosters:outR,extras:outE});
        };
      });
    };
    const buildActiveDrivePkg=async(activeProj)=>{
      const pickedExcel=await pickClassesForDriveSave(activeProj.excelData||qcGetLinkedExcelData());
      const pSet=activeProj.settings||{};
      const pqS=pSet.perQuestionTimerEnabled&&pSet.perQuestionSeconds?pSet.perQuestionSeconds:{multiple:0,truefalse:0,short:0,essay:0};
      const hasPqS=Object.values(pqS).some(v=>Number(v)>0);
      const flS=(pSet.allowRetake?1:0)|(pSet.retakeTargetEnabled?2:0)|(hasPqS?4:0)|(pSet.trackQuestionSpeed?8:0)|(pSet.afkWarnEnabled?16:0)|(pSet.shuffle?32:0)|(pSet.antiCheat?64:0)|(pSet.antiCopy?128:0)|(pSet.antiScreenshot?256:0)|((pSet.antiScreenshot&&pSet.antiScreenshotWatermark)?512:0)|((pSet.antiScreenshot&&pSet.antiScreenshotSpotlight)?2048:0);
      return {
        v:1,pk:activeProj.id,id:String(pSet.assignmentId||activeProj.id),n:activeProj.name||'Đề chưa đặt tên',
        c:String(pSet.classCode||''),tn:String(pSet.teacherDisplayName||''),
        d:Number(pSet.duration)||0,m:Number(pSet.maxScore)||10,r:pSet.answerReveal||'submit',
        fl:flS,rts:Number(pSet.retakeTargetScore)||8,pqt:hasPqS?pqS:null,afk:Number(pSet.afkWarnSeconds)||45,
        p:pSet.points||settings.points,tf:pSet.tfBreakdown||{1:0.1,2:0.25,3:0.5,4:1},
        tid:String(teacher?.teacherId||TEACHER_CODE),
        q:activeProj.questions.map(normalize).filter(valid),
        excelData:pickedExcel,
        savedAt:Date.now()
      };
    };
    ov.querySelector('#qcDriveSaveCurrentBtn')?.addEventListener('click',async()=>{
      flushEditorAutosave();await save();
      const activeProj=projects.find(p=>p.id===activeProjectId);
      if(!activeProj||!Array.isArray(activeProj.questions)||!activeProj.questions.length)return toast('Đề hiện tại chưa có câu hỏi nào để lưu.');
      const sBtn=ov.querySelector('#qcDriveSaveCurrentBtn');sBtn.disabled=true;sBtn.textContent='⏳ Đang lưu...';
      try{
        const pkg=await buildActiveDrivePkg(activeProj);
        await qcUploadExamToDrive(activeProj.id,pkg);
        close();toast('✅ Đã lưu bản đang làm lên Google Drive.');
      }catch(err){toast(err.message||'Lỗi lưu lên Google Drive.');sBtn.disabled=false;sBtn.textContent='⬆️ Lưu bản đang làm';}
    });
    ov.querySelector('#qcDriveSaveBackupBtn')?.addEventListener('click',async()=>{
      flushEditorAutosave();await save();
      const activeProj=projects.find(p=>p.id===activeProjectId);
      if(!activeProj||!Array.isArray(activeProj.questions)||!activeProj.questions.length)return toast('Đề hiện tại chưa có câu hỏi nào để sao lưu.');
      const bBtn=ov.querySelector('#qcDriveSaveBackupBtn');bBtn.disabled=true;bBtn.textContent='⏳ Đang sao lưu...';
      try{
        const pkg=await buildActiveDrivePkg(activeProj);
        await qcSaveBackupToDrive(activeProj.id,pkg);
        close();toast('🛡️ Đã tạo bản sao lưu độc lập trên Google Drive.');
      }catch(err){toast(err.message||'Lỗi lưu bản Backup.');bBtn.disabled=false;bBtn.textContent='🛡️ Lưu bản Backup';}
    });
    ov.querySelector('#qcDriveToggleLinkBtn')?.addEventListener('click',async()=>{
      if(qcGetDriveState().linked){
        if(!await confirm('Ngắt kết nối Google Drive? Các đề tạo Link/QR sau này sẽ lưu tạm trên Supabase.'))return;
        localStorage.removeItem(QC_GDRIVE_KEY);qcDriveToken='';qcDriveTokenExp=0;
        close();toast('Đã ngắt kết nối Google Drive.');return;
      }
      const dBtn=ov.querySelector('#qcDriveToggleLinkBtn');dBtn.disabled=true;dBtn.textContent='⏳ Đang kết nối...';
      try{
        await qcEnsureDriveToken(true);
        close();toast('✅ Đã kết nối Google Drive! Đang tải danh sách đề...');
        document.getElementById('syncCloudProjectsBtn')?.click();
      }catch(err){toast(err.message||'Không kết nối được Google Drive.');dBtn.disabled=false;dBtn.textContent='Kết nối Google Drive';}
    });
    ov.querySelector('.modal-close').onclick=close;ov.querySelector('.modal-backdrop').onclick=close;ov.querySelector('#qcSyncCloseBtn').onclick=close;
    okBtn.onclick=async()=>{
      const picked=[...host.querySelectorAll('input[type="checkbox"][value]:checked')].map(b=>Number(b.value));if(!picked.length)return;
      okBtn.disabled=true;okBtn.textContent='⏳ Đang tải về...';
      try{
        let added=0,updated=0,first=null;
        picked.forEach(idx=>{
          const ex=cloudExams[idx];if(!ex)return;
          const exP=projects.find(p=>String(p.id)===ex.pk||String(p.settings?.assignmentId||'')===String(ex.id||''));
          const fl=Number(ex.fl),hasFl=Number.isFinite(fl)&&ex.fl!==undefined;
          const sSet={duration:Number(ex.d)||0,maxScore:Number(ex.m)||10,answerReveal:ex.r||'submit',allowRetake:hasFl?!!(fl&1):!!ex.rt,retakeTargetEnabled:hasFl?!!(fl&2):false,retakeTargetScore:Number(ex.rts)||8,perQuestionTimerEnabled:hasFl?!!(fl&4):false,perQuestionSeconds:ex.pqt||{multiple:0,truefalse:0,short:0,essay:0},trackQuestionSpeed:hasFl?!!(fl&8):false,afkWarnEnabled:hasFl?!!(fl&16):false,afkWarnSeconds:Number(ex.afk)||45,shuffle:hasFl?!!(fl&32):!!ex.sh,antiCheat:hasFl?!!(fl&64):!!ex.ac,antiCopy:hasFl?!!(fl&128):!!ex.cp,antiScreenshot:hasFl?!!(fl&256):!!ex.ss,antiScreenshotWatermark:hasFl?!!(fl&512):false,antiScreenshotSpotlight:hasFl?!!(fl&2048):false,classCode:ex.c||'',teacherDisplayName:ex.tn||'',points:ex.p||settings.points,tfBreakdown:ex.tf||{1:0.1,2:0.25,3:0.5,4:1},assignmentId:ex.id||'',assignmentOwnerId:String(teacher.teacherId),projectKey:ex.pk};
          if(ex.excelData&&ex.excelData.rosters){try{const tid=String(teacher.teacherId||'default');const cur=qcGetLinkedExcelData();localStorage.setItem('qc-teacher-class-rosters-v1:'+tid,JSON.stringify({...ex.excelData.rosters,...cur.rosters}));localStorage.setItem('qc-teacher-student-extras-v1:'+tid,JSON.stringify({data:{...ex.excelData.extras,...cur.extras}}));}catch(e){}}
          if(exP){exP.name=ex.n||exP.name;exP.meta={...(exP.meta||{}),title:ex.n||exP.name};exP.questions=ex.q;exP.excelData=ex.excelData||exP.excelData;exP.settings={...(exP.settings||{}),...sSet};if(!first)first=exP;updated++;}
          else{const cr={id:ex.pk,name:ex.n||'Đề đồng bộ',meta:{title:ex.n||'Đề đồng bộ',description:''},questions:ex.q,excelData:ex.excelData||null,settings:sSet};projects.push(cr);if(!first)first=cr;added++;}
        });
        if(first){hydrateProject(first);renderProjects();applyMeta();renderBank();resetForm();}
        await save();close();toast('📥 Đã tải về '+added+' đề mới và cập nhật '+updated+' đề trên máy!');
      }catch(err){toast(err.message||'Lỗi khi tải đề.');okBtn.disabled=false;updateCount();}
    };
  };

  document.getElementById('syncCloudProjectsBtn')?.addEventListener('click',async()=>{
    const teacher=currentTeacherSession();
    if(!teacher)return toast('Hãy đăng nhập tài khoản giáo viên trước để đồng bộ đám mây.');
    flushEditorAutosave();await save();
    const btn=document.getElementById('syncCloudProjectsBtn'),orig=btn.textContent;
    btn.disabled=true;btn.textContent='⏳ Đang kiểm tra đám mây...';
    let cloudExams=[];
    try{
      const sb2=window.__QC_SB2||{};
      const res=await fetch(sb2.url+'/rest/v1/rpc/qc_list_teacher_stored_exams',{
        method:'POST',
        headers:{'apikey':sb2.key,'Authorization':'Bearer '+sb2.key,'Content-Type':'application/json'},
        body:JSON.stringify({p_teacher_id:String(teacher.teacherId)})
      });
      if(!res.ok)throw new Error('Không kết nối được kho đám mây ('+res.status+').');
      const data=await res.json(),rows=Array.isArray(data?.items)?data.items:[],seenCloud=new Set();
      rows.forEach(r=>{
        const p=r.payload;if(!p||p.gd)return;
        const list=(p.multi&&Array.isArray(p.exams))?p.exams:(Array.isArray(p.q)?[p]:[]);
        list.forEach(sub=>{
          const qList=(sub.q||[]).map(normalize).filter(valid);if(!qList.length)return;
          const pKey=String(sub.pk||sub.id||'cloud-'+r.short_id);if(seenCloud.has(pKey))return;
          seenCloud.add(pKey);cloudExams.push({...sub,q:qList,pk:pKey,short_id:r.short_id});
        });
      });
      if(qcGetDriveState().linked){
        btn.textContent='⏳ Đang quét Google Drive...';
        try{
          const gdList=await qcFetchExamsFromDrive(true);
          gdList.forEach(sub=>{
            if(seenCloud.has(sub.pk))return;
            seenCloud.add(sub.pk);cloudExams.push(sub);
          });
        }catch(gdErr){toast('Lưu ý Google Drive: '+(gdErr.message||'chưa đọc được thư mục Drive.'));}
      }
    }catch(err){btn.disabled=false;btn.textContent=orig;return toast(err.message||'Lỗi kết nối kho đám mây.');}
    btn.disabled=false;btn.textContent=orig;
    window.__qcOpenCloudSyncModal(teacher,cloudExams);
  });
  if(el.publishExamLinkBtn)el.publishExamLinkBtn.addEventListener('click',()=>saveExportSettings('online'));
  if(el.examLockModeInput)el.examLockModeInput.addEventListener('change',syncLockScheduleUI);
  if(el.updateExamAccessBtn)el.updateExamAccessBtn.addEventListener('click',updateExamAccessOnly);
  const customBgInput=document.getElementById('customThemeBgInput');
  el.themeSelect.addEventListener('change',()=>{
    if(el.themeSelect.value==='custom'){
      if(customBgInput){customBgInput.value='';customBgInput.click();}
      return;
    }
    applyTheme(el.themeSelect.value);savePrefs();
  });
  const vidMuteBtn=document.getElementById('qcVideoMuteBtn');
  const vidVolPop=document.getElementById('qcVideoVolPop');
  const vidVolSlider=document.getElementById('qcVideoVolSlider');
  const vidVolLabel=document.getElementById('qcVideoVolLabel');
  if(vidMuteBtn){
    let clickTimer=0;
    vidMuteBtn.addEventListener('click',()=>{
      clearTimeout(clickTimer);
      clickTimer=setTimeout(()=>{
        if(vidVolPop)vidVolPop.hidden=!vidVolPop.hidden;
      },220);
    });
    vidMuteBtn.addEventListener('dblclick',()=>{
      clearTimeout(clickTimer);
      const vid=document.getElementById('qcCustomBgVideo');
      if(!vid)return;
      vid.muted=!vid.muted;
      if(!vid.muted){if(vid.volume===0)vid.volume=0.8;vid.play().catch(()=>{});}
      vidMuteBtn.textContent=vid.muted?'🔇':'🔊';
      vidMuteBtn.classList.toggle('is-muted',vid.muted);
      if(vidVolSlider)vidVolSlider.value=vid.muted?'0':String(Math.round(vid.volume*100));
      if(vidVolLabel)vidVolLabel.textContent=(vid.muted?0:Math.round(vid.volume*100))+'%';
    });
  }
  vidVolSlider?.addEventListener('input',()=>{
    const vid=document.getElementById('qcCustomBgVideo');
    const pct=Math.max(0,Math.min(100,Number(vidVolSlider.value)||0));
    if(vidVolLabel)vidVolLabel.textContent=pct+'%';
    if(!vid)return;
    vid.volume=pct/100;
    vid.muted=pct===0;
    if(!vid.muted)vid.play().catch(()=>{});
    if(vidMuteBtn){vidMuteBtn.textContent=vid.muted?'🔇':'🔊';vidMuteBtn.classList.toggle('is-muted',vid.muted);}
  });
  document.addEventListener('click',e=>{
    if(vidVolPop&&!vidVolPop.hidden&&!e.target.closest('#qcVideoAudioDock'))vidVolPop.hidden=true;
  });
  const topbarEl=document.querySelector('.topbar');
  const topbarCollapseBtn=document.getElementById('qcTopbarCollapseBtn');
  if(topbarEl&&topbarCollapseBtn){
    const syncTopbarToggleText=()=>{
      const isHidden=topbarEl.classList.contains('is-nav-hidden');
      topbarCollapseBtn.textContent=t(isHidden?'header.showNav':'header.hideNav');
      topbarCollapseBtn.title=t('header.toggleNavTitle');
      topbarCollapseBtn.setAttribute('aria-expanded',String(!isHidden));
    };
    window.__qcSyncTopbarToggleText=syncTopbarToggleText;
    const savedCollapsed=localStorage.getItem('qc-topbar-nav-hidden')==='1';
    if(savedCollapsed)topbarEl.classList.add('is-nav-hidden','is-tools-gone','is-project-wide');
    syncTopbarToggleText();
    let topbarStepTimer=0,topbarStepTimer2=0;
    topbarCollapseBtn.addEventListener('click',()=>{
      clearTimeout(topbarStepTimer);clearTimeout(topbarStepTimer2);
      const isLow=(document.body.dataset.graphics||'high')==='low';
      const willHide=!topbarEl.classList.contains('is-nav-hidden');
      try{localStorage.setItem('qc-topbar-nav-hidden',willHide?'1':'0');}catch(e){}
      if(isLow){
        topbarEl.classList.remove('is-tools-fading');
        topbarEl.classList.toggle('is-nav-hidden',willHide);
        topbarEl.classList.toggle('is-tools-gone',willHide);
        topbarEl.classList.toggle('is-project-wide',willHide);
        syncTopbarToggleText();
        return;
      }
      if(willHide){
        // Bước 1: Ẩn thanh trên & mờ dần 4 nút phụ
        topbarEl.classList.add('is-nav-hidden','is-tools-fading');
        syncTopbarToggleText();
        topbarStepTimer=setTimeout(()=>{
          // Bước 2: Thu gọn 4 nút & từ từ giãn dài ô đề
          topbarEl.classList.add('is-tools-gone','is-project-wide');
          topbarEl.classList.remove('is-tools-fading');
        },320);
      }else{
        // Bước 1: Hiện thanh trên & từ từ thu ngắn ô đề lại trong 0.6s trước
        topbarEl.classList.remove('is-nav-hidden','is-project-wide');
        syncTopbarToggleText();
        topbarStepTimer=setTimeout(()=>{
          // Bước 2: Ô đề thu ngắn xong -> mở rộng dần 4 nút phụ và hiện rõ lên êm ái
          topbarEl.classList.remove('is-tools-gone','is-tools-fading');
        },580);
      }
    });
  }
  const skyClockBtn=document.getElementById('qcSkyClockPill');
  if(skyClockBtn){
    let speechCycle=0,speechHideTimer=0,speechLockedUntil=0;
    const spEl=document.getElementById('qcClockSpeech');
    const showSpeech=(forceText=false)=>{
      qcClockHovered=true;
      if(forceText||Date.now()>=speechLockedUntil){
        const lines=buildClockSpeechLines(new Date());
        if(spEl)spEl.textContent=lines[qcClockSpeechIdx%lines.length];
      }
      if(spEl)spEl.classList.add('is-visible');
    };
    skyClockBtn.addEventListener('click',openTeacherBreakSetupModal);
    skyClockBtn.addEventListener('mouseenter',()=>{
      clearTimeout(speechHideTimer);
      showSpeech(!spEl?.textContent);
      clearInterval(speechCycle);
      speechCycle=setInterval(()=>{
        if(Date.now()>=speechLockedUntil){
          qcClockSpeechIdx++;
          showSpeech(true);
        }
      },3800);
    });
    skyClockBtn.addEventListener('mouseleave',()=>{
      qcClockHovered=false;
      clearInterval(speechCycle);
      // Khi đang hover vẫn giữ nguyên thoại; thoát hover mới bắt đầu đếm 1 giây rồi tắt
      speechLockedUntil=Date.now()+1000;
      clearTimeout(speechHideTimer);
      speechHideTimer=setTimeout(()=>{
        if(!qcClockHovered&&spEl)spEl.classList.remove('is-visible');
        setTimeout(()=>{
          if(!qcClockHovered)qcClockSpeechIdx++;
        },350);
      },1000);
    });
  }
  customBgInput?.addEventListener('change',async()=>{
    const file=customBgInput.files?.[0];
    if(!file){if(el.themeSelect)el.themeSelect.value=document.body.dataset.theme||'dark';return;}
    if(file.type.startsWith('video/')&&file.size>25*1024*1024){
      if(el.themeSelect)el.themeSelect.value=document.body.dataset.theme||'dark';
      return toast('Video nền tối đa 25 MB để tránh đầy bộ nhớ trình duyệt.');
    }
    try{
      const dataUrl=await fileData(file);
      qcCustomThemeBg=dataUrl;
      try{localStorage.setItem(QC_CUSTOM_BG_KEY,dataUrl);}catch(e){}
      await store.setItem(QC_CUSTOM_BG_KEY,dataUrl);
      applyTheme('custom');
      await savePrefs();
      toast(file.type.startsWith('video/')?'Đã áp dụng video nền tùy chỉnh (lặp lại, tắt tiếng)!':'Đã áp dụng ảnh nền tùy chỉnh!');
    }catch(err){
      if(el.themeSelect)el.themeSelect.value=document.body.dataset.theme||'dark';
      toast('Không đọc được tệp nền này.');
    }
  });
  el.settingsSoundBtn.addEventListener('click',async()=>{soundOn=!soundOn;soundLabel();await savePrefs();});
  el.showExplanationsToggle.addEventListener('change',()=>{if(!el.showExplanationsToggle.checked)toast(t('quiz.explanationHidden'));});
  el.authBtn.addEventListener('click',async()=>{const raw=await store.getItem(SKEY).catch(()=>null);
    if(raw&&window.quizCraftSession)openAccountSettingsModal();else{pendingExportAfterAuth=false;el.authForm.reset();authModeSet('login');el.authModal.hidden=false;el.closeAuthBtn.hidden=false;el.authEmail.focus();}});
  el.closeAuthBtn.addEventListener('click',closeAuthModal);
  el.authModal.addEventListener('click',e=>{if(e.target.dataset.closeAuth!==undefined)closeAuthModal();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!el.authModal.hidden)closeAuthModal();});
  el.authSwitch.addEventListener('click',()=>authModeSet(authMode==='register'?'login':'register'));
  el.sendOtpBtn.addEventListener('click',sendAuthOtp);
  if(el.forgotPasswordBtn)el.forgotPasswordBtn.addEventListener('click',()=>authModeSet('forgot'));
  el.authEmail.addEventListener('input',()=>{try{localStorage.setItem(AUTH_EMAIL_KEY,el.authEmail.value.trim().toLowerCase());}catch(e){}});
  el.authForm.addEventListener('submit',authSubmit);
  [el.quizTitle,el.quizDescription].forEach(node=>node.addEventListener('blur',async()=>{
    const key=node.dataset.editable;meta[key]=node.textContent.trim()||meta[key];node.textContent=meta[key];
    if(key==='title')projectName=meta.title;
    await savePrefs();await save();if(key==='title')renderProjects();toast(t('hero.saved'));
  }));
  function resolveEditorImageTarget(node){
    if(!node||!node.closest)return null;
    const jsonZone=node.closest('#autoJsonPanel,.json-file-label,#jsonImportText');
    if(jsonZone)return el.autoJsonPanel||jsonZone;
    const expEditor=node.closest('.explanation-editor');if(expEditor)return expEditor;
    const tfRow=node.closest('.tf-row');if(tfRow)return tfRow;
    const optionRow=node.closest('.option-row');if(optionRow)return optionRow;
    if(node.closest('#manualQuestionEditor,#questionForm,.editor-panel'))return el.questionText;
    return null;
  }
  async function handleDroppedJsonFile(file){
    if(!file)return;
    if(file.size>150*1024*1024)return toast('Tệp JSON quá lớn (giới hạn 150 MB).');
    if(el.autoJsonPanel&&el.autoJsonPanel.hidden)setCreationMode('auto');
    el.jsonImportStatus.hidden=false;el.jsonImportStatus.classList.remove('error');
    el.jsonImportStatus.innerHTML='<span class="qc-loading-status"><span class="qc-spinner" aria-hidden="true"></span><span>Đang đọc và phân tích tệp JSON vừa thả...</span></span>';
    await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,20)));
    try{
      el.jsonImportText.value=await file.text();
      parseJsonImport();
      toast('📄 Đã nạp tệp JSON: '+file.name);
    }catch(err){
      toast('Không đọc được tệp JSON này.');
    }
  }
  async function attachEditorFiles(files,target){
    const expEditor=target?.closest?.('.explanation-editor');
    if(expEditor){
      const imageFiles=Array.from(files||[]).filter(f=>mediaType(f)==='image');if(!imageFiles.length)return;
      const items=readMediaList(el.explanationMediaFiles);let added=0;
      for(const file of imageFiles){try{items.push({type:'image',url:await fileData(file)});added++;}catch(error){toast(t('media.fileFailed'));}}
      if(added){writeMediaList(el.explanationMediaFiles,items);renderExplanationMediaPreview();scheduleDraftSave();toast('Đã dán '+added+' ảnh vào phần giải thích.');}
      return;
    }
    const tfRow=target?.closest?.('.tf-row');
    if(tfRow){
      const imageFiles=Array.from(files||[]).filter(f=>mediaType(f)==='image');if(!imageFiles.length)return;
      const input=tfRow.querySelector('.tf-st-media');if(!input)return;
      const items=readMediaList(input);let added=0;
      for(const file of imageFiles){try{items.push({type:'image',url:await fileData(file)});added++;}catch(error){toast(t('media.fileFailed'));}}
      if(added){if(typeof input._updateMedia==='function')input._updateMedia(items);else{writeMediaList(input,items);scheduleDraftSave();}toast('Đã dán '+added+' ảnh vào phát biểu '+(tfRow.querySelector('.option-letter')?.textContent||'')+'.');}
      return;
    }
    const row=target?.closest?.('.option-row');
    if(row){
      const imageFiles=Array.from(files||[]).filter(f=>mediaType(f)==='image');if(!imageFiles.length)return;
      try{
        const file=imageFiles[0],url=await fileData(file);
        const input=row.querySelector('.option-media-file'),img=row.querySelector('.option-upload-preview'),remove=row.querySelector('.remove-image');
        if(!input||!img)return;
        input.value='';
        input.dataset.mediaUrl=url;
        img.src=url;
        img.hidden=false;
        img.style.display='block';
        if(remove){remove.hidden=false;remove.style.display='inline-grid';}
        syncCorrect();
        scheduleDraftSave();
        toast('Đã thêm ảnh vào đáp án '+(row.querySelector('.option-letter')?.textContent||'')+'.');
      }catch(error){toast(t('media.fileFailed'));}
      return;
    }
    const list=questionMediaList();let added=0;
    for(const file of Array.from(files||[])){
      const type=mediaType(file);if(type==='none')continue;
      try{list.push({type,url:await fileData(file)});added++;}catch(error){toast(t('media.fileFailed'));}
    }
    if(!added)return;
    writeMediaList(el.questionMediaFile,list);el.questionMediaFile.dataset.mediaUrl=list[0]?.url||'';
    preview(el.questionMediaPreview,list[0]?.type==='image'?list[0]?.url||'':'',el.clearQuestionMediaBtn);
    renderQuestionMediaPreview();scheduleDraftSave();toast('Đã thêm '+added+' tệp vào câu hỏi.');
  }
  document.addEventListener('paste',async e=>{
    if(!el.editorView||el.editorView.hidden)return;
    const clipboard=e.clipboardData;if(!clipboard)return;
    const target=resolveEditorImageTarget(e.target)||resolveEditorImageTarget(document.activeElement);if(!target)return;
    const files=[];
    const addFile=file=>{if(file&&mediaType(file)!=='none')files.push(file);};
    for(const item of Array.from(clipboard.items||[])){
      if(item.kind==='file'||/^(image|video|audio)\//i.test(item.type||'')){
        try{addFile(item.getAsFile?.());}catch(error){}
      }
    }
    // Một số trình duyệt chỉ đưa tệp vào clipboard.files thay vì clipboard.items.
    if(!files.length)for(const file of Array.from(clipboard.files||[]))addFile(file);
    if(!files.length)return;
    e.preventDefault();await attachEditorFiles(files,target);
  },true);
  let activeDragTarget=null;
  const ensureGlobalDropOverlay=()=>{
    let ov=document.getElementById('qcGlobalFileDropOverlay');
    if(!ov){
      ov=document.createElement('div');
      ov.id='qcGlobalFileDropOverlay';
      ov.style.cssText='position:fixed;inset:0;z-index:350000;display:none;place-items:center;background:rgba(7,12,24,.78);backdrop-filter:blur(8px);pointer-events:none';
      ov.innerHTML='<div style="width:min(86vw,420px);padding:44px 32px;border-radius:28px;border:1.5px solid rgba(56,189,248,.6);background:linear-gradient(160deg,rgba(14,116,144,.28),rgba(9,14,28,.94));text-align:center;box-shadow:0 32px 90px rgba(0,0,0,.65)"><div style="width:68px;height:68px;margin:0 auto 18px;border-radius:20px;display:grid;place-items:center;background:rgba(56,189,248,.18);border:1px solid rgba(56,189,248,.45);color:#38bdf8"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg></div><h2 style="margin:0;font:800 20px \'Be Vietnam Pro\',sans-serif;color:#f8fafc">Thả tệp đề thi của bạn vào đây</h2></div>';
      document.body.append(ov);
    }
    return ov;
  };
  const setGlobalDropOverlay=(show)=>{
    const ov=ensureGlobalDropOverlay();
    ov.style.display=show?'grid':'none';
  };
  const clearAllDragHighlights=()=>{
    document.querySelectorAll('.is-dragging').forEach(n=>n.classList.remove('is-dragging'));
    activeDragTarget=null;
    setGlobalDropOverlay(false);
  };
  document.addEventListener('dragover',e=>{
    const hasFiles=Array.from(e.dataTransfer?.types||[]).includes('Files');
    if(!hasFiles)return;
    e.preventDefault();
    e.dataTransfer.dropEffect='copy';
    const target=resolveEditorImageTarget(e.target);
    if(target){
      setGlobalDropOverlay(false);
      if(activeDragTarget&&activeDragTarget!==target)activeDragTarget.classList.remove('is-dragging');
      activeDragTarget=target;
      target.classList.add('is-dragging');
    }else{
      if(activeDragTarget){activeDragTarget.classList.remove('is-dragging');activeDragTarget=null;}
      setGlobalDropOverlay(true);
    }
  });
  document.addEventListener('dragleave',e=>{
    if(!e.relatedTarget||!document.contains(e.relatedTarget))clearAllDragHighlights();
  });
  document.addEventListener('dragend',clearAllDragHighlights);
  document.addEventListener('drop',async e=>{
    const allFiles=Array.from(e.dataTransfer?.files||[]);
    if(!allFiles.length)return;
    e.preventDefault();
    const supportedFile=/\.(json|pdf|docx)$/i;
    const unsupportedFiles=allFiles.filter(file=>!supportedFile.test(file.name));
    if(unsupportedFiles.length){
      clearAllDragHighlights();
      const names=unsupportedFiles.slice(0,3).map(file=>file.name).join(', ');
      const message='Không hỗ trợ tệp này. Chỉ nhận JSON, PDF hoặc Word (.docx).'+(names?' Tệp không hợp lệ: '+names:'');
      if(typeof toast==='function')toast(message,'warn');else window.alert(message);
      return;
    }
    const target=resolveEditorImageTarget(e.target)||activeDragTarget;
    clearAllDragHighlights();

    const jsonFile=allFiles.find(f=>/\.json$/i.test(f.name)||f.type==='application/json');
    if(jsonFile){
      const editorTab=document.querySelector('.tab[data-view="editor"]');
      if(editorTab&&!editorTab.classList.contains('is-active'))editorTab.click();
      handleDroppedJsonFile(jsonFile);
      return;
    }

    const examDocFile=allFiles.find(f=>/\.(pdf|docx|txt)$/i.test(f.name)||f.type==='application/pdf');
    if(examDocFile){
      const editorTab=document.querySelector('.tab[data-view="editor"]');
      if(editorTab&&!editorTab.classList.contains('is-active'))editorTab.click();
      setCreationMode('auto');
      await new Promise(r=>setTimeout(r,80));
      document.getElementById('qcOfflineTabBtn')?.click();
      await new Promise(r=>setTimeout(r,40));
      const dt=new DataTransfer();
      dt.items.add(examDocFile);
      const offInput=document.getElementById('qcOfflineFileInput');
      if(offInput){
        offInput.files=dt.files;
        offInput.dispatchEvent(new Event('change',{bubbles:true}));
      }
      return;
    }

    const mediaFiles=allFiles.filter(f=>mediaType(f)!=='none');
    if(target&&mediaFiles.length){
      attachEditorFiles(mediaFiles,target);
    }
  });

  // Public community sharing is implemented in qc-public-share-service.js.
  // This event module keeps only Drive connection and private draft/backup helpers.

}
