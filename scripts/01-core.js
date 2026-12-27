/* ============================================================
   Quiz Craft — Cấu hình, hằng số, bộ nhớ, dữ liệu câu hỏi và tiện ích nền
   Phần 01 / 12. Nạp theo đúng thứ tự trong README.md.
   ============================================================ */


/* ============================================================
   Quiz Craft — single-file app
   ============================================================ */
const QKEY='quiz-craft-questions-v1', PKEY='quiz-craft-preferences-v1', PRKEY='quiz-craft-projects-v1',
      DKEY='quiz-craft-editor-draft-v1', AKEY='quiz-craft-account-v1', SKEY='quiz-craft-session-v1',
      PROGKEY='quiz-craft-quiz-progress-v1', AUTH_EMAIL_KEY='quiz-craft-last-teacher-email-v1';
const LETTERS=['A','B','C','D'], TF_LETTERS=['a','b','c','d'], TYPES=['multiple','truefalse','short','essay'];
const TEACHER_KEY='quiz-craft-teacher-code-v1', ACTIVE_PROJECT_KEY='quiz-craft-active-project-v1', EXPORT_SELECTION_KEY='quiz-craft-last-export-selection-v1';
function qcPersistActiveProjectId(id){
  const value=String(id||activeProjectId||'');
  if(!value)return;
  try{localStorage.setItem(ACTIVE_PROJECT_KEY,value);}catch(error){}
}
function qcReadExportSelection(){
  try{
    const raw=localStorage.getItem(EXPORT_SELECTION_KEY);
    const data=raw?JSON.parse(raw):null;
    return data&&typeof data==='object'?{mode:data.mode==='multi'?'multi':'single',projectIds:Array.isArray(data.projectIds)?data.projectIds.map(String).filter(Boolean):[]}:null;
  }catch(error){return null;}
}
function qcWriteExportSelection(mode,projectIds){
  const unique=[...new Set((Array.isArray(projectIds)?projectIds:[]).map(String).filter(Boolean))];
  try{localStorage.setItem(EXPORT_SELECTION_KEY,JSON.stringify({mode:mode==='multi'?'multi':'single',projectIds:unique,updatedAt:Date.now()}));}catch(error){}
}
function getTeacherCode(){
  try{
    let code=localStorage.getItem(TEACHER_KEY);
    if(!code){const seed=(window.crypto&&crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2));code='GV-'+seed.replace(/[^a-z0-9]/gi,'').slice(0,10).toUpperCase();localStorage.setItem(TEACHER_KEY,code);}
    return code;
  }catch(e){return 'GV-'+Math.random().toString(36).slice(2,12).toUpperCase();}
}
let TEACHER_CODE=getTeacherCode();
const appsScriptUrl='https://script.google.com/macros/s/AKfycbxdrAzg3UBfot07RpFghNVxpfPmC7jAtw99txEclZTVAcNT3lPwjpkTdz-FzNLPdQVsjQ/exec';
const GOOGLE_CLIENT_ID=(window.QUIZ_CRAFT_CONFIG&&window.QUIZ_CRAFT_CONFIG.googleClientId)||('1022743693150-iqbubi61vfgttq40dcna820dc3jtgmlt'+'.apps.googleusercontent.com');
let teacherExamRows=[],teacherExamCatalog=[],teacherSelectedExamIds=null,teacherCatalogOwner='',teacherClassSelectionInitialized=false,otpRequestId='',authGuestId='';

const LANG={
  header:{hideNav:'Ẩn',showNav:'Hiện',toggleNavTitle:'Ẩn / Hiện thanh điều hướng'},
  brand:{tagline:'Tạo câu hỏi dễ dàng'},
  hero:{saved:'Đã lưu thay đổi.'},
  stats:{questions:'câu hỏi'},
  actions:{start:'Bắt đầu làm bài',cancel:'Thoát chỉnh sửa',saveQuestion:'Lưu câu hỏi',edit:'Sửa',delete:'Xóa',
    addQuestion:'Thêm câu hỏi',retry:'Làm lại',next:'Sau',finish:'Xem kết quả',submit:'Nộp bài',
    settings:'Cài đặt',export:'Xuất bài tập',soundOn:'Âm thanh: Bật',soundOff:'Âm thanh: Tắt'},
  status:{saved:'Đã lưu',saveFailed:'Chưa lưu được'},
  editor:{title:'Thêm câu hỏi',editTitle:'Chỉnh sửa câu hỏi'},
  form:{questionPlaceholder:'Ví dụ: HTML dùng để làm gì?',typeMultiple:'Trắc nghiệm',typeTrueFalse:'Đúng / Sai',
    typeShort:'Trả lời ngắn',typeEssay:'Tự luận',optionPlaceholder:'Lựa chọn {letter} (có thể chỉ dùng ảnh)',
    optionChoice:'Đáp án {letter}',trueChoice:'Đúng',falseChoice:'Sai',tfPlaceholder:'Phát biểu {letter}',
    answerLabel:'Đáp án mong đợi',answerPlaceholder:'Nhập đáp án để đối chiếu',
    referenceLabel:'Gợi ý hoặc đáp án tham khảo',referencePlaceholder:'Không bắt buộc: nhập ý chính cần đạt',
    referenceHelp:'Câu tự luận không tự chấm điểm; phần này giúp bạn nhớ ý cần xem lại.',
    answerHelp:'Câu trả lời gần giống về nội dung sẽ được đối chiếu sau khi chuẩn hóa.',
    answerExplanationLabel:'giải thích (không bắt buộc)',answerExplanationPlaceholder:'Giải thích cho đáp án {letter}',
    tfCorrectLabel:'Đáp án'},
  media:{chooseImage:'Chọn ảnh',remove:'Xóa ảnh',fileFailed:'Không đọc được ảnh này.',alt:'Ảnh minh họa'},
  levels:{nb:'Nhận biết',th:'Thông hiểu',vd:'Vận dụng',shortNB:'NB',shortTH:'TH',shortVD:'VD'},
  navigator:{quizQuestion:'Câu {number}',newQuestion:'Câu hỏi mới'},
  bank:{questionNumber:'CÂU {number}',correctAnswer:'Đúng: {letter} — {text}',imageChoice:'Ảnh lựa chọn',
    emptyChoice:'Lựa chọn chưa có nội dung',shortAnswer:'Đáp án: {text}',referenceAnswer:'Có đáp án tham khảo',
    selfGraded:'Tự xem và chấm câu trả lời',explanationLabel:'Đã có giải thích riêng cho đáp án',
    tfSummary:'4 phát biểu · đúng {ok}/4'},
  analytics:{title:'Tỉ lệ câu hỏi theo mức độ',empty:'Chọn mức độ cho câu hỏi để xem biểu đồ.'},
  quiz:{score:'Điểm: 0',liveScore:'Điểm tạm tính: {score}/{max}',progress:'{current} / {total}',
    questionLabel:'CÂU HỎI {number}',shortResponseLabel:'Câu trả lời của bạn',essayResponseLabel:'Bài tự luận của bạn',
    shortPlaceholder:'Nhập câu trả lời ngắn',essayPlaceholder:'Viết câu trả lời của bạn ở đây',
    timeUp:'Đã hết thời gian. Bài làm được nộp tự động.',explanationHidden:'Đã tắt hiển thị giải thích cho bài này.',
    streak:'Chuỗi đúng: {count}',tfHint:'Mỗi phát biểu, chọn Đúng hoặc Sai.'},
  feedback:{correct:'Chính xác!',incorrect:'Chưa đúng.',correctAnswer:'Đáp án đúng',explanation:'Giải thích',
    tfPartial:'Đúng {ok}/4 phát biểu.'},
  result:{title:'Bạn đạt {score}/{max} điểm',good:'Tuyệt vời! Bạn đạt {percent}% với {correct}/{total} câu tự động đúng.',
    keepTrying:'Bạn đạt {percent}% với {correct}/{total} câu tự động đúng. Hãy xem lại và thử thêm lần nữa nhé.',
    correctStat:'câu đúng',rawStat:'điểm thô',timeStat:'thời gian còn',unlimited:'không giới hạn',
    timeUp:'Bài làm đã được nộp khi hết giờ.',streakStat:'chuỗi đúng dài nhất',essayTitle:'Chấm phần tự luận',
    essayCopy:'Nhập điểm cho từng câu tự luận nếu muốn cộng vào kết quả.',noAnswer:'Chưa có câu trả lời.',
    essayPoint:'Điểm (tối đa {max})'},
  messages:{added:'Đã thêm câu hỏi.',updated:'Đã cập nhật câu hỏi.',deleted:'Đã xóa câu hỏi.',
    progressSaved:'Đã tự động lưu tiến độ.',progressRestored:'Đã khôi phục bài làm chưa nộp.',progressDiscarded:'Đã bỏ bản lưu cũ.'},
  errors:{completeForm:'Hãy nhập nội dung câu hỏi.',completeOptions:'Hãy để trống lựa chọn không dùng; các lựa chọn còn lại cần chữ, ảnh hoặc cả hai và phải có ít nhất 2 đáp án.',
    completeAnswer:'Hãy nhập đáp án mong đợi.',completeTF:'Hãy nhập nội dung cho 4 phát biểu Đúng/Sai.',
    chooseAnswer:'Chọn một đáp án trước khi tiếp tục.',writeResponse:'Hãy viết câu trả lời trước khi tiếp tục.',
    saveFailed:'Không thể lưu lúc này. Hãy thử lại nhé.',loadFailed:'Không đọc được dữ liệu, bộ câu hỏi mẫu đã được mở.'},
  settings:{saved:'Đã lưu cài đặt.'},
  themes:{mint:'Bạc hà',sunset:'Hoàng hôn',ocean:'Đại dương',lavender:'Tím dịu',mono:'Đen trắng',dark:'Tối mặc định',cyber:'Công nghệ',matrix:'Ma trận',nebula:'Vũ trụ',graphite:'Than chì'},
  auth:{loginButton:'Đăng nhập',logoutButton:'Đăng xuất',close:'Đóng',registerTitle:'Tạo tài khoản',loginTitle:'Đăng nhập',
    registerIntro:'Tạo tài khoản để lưu lại bộ câu hỏi của bạn.',loginIntro:'Học sinh có thể nhập bất kỳ nội dung nào để vào xem và sử dụng Quiz Craft.',
    loginSubmit:'Đăng nhập',registerSubmit:'Đăng ký',switchToLogin:'Đã có tài khoản? Đăng nhập',
    switchToRegister:'Chưa có tài khoản? Đăng ký',registered:'Đăng ký thành công.',loggedIn:'Đăng nhập thành công.',
    loggedOut:'Đã đăng xuất.',accountExists:'Thiết bị này đã có tài khoản. Hãy đăng nhập.',
    nameRequired:'Hãy nhập tên của bạn.',invalid:'Email hoặc mật khẩu chưa đúng.',failed:'Không thể xử lý tài khoản lúc này.'},
  export:{empty:'Hãy thêm ít nhất một câu hỏi trước khi xuất.',defaultName:'Bài tập Quiz Craft',
    success:'Đã tải file bài tập xuống.',failed:'Không thể tạo file lúc này.'},
  project:{prompt:'Nhập tiêu đề cho dự án mới:',defaultName:'Đề mới',created:'Đã tạo dự án mới theo tiêu đề.',
    opened:'Đã mở dự án: {name}'},
  exportDone:{title:'Xuất bài tập thành công!',lead:'Tệp bài tập',body1:'đã được tải xuống thiết bị của bạn.',
    body2:'Cảm ơn bạn đã tin tưởng sử dụng Quiz Craft! Nếu thấy hữu ích, hãy đánh giá sao hoặc mời tác giả một ly trà sữa qua mã QR bên cạnh nhé 🧋',
    qrZoom:'Nhấn để phóng lớn',qrCaption:'Nhấn để phóng lớn',sendBtn:'Gửi góp ý',hideName:'Ẩn tên của tôi',feedbackLink:'Xem trang góp ý ↗'},
  donateModal:{title:'Mời tác giả một ly trà sữa 🧋',
    desc:'Mở ứng dụng ngân hàng hoặc ví điện tử để quét mã mời tác giả một ly trà sữa nhé. Cảm ơn bạn thật nhiều! 🧋💖',closeBtn:'Đóng'}
};
var t=(key,values={})=>{const value=key.split('.').reduce((o,p)=>o?.[p],LANG)||key;return String(value).replace(/\{(\w+)\}/g,(_,n)=>values[n]??'');};

/* ---- Storage: miniappsAI + IndexedDB + localStorage fallback ----
   GitHub Pages là hosting tĩnh, không có API ghi file về repository.
   IndexedDB lưu dữ liệu bền vững trên chính trình duyệt và chứa được bộ đề
   nhiều ảnh tốt hơn giới hạn dung lượng nhỏ của localStorage. */
const QC_STORAGE_DB='quiz-craft-browser-storage-v2';
let qcStorageDbPromise=null;
function qcOpenStorageDB(){
  if(qcStorageDbPromise)return qcStorageDbPromise;
  qcStorageDbPromise=new Promise((resolve,reject)=>{
    if(!('indexedDB' in window)){reject(new Error('Trình duyệt không hỗ trợ IndexedDB.'));return;}
    let request;
    try{request=indexedDB.open(QC_STORAGE_DB,1);}catch(error){reject(error);return;}
    request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains('items'))db.createObjectStore('items');};
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error||new Error('Không mở được bộ nhớ IndexedDB.'));
    request.onblocked=()=>reject(new Error('Bộ nhớ Quiz Craft đang bị chặn bởi một tab khác.'));
  }).catch(error=>{qcStorageDbPromise=null;throw error;});
  return qcStorageDbPromise;
}
async function qcIdbGet(key){
  const db=await qcOpenStorageDB();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('items','readonly'),request=tx.objectStore('items').get(String(key));
    request.onsuccess=()=>resolve(request.result==null?null:String(request.result));
    request.onerror=()=>reject(request.error||new Error('Không đọc được IndexedDB.'));
  });
}
async function qcIdbSet(key,value){
  const db=await qcOpenStorageDB();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('items','readwrite');
    tx.objectStore('items').put(String(value),String(key));
    tx.oncomplete=()=>resolve(true);
    tx.onerror=()=>reject(tx.error||new Error('Không ghi được IndexedDB.'));
    tx.onabort=()=>reject(tx.error||new Error('Giao dịch IndexedDB bị hủy.'));
  });
}
async function qcIdbRemove(key){
  const db=await qcOpenStorageDB();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('items','readwrite');tx.objectStore('items').delete(String(key));
    tx.oncomplete=()=>resolve(true);
    tx.onerror=()=>reject(tx.error||new Error('Không xóa được IndexedDB.'));
    tx.onabort=()=>reject(tx.error||new Error('Giao dịch IndexedDB bị hủy.'));
  });
}
const QC_STORAGE_SOURCE_PREFIX='qc-store-source-v1:';
const qcStorageWriteQueues=new Map(),qcStorageVersions=new Map();
function qcStorageSourceKey(key){return QC_STORAGE_SOURCE_PREFIX+String(key);}
function qcStoreWriteLocalNow(key,value){
  const k=String(key),v=String(value),version=(qcStorageVersions.get(k)||0)+1;
  qcStorageVersions.set(k,version);
  try{localStorage.setItem(k,v);localStorage.setItem(qcStorageSourceKey(k),'local');return true;}catch(error){return false;}
}
const store={
  async getItem(k){
    const key=String(k);
    // Phiên đăng nhập vẫn phải đọc đồng bộ từ localStorage.
    if(key===SKEY){try{const local=localStorage.getItem(key);if(local)return local;}catch(e){}}
    let preferred='';try{preferred=localStorage.getItem(qcStorageSourceKey(key))||'';}catch(e){}
    const readers={
      idb:async()=>await qcIdbGet(key),
      local:async()=>{try{return localStorage.getItem(key);}catch(e){return null;}},
      miniapps:async()=>{try{return window.miniappsAI?.storage?await miniappsAI.storage.getItem(key):null;}catch(e){return null;}}
    };
    const order=preferred==='idb'?['idb','local','miniapps']:
      preferred==='local'?['local','idb','miniapps']:
      preferred==='miniapps'?['miniapps','idb','local']:
      // Dữ liệu cũ chưa có dấu nguồn: giữ ưu tiên miniappsAI để tương thích bản trước.
      ['miniapps','idb','local'];
    for(const source of order){
      try{const value=await readers[source]();if(value!=null&&value!=='')return String(value);}catch(e){}
    }
    return null;
  },
  async setItem(k,v){
    const key=String(k),value=String(v),version=(qcStorageVersions.get(key)||0)+1;
    qcStorageVersions.set(key,version);
    const previous=qcStorageWriteQueues.get(key)||Promise.resolve();
    const operation=previous.catch(()=>{}).then(async()=>{
      let idbStored=false,localStored=false,miniStored=false,lastError=null;
      try{await qcIdbSet(key,value);idbStored=true;}catch(error){lastError=error;}
      try{localStorage.setItem(key,value);localStored=true;}catch(error){lastError=error;}
      try{if(window.miniappsAI?.storage){await miniappsAI.storage.setItem(key,value);miniStored=true;}}catch(error){lastError=error;}
      if(!idbStored&&!localStored&&!miniStored)throw lastError||new Error('Không thể lưu dữ liệu trên trình duyệt.');
      // Chỉ lượt ghi mới nhất được đổi nguồn ưu tiên, tránh tác vụ cũ ghi đè dấu nguồn.
      if(qcStorageVersions.get(key)===version){
        const source=idbStored?'idb':localStored?'local':'miniapps';
        try{localStorage.setItem(qcStorageSourceKey(key),source);}catch(e){}
      }
      return true;
    });
    qcStorageWriteQueues.set(key,operation);
    try{return await operation;}finally{if(qcStorageWriteQueues.get(key)===operation)qcStorageWriteQueues.delete(key);}
  },
  async removeItem(k){
    const key=String(k);qcStorageVersions.set(key,(qcStorageVersions.get(key)||0)+1);
    const previous=qcStorageWriteQueues.get(key)||Promise.resolve();
    const operation=previous.catch(()=>{}).then(async()=>{
      try{if(window.miniappsAI?.storage)await miniappsAI.storage.removeItem(key);}catch(e){}
      try{await qcIdbRemove(key);}catch(e){}
      try{localStorage.removeItem(key);localStorage.removeItem(qcStorageSourceKey(key));}catch(e){}
    });
    qcStorageWriteQueues.set(key,operation);
    try{await operation;}finally{if(qcStorageWriteQueues.get(key)===operation)qcStorageWriteQueues.delete(key);}
  }
};

const $=id=>document.getElementById(id);
const el={};
let projects=[], activeProjectId='', projectName='Bộ câu hỏi mới', questions=[], editingId=null, editorIndex=-1,
    recentQuestionIds=[],
    soundOn=true, current=0, revealed=false, timerId=null, remainingSeconds=0,
    answers={}, essayScores={}, tfAnswers={}, tfConfirmed={}, toastTimer, authMode='login', pendingExportAfterAuth=false,
    currentStreak=0, bestStreak=0, submitted=false, quizStartTime=0, quizElapsedBeforeResume=0, timeTakenSec=0, resultAnimationStarted=false, resultAnimationFrame=0,
    meta={title:'Biến kiến thức thành một bài quiz thú vị.',description:'Tạo câu hỏi, chèn ảnh, đặt thời gian và thử sức ngay trên cùng một trang.'},
    settings={duration:0,maxScore:10,studentView:'single',answerReveal:'submit',allowRetake:true,shuffle:false,lockMode:'UNLOCKED',lockAt:'',classCode:'',assignmentId:'',projectKey:'',accessMode:'PUBLIC',antiCheat:false,strictBan4Enabled:false,antiCopy:false,antiScreenshot:false,antiScreenshotWatermark:false,antiScreenshotSpotlight:false,tfBreakdownMode:'bgd',points:{multiple:.25,truefalse:.5,short:1,essay:2}};

/* Seed: 1 câu mỗi loại. True/False dùng dạng 4 phát biểu. */
const seed=[
  {id:'seed-1',type:'multiple',level:'nb',prompt:'Thẻ HTML nào dùng để tạo liên kết?',
    options:['a','link','href','nav'],answer:0,explanations:['Thẻ a (anchor) tạo liên kết đến một trang hoặc vị trí khác.','','','']},
  {id:'seed-2',type:'truefalse',level:'th',prompt:'Với mỗi phát biểu sau về CSS, hãy cho biết Đúng hay Sai.',
    statements:[
      {text:'CSS được dùng để tạo kiểu cho giao diện web.',correct:true},
      {text:'CSS là viết tắt của "Computer Style Sheets".',correct:false},
      {text:'Mỗi trang HTML chỉ có thể nhúng một file CSS.',correct:false},
      {text:'CSS có thể điều khiển màu sắc, khoảng cách và bố cục.',correct:true}
    ],explanation:'CSS viết tắt của Cascading Style Sheets; một trang có thể dùng nhiều file CSS.'},
  {id:'seed-3',type:'short',level:'vd',prompt:'Ngôn ngữ nào thường được dùng để tạo tương tác cho trang web?',
    answer:'JavaScript',explanation:'JavaScript giúp trang web phản hồi với thao tác của người dùng.'},
  {id:'seed-4',type:'essay',prompt:'Hãy nêu hai lợi ích của việc học qua câu hỏi trắc nghiệm.',
    answer:'',explanation:'Có thể đề cập đến việc ôn tập nhanh và phát hiện phần kiến thức chưa chắc.'}
];
function cache(){
  ['saveStatus','exportBtn','authBtn','newProjectBtn','deleteProjectBtn','projectSelect',
   'quizPrevBtn','quizJump','quizNextBtn','quizTitle','quizDescription','questionCount','bankCount',
   'manualModeBtn','autoModeBtn','autoJsonPanel','manualQuestionEditor','jsonPromptText','copyJsonPromptBtn','jsonImportText','jsonImportFile','jsonImportMode','previewJsonBtn','jsonImportStatus','jsonImportPreview','applyJsonImportBtn','questionForm','questionText','questionType','questionLevel','questionLevelCustom',
   'choiceEditor','tfEditor','tfFields','optionFields','correctChoiceEditor','correctAnswer','correctAnswerLabel',
   'answerEditor','textAnswer','textAnswerLabel','answerHelpText','explanation',
   'questionMediaFile','questionMediaPreview','clearQuestionMediaBtn','questionMediaListPreview',
   'explanationMediaFiles','explanationMediaPreview',
   'formTitle','cancelEditBtn','resetFormBtn','questionList','emptyBank','startQuizBtnEmpty',
   'quizCard','quizEmpty','resultCard','resultTitle','resultScoreRing','resultScoreArc','resultScoreValue','resultScoreCaption','resultCopy','resultNote','resultStats','essayReview','essayReviewList',
   'retryBtn','goEditorBtn','goEditorBtn2','quizProgress','quizTimer','quizScore','quizStreak','showExplanationsToggle',
   'toast','editorView','quizView','statsView','prevQuestionBtn','nextQuestionBtn','questionJump','editorPosition',
   'analyticsEmpty','analyticsContent','levelPie','levelLegend','levelBars',
   'teacherCodeLabel','sheetConnectionStatus','loadExamStatsBtn','classStatsSelect','teacherExamMulti','teacherClassMulti','teacherCompareBy','teacherExamClassFilter','teacherExamSort','teacherExamCatalogCount','teacherSortSelect','teacherChartSelect','teacherCompareWrap','teacherCompareTitle','teacherCompareChart','teacherExamBreakdownWrap','teacherExamBreakdownBody','classStatsSummary','classAverage','classStudentCount','classWeakPct','classAveragePct','classGoodPct','classVeryGoodPct','classExcellentPct','classGradeBars','classResultsWrap','classResultsBody','classStatsStatus',
   'exportModal','closeExportBtn','exportTitleInput','exportClassInput','teacherDisplayNameInput','examPasswordInput','toggleTeacherExamPasswordBtn','examAccessModeInput','examLockModeInput','examLockScheduleField','examLockUntilInput','updateExamAccessBtn','antiCheatInput','antiCopyInput','antiScreenshotInput','durationInput','maxScoreInput',
   'pointMultiple','pointTruefalse','pointShort','pointEssay','answerRevealMode',
   'saveSettingsBtnExport','exportProjectJsonBtn','multiExportModeInput','multiExportPanel','multiExportSelectAll','multiExportList','multiExportCount','themeSelect','settingsSoundBtn',
   'authModal','closeAuthBtn','authForm','authTitle','authIntro','nameField','authName','authEmail',
   'authError','authSubmit','authSwitch','authPassword','authPasswordLabel','authOtp','otpField','sendOtpBtn','forgotPasswordBtn','googleAuthMount','googleAuthNote','publishExamLinkBtn','restoreBar','restoreProgressBtn','discardProgressBtn','quizBottomNav',
   'resultCharts','resultPie','resultLegend','resultBars','wrongReview','wrongReviewList']
  .forEach(id=>el[id]=$(id));
  if(el.jsonPromptText&&window.QC_AI_JSON_PROMPT)el.jsonPromptText.textContent=window.QC_AI_JSON_PROMPT;
}

function qcShowDialog(type,message,defaultValue){
  return new Promise(function(resolve){
    var old=document.getElementById('qcNativeDialog');if(old)old.remove();
    var overlay=document.createElement('div');overlay.id='qcNativeDialog';
    overlay.style.cssText='position:fixed;inset:0;z-index:999999;display:grid;place-items:center;padding:18px;background:rgba(8,15,25,.62);backdrop-filter:blur(5px);font:14px/1.5 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif';
    var card=document.createElement('section');card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.style.cssText='width:min(100%,430px);padding:24px;border:1px solid var(--line,#2c3549);border-radius:20px;background:var(--surface,#151a27);color:var(--ink,#f2f5fa);box-shadow:0 24px 70px rgba(0,0,0,.35)';
    var heading=document.createElement('h2');heading.textContent=type==='confirm'?'Xác nhận':type==='prompt'?'Nhập thông tin':'Thông báo';heading.style.cssText='margin:0 0 10px;font:600 24px Georgia,serif';
    var body=document.createElement('p');body.textContent=String(message==null?'':message);body.style.cssText='margin:0 0 18px;white-space:pre-wrap;overflow-wrap:anywhere;color:inherit;line-height:1.6';
    card.append(heading,body);
    var field=null;if(type==='prompt'){field=document.createElement('input');field.type='text';field.value=defaultValue==null?'':String(defaultValue);field.style.cssText='display:block;width:100%;height:44px;margin:0 0 18px;padding:0 12px;border:1px solid var(--line,#475569);border-radius:11px;background:var(--paper,#0b0d14);color:inherit;font:inherit';card.append(field);}
    var actions=document.createElement('div');actions.style.cssText='display:flex;justify-content:flex-end;gap:9px;flex-wrap:wrap';
    function button(label,primary,value){var b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='min-height:42px;padding:0 18px;border:1px solid '+(primary?'transparent':'var(--line,#475569)')+';border-radius:11px;background:'+(primary?'var(--primary,#7dd3fc)':'transparent')+';color:'+(primary?'var(--surface,#07111c)':'inherit')+';font:700 13px inherit;cursor:pointer';b.addEventListener('click',function(){overlay.remove();resolve(value);});actions.append(b);return b;}
    if(type==='confirm'){button('Hủy',false,false);button('Xác nhận',true,true);}
    else if(type==='prompt'){button('Hủy',false,null);var ok=document.createElement('button');ok.type='button';ok.textContent='OK';ok.style.cssText='min-height:42px;padding:0 18px;border:1px solid transparent;border-radius:11px;background:var(--primary,#7dd3fc);color:var(--surface,#07111c);font:700 13px Inter,ui-sans-serif,system-ui,sans-serif;cursor:pointer';ok.addEventListener('click',function(){var value=field.value;overlay.remove();resolve(value);});actions.append(ok);}
    else button('Đã hiểu',true,true);
    card.append(actions);overlay.append(card);overlay.addEventListener('click',function(e){if(e.target===overlay){overlay.remove();resolve(type==='confirm'?false:null);}});
    document.addEventListener('keydown',function onKey(e){if(!document.getElementById('qcNativeDialog')){document.removeEventListener('keydown',onKey);return;}if(e.key==='Escape'){overlay.remove();resolve(type==='confirm'?false:null);document.removeEventListener('keydown',onKey);}else if(e.key==='Enter'&&type!=='alert'){var primary=actions.lastElementChild;if(primary)primary.click();}});
    document.body.append(overlay);if(field){field.focus();field.select();}else actions.lastElementChild.focus();
  });
}
window.alert=function(message){qcShowDialog('alert',message);};
window.confirm=function(message){return qcShowDialog('confirm',message);};
window.prompt=function(message,value){return qcShowDialog('prompt',message,value);};

let toastHideTimer=0;
function toast(message){
  if(!el.toast)return;
  clearTimeout(toastTimer);clearTimeout(toastHideTimer);
  el.toast.textContent=message;
  el.toast.hidden=false;
  void el.toast.offsetWidth;
  el.toast.classList.add('is-visible');
  toastTimer=setTimeout(()=>{
    el.toast.classList.remove('is-visible');
    toastHideTimer=setTimeout(()=>{if(!el.toast.classList.contains('is-visible'))el.toast.hidden=true;},400);
  },3000);
}
function qcShowDevelopmentNotice(reason){
  const now=Date.now(),snoozeKey='qc-development-notice-snooze-until';
  try{if(Number(localStorage.getItem(snoozeKey)||0)>now)return;}catch(e){}
  const key='qc-development-notice-last-'+reason+'-v2';
  try{const last=Number(sessionStorage.getItem(key)||0);if(now-last<300000)return;sessionStorage.setItem(key,String(now));}catch(e){}
  let panel=document.getElementById('qcDevelopmentNotice');
  if(!panel){
    panel=document.createElement('div');panel.id='qcDevelopmentNotice';
    panel.style.cssText='position:fixed;inset:0;z-index:200000;display:grid;place-items:center;padding:clamp(10px,2vh,22px);background:rgba(3,7,18,.78);backdrop-filter:blur(7px);overflow:hidden';
    const card=document.createElement('section');card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-labelledby','qcDevelopmentNoticeTitle');
    card.style.cssText='position:relative;isolation:isolate;width:min(100%,940px);max-height:calc(100dvh - 36px);overflow-y:auto;overscroll-behavior:contain;padding:clamp(18px,2.8vw,28px);border:1px solid #2c3549;border-radius:20px;background:#151a27;color:#f2f5fa;box-shadow:0 24px 70px rgba(0,0,0,.48);font:14px/1.48 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;scrollbar-color:#475569 #151a27;scrollbar-width:thin;user-select:none;-webkit-user-select:none';
    const style=document.createElement('style');
    style.textContent='@keyframes qcNoticePopIn{from{opacity:0;transform:scale(.94) translateY(12px)}to{opacity:1;transform:scale(1) translateY(0)}}#qcDevelopmentNotice,#qcDevelopmentNotice *{user-select:none!important;-webkit-user-select:none!important}#qcDevelopmentNotice section{background:linear-gradient(180deg,#151e30,#0f1624)!important;border:1px solid rgba(56,189,248,.22)!important;box-shadow:0 24px 68px rgba(0,0,0,.75),0 0 28px rgba(56,189,248,.16)!important;animation:qcNoticePopIn .28s cubic-bezier(.22,1,.36,1) both}#qcDevelopmentNotice section::before{content:"";position:absolute;inset:0;padding:1.8px;border-radius:inherit;pointer-events:none;background:conic-gradient(from var(--qc-orbit-angle,0deg),transparent 0deg,transparent 70deg,rgba(56,189,248,.42) 120deg,rgba(186,230,253,.98) 160deg,transparent 180deg,transparent 250deg,rgba(56,189,248,.42) 300deg,rgba(186,230,253,.98) 340deg,transparent 360deg);-webkit-mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);-webkit-mask-composite:xor;mask-composite:exclude}#qcDevelopmentNoticeTitle{margin:0 0 18px!important;text-align:center!important;white-space:nowrap!important;color:#7dd3fc!important;font-size:clamp(21px,2.8vw,26px)!important;font-weight:850!important;letter-spacing:-.02em!important;line-height:1.2!important;text-shadow:0 0 22px rgba(56,189,248,.38)}#qcDevelopmentNoticeText .qc-notice-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}#qcDevelopmentNoticeText .qc-notice-item{display:flex;align-items:flex-start;gap:12px;padding:12px 14px;border-radius:14px;background:rgba(30,41,59,.48);border:1px solid rgba(148,163,184,.15);transition:transform .2s ease,border-color .2s ease,background .2s ease,box-shadow .2s ease}#qcDevelopmentNoticeText .qc-notice-item:hover{transform:translateY(-2px);border-color:rgba(56,189,248,.52);background:rgba(30,41,59,.78);box-shadow:0 10px 26px rgba(14,165,233,.18)}#qcDevelopmentNoticeText .qc-notice-num{min-width:34px;height:34px;border-radius:10px;background:linear-gradient(145deg,rgba(56,189,248,.24),rgba(14,165,233,.08));border:1px solid rgba(125,211,252,.4);box-shadow:0 0 12px rgba(56,189,248,.18);display:grid;place-items:center;font:850 13px/1 Inter,system-ui,sans-serif;font-variant-numeric:tabular-nums;color:#7dd3fc;letter-spacing:.03em;flex:none;margin-top:1px}#qcDevelopmentNoticeText .qc-notice-copy{font-size:13px;line-height:1.5;color:#cbd5e1}#qcDevelopmentNoticeText .qc-notice-copy strong{display:block;color:#f1f5f9;font-size:13.5px;margin-bottom:2px}#qcDevelopmentNoticeText a{color:#7dd3fc!important;text-decoration:underline;text-underline-offset:3px;font-weight:800}#qcDevelopmentNotice .qc-notice-dontshow{display:inline-flex;align-items:center;justify-self:start;gap:8px;margin:0;color:#cbd5e1;font-size:12.5px;font-weight:650;cursor:pointer;user-select:auto!important;-webkit-user-select:auto!important}#qcDevelopmentNotice .qc-notice-dontshow input{width:16px;height:16px;margin:0;accent-color:#7dd3fc;cursor:pointer;user-select:auto!important;-webkit-user-select:auto!important}#qcDevelopmentNotice .qc-notice-actions{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:14px;margin:16px 0 0;padding-top:15px;border-top:1px solid rgba(148,163,184,.18)}#qcDevelopmentNotice .qc-notice-contact{justify-self:end;color:#cbd5e1;font-size:12.5px;font-weight:650;text-align:right;white-space:nowrap}#qcDevelopmentNotice .qc-notice-contact a{color:#7dd3fc!important;font-weight:800;text-decoration:underline;text-underline-offset:3px}#qcDevelopmentNotice .qc-notice-close{display:flex;align-items:center;justify-content:center;justify-self:center;position:static;margin:0;min-width:170px;min-height:44px;padding:0 44px;border:0!important;outline:none!important;border-radius:12px;background:linear-gradient(135deg,#38bdf8,#0284c7);color:#04101d;font-size:14px;font-weight:900;cursor:pointer;box-shadow:0 8px 24px rgba(14,165,233,.36);transition:transform .18s ease,box-shadow .18s ease,filter .18s ease}#qcDevelopmentNotice .qc-notice-close:hover{filter:brightness(1.08);box-shadow:0 10px 30px rgba(56,189,248,.5);transform:translateY(-1px)}#qcDevelopmentNotice .qc-notice-close:active{transform:translateY(0)}#qcDevelopmentNotice .qc-notice-offline{margin:0 0 13px;padding:10px 13px;border:1px solid #38516f;border-radius:11px;background:#1a2638;color:#dbeafe;font-size:13px;font-weight:700}@media(max-width:680px){#qcDevelopmentNotice{padding:10px!important}#qcDevelopmentNotice section{width:100%!important;max-height:calc(100dvh - 20px)!important;padding:18px 14px!important;border-radius:17px!important}#qcDevelopmentNoticeTitle{font-size:20px!important;margin-bottom:14px!important}#qcDevelopmentNoticeText .qc-notice-grid{grid-template-columns:1fr;gap:8px}#qcDevelopmentNotice .qc-notice-actions{grid-template-columns:1fr;justify-items:center;margin-top:14px;padding-top:13px;gap:11px}#qcDevelopmentNotice .qc-notice-dontshow,#qcDevelopmentNotice .qc-notice-contact{justify-self:center;text-align:center}#qcDevelopmentNotice .qc-notice-close{width:min(100%,260px);min-width:0;padding:0 32px}}';
    const title=document.createElement('h2');title.id='qcDevelopmentNoticeTitle';title.textContent='Thông báo !';
    const body=document.createElement('div');body.id='qcDevelopmentNoticeText';
    const dontShowLabel=document.createElement('label');dontShowLabel.className='qc-notice-dontshow';
    const dontShow=document.createElement('input');dontShow.type='checkbox';dontShow.id='qcNoticeDontShowToday';
    dontShowLabel.append(dontShow,document.createTextNode('Không hiển thị trong 1 ngày'));
    const close=document.createElement('button');close.type='button';close.className='qc-notice-close';close.textContent='Đã hiểu & Bắt đầu';
    close.addEventListener('click',()=>{if(dontShow.checked){try{localStorage.setItem('qc-development-notice-snooze-until',String(Date.now()+86400000));}catch(e){}}panel.style.pointerEvents='none';panel.style.transition='opacity .22s ease';card.style.transition='transform .22s ease,opacity .22s ease';panel.style.opacity='0';card.style.transform='scale(.93) translateY(8px)';card.style.opacity='0';setTimeout(()=>panel.remove(),230);});
    const contactWrap=document.createElement('span');contactWrap.className='qc-notice-contact';
    const contactMail=document.createElement('a');contactMail.href='mailto:hosu2k9@gmail.com';contactMail.textContent='hosu2k9@gmail.com';
    contactWrap.append(document.createTextNode('Liên hệ: '),contactMail);
    const actions=document.createElement('div');actions.className='qc-notice-actions';actions.append(dontShowLabel,close,contactWrap);card.append(title,body,actions);panel.append(style,card);document.body.append(panel);if(typeof qcAttachSmartBorderGlow==='function')qcAttachSmartBorderGlow(card);
    close.focus({preventScroll:true});
  }
  const title=panel.querySelector('#qcDevelopmentNoticeTitle');
  const body=panel.querySelector('#qcDevelopmentNoticeText');body.replaceChildren();
  if(title){title.textContent='Lời ngỏ từ Quiz Craft ✨';title.style.setProperty('color','#7dd3fc','important');}
  const cardsData=[
    ['01','Miễn phí 100% & Không quảng cáo','Cam kết miễn phí mọi tính năng và tuyệt đối không chèn quảng cáo ở hiện tại lẫn tương lai.'],
    ['02','Dự án cá nhân tâm huyết','Web do một mình tác giả phát triển nên đôi lúc xử lý hơi chậm, mong thầy/cô kiên nhẫn thao tác.'],
    ['03','Giữ kết nối mạng ổn định','Nên soạn đề khi có Internet để đồng bộ mã đề, bảng điểm và không đóng tab khi đang tải tệp.'],
    ['04','Tự động dọn dẹp sau 30 ngày','Mọi đề thi (Link, QR, bảng điểm) và tài khoản khách sẽ tự động xóa nếu 30 ngày liên tục không có người sử dụng.'],
    ['05','Hỗ trợ đa thiết bị & trình duyệt','Hoạt động mượt mà trên máy tính (Chrome, Edge, Cốc Cốc), điện thoại Android và iPhone / iPad (Safari).'],
    ['06','Văn minh & Bản quyền','Tôn trọng quyền riêng tư, bản quyền học liệu và sử dụng nền tảng đúng mục đích giáo dục lành mạnh.']
  ];
  const grid=document.createElement('div');grid.className='qc-notice-grid';
  cardsData.forEach(([num,head,desc])=>{
    const item=document.createElement('div');item.className='qc-notice-item';
    item.innerHTML=`<div class="qc-notice-num">${num}</div><div class="qc-notice-copy"><strong>${head}</strong><span>${desc}</span></div>`;
    grid.append(item);
  });
  body.append(grid);
  const supportNote=document.createElement('p');
  supportNote.style.cssText='margin:18px 0 0;padding-top:14px;border-top:1px dashed rgba(148,163,184,.22);text-align:center;font-size:13.5px;line-height:1.6;color:#e2e8f0';
  const supportBold=document.createElement('strong');supportBold.style.color='#fde047';supportBold.textContent='🧋 Tiếp sức & Hỗ trợ: ';
  const supportLink=document.createElement('a');supportLink.href='#';supportLink.textContent='mời tác giả một ly trà sữa';supportLink.addEventListener('click',e=>{e.preventDefault();const qrFull='https://hxcyjzjzkjxkaodrxlvm.'+'supabase.co/storage/v1/object/sign/donate/donate.jpg?token=eyJraWQiOiI5ODQzNTYyZi1iYTM2LTQyYTgtYmZhNi1hYzM3OTJmYzI1YzQiLCJhbGciOiJFUzI1NiJ9.'+'eyJ1cmwiOiJkb25hdGUvZG9uYXRlLmpwZyIsInNjb3BlIjoiZG93bmxvYWQiLCJpYXQiOjE3OTYzOTkxMzcsImV4cCI6MzMzMzIzOTkxMzd9.'+'iiO9R-vRLVFl5wXsZCGpB_uThG1lMpKoIRrE4XTfaw3eFWyIZsuERPSLFQW93hBvi1Ur8eHN2DnUO0ijl-77LA';if(typeof openDonateQrZoomModal==='function'){openDonateQrZoomModal(qrFull);const zm=document.getElementById('qcQrZoomModal');if(zm)zm.style.zIndex='210000';}});
  const feedbackLink=document.createElement('a');feedbackLink.href='feedback.html';feedbackLink.target='_blank';feedbackLink.rel='noopener noreferrer';feedbackLink.textContent='feedback';
  supportNote.append(supportBold,document.createTextNode('Nếu thấy hữu ích, hãy '),supportLink,document.createTextNode(' nhé! Mọi ý kiến đóng góp xin gửi trực tiếp tại trang '),feedbackLink,document.createTextNode('.'));
  body.append(supportNote);
  if(reason==='offline'){const offlineNote=document.createElement('p');offlineNote.className='qc-notice-offline';offlineNote.textContent='Thiết bị đã mất kết nối internet liên tục hơn 5 phút. Một số chức năng trực tuyến hiện có thể tạm thời chưa hoạt động.';body.prepend(offlineNote);}
}
function qcInstallNoticeHandlers(){let offlineTimer=null,offlineSince=0;const startOfflineTimer=()=>{clearTimeout(offlineTimer);offlineSince=Date.now();offlineTimer=setTimeout(()=>{if(!navigator.onLine&&offlineSince&&Date.now()-offlineSince>=300000)qcShowDevelopmentNotice('offline');},300000);};window.addEventListener('offline',startOfflineTimer);window.addEventListener('online',()=>{clearTimeout(offlineTimer);offlineTimer=null;offlineSince=0;});if(!navigator.onLine)startOfflineTimer();let firstActionNoticeShown=false;setTimeout(()=>{if(!firstActionNoticeShown){firstActionNoticeShown=true;qcShowDevelopmentNotice('open');}},450);document.addEventListener('click',event=>{if(firstActionNoticeShown||event.target.closest('#qcDevelopmentNotice,input:not([type=button]):not([type=submit]),textarea,select,[contenteditable=true]'))return;if(event.target.closest('button,a,[role=button],.tab,.question-item,.quiz-option,.tf-toggle,.multi-check-item')){firstActionNoticeShown=true;setTimeout(()=>qcShowDevelopmentNotice('action'),0);}},true);}
function typeOf(q){return TYPES.includes(q?.type)?q.type:'multiple';}
function validMedia(value){const type=['image','video','audio'].includes(value?.type)?value.type:'none',url=String(value?.url||'');if(type==='none'||! /^(data:(image|video|audio)\/|https?:\/\/)/i.test(url))return{type:'none',url:''};const out={type,url};if(value?.qcAutoGeo===true)out.qcAutoGeo=true;return out;}
function cleanQuestionPrompt(value){return String(value??'').replace(/^\s*Câu\s*\d+\s*[:.)\-–—]?\s*/i,'').trim();}
function cleanOptionLabel(value,index){const text=String(value??'').trim(),letter=LETTERS[index];if(!letter)return text;const prefix=new RegExp('^(?:'+letter+'\\s*[.:：-]\\s*|\\('+letter+'\\)\\s*|'+letter+'\\)\\s*)+','i');return text.replace(prefix,'').trim();}
function hasChoice(text,media){return Boolean(String(text||'').trim()||validMedia(media).url);}
function normalize(q){
  const type=typeOf(q), media=validMedia(q.media), prompt=cleanQuestionPrompt(q.prompt), levelRaw=String(q.level||'').trim(), level=levelKey(levelRaw)||levelRaw, explanation=String(q.explanation||'').trim(), missingAnswer=!!q.missingAnswer;
  q={...q,missingAnswer,explanationMedia:(Array.isArray(q.explanationMedia)?q.explanationMedia:[]).map(validMedia).filter(x=>x.url),mediaItems:(Array.isArray(q.mediaItems)?q.mediaItems:[]).map(validMedia).filter(x=>x.url)};
  if(type==='multiple'){
    const opts=Array.isArray(q.options)?q.options.slice(0,4):[],
          medias=Array.isArray(q.optionMedia)?q.optionMedia:[], exps=Array.isArray(q.explanations)?q.explanations:[],
          original=opts.map((text,i)=>({text:cleanOptionLabel(text,i),media:validMedia(medias[i]),explanation:String(exps[i]||'').trim(),originalIndex:i})),
          selectedIndex=Number(q.answer),
          slots=original.filter(x=>hasChoice(x.text,x.media));
    const selected=slots.findIndex(x=>x.originalIndex===selectedIndex);
    return {...q,type,level,prompt,options:slots.map(x=>x.text),optionMedia:slots.map(x=>x.media),
      explanations:slots.map(x=>x.explanation),media,explanation,
      answer:selected>=0?selected:(missingAnswer?-1:0)};
  }
  if(type==='truefalse'){
    const raw=Array.isArray(q.statements)?q.statements:[];
    const statements=Array.from({length:4},(_,i)=>({text:String(raw[i]?.text||'').trim(),correct:(missingAnswer&&raw[i]?.correct==null)?null:!!raw[i]?.correct,media:(Array.isArray(raw[i]?.media)?raw[i].media:[]).map(validMedia).filter(x=>x.url)}));
    const explanationMedia=(Array.isArray(q.explanationMedia)?q.explanationMedia:[]).map(validMedia).filter(x=>x.url);
    return {...q,type,level,prompt,media,explanation,explanationMedia,statements,options:[],optionMedia:[],explanations:[],answer:''};
  }
  return {...q,type,level,prompt,options:[],optionMedia:[],explanations:[],media,answer:String(q.answer||'').trim(),explanation};
}
function valid(q){
  const hasVisual=Boolean(validMedia(q?.media).url||q?.geo3d);
  if(!q||(!String(q.prompt||'').trim()&&!hasVisual))return false;
  if(q.type==='multiple')return Array.isArray(q.options)&&q.options.length>=2&&Number.isInteger(q.answer)&&((q.answer>=0&&q.answer<q.options.length)||(q.missingAnswer&&q.answer===-1));
  if(q.type==='truefalse')return Array.isArray(q.statements)&&q.statements.filter(s=>String(s.text||'').trim()).length>=2;
  if(q.type==='short')return q.missingAnswer===true||Boolean(String(q.answer||'').trim());
  if(q.type==='essay')return Boolean(String(q.prompt||'').trim()||hasVisual);
  return false;
}
// Luôn chuẩn hóa trước khi xác định đề có nội dung xuất được hay không.
// Điều này cũng xử lý các dự án cũ có cấu trúc câu hỏi chưa đầy đủ.
function exportableQuestionList(source){
  if(!Array.isArray(source))return [];
  return source.map(item=>{try{return normalize(item);}catch(error){return null;}}).filter(valid);
}
function projectSnapshot(){if(el.exportModal&&!el.exportModal.hidden&&typeof persistExportModalDraft==='function'){try{persistExportModalDraft();}catch(e){}}return {id:activeProjectId,name:projectName,questions:questions.map(normalize),meta,settings,excelData:qcGetLinkedExcelData()};}
function hydrateProject(p){activeProjectId=p.id;qcPersistActiveProjectId(activeProjectId);projectName=p.name||'Bộ câu hỏi';questions=Array.isArray(p.questions)?p.questions.map(normalize).filter(valid):[];meta={...meta,...(p.meta||{})};const savedSettings=p.settings||{};settings={...settings,assignmentId:'',assignmentOwnerId:'',projectKey:'',...savedSettings,lockMode:savedSettings.lockMode|| (savedSettings.lockAt||savedSettings.lockedUntil?'LOCKED':'UNLOCKED'),lockAt:savedSettings.lockAt||savedSettings.lockedUntil||'',points:{...settings.points,...(savedSettings.points||{})}};if(p.excelData&&p.excelData.rosters&&Object.keys(p.excelData.rosters).length){try{const tid=currentTeacherSession()?.teacherId||'default';const cur=qcGetLinkedExcelData();localStorage.setItem('qc-teacher-class-rosters-v1:'+tid,JSON.stringify({...p.excelData.rosters,...cur.rosters}));localStorage.setItem('qc-teacher-student-extras-v1:'+tid,JSON.stringify({data:{...p.excelData.extras,...cur.extras}}));}catch(e){}}}
function renderProjects(){if(!el.projectSelect)return;el.projectSelect.replaceChildren();const list=projects.some(p=>p.id===activeProjectId)?projects:[{id:activeProjectId,name:projectName||'Bộ câu hỏi mới'},...projects];list.forEach(p=>{const o=document.createElement('option');o.value=p.id;o.textContent='📁 '+(p.name||'Bộ câu hỏi mới');el.projectSelect.append(o);});el.projectSelect.value=activeProjectId;}

