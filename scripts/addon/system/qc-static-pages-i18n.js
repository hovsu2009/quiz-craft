/* Quiz Craft · Shared language control for static information pages. */
(() => {
  'use strict';
  const KEY = 'qc-i18n-current-v1';
  const LANGS = [
    ['vi_VN', '🇻🇳 Tiếng Việt'], ['en_US', '🇬🇧 English'],
    ['zh_CN', '🇨🇳 中文'], ['ja_JP', '🇯🇵 日本語'], ['ko_KR', '🇰🇷 한국어']
  ];
  const common = {
    vi_VN: ['Trang chủ','Điều khoản','Hướng dẫn','Giới thiệu','Ủng hộ','Ngôn ngữ'],
    en_US: ['Home','Terms','Guide','About','Support','Language'],
    zh_CN: ['主页','条款','指南','关于','支持','语言'],
    ja_JP: ['ホーム','利用規約','ガイド','概要','支援','言語'],
    ko_KR: ['홈','이용 약관','안내','소개','후원','언어']
  };
  const pages = {
    'guide.html': {
      title:['Hướng dẫn sử dụng','User Guide','使用指南','使い方ガイド','사용 안내'],
      hero:['Từ lúc tạo câu hỏi, thiết lập bài tập đến khi học sinh nộp bài và giáo viên xem thống kê — tất cả trong một quy trình.','From creating questions and configuring assignments to student submissions and teacher analytics — all in one workflow.','从创建题目、设置作业到学生提交和教师查看统计，整个流程一站完成。','問題作成から課題設定、生徒の提出、教師の分析までを一つの流れで行えます。','문항 제작과 과제 설정부터 학생 제출 및 교사 통계 확인까지 하나의 흐름으로 진행합니다.'],
      heads:[
        ['Bắt đầu với Quiz Craft','Getting started with Quiz Craft','开始使用 Quiz Craft','Quiz Craft を始める','Quiz Craft 시작하기'],
        ['Dành cho giáo viên: tạo bộ câu hỏi','For teachers: create a question set','教师：创建题库','教師向け：問題セットの作成','교사용: 문항 세트 만들기'],
        ['Thêm câu hỏi','Add questions','添加题目','問題を追加する','문항 추가'],
        ['Nhập đề bằng AI hoặc JSON','Import with AI or JSON','使用 AI 或 JSON 导入试卷','AI または JSON で問題を取り込む','AI 또는 JSON으로 시험 가져오기'],
        ['Thiết lập bài tập trước khi xuất','Configure an assignment before exporting','导出前设置作业','書き出す前に課題を設定する','내보내기 전 과제 설정'],
        ['Xem thống kê và Sổ điểm Excel ( stats.html )','View statistics and the Excel gradebook ( stats.html )','查看统计数据和 Excel 成绩册 ( stats.html )','統計と Excel 成績表を見る ( stats.html )','통계 및 Excel 성적표 보기 ( stats.html )'],
        ['Dành cho học sinh: làm bài','For students: take an assignment','学生：完成作业','生徒向け：課題に回答する','학생용: 과제 풀기'],
        ['Khi một tệp có nhiều đề','When one file contains multiple exams','一个文件包含多份试卷时','1つのファイルに複数の問題がある場合','한 파일에 여러 시험이 있을 때'],
        ['Lưu trữ Google Drive, sao lưu và chuyển máy','Google Drive storage, backup, and device transfer','Google Drive 存储、备份和设备迁移','Google Drive 保存・バックアップ・端末移行','Google Drive 저장, 백업 및 기기 이동'],
        ['Một số vấn đề thường gặp','Common issues','常见问题','よくある問題','자주 발생하는 문제']
      ]
    },
    'about.html': {
      title:['Giới thiệu Quiz Craft','About Quiz Craft','关于 Quiz Craft','Quiz Craft について','Quiz Craft 소개'],
      hero:['Quiz Craft là nền tảng hỗ trợ tạo câu hỏi, xây dựng bài tập và tổ chức hoạt động làm bài trực tuyến.','Quiz Craft helps users create questions, build assignments, and run online learning activities.','Quiz Craft 是一个用于创建题目、构建作业和组织在线答题活动的平台。','Quiz Craft は、問題作成・課題構築・オンライン学習活動を支援するプラットフォームです。','Quiz Craft는 문항 제작, 과제 구성 및 온라인 학습 활동을 지원하는 플랫폼입니다.'],
      heads:[
        ['Mục tiêu của Quiz Craft','Quiz Craft goals','Quiz Craft 的目标','Quiz Craft の目標','Quiz Craft의 목표'],
        ['Các tính năng chính','Key features','主要功能','主な機能','주요 기능'],
        ['Cơ chế lưu trữ thông minh & Riêng tư','Smart storage and privacy','智能存储与隐私','スマートな保存とプライバシー','스마트 저장 및 개인정보 보호'],
        ['Giá trị cốt lõi','Core values','核心价值','コアバリュー','핵심 가치'],
        ['+ Trợ lý dựng Hình học 2D/3D & Đồ thị hàm số','+ 2D/3D geometry and function-graph assistant','+ 2D/3D 几何与函数图像助手','+ 2D/3D 図形・関数グラフアシスタント','+ 2D/3D 기하 및 함수 그래프 도우미'],
        ['Định hướng phát triển & Cam kết không quảng cáo','Roadmap and no-ad commitment','发展方向与无广告承诺','開発方針と広告なしの約束','개발 방향 및 광고 없는 운영 약속'],
        ['Kết nối với Quiz Craft','Connect with Quiz Craft','联系 Quiz Craft','Quiz Craft へのお問い合わせ','Quiz Craft에 연락하기']
      ]
    },
    'terms.html': {
      title:['Điều khoản sử dụng','Terms of Use','使用条款','利用規約','이용 약관'],
      hero:['Những nguyên tắc cơ bản giúp Quiz Craft là môi trường tạo đề và làm bài rõ ràng, an toàn, tôn trọng nội dung và quyền riêng tư của mọi người.','These principles help keep Quiz Craft clear, safe, and respectful of content and privacy.','这些基本原则旨在让 Quiz Craft 成为清晰、安全并尊重内容与隐私的环境。','Quiz Craft を明確で安全な環境にし、コンテンツとプライバシーを尊重するための基本原則です。','Quiz Craft를 명확하고 안전하게 운영하며 콘텐츠와 개인정보를 존중하기 위한 기본 원칙입니다.'],
      heads:[
        ['Phạm vi áp dụng','Scope','适用范围','適用範囲','적용 범위'],['Tài khoản và thông tin đăng nhập','Accounts and sign-in information','账户与登录信息','アカウントとログイン情報','계정 및 로그인 정보'],['Quy tắc sử dụng','Usage rules','使用规则','利用ルール','사용 규칙'],['Nội dung câu hỏi và tài liệu','Questions and materials','题目与材料','問題と教材','문항 및 자료'],['Trách nhiệm của giáo viên/người tạo đề','Teacher and exam creator responsibilities','教师/试卷创建者的责任','教師・問題作成者の責任','교사 및 시험 제작자의 책임'],['Trách nhiệm của học sinh/người làm bài','Student responsibilities','学生责任','生徒の責任','학생의 책임'],['Lưu trữ và dữ liệu','Storage and data','存储与数据','保存とデータ','저장 및 데이터'],['Dịch vụ của bên thứ ba','Third-party services','第三方服务','サードパーティサービス','타사 서비스'],['Độ chính xác và giới hạn dịch vụ','Accuracy and service limitations','准确性与服务限制','正確性とサービスの制限','정확성 및 서비스 제한'],['Quyền sở hữu','Ownership','所有权','所有権','소유권'],['Thay đổi điều khoản','Changes to these terms','条款变更','規約の変更','약관 변경'],['Liên hệ','Contact','联系','お問い合わせ','문의']
      ]
    },
    'support.html': {
      title:['Ủng hộ nhà phát triển','Support the developer','支持开发者','開発者を応援する','개발자 후원'],
      hero:['Quiz Craft được xây dựng và cải thiện qua thời gian. Mỗi lời góp ý, lần chia sẻ hay sự động viên của bạn đều là nguồn khích lệ quý giá.','Quiz Craft grows through ongoing work and feedback. Every suggestion, share, and kind message is valuable encouragement.','Quiz Craft 在持续建设与改进中成长。每一条建议、每一次分享和鼓励都十分珍贵。','Quiz Craft は継続的な開発と改善によって成長します。意見や共有、応援の言葉が大きな励みになります。','Quiz Craft는 지속적인 개발과 개선을 통해 성장합니다. 의견과 공유, 응원은 큰 힘이 됩니다.'],
      heads:[['Sự ủng hộ của bạn có ý nghĩa gì?','Why your support matters','您的支持意味着什么？','応援が大切な理由','후원이 중요한 이유'],['Bạn có thể đồng hành bằng cách nào?','How you can help','您可以如何参与？','どのように応援できますか？','어떻게 함께할 수 있나요?'],['Ủng hộ tài chính','Financial support','资金支持','金銭的な支援','금전 후원'],['Cảm ơn bạn đã đồng hành!','Thank you for being here!','感谢您的支持！','応援ありがとうございます！','함께해 주셔서 감사합니다!']]
    },
    'security.html': {
      title:['Vì sao cần xác minh người dùng?','Why user verification is needed','为什么需要验证用户？','ユーザー確認が必要な理由','사용자 확인이 필요한 이유'],
      hero:['Trước một số thao tác liên quan đến tài khoản và mã OTP, Quiz Craft cần kiểm tra tương tác cơ bản để hạn chế truy cập tự động bất thường.','Quiz Craft checks basic interactions before certain account and OTP actions to reduce unusual automated access.','在执行某些账户和 OTP 操作前，Quiz Craft 会进行基本交互检查，以减少异常自动访问。','アカウントや OTP に関する一部の操作の前に、異常な自動アクセスを抑えるため基本的な操作を確認します。','계정 및 OTP 관련 일부 작업 전에 비정상적인 자동 접근을 줄이기 위해 기본 상호작용을 확인합니다.'],
      heads:[['Vì sao có bước xác minh này?','Why this verification step?','为什么需要此验证步骤？','この確認ステップがある理由','이 확인 단계가 필요한 이유'],['QuizGuard hoạt động ra sao?','How QuizGuard works','QuizGuard 如何运作？','QuizGuard の仕組み','QuizGuard 작동 방식'],['Khi nào cần xác minh?','When verification is required','何时需要验证？','確認が必要な場合','확인이 필요한 경우'],['Thông tin nào được xử lý?','What information is processed?','会处理哪些信息？','処理される情報','처리되는 정보'],['Giới hạn của lớp bảo vệ','Protection limitations','保护机制的限制','保護機能の限界','보호 기능의 한계'],['Nếu không xác minh được thì sao?','What if verification fails?','如果无法验证怎么办？','確認できない場合','확인에 실패하면 어떻게 되나요?']]
    },
    'feedback.html': {
      title:['Đánh giá & Góp ý người dùng','User feedback and reviews','用户评价与反馈','ユーザー評価とフィードバック','사용자 평가 및 의견'],
      heads:[['Đăng nhập Quiz Craft','Sign in to Quiz Craft','登录 Quiz Craft','Quiz Craft にログイン','Quiz Craft 로그인']]
    },
    'stats.html': {
      title:['Quản lý điểm số & lớp học tập trung','Centralized grade and class management','集中管理成绩与班级','成績とクラスの一元管理','성적 및 학급 통합 관리'],
      heads:[['Đăng nhập Giáo viên','Teacher sign-in','教师登录','教師ログイン','교사 로그인'],['Sổ điểm tổng hợp','Gradebook overview','成绩汇总表','成績一覧','성적 종합표']]
    }
  };
  const page = (location.pathname.split('/').pop() || 'guide.html').toLowerCase();
  const data = pages[page];
  if (!data) return;
  const langIndex = code => Math.max(0, LANGS.findIndex(([c]) => c === code));
  const selected = () => { try { return localStorage.getItem(KEY) || 'vi_VN'; } catch (_) { return 'vi_VN'; } };
  const getMapText = (rows, source, index) => {
    const row = (rows || []).find(x => x[0] === source);
    return row ? row[index] : source;
  };
  const norm = el => (el.textContent || '').replace(/\s+/g, ' ').trim();
  function translatePage(code) {
    const index = langIndex(code);
    document.documentElement.lang = code.replace('_', '-');
    const h1 = document.querySelector('h1');
    if (h1 && data.title) h1.textContent = data.title[index];
    const heroP = document.querySelector('.hero > p, .about-hero p, .hero-panel > p');
    if (heroP && data.hero) heroP.textContent = data.hero[index];
    document.querySelectorAll('.nav a').forEach((a, i) => {
      if (i < 5) a.textContent = common[code][i];
    });
    document.querySelectorAll('.nav-bar .back-link').forEach(a => { if (code !== 'vi_VN') a.textContent = '← ' + common[code][0]; });
    document.querySelectorAll('h2').forEach(h => {
      const num = h.querySelector('.num');
      const source = num ? Array.from(h.childNodes).filter(n => n !== num).map(n=>n.textContent).join('').replace(/\s+/g,' ').trim() : norm(h).replace(/^\+\s*/, '+ ');
      const translated = getMapText(data.heads, source, index);
      if (num) { Array.from(h.childNodes).filter(n=>n!==num).forEach(n=>n.remove()); h.append(document.createTextNode(translated)); }
      else if (translated !== source) h.textContent = translated;
    });
    document.querySelectorAll('h3').forEach(h => {
      const source = norm(h); const translated = getMapText(data.heads3, source, index);
      if (translated !== source) h.textContent = translated;
    });
    const eyebrow = document.querySelector('.eyebrow');
    if (eyebrow) {
      const map = {
        'guide.html':['Bắt đầu thật dễ dàng','Getting started made easy','轻松开始','簡単に始めよう','쉽게 시작하기'],
        'about.html':['Một không gian học tập sáng tạo','A creative learning space','创意学习空间','創造的な学習空間','창의적인 학습 공간'],
        'terms.html':['Quy định & trách nhiệm','Rules and responsibilities','规则与责任','ルールと責任','규칙 및 책임'],
        'support.html':['Đồng hành cùng dự án','Support the project','与项目同行','プロジェクトを応援','프로젝트와 함께하기'],
        'security.html':['QuizGuard · Bảo vệ tài khoản','QuizGuard · Account protection','QuizGuard · 账户保护','QuizGuard · アカウント保護','QuizGuard · 계정 보호']
      }[page];
      if (map) eyebrow.textContent = map[index];
    }
    document.querySelectorAll('.side-label').forEach(el => { el.textContent = code==='vi_VN' ? 'Mục lục' : ({en_US:'Contents',zh_CN:'目录',ja_JP:'目次',ko_KR:'목차'}[code] || 'Contents'); });
    const title = data.title[index];
    document.title = title + ' · Quiz Craft';
  }
  function installSelector() {
    const host = document.querySelector('.nav') || document.querySelector('.nav-right') || document.querySelector('.top-actions');
    if (!host || document.getElementById('qcStaticLanguage')) return;
    const wrap = document.createElement('label'); wrap.className = 'qc-static-lang-wrap';
    wrap.setAttribute('aria-label', 'Language');
    const select = document.createElement('select'); select.id = 'qcStaticLanguage'; select.className = 'qc-static-lang';
    LANGS.forEach(([value, label]) => { const o=document.createElement('option');o.value=value;o.textContent=label;select.append(o); });
    select.value = selected(); select.addEventListener('change', () => { try { localStorage.setItem(KEY, select.value); } catch (_) {} translatePage(select.value); });
    wrap.append(select); host.append(wrap);
  }
  const css = document.createElement('style');
  css.textContent = '.qc-static-lang-wrap{display:inline-flex;align-items:center;flex:none;margin-left:6px}.qc-static-lang{min-height:36px;max-width:155px;padding:0 9px;border:1px solid rgba(148,163,184,.38);border-radius:10px;background:#15221d;color:#eefbf4;font:700 11px/1.2 system-ui,sans-serif;cursor:pointer}.qc-static-lang:focus{outline:2px solid #6ee7b7;outline-offset:2px}@media(max-width:560px){.qc-static-lang-wrap{margin:0 0 0 4px}.qc-static-lang{min-height:38px;max-width:135px}}';
  document.head.append(css);
  const start = () => { installSelector(); translatePage(selected()); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once:true}); else start();
})();
