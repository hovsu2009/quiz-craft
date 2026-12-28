
(function() {
  const LANG_LIST_KEY = 'qc-i18n-list-v1';
  const CURR_LANG_KEY = 'qc-i18n-current-v1';
  let activeLangCode = 'vi_VN';
  try { activeLangCode = localStorage.getItem(CURR_LANG_KEY) || 'vi_VN'; } catch (e) {}
  let activeDict = {};

  const originalT = window.t;
  window.t = function(key, values = {}) {
    if (activeDict && Object.prototype.hasOwnProperty.call(activeDict, key)) {
      return String(activeDict[key]).replace(/\{(\w+)\}/g, (_, n) => values[n] ?? '');
    }
    return typeof originalT === 'function' ? originalT(key, values) : key;
  };

  function parseDotLang(rawText) {
    const map = {};
    String(rawText || '').split(/\r?\n/).forEach(line => {
      const clean = line.trim();
      if (!clean || clean.startsWith('#') || clean.startsWith('//')) return;
      const eq = clean.indexOf('=');
      if (eq > 0) {
        const k = clean.slice(0, eq).trim();
        const v = clean.slice(eq + 1).trim();
        if (k) map[k] = v;
      }
    });
    return map;
  }

  function applyI18nToDom() {
    document.documentElement.lang = activeLangCode.split('_')[0] || 'vi';
    const setText = (sel, key) => {
      const node = document.querySelector(sel);
      if (node && activeDict[key]) node.textContent = activeDict[key];
    };
    const setAttr = (sel, attr, key) => {
      const node = document.querySelector(sel);
      if (node && activeDict[key]) node.setAttribute(attr, activeDict[key]);
    };

    const navLinks = document.querySelectorAll('#siteNav .site-nav-link');
    ['nav.home', 'nav.terms', 'nav.guide', 'nav.about', 'nav.support'].forEach((k, i) => {
      if (navLinks[i] && activeDict[k]) navLinks[i].textContent = activeDict[k];
    });
    setText('.brand small', 'brand.tagline');
    setText('#saveStatus', 'status.saved');
    setText('#installAppBtn', 'actions.installApp');
    setText('#deleteProjectBtn', 'actions.deleteProject');
    setText('#newProjectBtn', 'actions.newProject');
    setText('#exportBtn', 'actions.export');
    if (!window.quizCraftSession) setText('#authBtn', 'auth.loginButton');
    const graphicsKeys = { ultra: 'graphics.ultra', high: 'graphics.high', medium: 'graphics.medium', low: 'graphics.low' };
    document.querySelectorAll('#graphicsSelect option, #graphicsSelectMobile option').forEach(opt => {
      const key = graphicsKeys[opt.value];
      if (key && activeDict[key]) opt.textContent = activeDict[key];
    });
    setAttr('#graphicsSelect', 'title', 'graphics.title');
    setAttr('#graphicsSelectMobile', 'title', 'graphics.title');
    setAttr('#qcPianoPlayBtn', 'title', 'music.btnTitle');
    setText('.toolbar-mobile-bar span', 'header.mobileToolbarLabel');
    const tb = document.getElementById('workspaceToolbar');
    if (tb) setText('#toolbarMobileToggle', tb.classList.contains('is-collapsed') ? 'header.mobileToolbarShow' : 'header.mobileToolbarHide');
    if (typeof window.__qcSyncTopbarToggleText === 'function') window.__qcSyncTopbarToggleText();
    if (typeof window.__qcRenderMusicPopover === 'function') window.__qcRenderMusicPopover();

    setText('.eyebrow', 'hero.eyebrow');
    setText('.stat-card small', 'stats.questions');
    setText('.tab[data-view="editor"]', 'tabs.editor');
    setText('.tab[data-view="quiz"]', 'tabs.quiz');
    setText('#manualModeBtn', 'editor.manualMode');
    setText('#autoModeBtn', 'editor.autoMode');
    setAttr('#questionText', 'placeholder', 'form.questionPlaceholder');
    setText('#cancelEditBtn', 'actions.cancel');
    setText('#questionForm button[type="submit"]', 'actions.saveQuestion');
    setText('.bank-heading-main h2', 'bank.title');
    setText('#emptyBank h3', 'bank.emptyTitle');
    setText('#emptyBank p', 'bank.emptyCopy');
    setText('#startQuizBtnEmpty', 'actions.start');
    setText('#formTitle', editingId ? 'editor.editTitle' : 'editor.title');
    setText('#questionAnalyticsPanel .panel-heading h2', 'analytics.title');
    setText('#quizEmpty h3', 'bank.emptyTitle');
    setText('#quizEmpty p', 'bank.emptyCopy');
    setText('#goEditorBtn', 'editor.title');
    setText('#retryBtn', 'actions.retry');
    setText('#essayReview h3', 'result.essayTitle');
    setText('#essayReview > p', 'result.essayCopy');

    const qTypeOpts = document.querySelectorAll('#questionType option');
    ['form.typeMultiple', 'form.typeTrueFalse', 'form.typeShort', 'form.typeEssay'].forEach((k, i) => {
      if (qTypeOpts[i] && activeDict[k]) qTypeOpts[i].textContent = activeDict[k];
    });
    const qLevelOpts = document.querySelectorAll('#questionLevel option');
    if (qLevelOpts[0] && activeDict['form.levelNone']) qLevelOpts[0].textContent = activeDict['form.levelNone'];
    if (qLevelOpts[1] && activeDict['levels.nb']) qLevelOpts[1].textContent = activeDict['levels.nb'];
    if (qLevelOpts[2] && activeDict['levels.th']) qLevelOpts[2].textContent = activeDict['levels.th'];
    if (qLevelOpts[3] && activeDict['levels.vd']) qLevelOpts[3].textContent = activeDict['levels.vd'];
    if (qLevelOpts[4] && activeDict['form.levelCustom']) qLevelOpts[4].textContent = activeDict['form.levelCustom'];

    // 1. Dịch ô chọn Giao diện (#themeSelect)
    const themeOptgroups = document.querySelectorAll('#themeSelect optgroup');
    if (themeOptgroups[0] && activeDict['themes.lightGroup']) themeOptgroups[0].label = activeDict['themes.lightGroup'];
    if (themeOptgroups[1] && activeDict['themes.darkGroup']) themeOptgroups[1].label = activeDict['themes.darkGroup'];
    document.querySelectorAll('#themeSelect option').forEach(opt => {
      const tName = activeDict['themes.' + opt.value];
      if (tName && activeDict['themes.prefix']) opt.textContent = activeDict['themes.prefix'].replace('{name}', tName);
    });

    // 2. Dịch toàn bộ nhãn & placeholder trong trình soạn thảo câu hỏi
    const setLabelKeepInput = (sel, key) => {
      const lbl = document.querySelector(sel);
      if (!lbl || !activeDict[key]) return;
      const inp = lbl.querySelector('input');
      lbl.textContent = activeDict[key] + ' ';
      if (inp) lbl.append(inp);
    };
    const setLabelKeepSelect = (sel, key) => {
      const lbl = document.querySelector(sel);
      if (!lbl || !activeDict[key]) return;
      const s = lbl.querySelector('select');
      lbl.textContent = activeDict[key] + ' ';
      if (s) lbl.append(s);
    };
    const qLblDiv = document.querySelector('label[for="questionText"] > div:last-child');
if (qLblDiv && activeDict['form.questionLabel']) qLblDiv.textContent = activeDict['form.questionLabel'];
    setLabelKeepInput('.question-media-dropzone', 'form.mediaLabel');
    setText('.paste-help', 'form.pasteHelp');
    setText('label[for="questionType"]', 'form.typeLabel');
    setText('label[for="questionLevel"]', 'form.levelLabel');
    setAttr('#questionLevelCustom', 'placeholder', 'form.levelCustomPlaceholder');
    setText('#choiceEditor .options-heading span:first-child', 'form.optionsHeading');
    setText('#choiceEditor .options-heading span:last-child', 'form.optionsHint');
    setText('#tfEditor .options-heading span:first-child', 'form.tfHeading');
    setText('#tfEditor .options-heading span:last-child', 'form.tfHeadingHint');
    setText('#correctAnswerLabel', 'feedback.correctAnswer');
    setText('label[for="explanation"]', 'form.generalExplanationLabel');
    setAttr('#explanation', 'placeholder', 'form.generalExplanationPlaceholder');
    setLabelKeepInput('.explanation-editor .image-picker', 'form.explanationMediaLabel');
    setText('#prevQuestionBtn', 'actions.prevArrow');
    setText('#nextQuestionBtn', 'actions.nextArrow');

    // 3. Dịch bộ lọc ngân hàng câu hỏi & Video hướng dẫn
    setText('#quickAnswerBtn', 'bank.quickAnswer');
    const bankPanel = document.querySelector('.bank-panel');
    if (bankPanel) {
      setText('#bankCollapseBtn', bankPanel.classList.contains('is-collapsed') ? 'bank.expand' : 'bank.collapse');
    }
    setText('.bank-collapsed-video strong', 'bank.videoTitle');
    const grpOpts = document.querySelectorAll('#bankGroupMode option');
    ['bank.groupNone', 'bank.groupLevel', 'bank.groupType', 'bank.groupMedia', 'bank.groupNeedImage'].forEach((k, i) => {
      if (grpOpts[i] && activeDict[k]) grpOpts[i].textContent = activeDict[k];
    });
    const sortOpts = document.querySelectorAll('#bankSort option');
    ['bank.sortOriginal', 'bank.sortAZ', 'bank.sortLong', 'bank.sortShort', 'bank.sortImage'].forEach((k, i) => {
      if (sortOpts[i] && activeDict[k]) sortOpts[i].textContent = activeDict[k];
    });

    // 4. Dịch khung Nhập đề tự động (JSON)
    setText('.auto-json-intro strong', 'aiImport.title');
    setText('.auto-json-intro p', 'aiImport.desc');
    const aiLinks = document.querySelectorAll('.ai-link-row a');
    if (aiLinks[0] && activeDict['aiImport.openChatGPT']) aiLinks[0].textContent = activeDict['aiImport.openChatGPT'];
    if (aiLinks[1] && activeDict['aiImport.openGemini']) aiLinks[1].textContent = activeDict['aiImport.openGemini'];
    setText('.json-guide-heading strong', 'aiImport.videoHeading');
    setText('.json-guide-heading .type-pill', 'aiImport.videoBadge');
    setText('.json-prompt-heading strong', 'aiImport.promptHeading');
    setText('#copyJsonPromptBtn', 'aiImport.copyBtn');
    setText('.json-prompt-copy-hint', 'aiImport.promptHint');
    setText('label[for="jsonImportText"]', 'aiImport.pasteLabel');
    setAttr('#jsonImportText', 'placeholder', 'aiImport.pastePlaceholder');
    setLabelKeepInput('.json-file-label', 'aiImport.fileLabel');
    setText('label[for="jsonImportMode"]', 'aiImport.modeLabel');
    const jModes = document.querySelectorAll('#jsonImportMode option');
    if (jModes[0] && activeDict['aiImport.modeAppend']) jModes[0].textContent = activeDict['aiImport.modeAppend'];
    if (jModes[1] && activeDict['aiImport.modeReplace']) jModes[1].textContent = activeDict['aiImport.modeReplace'];
    setText('#previewJsonBtn', 'aiImport.previewBtn');
    setText('#applyJsonImportBtn', 'aiImport.applyBtn');

    // 5. Dịch khung Thiết lập thống kê & Kết quả học sinh
    setText('.sheet-analytics-controls-panel .panel-heading h2', 'statsPanel.title');
    const statsHelps = document.querySelectorAll('.sheet-analytics-controls-panel > .field-help');
    if (statsHelps[0] && activeDict['statsPanel.desc']) statsHelps[0].textContent = activeDict['statsPanel.desc'];
    if (statsHelps[2] && activeDict['statsPanel.footerNote']) statsHelps[2].textContent = activeDict['statsPanel.footerNote'];
    setLabelKeepSelect('label[for="teacherExamClassFilter"]', 'statsPanel.filterClass');
    setLabelKeepSelect('label[for="teacherExamSort"]', 'statsPanel.sortExams');
    const sortExOpts = document.querySelectorAll('#teacherExamSort option');
    ['statsPanel.sortDate', 'statsPanel.sortClass', 'statsPanel.sortName'].forEach((k, i) => {
      if (sortExOpts[i] && activeDict[k]) sortExOpts[i].textContent = activeDict[k];
    });
    setText('#teacherExamMultiLabel', 'statsPanel.selectExams');
    setText('#teacherClassMultiLabel', 'statsPanel.selectClasses');
    setLabelKeepSelect('label[for="teacherCompareBy"]', 'statsPanel.compareBy');
    const cmpOpts = document.querySelectorAll('#teacherCompareBy option');
    if (cmpOpts[0] && activeDict['statsPanel.compareClass']) cmpOpts[0].textContent = activeDict['statsPanel.compareClass'];
    if (cmpOpts[1] && activeDict['statsPanel.compareExam']) cmpOpts[1].textContent = activeDict['statsPanel.compareExam'];
    setText('.sheet-config-grid .field-help', 'statsPanel.ownerNote');
    setLabelKeepSelect('label[for="teacherSortSelect"]', 'statsPanel.sortResults');
    const sortResOpts = document.querySelectorAll('#teacherSortSelect option');
    ['statsPanel.resLatest', 'statsPanel.resCount', 'statsPanel.resAvgHigh', 'statsPanel.resScoreHigh', 'statsPanel.resScoreLow'].forEach((k, i) => {
      if (sortResOpts[i] && activeDict[k]) sortResOpts[i].textContent = activeDict[k];
    });
    setLabelKeepSelect('label[for="teacherChartSelect"]', 'statsPanel.chartType');
    const chartOpts = document.querySelectorAll('#teacherChartSelect option');
    ['statsPanel.chartBar', 'statsPanel.chartLine', 'statsPanel.chartPie', 'statsPanel.chartTable', 'statsPanel.chartRanking'].forEach((k, i) => {
      if (chartOpts[i] && activeDict[k]) chartOpts[i].textContent = activeDict[k];
    });
    setText('#loadExamStatsBtn', 'statsPanel.loadBtn');
    setText('.sheet-results-heading h2', 'statsPanel.resultsTitle');
    setText('#teacherExamBreakdownWrap h3', 'statsPanel.breakdownTitle');
    setText('#analyticsEmpty', 'analytics.empty');

    // Các thẻ thống kê & tiêu đề bảng kết quả
    const statSpans = document.querySelectorAll('#classStatsSummary .sheet-stat span');
    ['statsPanel.avgTen', 'statsPanel.attemptsCount', 'statsPanel.bandWeak', 'statsPanel.bandAvg', 'statsPanel.bandGood', 'statsPanel.bandVeryGood', 'statsPanel.bandExcellent'].forEach((k, i) => {
      if (statSpans[i] && activeDict[k]) statSpans[i].textContent = activeDict[k];
    });
    const bdThs = document.querySelectorAll('#teacherExamBreakdownWrap th');
    ['statsPanel.colProject', 'statsPanel.colStudents', 'statsPanel.colAvg', 'statsPanel.colMax', 'statsPanel.colMin'].forEach((k, i) => {
      if (bdThs[i] && activeDict[k]) bdThs[i].textContent = activeDict[k];
    });
    const resThs = document.querySelectorAll('#classResultsWrap th');
    ['statsPanel.colStudent', 'statsPanel.colClass', 'statsPanel.colExam', 'statsPanel.colLastScore', 'statsPanel.colAvgScore', 'statsPanel.colAttempts', 'statsPanel.colDuration', 'statsPanel.colDate'].forEach((k, i) => {
      if (resThs[i] && activeDict[k]) resThs[i].textContent = activeDict[k];
    });

    // 6. Chân trang (Footer)
    setText('.main-content + footer', 'footer.tip');
    setText('.qc-footer-brand span', 'footer.tagline');
    const fCopy = document.querySelector('.qc-footer small');
    if (fCopy && activeDict['footer.copyright']) fCopy.innerHTML = activeDict['footer.copyright'];
    const fLinks = document.querySelectorAll('.qc-footer nav a');
    ['nav.home', 'footer.terms', 'footer.guide', 'nav.about', 'footer.support'].forEach((k, i) => {
      if (fLinks[i] && activeDict[k]) fLinks[i].textContent = activeDict[k];
    });

    // 7. Hộp thoại Xuất bài tập (#exportModal)
    setText('#exportModal h2', 'exportModal.title');
    setText('#exportModal .auth-intro', 'exportModal.intro');
    setText('label[for="exportTitleInput"]', 'exportModal.examTitle');
    setText('label[for="teacherDisplayNameInput"]', 'exportModal.teacherName');
    setAttr('#teacherDisplayNameInput', 'placeholder', 'exportModal.teacherNamePlaceholder');
    setText('label[for="exportClassInput"]', 'exportModal.className');
    setAttr('#exportClassInput', 'placeholder', 'exportModal.classPlaceholder');
    setText('label[for="examPasswordInput"]', 'exportModal.passwordLabel');
    setAttr('#examPasswordInput', 'placeholder', 'exportModal.passwordPlaceholder');
    setLabelKeepSelect('label[for="examAccessModeInput"]', 'exportModal.accessLabel');
    const accOpts = document.querySelectorAll('#examAccessModeInput option');
    if (accOpts[0] && activeDict['exportModal.accessPublic']) accOpts[0].textContent = activeDict['exportModal.accessPublic'];
    if (accOpts[1] && activeDict['exportModal.accessPrivate']) accOpts[1].textContent = activeDict['exportModal.accessPrivate'];
    setLabelKeepSelect('label[for="examLockModeInput"]', 'exportModal.lockLabel');
    const lockOpts = document.querySelectorAll('#examLockModeInput option');
    ['exportModal.lockNone', 'exportModal.lockTimed', 'exportModal.lockNow'].forEach((k, i) => {
      if (lockOpts[i] && activeDict[k]) lockOpts[i].textContent = activeDict[k];
    });
    const setLabelKeepInputAny = (sel, key) => {
      const lbl = document.querySelector(sel);
      if (!lbl || !activeDict[key]) return;
      const inp = lbl.querySelector('input');
      lbl.textContent = activeDict[key] + ' ';
      if (inp) lbl.append(inp);
    };
    setLabelKeepInputAny('label[for="examLockUntilInput"]', 'exportModal.lockUntilLabel');
    setText('#updateExamAccessBtn', 'exportModal.updateBtn');
    setText('label[for="durationInput"]', 'exportModal.durationLabel');
    setText('label[for="maxScoreInput"]', 'exportModal.maxScoreLabel');
    const subs = document.querySelectorAll('#exportModal .settings-subtitle');
    if (subs[0] && activeDict['exportModal.pointsSubtitle']) subs[0].textContent = activeDict['exportModal.pointsSubtitle'];
    if (subs[1] && activeDict['exportModal.studentSubtitle']) subs[1].textContent = activeDict['exportModal.studentSubtitle'];
    setText('label[for="answerRevealMode"]', 'exportModal.revealLabel');
    const revOpts = document.querySelectorAll('#answerRevealMode option');
    ['exportModal.revealSubmit', 'exportModal.revealPerQ', 'exportModal.revealNone'].forEach((k, i) => {
      if (revOpts[i] && activeDict[k]) revOpts[i].textContent = activeDict[k];
    });
    setText('#saveSettingsBtnExport', 'exportModal.downloadStudentBtn');
    setText('#exportProjectJsonBtn', 'exportModal.exportJsonBtn');
    setText('#acGuideTitle', 'antiCheatGuide.modalTitle');
    const inlineTabs = document.querySelectorAll('#antiCheatTipsBox .ac-tip-tab');
    ['antiCheatGuide.inlineTab1', 'antiCheatGuide.inlineTab2', 'antiCheatGuide.inlineTab3', 'antiCheatGuide.inlineTab4'].forEach((k, i) => {
      if (inlineTabs[i] && activeDict[k]) inlineTabs[i].textContent = activeDict[k];
    });
    const modalTabs = document.querySelectorAll('#acGuideTabs .ac-tip-tab');
    ['antiCheatGuide.modalTab1', 'antiCheatGuide.modalTab2', 'antiCheatGuide.modalTab3', 'antiCheatGuide.modalTab4'].forEach((k, i) => {
      if (modalTabs[i] && activeDict[k]) modalTabs[i].textContent = activeDict[k];
    });
    if (typeof window.__qcSyncAntiCheatGuide === 'function') window.__qcSyncAntiCheatGuide();


    // 8. Dịch các tính năng mới (v5+)
    setText('.tab[data-view="stats"]', 'tabs.stats');
    setText('#importFromProjectBtn', 'editor.importProjectBtn');
    const themeGroupsAll = document.querySelectorAll('#themeSelect optgroup');
    if (themeGroupsAll[2] && activeDict['themes.advancedGroup']) themeGroupsAll[2].label = activeDict['themes.advancedGroup'];

    const subSel = document.getElementById('qcSubjectSelect');
    if (subSel) {
      if (subSel.previousElementSibling && activeDict['smartHint.title']) {
        subSel.previousElementSibling.textContent = activeDict['smartHint.title'];
      }
      subSel.querySelectorAll('option').forEach(opt => {
        if (activeDict['smartHint.' + opt.value]) opt.textContent = activeDict['smartHint.' + opt.value];
      });
    }

    const dupQOpt = document.querySelector('#bankGroupMode option[value="dupQuestion"]');
    const dupAOpt = document.querySelector('#bankGroupMode option[value="dupAnswer"]');
    if (dupQOpt && activeDict['bank.groupDupQuestion']) dupQOpt.textContent = activeDict['bank.groupDupQuestion'];
    if (dupAOpt && activeDict['bank.groupDupAnswer']) dupAOpt.textContent = activeDict['bank.groupDupAnswer'];

    setText('#bulkSelectAllBtn', 'bulk.selectAll');
    setText('#bulkDuplicateBtn', 'bulk.duplicate');
    setText('#bulkShuffleBtn', 'bulk.shuffle');
    setText('#bulkSplitProjectBtn', 'bulk.splitProject');
    setText('#bulkDeleteBtn', 'bulk.delete');
    setText('#bulkCancelSelectBtn', 'bulk.cancel');

    setText('#statsView > div:first-child strong', 'statsQuick.title');
    setText('#statsView > div:first-child span', 'statsQuick.desc');
    const layoutOpts = document.querySelectorAll('#statsLayoutSelect option');
    ['statsQuick.layoutHorizontal', 'statsQuick.layoutVertical', 'statsQuick.layoutFocus'].forEach((k, i) => {
      if (layoutOpts[i] && activeDict[k]) layoutOpts[i].textContent = activeDict[k];
    });
    setText('#statsView > div:first-child a.button-primary', 'statsQuick.openExcel');
    setText('#openTeacherExamPickerBtn', 'statsPanel.expandBtn');
    setAttr('#teacherExamQuickSearch', 'placeholder', 'statsPanel.searchPlaceholder');

    setText('#useExcelRosterInput + span', 'exportModal.excelRosterCheck');
    setText('#excelRosterExpandBox > div:first-child span', 'exportModal.excelRosterLabel');
    setText('#openExpandRosterModalBtn', 'statsPanel.expandBtn');
    const pLabels = document.querySelectorAll('#exportModal .points-grid > label');
if (pLabels[0] && activeDict['form.typeMultiple']) { const i = pLabels[0].querySelector('input'); pLabels[0].textContent = activeDict['form.typeMultiple'] + ' '; if (i) pLabels[0].append(i); }
if (pLabels[1]?.querySelector('span > span') && activeDict['form.typeTrueFalse']) pLabels[1].querySelector('span > span').textContent = activeDict['form.typeTrueFalse'];
if (pLabels[2] && activeDict['form.typeShort']) { const i = pLabels[2].querySelector('input'); pLabels[2].textContent = activeDict['form.typeShort'] + ' '; if (i) pLabels[2].append(i); }
if (pLabels[3] && activeDict['form.typeEssay']) { const i = pLabels[3].querySelector('input'); pLabels[3].textContent = activeDict['form.typeEssay'] + ' '; if (i) pLabels[3].append(i); }
setText('#toggleTfDetailBtn', 'exportModal.tfDetailBtn');
    setText('#tfDetailBox > div:first-child strong', 'exportModal.tfDetailTitle');
    setText('#splitTfEqualBtn', 'exportModal.tfSplitEqual');
    [1, 2, 3, 4].forEach(step => {
      const inp = document.getElementById('tfPoint' + step);
      const lbl = inp?.parentElement;
      if (lbl && activeDict['exportModal.tfStep' + step]) {
        lbl.textContent = activeDict['exportModal.tfStep' + step] + ' ';
        lbl.append(inp);
      }
    });

    // 9. Dịch các mục bổ sung (Tab Excel, Checkbox Xuất bài tập, Modal Đăng nhập & Đáp án nhanh)
    setText('#classExcelTabBtn', 'tabs.excelGradebook');
    const durBtns = document.querySelectorAll('#exportModal [data-duration]');
    ['exportModal.duration15', 'exportModal.duration45', 'exportModal.duration90', 'exportModal.durationUnlimited'].forEach((k, i) => {
      if (durBtns[i] && activeDict[k]) durBtns[i].textContent = activeDict[k];
    });
    const setCheckText = (id, key) => {
      const lbl = document.getElementById(id)?.parentElement;
      const inp = document.getElementById(id);
      if (lbl && inp && activeDict[key]) {
        lbl.replaceChildren(inp, document.createTextNode(' ' + activeDict[key]));
      }
    };
    setCheckText('allowRetakeInput', 'exportModal.allowRetake');
    setCheckText('shuffleExamInput', 'exportModal.shuffleExam');
    setCheckText('antiCheatInput', 'exportModal.antiCheat');
    setCheckText('antiCopyInput', 'exportModal.antiCopy');
    setCheckText('antiScreenshotInput', 'exportModal.antiScreenshot');
    setCheckText('requireStudentEmailInput', 'exportModal.requireEmail');
    setCheckText('multiExportModeInput', 'exportModal.multiExport');
    setCheckText('multiExportSelectAll', 'exportModal.multiSelectAll');

    setText('#quickAnswerModal h2', 'quickAnswer.title');
    setText('#quickAnswerModal .auth-intro', 'quickAnswer.intro');
    if (authMode === 'login') {
      setText('#authTitle', 'auth.modalTitle');
      setText('#authSubmit', 'auth.loginButton');
    }
    setText('label[for="authEmail"]', 'auth.emailLabel');
    setText('#authPasswordLabel', 'auth.passwordLabel');
    setText('#forgotPasswordBtn', 'auth.forgotBtn');
    if (authMode === 'login') setText('#authSwitch', 'auth.switchToReg');

    // 10. Dịch các tùy chọn mở rộng & mô tả trong Xuất bài tập (v6)
    setText('#allowRetakeHelp', 'exportModal.allowRetakeHelp');
    setCheckText('retakeTargetEnableInput', 'exportModal.retakeTargetCheck');
    setLabelKeepInputAny('label[for="retakeTargetScoreInput"]', 'exportModal.retakeTargetLabel');
    setText('#retakeTargetBox .field-help', 'exportModal.retakeTargetHelp');

    setCheckText('perQuestionTimerEnableInput', 'exportModal.perQTimerCheck');
    setText('#perQuestionTimerBox > .field-help:first-child', 'exportModal.perQTimerHelp');
    setLabelKeepInputAny('#perQSecDefault', 'exportModal.perQDefaultLabel');
    const pqDefInp = document.getElementById('perQSecDefault');
    if (pqDefInp?.parentElement && activeDict['exportModal.perQDefaultLabel']) {
      pqDefInp.parentElement.replaceChildren(document.createTextNode(activeDict['exportModal.perQDefaultLabel'] + ' '), pqDefInp);
    }
    setText('#togglePerQDetailBtn', 'exportModal.perQDetailBtn');
    [['perQSecMultiple', 'exportModal.perQMultiple'], ['perQSecTruefalse', 'exportModal.perQTruefalse'], ['perQSecShort', 'exportModal.perQShort'], ['perQSecEssay', 'exportModal.perQEssay']].forEach(([id, k]) => {
      const inp = document.getElementById(id);
      if (inp?.parentElement && activeDict[k]) inp.parentElement.replaceChildren(document.createTextNode(activeDict[k] + ' '), inp);
    });
    setText('#perQDistributeBtn', 'exportModal.perQDistributeBtn');
    setText('#perQSyncTotalBtn', 'exportModal.perQSyncTotalBtn');

    setCheckText('trackQuestionSpeedInput', 'exportModal.trackSpeedCheck');
    setText('#trackQuestionSpeedHelp', 'exportModal.trackSpeedHelp');
    setText('#shuffleExamHelp', 'exportModal.shuffleExamHelp');
    setText('#antiCheatHelp', 'exportModal.antiCheatHelp');

    setCheckText('afkWarnEnableInput', 'exportModal.afkWarnCheck');
    const afkInp = document.getElementById('afkWarnSecondsInput');
    if (afkInp?.parentElement && activeDict['exportModal.afkWarnLabel']) {
      afkInp.parentElement.replaceChildren(document.createTextNode(activeDict['exportModal.afkWarnLabel'] + ' '), afkInp);
    }
    setText('#afkWarnBox .field-help', 'exportModal.afkWarnHelp');
    setText('#antiCopyHelp', 'exportModal.antiCopyHelp');
    setText('#antiScreenshotHelp', 'exportModal.antiScreenshotHelp');
    setCheckText('antiScreenshotWatermarkInput', 'exportModal.antiScreenshotWatermark');
    setText('#antiScreenshotWatermarkHelp', 'exportModal.antiScreenshotWatermarkHelp');
    setText('#requireStudentEmailHelp', 'exportModal.requireEmailHelp');
    setText('#exportProjectJsonBtn + .field-help', 'exportModal.multiExportNote');
    setText('#excelRosterExpandBox a[href="stats.html"]', 'exportModal.excelGradebookLink');

    // 11. Dịch các tính năng mới nhất (v8 - Đề mẫu, Đám mây, Tab Xuất đề, Cấm thi lần 4 & Đèn pin)
    setText('#qcOpenSampleHubBtn', 'toolbar.sampleHubBtn');
    setText('#syncCloudProjectsBtn', 'toolbar.syncCloudBtn');
    setText('#pullRosterFromDriveBtn', 'exportModal.pullRosterDriveBtn');
    const expTabs = document.querySelectorAll('#exportModal .export-nav-tab');
    ['exportModal.tab1', 'exportModal.tab2', 'exportModal.tab3'].forEach((k, i) => {
      if (expTabs[i] && activeDict[k]) expTabs[i].textContent = activeDict[k];
    });
    setText('#qcOpenVariantConfigBtn span:first-child', 'exportModal.variantConfigBtn');
    setCheckText('disallowRetakeInput', 'exportModal.disallowRetake');
    setText('#disallowRetakeExpandBox .field-help', 'exportModal.disallowRetakeHelp');
    const ban4Span = document.querySelector('label[for="strictBan4Input"] span');
    if (ban4Span && activeDict['exportModal.strictBan4Check']) ban4Span.textContent = activeDict['exportModal.strictBan4Check'];
    const ban4Help = document.getElementById('strictBan4Help');
    if (ban4Help && activeDict['exportModal.strictBan4Help']) ban4Help.innerHTML = activeDict['exportModal.strictBan4Help'];
    setCheckText('antiScreenshotSpotlightInput', 'exportModal.antiScreenshotSpotlight');
    setText('#antiScreenshotSpotlightHelp', 'exportModal.antiScreenshotSpotlightHelp');
    setAttr('#multiExportSearchInput', 'placeholder', 'exportModal.multiSearchPlaceholder');
    setText('#copyDirectPlayLinkBtn', 'exportModal.copyPlayLinkBtn');
    setText('#createQuickQrBtn', 'exportModal.createQuickQrBtn');
    setText('#switchDriveAccountBtn', 'exportModal.switchDriveBtn');

    // Tự động dịch tên các lựa chọn bên trong menu Ngôn ngữ theo ngôn ngữ đang chọn
    document.querySelectorAll('#langSelect option').forEach(opt => {
      const translatedName = activeDict['lang.' + opt.value];
      if (translatedName) {
        // Bỏ mã quốc gia khỏi nhãn để tên ngôn ngữ gọn, không bị cắt/co chữ ở select.
        opt.textContent = String(translatedName).replace(/\s*\((?:VN|US|CN|JP|KR)\)\s*$/i, '').trim();
      }
    });

    // 5. Cập nhật lại các thành phần động (sẽ tự dịch cả placeholder của đáp án A,B,C,D & Phát biểu a,b,c,d)
    if (typeof soundLabel === 'function') soundLabel();
    if (typeof renderOptions === 'function' && el.questionType?.value === 'multiple') {
      const curAns = el.correctAnswer?.value;
      renderOptions(optionSlots().map(x => x.text), optionSlots().map(x => x.media), optionSlots().map(x => x.explanation));
      if (curAns && el.correctAnswer) el.correctAnswer.value = curAns;
    }
    if (typeof renderTFStatements === 'function' && el.questionType?.value === 'truefalse') {
      renderTFStatements(tfSlots());
    }
    if (typeof renderBank === 'function') renderBank();
    if (typeof syncNavigator === 'function') syncNavigator();
    if (typeof renderAnalytics === 'function') renderAnalytics();
  }
  async function loadDotLang(code) {
    activeLangCode = code || 'vi_VN';
    localStorage.setItem(CURR_LANG_KEY, activeLangCode);

    const cachedRaw = localStorage.getItem('qc-lang-cache-' + activeLangCode);
    if (cachedRaw) {
      activeDict = JSON.parse(cachedRaw);
      applyI18nToDom();
    }
    try {
      let res = await fetch('./lang/' + activeLangCode + '.lang', { cache: 'no-store' });
      if (!res.ok) res = await fetch('./' + activeLangCode + '.lang', { cache: 'no-store' });
      if (!res.ok) {
        console.warn('Không tìm thấy file ' + activeLangCode + '.lang');
        return;
      }
      const text = await res.text();
      activeDict = parseDotLang(text);
      localStorage.setItem('qc-lang-cache-' + activeLangCode, JSON.stringify(activeDict));
      applyI18nToDom();
    } catch (err) {
      console.warn('Quiz Craft i18n: Đang dùng bộ nhớ đệm ngôn ngữ offline.');
    }
  }

  async function initI18nMenu() {
    const select = document.getElementById('langSelect');
    if (!select) return;

    let langs = null;
    try { langs = JSON.parse(localStorage.getItem(LANG_LIST_KEY) || 'null'); } catch (e) {}
    try {
      let res = await fetch('./lang/languages.json', { cache: 'no-store' });
      if (!res.ok) res = await fetch('./languages.json', { cache: 'no-store' });
      if (res.ok) {
        langs = await res.json();
        localStorage.setItem(LANG_LIST_KEY, JSON.stringify(langs));
      }
    } catch (e) {}

    if (!Array.isArray(langs) || langs.length < 5) {
      langs = [
        { code: 'vi_VN', name: 'Tiếng Việt' },
        { code: 'en_US', name: 'Tiếng Anh' },
        { code: 'zh_CN', name: 'Tiếng Trung' },
        { code: 'ja_JP', name: 'Tiếng Nhật' },
        { code: 'ko_KR', name: 'Tiếng Hàn' }
      ];
    }
    select.replaceChildren();
    langs.forEach(item => {
      const opt = document.createElement('option');
      opt.value = item.code;
      opt.textContent = item.name;
      select.append(opt);
    });

    if (!langs.some(x => x.code === activeLangCode)) activeLangCode = langs[0].code;
    select.value = activeLangCode;
    select.addEventListener('change', e => loadDotLang(e.target.value));
    await loadDotLang(activeLangCode);
  }

  window.__getActiveStudentLangDict = () => activeDict;
  window.addEventListener('DOMContentLoaded', initI18nMenu);
})();
