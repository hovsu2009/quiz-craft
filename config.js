window.QUIZ_CRAFT_CONFIG = {
  googleClientId: "1022743693150-iqbubi61vfgttq40dcna820dc3jtgmlt" + ".apps.googleusercontent.com",
  clusters: {
    acc1: {
      url: "https://" + "txqwxixrwjjygmqptwdx" + ".supabase.co",
      key: "sb_publishable_DnFpnLBXuLgPomrtBlpSVw_s4b0EALw",
      gas: "https://" + "script.google.com/macros/s/AKfycbzgTe0wIrv172hFxFE75VQyGz8l_zHXg0Gz6cqhJBx8I22ZZs6CJrMtE7Myer0ulJpKlg" + "/exec"
    },
    acc2: {
      url: "https://" + "dcltyrzlvtmyvrqccnys" + ".supabase.co",
      key: "sb_publishable_GO7Vr6Jf9RBi83796BgAQQ_H3GIPZvM",
      gas: "https://" + "script.google.com/macros/s/AKfycbwW45FTqDIZwxhvwXq213Iwi07yEtbq3ahW1er3vaQ5D5P3uoMsPH8sx7a8GD1AhMseEg" + "/exec"
    },
    acc3: {
      url: "https://" + "wfduvtnvgmklnwoqofgn" + ".supabase.co",
      key: "sb_publishable_YaGmnSytCJj_a7jkWrivmQ_EZ8FjC_x",
      gas: "https://" + "script.google.com/macros/s/AKfycby0KRtyVpdWM4CZ9_IWuriSeVYLAi9ju4LDMnQM0HFN_2psyE5J2JT32p0xEnHBTQ4O" + "/exec"
    },
    acc4: {
      url: "https://" + "bxdeafjozovyzotckqnj" + ".supabase.co",
      key: "sb_publishable_0TYrZE6yob5m33ISyT1LIw_bYDyGgfu",
      gas: "https://" + "script.google.com/macros/s/AKfycbzUvFQa9Grp28zwtQV9AoUHLLtsNZ8kMVDWIxp0yfZxPOtxY3jPa5oC_RYGGia11ug" + "/exec"
    },
    acc5: {
      url: "https://" + "wtzwkrawvqtisegxypbs" + ".supabase.co",
      key: "sb_publishable__I9TJl9tCy8hx4U_9hZbDA_8xkjQmwT",
      gas: "https://" + "script.google.com/macros/s/AKfycbwyIL_wfJ8nGGFhu-wNq61KMS_Q9JbA8rT37uKvB9INh2dxKYElskViImAK0nNkMnnr" + "/exec"
    },
    acc6: {
      url: "https://" + "hxcyjzjzkjxkaodrxlvm" + ".supabase.co",
      key: "sb_publishable_Q6T4cyYP1S00zNjbU-5nEQ_kEePXGyC",
      gas: "https://" + "script.google.com/macros/s/AKfycbwvx6fLug_87jVA2sLW2aMJmhuRXXwd69kTptRkXcK9Gi4vXPewBcQjt4Q1OfJNZUiM-A" + "/exec"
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
