window.QUIZ_CRAFT_CONFIG = {
  // Tùy chọn: API key Google (giới hạn theo tên miền, chỉ bật Drive API) để học sinh mở đề nhanh hơn
  googleDriveApiKey: "",
  publicBaseUrl: "https://hovsu2009." + "github.io/quiz-craft/",
  googleClientId: "1022743693150-iqbubi61vfgttq40dcna820dc3jtgmlt" + ".apps.googleusercontent.com",
  fastGateways: [
    "https://quiz-craft.hosu2k9" + ".workers.dev",
    "https://quiz-craft-five" + ".vercel.app/api/gateway",
    "https://hxcyjzjzkjxkaodrxlvm" + ".supabase.co/functions/v1/qc-api"
  ],
  clusters: {
    acc1: {
      url: "https://" + "txqwxixrwjjygmqptwdx" + ".supabase.co",
      key: "sb_publishable_DnFpnLBXuLgPomrtBlpSVw_s4b0EALw",
      gas: "https://script." + "google.com" + "/macros/s/AKfycby6J6IC8WALz395L_BQg0ADeFN2NKaoGB_0n8lBK32gkCvaMx2x2wWWIwcQuWegMVt6/exec"
    },
    acc2: {
      url: "https://" + "dcltyrzlvtmyvrqccnys" + ".supabase.co",
      key: "sb_publishable_GO7Vr6Jf9RBi83796BgAQQ_H3GIPZvM",
      gas: "https://script." + "google.com" + "/macros/s/AKfycbz4-HE1yzWcQDArkTB-rifeiVUykWPPeFjhGfCZTpycZdh5GRmMkn5W1Phyy8hNdk03/exec"
    },
    acc3: {
      url: "https://" + "wfduvtnvgmklnwoqofgn" + ".supabase.co",
      key: "sb_publishable_YaGmnSytCJj_a7jkWrivmQ_EZ8FjC_x",
      gas: "https://script." + "google.com" + "/macros/s/AKfycbys6Hvd1jbbXliGsKuGJvLKgUDOgYlA-gLpQh8m01PaWgY3hImDdsRYJlqYrwQLOXC9/exec"
    },
    acc4: {
      url: "https://" + "bxdeafjozovyzotckqnj" + ".supabase.co",
      key: "sb_publishable_0TYrZE6yob5m33ISyT1LIw_bYDyGgfu",
      gas: "https://script." + "google.com" + "/macros/s/AKfycbzwxRW3T2x08lrWrm3gNGgcJ_nV9ufH-v9CLOZBoFS2nvljVNbmQBh0Osk8rdYI_DCerA/exec"
    },
    acc5: {
      url: "https://" + "wtzwkrawvqtisegxypbs" + ".supabase.co",
      key: "sb_publishable__I9TJl9tCy8hx4U_9hZbDA_8xkjQmwT",
      gas: "https://script." + "google.com" + "/macros/s/AKfycbw9lckkjksX0G152cowXcpabszF2eLEOozNwcopROidPaRRqBnTWqqVI8fp3UU7LJnKNQ/exec"
    },
    acc6: {
      url: "https://" + "hxcyjzjzkjxkaodrxlvm" + ".supabase.co",
      key: "sb_publishable_Q6T4cyYP1S00zNjbU-5nEQ_kEePXGyC",
      gas: "https://script." + "google.com" + "/macros/s/AKfycbzFm4SX2kMTfUB4OGUETijdzGoiNR_LBQY-3f3mTbHaHbhyLTmVR14vo25_4Q5_qJYu/exec"
    },
    acc7: {
      url: "https://" + "vvgtjfkusvueztrqyuya" + ".supabase.co",
      key: "sb_publishable_GBLkU8KQRGuu4PoZlBV_Zw_G9IGMQ4J",
      gas: "https://script." + "google.com" + "/macros/s/AKfycbxrwBfl1-hIyrXZvc2FZX7VXClEy2faYj3HOXfujVzv_e-agr77LLj9T0BvwK6AqoWQzw/exec"
    }
  }
};

window.QC_ROUTER = (function() {
  var cfg = window.QUIZ_CRAFT_CONFIG.clusters;
  var mainClusters = ["acc1", "acc2", "acc3", "acc4", "acc5"];
  var CACHE_KEY = "qc_fastest_gateway_v1";
  var CACHE_TTL = 10 * 60 * 1000;

  function hashStr(str) {
    var s = String(str || "default").toLowerCase().trim(), h = 0;
    for (var i = 0; i < s.length; i++) {
      h = ((h << 5) - h) + s.charCodeAt(i);
      h |= 0;
    }
    return Math.abs(h);
  }

  function getLegacyGasList() {
    var start = Math.floor(Math.random() * mainClusters.length);
    var list = [cfg.acc6.gas];
    for (var i = 0; i < mainClusters.length; i++) {
      list.push(cfg[mainClusters[(start + i) % mainClusters.length]].gas);
    }
    return list;
  }

  function getFastGateways() {
    var list = window.QUIZ_CRAFT_CONFIG.fastGateways;
    return Array.isArray(list) ? list.filter(Boolean) : [];
  }

  async function measureFastestGateway() {
    var fastList = getFastGateways();
    if (!fastList.length) return null;

    var probes = fastList.map(async function(url) {
      var ctrl = new AbortController();
      var timer = setTimeout(function() { ctrl.abort(); }, 3000);
      try {
        var sep = url.indexOf("?") >= 0 ? "&" : "?";
        var res = await fetch(url + sep + "action=health", {
          method: "GET",
          signal: ctrl.signal,
          cache: "no-store"
        });
        clearTimeout(timer);
        if (!res.ok) throw new Error("HTTP " + res.status);
        var data = await res.json();
        if (!data || data.ok === false) throw new Error("Unhealthy");
        return url;
      } catch (e) {
        clearTimeout(timer);
        throw e;
      }
    });

    try {
      var t0 = performance.now();
      var winner = await Promise.any(probes);
      var pingMs = Math.round(performance.now() - t0);
      sessionStorage.setItem(CACHE_KEY, JSON.stringify({ url: winner, ping: pingMs, time: Date.now() }));
      console.info("[QC_ROUTER] Trạm nhanh nhất:", winner, "(" + pingMs + "ms)");
      return winner;
    } catch (e) {
      console.warn("[QC_ROUTER] 3 trạm mới bận, chuyển sang dùng GAS dự phòng.");
      return fastList[0];
    }
  }

  measureFastestGateway();

  return {
    getClusterByKey: function(key) {
      return cfg[mainClusters[hashStr(key) % 5]] || cfg.acc1;
    },
    getAllMainClusters: function() {
      return mainClusters.map(function(k) { return cfg[k]; });
    },
    getCommunityCluster: function() { return cfg.acc6; },
    getStudyCluster: function() { return cfg.acc7 || cfg.acc6; },
    getGasList: function() {
      var fastList = getFastGateways();
      var legacyList = getLegacyGasList();
      try {
        var raw = sessionStorage.getItem(CACHE_KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && parsed.url && (Date.now() - parsed.time < CACHE_TTL) && fastList.indexOf(parsed.url) >= 0) {
            var orderedFast = [parsed.url].concat(fastList.filter(function(u) { return u !== parsed.url; }));
            return orderedFast.concat(legacyList);
          }
        }
      } catch (e) {}
      measureFastestGateway();
      return fastList.concat(legacyList);
    },
    warmup: measureFastestGateway
  };
})();
