window.QUIZ_CRAFT_CONFIG = {
  publicBaseUrl: "https://hovsu2009.github.io/quiz-craft/",
  googleClientId: "1022743693150-iqbubi61vfgttq40dcna820dc3jtgmlt" + ".apps.googleusercontent.com",
  clusters: {
    acc1: {
      url: "https://" + "txqwxixrwjjygmqptwdx" + ".supabase.co",
      key: "sb_publishable_DnFpnLBXuLgPomrtBlpSVw_s4b0EALw",
      gas: "https://" + "script.google.com/macros/s/AKfycby6J6IC8WALz395L_BQg0ADeFN2NKaoGB_0n8lBK32gkCvaMx2x2wWWIwcQuWegMVt6" + "/exec"
    },
    acc2: {
      url: "https://" + "dcltyrzlvtmyvrqccnys" + ".supabase.co",
      key: "sb_publishable_GO7Vr6Jf9RBi83796BgAQQ_H3GIPZvM",
      gas: "https://" + "script.google.com/macros/s/AKfycbz4-HE1yzWcQDArkTB-rifeiVUykWPPeFjhGfCZTpycZdh5GRmMkn5W1Phyy8hNdk03" + "/exec"
    },
    acc3: {
      url: "https://" + "wfduvtnvgmklnwoqofgn" + ".supabase.co",
      key: "sb_publishable_YaGmnSytCJj_a7jkWrivmQ_EZ8FjC_x",
      gas: "https://" + "script.google.com/macros/s/AKfycbys6Hvd1jbbXliGsKuGJvLKgUDOgYlA-gLpQh8m01PaWgY3hImDdsRYJlqYrwQLOXC9" + "/exec"
    },
    acc4: {
      url: "https://" + "bxdeafjozovyzotckqnj" + ".supabase.co",
      key: "sb_publishable_0TYrZE6yob5m33ISyT1LIw_bYDyGgfu",
      gas: "https://" + "script.google.com/macros/s/AKfycbzwxRW3T2x08lrWrm3gNGgcJ_nV9ufH-v9CLOZBoFS2nvljVNbmQBh0Osk8rdYI_DCerA" + "/exec"
    },
    acc5: {
      url: "https://" + "wtzwkrawvqtisegxypbs" + ".supabase.co",
      key: "sb_publishable__I9TJl9tCy8hx4U_9hZbDA_8xkjQmwT",
      gas: "https://" + "script.google.com/macros/s/AKfycbw9lckkjksX0G152cowXcpabszF2eLEOozNwcopROidPaRRqBnTWqqVI8fp3UU7LJnKNQ" + "/exec"
    },
    acc6: {
      url: "https://" + "hxcyjzjzkjxkaodrxlvm" + ".supabase.co",
      key: "sb_publisha ble_Q6T4cyYP1S00zNjbU-5nEQ_kEePXGyC",
      gas: "https://" + "script.google.com/macros/s/AKfycbzFm4SX2kMTfUB4OGUETijdzGoiNR_LBQY-3f3mTbHaHbhyLTmVR14vo25_4Q5_qJYu" + "/exec"
    }
  }
};

window.QC_ROUTER = (function() {
  var cfg = window.QUIZ_CRAFT_CONFIG.clusters;
  var mainClusters = ["acc1", "acc2", "acc3", "acc4", "acc5"];

  function hashStr(str) {
    var s = String(str || "default").toLowerCase().trim(), h = 0;
    for (var i = 0; i < s.length; i++) {
      h = ((h << 5) - h) + s.charCodeAt(i);
      h |= 0;
    }
    return Math.abs(h);
  }

  return {
    getClusterByKey: function(key) {
      return cfg[mainClusters[hashStr(key) % 5]] || cfg.acc1;
    },
    getAllMainClusters: function() {
      return mainClusters.map(function(k) { return cfg[k]; });
    },
    getCommunityCluster: function() { return cfg.acc6; },
    getGasList: function() {
      var start = Math.floor(Math.random() * mainClusters.length);
      var list = [cfg.acc6.gas];
      for (var i = 0; i < mainClusters.length; i++) {
        list.push(cfg[mainClusters[(start + i) % mainClusters.length]].gas);
      }
      return list;
    }
  };
})();
