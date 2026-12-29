/* ============================================================
   Quiz Craft — Điểm vào cuối cùng: xử lý mã QR và gọi boot khi DOM sẵn sàng
   Phần 12 / 12. Nạp theo đúng thứ tự trong README.md.
   ============================================================ */

document.addEventListener('DOMContentLoaded',async()=>{
  if(location.hash.startsWith('#qcqr=')){
    try{
      const pkg=JSON.parse(decodeURIComponent(location.hash.slice(6)));
      history.replaceState(null,'',location.pathname);
      const qList=(pkg.q||[]).map((x,i)=>normalize({
        id:'qr-'+i,type:x.t||'multiple',level:x.l||'',prompt:x.p||'',
        options:x.o||[],answer:x.a,explanations:x.e||[],explanation:x.ex||'',
        statements:Array.isArray(x.s)?x.s.map(st=>({text:st[0],correct:!!st[1]})):[]
      }));
      const rawHtml=await (async()=>{
        const prevTeacher=window.quizCraftSession;
        window.quizCraftSession={teacherId:'QR-MODE',name:pkg.tn||'Giáo viên',role:'GIAOVIEN'};
        // Dựng trực tiếp giao diện học sinh không cần gọi server
        const cfg={points:pkg.p||settings.points,maxScore:pkg.m||10,duration:pkg.d||0,answerReveal:pkg.r||'submit',allowRetake:!!pkg.rt,shuffle:!!pkg.sh,antiCheat:!!pkg.ac,antiScreenshot:!!pkg.ss,antiScreenshotWatermark:!!pkg.wm,antiScreenshotSpotlight:!!pkg.sp,classCode:pkg.c||'',teacherDisplayName:pkg.tn||''};
        return {qList,cfg,title:pkg.n||'Bài thi Quiz Craft'};
      })();
      activeProjectId='qr-preview-'+Date.now();
      projectName=rawHtml.title;
      questions=rawHtml.qList;
      meta={title:rawHtml.title,description:''};
      settings={...settings,...rawHtml.cfg};
      await boot();
      view('quiz');
      toast('Đã mở bài thi từ mã QR! Chúc bạn làm bài tốt 🌟');
      return;
    }catch(e){console.warn(e);}
  }
  boot().catch(()=>toast(t('errors.loadFailed')));
});

