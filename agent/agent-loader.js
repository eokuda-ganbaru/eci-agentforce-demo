/*
 * Agent ローダー
 * - agent-config.js の mode（または ?agent=）に応じて Agent を読み込む
 * - サイト側のボタンは data-agent-open="エントリーポイント名" を付けるだけで Agent を開ける
 * - ?debug=1 で研究用パネル（イベントログ・文脈・モード切替）を表示
 */
(function () {
  "use strict";
  var cfg = window.ECI_AGENT_CONFIG || { mode: "off" };
  var params = new URLSearchParams(location.search);
  var mode = params.get("agent") || sessionStorage.getItem("eci_agent_mode") || cfg.mode;
  if (params.get("agent")) sessionStorage.setItem("eci_agent_mode", mode);
  var debug = params.get("debug") === "1" || sessionStorage.getItem("eci_debug") === "1";
  if (params.get("debug") === "1") sessionStorage.setItem("eci_debug", "1");
  if (params.get("debug") === "0") { sessionStorage.removeItem("eci_debug"); debug = false; }

  var LOG_KEY = "eci_agent_log";

  var ECIAgent = {
    mode: mode,
    lastEntryPoint: "launcher",
    handlers: {}, // { open: fn }

    /** 研究用イベントログ（sessionStorage に保持。ページ遷移しても残る） */
    log: function (type, detail) {
      var entry = { t: new Date().toISOString(), page: document.body.dataset.page || "", type: type, detail: detail || null };
      var arr = [];
      try { arr = JSON.parse(sessionStorage.getItem(LOG_KEY) || "[]"); } catch (e) {}
      arr.push(entry);
      sessionStorage.setItem(LOG_KEY, JSON.stringify(arr.slice(-300)));
      if (debug) renderLog();
      if (window.console) console.debug("[ECIAgent]", type, detail || "");
    },

    /** ページ文脈（Agentに渡す情報） */
    context: function () {
      var fields = (cfg.agentforce && cfg.agentforce.hiddenPrechatFields) || {};
      var out = {};
      Object.keys(fields).forEach(function (k) {
        try { out[k] = String(fields[k]()); } catch (e) { out[k] = ""; }
      });
      return out;
    },

    /** サイト側の「AIに相談」ボタンから呼ぶ */
    open: function (entryPoint, payload) {
      ECIAgent.lastEntryPoint = entryPoint || "launcher";
      ECIAgent.log("site.open_agent", { entryPoint: ECIAgent.lastEntryPoint, payload: payload || null });
      if (ECIAgent.mode === "off") return;
      if (typeof ECIAgent.handlers.open === "function") ECIAgent.handlers.open(ECIAgent.lastEntryPoint, payload);
    },
  };
  window.ECIAgent = ECIAgent;

  /**
   * サイトのボタンの用件を、お客さまの最初の発言（Agent に送る文）に直す。
   * Agentforce はボタンの種類やプランを受け取れないので、用件は「お客さまの発言」として送る。
   * null を返すボタン（くもボタン・ヘッダーの「AIに相談」など）は、チャットを開くだけ。
   */
  ECIAgent.intentText = function (entryPoint, payload) {
    var K = window.ECI_KNOWLEDGE || {};
    function nameOf(list, id) {
      var hit = (list || []).filter(function (x) { return x.id === id; })[0];
      return hit ? hit.name : "";
    }
    var ep = String(entryPoint || "");
    if (/estimate/.test(ep)) {
      var plan = nameOf(K.plans, payload);
      return plan ? plan + "プランで概算見積りをしたいです" : "概算見積りをしたいです";
    }
    if (/^breakdown/.test(ep)) return "故障を受け付けてほしいです";
    if (/^inspection/.test(ep)) return "次の点検はいつですか？";
    if (/^plan/.test(ep)) return "プランの違いを教えてください";
    if (/^product:/.test(ep)) {
      var product = nameOf(K.products, ep.slice(8));
      return product ? product + "について教えてください" : "この製品について教えてください";
    }
    return null;
  };

  // ---- data-agent-open ボタンを結線 ----
  document.addEventListener("click", function (ev) {
    var btn = ev.target.closest("[data-agent-open]");
    if (!btn) return;
    ev.preventDefault();
    ECIAgent.open(btn.getAttribute("data-agent-open"), btn.getAttribute("data-agent-payload"));
  });

  function loadScript(src, onload) {
    var s = document.createElement("script");
    s.src = src;
    s.async = true;
    s.onload = onload || null;
    s.onerror = function () { ECIAgent.log("loader.error", { src: src }); };
    document.body.appendChild(s);
  }

  // ======================= Agentforce =======================
  function bootAgentforce() {
    var af = cfg.agentforce;
    if (!af || /X{5,}|YOUR-DOMAIN/.test(af.orgId + af.siteURL)) {
      ECIAgent.log("agentforce.not_configured", { hint: "agent/agent-config.js の agentforce を設定してください" });
      showNotice("Agentforce の接続情報が未設定です（agent/agent-config.js）。?agent=mock でモックに切り替えられます。");
      return;
    }

    // Embedded Messaging のライフサイクルイベントを研究ログに記録
    [
      "onEmbeddedMessagingReady",
      "onEmbeddedMessagingButtonCreated",
      "onEmbeddedMessagingButtonClicked",
      "onEmbeddedMessagingWindowMaximized",
      "onEmbeddedMessagingWindowMinimized",
      "onEmbeddedMessagingConversationStarted",
      "onEmbeddedMessagingConversationOpened",
      "onEmbeddedMessagingConversationClosed",
      "onEmbeddedMessagingSessionStatusUpdate",
      "onEmbeddedMessagingFirstBotMessageSent",
      "onEmbeddedMessagingConversationParticipantChanged",
      "onEmbeddedMessagingEndSession",
    ].forEach(function (name) {
      window.addEventListener(name, function (e) { ECIAgent.log("agentforce." + name, e && e.detail ? e.detail : null); });
    });

    // Salesforce 側の準備状態。ButtonCreated より前に launchChat を呼ぶと
    // 「API not available before onEmbeddedMessagingButtonCreated」で失敗し、画面上は何も起きない。
    var emReady = false;      // onEmbeddedMessagingReady 済み（setSessionContext が使える）
    var buttonReady = false;  // onEmbeddedMessagingButtonCreated 済み（launchChat が使える）
    var pendingOpen = false;  // 準備中に押されたボタンを覚えておき、準備ができたら開く
    var slowTimer = null, slowNotice = null;

    window.addEventListener("onEmbeddedMessagingReady", function () {
      emReady = true;
      pushHiddenFields();
      pushPageContext(); // 会話の途中でページを移っても、今いるページを Agent に伝える（v2）
    });
    window.addEventListener("onEmbeddedMessagingButtonCreated", function () {
      buttonReady = true;
      if (pendingOpen) {
        pendingOpen = false;
        ECIAgent.log("agentforce.launchChat.resume");
        launch();
      }
    });

    var pendingText = null;   // チャットが開いたらお客さまの発言として送る文（ボタンの用件）

    // 新しい会話では、Agent のあいさつより先に送ると、その発言は無視される（あいさつだけが返る。2026-12-07 に確認）。
    // そこで、あいさつ（FirstBotMessageSent）が出るのを待ってから送る。
    // あいさつ済みの会話（ページを移っても続いている会話）は、すぐ送る。
    var GREETED_KEY = "eci_af_greeted";
    var waitingText = null, waitTimer = null;
    function greeted() { try { return localStorage.getItem(GREETED_KEY) === "1"; } catch (e) { return false; } }
    function setGreeted(on) { try { if (on) localStorage.setItem(GREETED_KEY, "1"); else localStorage.removeItem(GREETED_KEY); } catch (e) {} }
    function flushWaiting(reason) {
      clearTimeout(waitTimer);
      if (!waitingText) return;
      var text = waitingText;
      waitingText = null;
      ECIAgent.log("agentforce.sendText.start", { reason: reason });
      sendText(text, 0);
    }
    window.addEventListener("onEmbeddedMessagingFirstBotMessageSent", function () { setGreeted(true); flushWaiting("greeted"); });
    window.addEventListener("onEmbeddedMessagingConversationStarted", function () { setGreeted(false); }); // 新しい会話＝まだあいさつ前
    window.addEventListener("onEmbeddedMessagingConversationClosed", function () { setGreeted(false); });
    window.addEventListener("onEmbeddedMessagingEndSession", function () { setGreeted(false); });
    function sendAfterGreeting(text) {
      if (greeted()) { waitingText = text; flushWaiting("already_greeted"); return; }
      waitingText = text;
      clearTimeout(waitTimer);
      // あいさつの合図が来ない場合（あいさつの無い設定など）も、15秒で送る
      waitTimer = setTimeout(function () { flushWaiting("timeout"); }, 15000);
    }

    function launch() {
      clearTimeout(slowTimer);
      setLoading(false);
      if (slowNotice) { slowNotice.classList.add("is-hide"); slowNotice = null; }
      var api = window.embeddedservice_bootstrap && window.embeddedservice_bootstrap.utilAPI;
      if (!api || typeof api.launchChat !== "function") { ECIAgent.log("agentforce.launchChat.unavailable"); return; }
      var text = pendingText;
      pendingText = null;
      api.launchChat().then(
        function () {
          ECIAgent.log("agentforce.launchChat.ok");
          if (text) sendAfterGreeting(text);
        },
        function (err) { ECIAgent.log("agentforce.launchChat.error", String(err)); }
      );
    }

    /**
     * 用件の文をお客さまの発言として送る（Enhanced Chat v2 の utilAPI.sendTextMessage）。
     * 新しい会話は launchChat の直後だとまだ始まっておらず送れないことがあるので、少し待って送り直す。
     */
    function sendText(text, tries) {
      var api = window.embeddedservice_bootstrap && window.embeddedservice_bootstrap.utilAPI;
      if (!api || typeof api.sendTextMessage !== "function") {
        ECIAgent.log("agentforce.sendText.unavailable", { text: text });
        copyForPaste(text);
        return;
      }
      api.sendTextMessage(text).then(
        function () { ECIAgent.log("agentforce.sendText.ok", { text: text, tries: tries + 1 }); },
        function (err) {
          if (tries < 7) { setTimeout(function () { sendText(text, tries + 1); }, 1500); return; }
          ECIAgent.log("agentforce.sendText.error", { text: text, error: String(err) });
          copyForPaste(text);
        }
      );
    }

    // 送れなかったときの逃げ道：文をコピーして、貼り付けてもらう
    function copyForPaste(text) {
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { showNotice("「" + text + "」をコピーしました。チャットに貼り付けて送ってください。"); }, function () {});
    }

    ECIAgent.handlers.open = function (entryPoint, payload, text) {
      pushHiddenFields(); // Entry_Point を最新化してから開く
      if (emReady) pushPageContext();
      if (!af.launchFromSiteButtons) { ECIAgent.log("agentforce.launchChat.disabled"); return; }
      pendingText = text || ECIAgent.intentText(entryPoint, payload);
      if (buttonReady) { launch(); return; }
      // まだ読み込み中：押されたことを覚えておき、準備ができしだい開く
      pendingOpen = true;
      ECIAgent.log("agentforce.launchChat.queued");
      setLoading(true);
      clearTimeout(slowTimer);
      slowTimer = setTimeout(function () {
        if (pendingOpen) slowNotice = showNotice("チャットの読み込みに時間がかかっています。準備ができしだい自動で開きます。");
      }, 8000);
    };

    // Salesforce 標準の起動ボタンは隠し、サイト独自のかわいいボタン（buildFab）から開く
    var fab = null;
    function setLoading(on) {
      document.documentElement.classList.toggle("eci-agent-loading", on);
      if (!fab) return;
      fab.classList.toggle("is-loading", on);
      var bubble = fab.querySelector(".eci-fab__bubble");
      if (bubble) bubble.textContent = on ? "チャットを準備中…" : "AIに相談してね";
    }
    if (af.customLauncher !== false) {
      fab = buildFab();
      // Salesforce の「最小化したチャット」の帯は、くもボタンの裏に重なって見えるので隠す（agent.css）
      document.documentElement.classList.add("eci-has-fab");
      window.addEventListener("onEmbeddedMessagingWindowMaximized", function () { fab.classList.add("is-hidden"); });
      window.addEventListener("onEmbeddedMessagingWindowMinimized", function () { fab.classList.remove("is-hidden"); });
      window.addEventListener("onEmbeddedMessagingConversationClosed", function () { fab.classList.remove("is-hidden"); });
    }

    // 質問の例のボタン（site.js の data-agent-say）：チャットを開いて、その質問をそのまま送る
    ECIAgent.ask = function (text, entryPoint) {
      ECIAgent.lastEntryPoint = entryPoint || "suggested_question";
      ECIAgent.log("site.open_agent", { entryPoint: ECIAgent.lastEntryPoint, text: text });
      ECIAgent.handlers.open(ECIAgent.lastEntryPoint, null, text);
    };

    window.initEmbeddedMessaging = function () {
      try {
        window.embeddedservice_bootstrap.settings.language = af.language || "ja";
        if (af.customLauncher !== false) window.embeddedservice_bootstrap.settings.hideChatButtonOnLoad = true;
        // 会話中にページを移ると、Salesforce の既定ではチャット窓が開いた状態で読み込まれる。
        // 研究中に勝手に開くのを防ぐため、既定では閉じた状態（最小化）で読み込む。
        window.embeddedservice_bootstrap.settings.shouldMinimizeWindowOnNewTab = af.keepWindowOpenAcrossPages !== true;
        window.embeddedservice_bootstrap.init(af.orgId, af.deploymentName, af.siteURL, { scrt2URL: af.scrt2URL });
        ECIAgent.log("agentforce.init");
      } catch (err) {
        ECIAgent.log("agentforce.init.error", String(err));
      }
    };
    // ページ本体の読み込みが終わってから Salesforce のチャットを読み込む。
    // 先に読み込むと、チャット（約1.5MB）が終わるまでブラウザが「読み込み中」のままになり、サイトが重く感じられる。
    // 読み込み中にボタンが押されても、準備ができしだい開く（handlers.open を参照）。
    var startChat = function () { loadScript(af.siteURL.replace(/\/$/, "") + "/assets/js/bootstrap.min.js", window.initEmbeddedMessaging); };
    if (document.readyState === "complete") startChat();
    else window.addEventListener("load", startChat, { once: true });
  }

  /** かわいい起動ボタン（そよ風くも）。押すと ECIAgent.open("launcher") */
  function buildFab() {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "eci-fab";
    b.setAttribute("aria-label", "AIアシスタントに相談する");
    b.innerHTML =
      '<span class="eci-fab__bubble">AIに相談してね</span>' +
      '<span class="eci-fab__body"><svg viewBox="0 0 64 64" aria-hidden="true">' +
      '<path d="M8 21c3-3 7-3 10 0M4 28c3-2 6-2 8 0" fill="none" stroke="#bff0ea" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M18 46c-6 0-10-4-10-9s4-9 9-9c1-7 7-12 14-12 6 0 11 4 13 9 6 0 11 5 11 11s-5 10-11 10Z" fill="#fff"/>' +
      '<path d="M18 46c-6 0-10-4-10-9 0-1 0-2 1-3 1 4 5 7 10 7h25c5 0 9-3 10-7 1 1 1 2 1 3 0 6-5 9-11 9Z" fill="#e3f4f2"/>' +
      '<ellipse class="eye" cx="27" cy="33" rx="2.6" ry="3.4" fill="#173c3e"/>' +
      '<ellipse class="eye" cx="39" cy="33" rx="2.6" ry="3.4" fill="#173c3e"/>' +
      '<circle cx="27.9" cy="31.8" r=".9" fill="#fff"/><circle cx="39.9" cy="31.8" r=".9" fill="#fff"/>' +
      '<circle cx="22" cy="38.5" r="3" fill="#ffb3b8" opacity=".85"/><circle cx="44" cy="38.5" r="3" fill="#ffb3b8" opacity=".85"/>' +
      '<path d="M30 38.5q3 3 6 0" fill="none" stroke="#173c3e" stroke-width="2" stroke-linecap="round"/>' +
      '</svg></span>';
    b.addEventListener("click", function () { ECIAgent.open("launcher"); });
    document.body.appendChild(b);
    return b;
  }

  function pushHiddenFields() {
    var b = window.embeddedservice_bootstrap;
    if (!b || !b.prechatAPI || typeof b.prechatAPI.setHiddenPrechatFields !== "function") return;
    var ctx = ECIAgent.context();
    try {
      b.prechatAPI.setHiddenPrechatFields(ctx);
      ECIAgent.log("agentforce.hidden_prechat_set", ctx);
    } catch (err) {
      ECIAgent.log("agentforce.hidden_prechat_error", String(err));
    }
  }

  /**
   * 今いるページを Agent に伝える（Enhanced Chat v2 の Context Events）。
   * Hidden Pre-Chat は会話の開始時に1回しか届かないため、ページを開くたびにこちらで送り直す。
   * 値はお客さまの次の発言と一緒に届く（最初の挨拶には使われない）。
   * Agent 側の変数：currentPage（予約名 _AgentContext.currentPage）、PageProductCode。
   */
  function pushPageContext() {
    var af = cfg.agentforce || {};
    if (af.sendPageContext === false) return;
    var b = window.embeddedservice_bootstrap;
    var api = b && b.utilAPI;
    if (!api || typeof api.setSessionContext !== "function") return; // v1 にはない
    var el = document.querySelector("[data-product-code]");
    var page = location.origin + location.pathname; // ? 以降は送らない
    var code = el ? el.dataset.productCode : "";
    try {
      api.setSessionContext([
        { name: "_AgentContext", value: { valueType: "StructuredValue", value: { currentPage: page } } },
        { name: "PageProductCode", value: { valueType: "TextValue", textValue: code } },
      ]).then(
        function () { ECIAgent.log("agentforce.page_context_set", { currentPage: page, PageProductCode: code }); },
        function (err) { ECIAgent.log("agentforce.page_context_error", String(err)); }
      );
    } catch (err) {
      ECIAgent.log("agentforce.page_context_error", String(err));
    }
  }

  // ======================= Custom =======================
  function bootCustom() {
    var c = cfg.customSnippet || {};
    if (!c.scriptSrc) { showNotice("customSnippet.scriptSrc が未設定です。"); return; }
    if (typeof c.open === "function") ECIAgent.handlers.open = c.open;
    loadScript(c.scriptSrc, function () {
      ECIAgent.log("custom.loaded", { src: c.scriptSrc });
      if (typeof c.onload === "function") c.onload();
    });
  }

  // ======================= Mock =======================
  function bootMock() {
    loadScript(scriptBase() + "mock-agent.js");
  }

  function scriptBase() {
    var cur = document.querySelector('script[src*="agent-loader.js"]');
    return cur ? cur.src.replace(/agent-loader\.js.*$/, "") : "agent/";
  }

  function showNotice(msg) {
    var n = document.createElement("div");
    n.className = "eci-agent-notice";
    n.textContent = msg;
    document.body.appendChild(n);
    setTimeout(function () { n.classList.add("is-hide"); }, 9000);
    return n;
  }

  // ======================= Debug panel =======================
  var panel, logEl;
  function buildDebugPanel() {
    panel = document.createElement("aside");
    panel.className = "eci-debug";
    panel.innerHTML =
      '<div class="eci-debug__head"><strong>Agent研究パネル</strong>' +
      '<button type="button" data-x="toggle" aria-label="折りたたむ">–</button></div>' +
      '<div class="eci-debug__body">' +
      '<label>モード <select data-x="mode">' +
      ["mock", "agentforce", "custom", "off"].map(function (m) {
        return '<option value="' + m + '"' + (m === mode ? " selected" : "") + ">" + m + "</option>";
      }).join("") +
      "</select></label>" +
      '<div class="eci-debug__sec">ページ文脈（Hidden Pre-Chat）</div><pre data-x="ctx"></pre>' +
      '<div class="eci-debug__sec">イベントログ <button type="button" data-x="export">JSON出力</button> <button type="button" data-x="clear">クリア</button></div>' +
      '<ol data-x="log"></ol></div>';
    document.body.appendChild(panel);
    logEl = panel.querySelector('[data-x="log"]');
    panel.querySelector('[data-x="ctx"]').textContent = JSON.stringify(ECIAgent.context(), null, 2);
    panel.addEventListener("change", function (e) {
      if (e.target.dataset.x === "mode") {
        sessionStorage.setItem("eci_agent_mode", e.target.value);
        location.reload();
      }
    });
    panel.addEventListener("click", function (e) {
      var x = e.target.dataset.x;
      if (x === "toggle") panel.classList.toggle("is-collapsed");
      if (x === "clear") { sessionStorage.removeItem(LOG_KEY); renderLog(); }
      if (x === "export") {
        var blob = new Blob([sessionStorage.getItem(LOG_KEY) || "[]"], { type: "application/json" });
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "eci-agent-log-" + Date.now() + ".json";
        a.click();
      }
    });
    renderLog();
  }
  function renderLog() {
    if (!logEl) return;
    var arr = [];
    try { arr = JSON.parse(sessionStorage.getItem(LOG_KEY) || "[]"); } catch (e) {}
    logEl.innerHTML = arr.slice(-40).reverse().map(function (e) {
      return "<li><time>" + e.t.slice(11, 19) + "</time> <b>" + e.type + "</b>" +
        (e.detail ? "<code>" + escapeHtml(JSON.stringify(e.detail)).slice(0, 160) + "</code>" : "") + "</li>";
    }).join("");
  }
  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }

  // ======================= Boot =======================
  function boot() {
    document.documentElement.dataset.agentMode = mode;
    ECIAgent.log("page.view", { title: document.title, mode: mode });
    if (debug) buildDebugPanel();
    if (mode === "agentforce") bootAgentforce();
    else if (mode === "custom") bootCustom();
    else if (mode === "mock") bootMock();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
