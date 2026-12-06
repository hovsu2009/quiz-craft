
  window._QC_ALL_KW = [];
  function qcPushKw() {
    if (typeof QC_KEYWORDS === 'string' && QC_KEYWORDS.trim()) {
      window._QC_ALL_KW.push(QC_KEYWORDS);
      window.QC_KEYWORDS = '';
    }
  }
