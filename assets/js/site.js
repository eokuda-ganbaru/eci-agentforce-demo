/*
 * サイト共通スクリプト
 * - ヘッダー／フッターの差し込み（全ページ共通化）
 * - data-render="plans|products|faq|cases|company|terms|stats|clients" を knowledge.js から描画（正解データと表示を一致させる）
 * - 演出：スクロールで出てくる・数字のカウントアップ・トップのライブ画面・AI の会話デモ
 * - フォームはデモ送信（送信内容は研究ログに記録し、外部へは送らない）
 *
 * 注意：製品ページ（products/*.html）の本文は HTML に直接書いてある（Agent の Apex が読むため）。
 *       ここで描くのはヘッダー・フッターと、トップや一覧の部品だけ。
 */
(function () {
  "use strict";
  var K = window.ECI_KNOWLEDGE;
  var ILL = window.ECI_ILLUST || {};
  var page = document.body.dataset.page || "";
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var log = function (t, d) { if (window.ECIAgent) window.ECIAgent.log(t, d); };
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var NAV = [
    ["index.html", "home", "トップ"],
    ["products.html", "products", "製品・プラン"],
    ["support.html", "support", "保守・故障受付"],
    ["faq.html", "faq", "よくある質問"],
    ["company.html", "company", "会社情報"],
  ];
  var productHref = function (id) { return "products/" + id + ".html"; };

  // ---------- Header ----------
  var header = document.querySelector("[data-slot=header]");
  if (header) {
    header.outerHTML =
      '<div class="demo-bar"><b>DEMO</b>このサイトは Agent 研究用の架空企業サイトです。会社・製品・連絡先はすべて架空です。</div>' +
      '<header class="site-header"><div class="wrap">' +
      '<a class="logo" href="index.html"><span class="logo__mark">ECI</span><span>ECI株式会社<small>ECO COMFORT INNOVATION</small></span></a>' +
      '<nav class="gnav" aria-label="グローバル">' +
      NAV.map(function (n) { return '<a href="' + n[0] + '"' + (n[1] === page ? ' aria-current="page"' : "") + ">" + n[2] + "</a>"; }).join("") +
      "</nav>" +
      '<div class="header-cta"><button class="btn btn--ghost btn--sm btn--ai" data-agent-open="header">AIに相談</button>' +
      '<a class="btn btn--main btn--sm" href="contact.html">資料請求・見積り</a></div>' +
      '<button class="menu-btn" aria-label="メニュー"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button></div></header>';
    var mb = document.querySelector(".menu-btn");
    if (mb) mb.addEventListener("click", function () { document.querySelector(".site-header").classList.toggle("is-open"); });
    var sh = document.querySelector(".site-header");
    var onScroll = function () { sh.classList.toggle("is-scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // ---------- Footer ----------
  var footer = document.querySelector("[data-slot=footer]");
  if (footer) {
    footer.outerHTML =
      '<footer class="site-footer"><div class="wrap">' +
      '<div><a class="logo" href="index.html"><span class="logo__mark">ECI</span><span>ECI株式会社</span></a>' +
      "<p>" + esc(K.company.tagline) + "<br>" + esc(K.company.hq) + "</p></div>" +
      '<div><h4>製品・サービス</h4><ul>' +
      K.products.map(function (p) { return '<li><a href="' + productHref(p.id) + '">' + esc(p.name) + "</a></li>"; }).join("") +
      '<li><a href="products.html#plans">料金プラン</a></li></ul></div>' +
      '<div><h4>サポート</h4><ul><li><a href="support.html#breakdown">故障受付</a></li><li><a href="support.html">保守メンテナンス</a></li><li><a href="faq.html">よくある質問</a></li><li><a href="company.html">会社情報</a></li></ul></div>' +
      '<div><h4>お問い合わせ</h4><ul><li>' + esc(K.company.phone) + '</li><li>故障 ' + esc(K.company.emergencyPhone) + '</li><li><a href="contact.html">資料請求・見積り</a></li></ul></div>' +
      '<p class="copyright">© 2026 ECI Inc. — Fictional company for agent research demo.</p></div></footer>';
  }

  // ---------- Renderers ----------
  var R = {
    products: function () {
      return K.products.map(function (p, i) {
        return '<article class="card card--product reveal" data-delay="' + i + '" id="' + p.id + '" style="--pc:' + esc(p.color || "#14a199") + '">' +
          '<a class="card__visual" href="' + productHref(p.id) + '" aria-label="' + esc(p.name) + '"><span class="card__code">' + esc(p.code) + "</span>" + (ILL[p.id] || "") + "</a>" +
          '<div class="card__inner"><span class="cat">' + esc(p.category) + '</span><h3><a href="' + productHref(p.id) + '">' + esc(p.name) + "</a></h3>" +
          '<p class="card__copy">' + esc(p.catchcopy || p.target) + "</p>" +
          "<ul>" + p.highlights.map(function (h) { return "<li>" + esc(h) + "</li>"; }).join("") + "</ul>" +
          '<div class="card__foot"><a class="btn btn--main btn--sm btn--arrow" href="' + productHref(p.id) + '">詳しく見る</a>' +
          '<a class="btn btn--ghost btn--sm" href="contact.html?product=' + p.id + '">資料請求</a></div></div></article>';
      }).join("");
    },
    // JavaScript で描く版（比較用。product.html?id=...）
    product: function () {
      var id = new URLSearchParams(location.search).get("id") || "";
      var p = K.products.filter(function (x) { return x.id === id; })[0];
      if (!p) return '<p>製品が見つかりません。<a href="products.html">製品一覧へ戻る</a></p>';
      document.title = p.name + "｜ECI株式会社（デモサイト）";
      document.body.dataset.product = p.id;
      document.querySelectorAll("[data-x=product-name]").forEach(function (h) { h.textContent = p.name; });
      return '<div class="product-detail" id="product" data-product-code="' + esc(p.code) + '">' +
        '<p class="research-note" style="margin:0 0 28px">このページは本文を JavaScript で描いた比較用の版です。本文を HTML に直接書いた版は <a href="' + productHref(p.id) + '">' + productHref(p.id) + "</a> です。</p>" +
        '<div class="card"><span class="cat">' + esc(p.category) + "</span><h2>" + esc(p.name) + "</h2>" +
        '<p>商品コード：<b>' + esc(p.code) + "</b></p>" +
        '<table class="spec-table">' + p.specs.map(function (r) { return "<tr><th>" + esc(r[0]) + "</th><td>" + esc(r[1]) + "</td></tr>"; }).join("") + "</table>" +
        '<h3 style="margin-top:24px">特長</h3><ul>' + p.highlights.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" +
        '<div class="card__foot"><button class="btn btn--main btn--sm btn--ai" data-agent-open="product:' + p.id + '">この製品についてAIに聞く</button>' +
        '<a class="btn btn--ghost btn--sm" href="contact.html?product=' + p.id + '">資料請求</a></div></div></div>';
    },
    plans: function () {
      return K.plans.map(function (p, i) {
        return '<article class="plan reveal' + (p.id === "standard" ? " is-recommend" : "") + '" data-delay="' + i + '"><h3>' + esc(p.name) + "</h3>" +
          '<div class="plan__price"><b class="num">¥' + p.price.toLocaleString() + "</b>/ 台・月〜（税別）</div>" +
          '<div class="plan__for">おすすめ：' + esc(p.recommend) + "</div>" +
          "<dl><dt>定期点検</dt><dd>" + esc(p.inspection) + "</dd><dt>故障時の駆けつけ</dt><dd>" + esc(p.response) + "</dd>" +
          "<dt>部品代</dt><dd>" + (p.partsFree ? "無償" : "実費（作業費は無償）") + "</dd><dt>サポート窓口</dt><dd>" + esc(p.support) + "</dd></dl>" +
          '<button class="btn ' + (p.id === "standard" ? "btn--main" : "btn--ghost") + ' btn--ai" data-agent-open="estimate" data-agent-payload="' + p.id + '">このプランで概算見積り</button></article>';
      }).join("");
    },
    terms: function () {
      var t = K.contractTerms;
      var rows = [["初期費用", t.initialCost], ["契約期間", t.term], ["中途解約", t.earlyCancel], ["契約満了時", t.ownership], ["お支払い", t.payment], ["対応エリア", t.area]];
      // 2026-12-07 追加分（knowledge.js に値があるときだけ出す）
      [["料金の発生", t.billingStart], ["現地調査", t.survey], ["移転するとき", t.relocation], ["割引", t.discount]].forEach(function (r) { if (r[1]) rows.push(r); });
      return "<dl>" + rows.map(function (r) { return '<div class="reveal"><dt>' + r[0] + "</dt><dd>" + esc(r[1]) + "</dd></div>"; }).join("") + "</dl>";
    },
    cases: function () {
      return K.cases.map(function (c, i) {
        var big = (c.result.match(/[-−]?\d+%/) || [""])[0] || "¥0";
                return '<article class="case reveal" data-delay="' + i + '"><div class="case__top"><span class="num">' + esc(big) + "</span><small>" + esc(c.result) + "</small></div>" +
          '<div class="case__body"><div class="tags">' + c.product.split(/\s*\+\s*/).map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("") + "</div>" +
          "<h3>" + esc(c.customer) + "</h3><p>成果：" + esc(c.result) + "</p></div></article>";
      }).join("");
    },
    faq: function (el) {
      var limit = parseInt(el.dataset.limit || "0", 10);
      var list = limit ? K.faq.slice(0, limit) : K.faq;
      return list.map(function (f) {
        return '<details data-q="' + esc(f.q + " " + f.a + " " + f.tags.join(" ")) + '"><summary>' + esc(f.q) + '</summary><div class="ans">' + esc(f.a) + "</div></details>";
      }).join("");
    },
    company: function () {
      var c = K.company;
      var rows = [["社名", c.name + "（" + c.nameEn + "）"], ["社名の由来", c.meaning], ["設立", c.founded], ["資本金", c.capital], ["従業員数", c.employees],
        ["本社", c.hq], ["拠点", c.branches.join(" / ")], ["事業内容", c.business], ["代表電話", c.phone], ["故障受付", c.emergencyPhone]];
      // 2026-12-07 追加分（knowledge.js に値があるときだけ出す）
      var extra = [[2, "代表者", c.ceo], [6, "売上高", c.revenue], [9, "サービス網", c.serviceNetwork], [11, "ものづくり", c.manufacturing], [12, "許認可", (c.licenses || []).join(" / ")]];
      extra.forEach(function (e) { if (e[2]) rows.splice(Math.min(e[0], rows.length), 0, [e[1], e[2]]); });
      return rows.map(function (r) { return "<tr><th>" + r[0] + "</th><td>" + esc(r[1]) + "</td></tr>"; }).join("");
    },
    stats: function () {
      return (K.stats || []).map(function (s) {
        return '<div class="stat"><b class="num"><span data-count="' + s.value + '" data-decimals="' + (s.decimals || 0) + '">0</span><small>' + esc(s.suffix) + "</small></b><span>" + esc(s.label) + "</span></div>";
      }).join("");
    },
    clients: function () {
      var names = (K.clients || []).map(function (n) { return "<span>" + esc(n) + "</span>"; }).join("");
      return '<div class="logos__viewport"><div class="logos__track">' + names + names + "</div></div>";
    },
  };
  document.querySelectorAll("[data-render]").forEach(function (el) {
    var fn = R[el.dataset.render];
    if (fn) el.innerHTML = fn(el);
  });

  // ---------- 製品ページの「AIに聞く」欄（<main> の外。Agent が読む本文に混ぜないため JavaScript で描く） ----------
  document.querySelectorAll("[data-ask-box]").forEach(function (el) {
    var p = K.products.filter(function (x) { return x.id === el.dataset.askBox; })[0];
    if (!p) return;
    el.innerHTML =
      '<div class="ask-box"><h3><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.2 6.3L20 10l-5.8 1.7L12 18l-2.2-6.3L4 10l5.8-1.7z"/></svg>このページについてAIに聞く</h3>' +
      "<p>AIアシスタントは、いま開いているこのページの内容をもとにお答えします。たとえば：</p>" +
      (p.questions || []).map(function (q) { return '<button type="button" class="q" data-agent-say="' + esc(q) + '" data-agent-entry="product:' + p.id + '" data-agent-payload="' + p.id + '">' + esc(q) + "</button>"; }).join("") +
      '<button type="button" class="btn btn--ai" data-agent-open="product:' + p.id + '">AIアシスタントを開く</button></div>' +
      '<div class="side-box"><h3>現地調査・お見積りは無料</h3><p style="font-size:13.5px;color:var(--c-sub)">2営業日以内に担当者からご連絡します。</p><a class="btn btn--main btn--sm btn--arrow" href="contact.html?product=' + p.id + '">資料請求・お見積り</a></div>' +
      '<div class="side-box is-alert"><h3>故障・トラブル（24時間）</h3><div class="tel num">0120-000-999</div><p style="font-size:12px;margin:0">※架空の番号です</p></div>';
  });

  // 共通部品と本文を描き終えたので、ページを見せる（site.css の body:not(.is-rendered) を参照）。
  // 描く前に見せると、ヘッダーや一覧があとから差し込まれて本文が下にずれる（ガタつく）。
  document.body.classList.add("is-rendered");

  // ---------- Reveal on scroll ----------
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  }

  // ---------- Count up ----------
  function countUp(el) {
    var to = parseFloat(el.dataset.count), dec = parseInt(el.dataset.decimals || "0", 10);
    var fmt = function (v) { return v.toLocaleString("ja-JP", { minimumFractionDigits: dec, maximumFractionDigits: dec }); };
    if (reduce) { el.textContent = fmt(to); return; }
    var t0 = null, dur = 1600;
    function step(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(to * e);
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var counters = document.querySelectorAll("[data-count]");
  if ("IntersectionObserver" in window) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { countUp(e.target); co.unobserve(e.target); } });
    }, { threshold: 0.4 });
    counters.forEach(function (el) { co.observe(el); });
  } else counters.forEach(countUp);

  // ---------- Hero: ライブ画面の数字をゆらす ----------
  var live = document.querySelectorAll("[data-live]");
  if (live.length && !reduce) {
    setInterval(function () {
      live.forEach(function (el) {
        var base = parseFloat(el.dataset.live), spread = parseFloat(el.dataset.spread || "1"), dec = parseInt(el.dataset.decimals || "0", 10);
        el.textContent = (base + (Math.random() - 0.5) * spread).toFixed(dec);
      });
    }, 1800);
  }

  // ---------- AI の会話デモ（トップ） ----------
  var demo = document.querySelector("[data-ai-demo]");
  if (demo) {
    var main = demo.querySelector(".bp-main"), msgs = demo.querySelectorAll(".msg"), hl = demo.querySelector(".bp-table tr[data-hl]");
    var run = function () {
      msgs.forEach(function (m) { m.classList.remove("is-on"); });
      main.classList.remove("is-scan"); if (hl) hl.classList.remove("hl");
      var seq = [
        [400, function () { msgs[0].classList.add("is-on"); }],
        [1300, function () { main.classList.add("is-scan"); msgs[1].classList.add("is-on"); }],
        [2600, function () { if (hl) hl.classList.add("hl"); }],
        [3200, function () { msgs[1].classList.remove("is-on"); msgs[1].style.display = "none"; msgs[2].classList.add("is-on"); }],
      ];
      msgs[1].style.display = "";
      seq.forEach(function (s) { setTimeout(s[1], reduce ? 0 : s[0]); });
    };
    if ("IntersectionObserver" in window) {
      var played = false;
      var dio = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting && !played) { played = true; run(); setInterval(run, 9000); } });
      }, { threshold: 0.35 });
      dio.observe(demo);
    } else run();
  }

  // ---------- FAQ 検索（「検索で解決しない → AIへ」の比較実験に使う） ----------
  var fs = document.querySelector("#faq-search");
  if (fs) {
    var t;
    fs.addEventListener("input", function () {
      var q = fs.value.trim();
      var hit = 0;
      document.querySelectorAll(".faq details").forEach(function (d) {
        var ok = !q || d.dataset.q.indexOf(q) >= 0;
        d.hidden = !ok;
        if (ok) hit++;
      });
      document.querySelector("#faq-empty").hidden = hit > 0;
      clearTimeout(t);
      t = setTimeout(function () { if (q) log("site.faq_search", { q: q, hits: hit }); }, 700);
    });
  }
  document.querySelectorAll(".faq details").forEach(function (d) {
    d.addEventListener("toggle", function () { if (d.open) log("site.faq_open", { q: d.querySelector("summary").textContent }); });
  });

  // ---------- 質問の例 ----------
  // agent/ 側に ECIAgent.ask(text, entryPoint) があれば、その質問をそのまま送る。
  // 無ければ Agent を開き、質問文をクリップボードに入れて「貼り付けてください」と知らせる。
  function toast(msg) {
    var n = document.createElement("div");
    n.className = "site-toast";
    n.textContent = msg;
    document.body.appendChild(n);
    requestAnimationFrame(function () { n.classList.add("is-on"); });
    setTimeout(function () { n.classList.remove("is-on"); setTimeout(function () { n.remove(); }, 400); }, 3200);
  }
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-agent-say]");
    if (!b || !window.ECIAgent) return;
    var text = b.dataset.agentSay, entry = b.dataset.agentEntry || "suggested_question";
    log("site.suggested_question", { q: text, entryPoint: entry });
    if (typeof window.ECIAgent.ask === "function") { window.ECIAgent.ask(text, entry); return; }
    if (navigator.clipboard && text) navigator.clipboard.writeText(text).then(function () { toast("質問をコピーしました。チャットに貼り付けて送ってください"); }, function () {});
    window.ECIAgent.open(entry, b.dataset.agentPayload || null);
  });

  // ---------- Forms（デモ送信） ----------
  var qs = new URLSearchParams(location.search);
  document.querySelectorAll("form[data-demo-form]").forEach(function (form) {
    // クエリから初期値（Agent からの遷移を想定：?plan=standard&units=3）
    qs.forEach(function (v, k) {
      var f = form.elements[k];
      if (f) f.value = v;
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = v; });
      // 個人情報はログに残さない（項目名と入力有無だけ）
      var shape = {};
      Object.keys(data).forEach(function (k) { shape[k] = /name|email|tel|company/.test(k) ? (data[k] ? "[入力あり]" : "") : data[k]; });
      log("site.form_submit", { form: form.dataset.demoForm, fields: shape });
      form.classList.add("is-done");
      form.querySelector(".form-done").scrollIntoView({ behavior: "smooth", block: "center" });
    });
  });
})();
