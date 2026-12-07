/*
 * サイト共通スクリプト
 * - ヘッダー／フッターの差し込み（全ページ共通化）
 * - data-render="plans|products|faq|cases|company|terms" を knowledge.js から描画（正解データと表示を一致させる）
 * - フォームはデモ送信（送信内容は研究ログに記録し、外部へは送らない）
 */
(function () {
  "use strict";
  var K = window.ECI_KNOWLEDGE;
  var page = document.body.dataset.page || "";
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var log = function (t, d) { if (window.ECIAgent) window.ECIAgent.log(t, d); };

  var NAV = [
    ["index.html", "home", "トップ"],
    ["products.html", "products", "製品・プラン"],
    ["support.html", "support", "保守・故障受付"],
    ["faq.html", "faq", "よくある質問"],
    ["company.html", "company", "会社情報"],
  ];

  // ---------- Header ----------
  var header = document.querySelector("[data-slot=header]");
  if (header) {
    header.outerHTML =
      '<div class="demo-bar"><b>DEMO</b> このサイトは Agent 研究用の架空企業サイトです。会社・製品・連絡先はすべて架空です。</div>' +
      '<header class="site-header"><div class="wrap">' +
      '<a class="logo" href="index.html"><span class="logo__mark">ECI</span><span>ECI株式会社<small>ECO COMFORT INNOVATION</small></span></a>' +
      '<nav class="gnav" aria-label="グローバル">' +
      NAV.map(function (n) { return '<a href="' + n[0] + '"' + (n[1] === page ? ' aria-current="page"' : "") + ">" + n[2] + "</a>"; }).join("") +
      "</nav>" +
      '<div class="header-cta"><button class="btn btn--ghost btn--sm btn--ai" data-agent-open="header">AIに相談</button>' +
      '<a class="btn btn--main btn--sm" href="contact.html">資料請求・見積り</a></div>' +
      '<button class="menu-btn" aria-label="メニュー">☰</button></div></header>';
    var mb = document.querySelector(".menu-btn");
    if (mb) mb.addEventListener("click", function () { document.querySelector(".site-header").classList.toggle("is-open"); });
  }

  // ---------- Footer ----------
  var footer = document.querySelector("[data-slot=footer]");
  if (footer) {
    footer.outerHTML =
      '<footer class="site-footer"><div class="wrap">' +
      '<div><a class="logo" href="index.html"><span class="logo__mark">ECI</span><span>ECI株式会社</span></a>' +
      "<p>" + esc(K.company.tagline) + "<br>" + esc(K.company.hq) + "</p></div>" +
      '<div><h4>サービス</h4><ul><li><a href="products.html#products">製品ラインナップ</a></li><li><a href="products.html#plans">料金プラン</a></li><li><a href="index.html#cases">導入事例</a></li></ul></div>' +
      '<div><h4>サポート</h4><ul><li><a href="support.html#breakdown">故障受付</a></li><li><a href="support.html">保守メンテナンス</a></li><li><a href="faq.html">よくある質問</a></li></ul></div>' +
      '<div><h4>お問い合わせ</h4><ul><li>' + esc(K.company.phone) + '</li><li>故障 ' + esc(K.company.emergencyPhone) + '</li><li><a href="contact.html">資料請求・見積り</a></li></ul></div>' +
      '<p class="copyright">© 2026 ECI Inc. (Fictional company for agent research demo)</p></div></footer>';
  }

  // ---------- Renderers ----------
  var ICON = {
    aircore: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="5" width="20" height="8" rx="2"/><path d="M6 17c0 1.5 1 2 1 3M12 17c0 1.5 1 2 1 3M18 17c0 1.5 1 2 1 3M6 10h12"/></svg>',
    heatflow: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="6" y="2" width="12" height="20" rx="3"/><path d="M12 8c-2 2.5-2 4 0 6 2-2 2-3.5 0-6Z"/></svg>',
    sense: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 20h18M6 16v-4M10 16V8M14 16v-6M18 16V5"/></svg>',
  };
  var R = {
    products: function () {
      return K.products.map(function (p) {
        return '<article class="card card--product" id="' + p.id + '"><div class="card__icon">' + (ICON[p.id] || "") + "</div>" +
          '<span class="cat">' + esc(p.category) + '</span><h3><a href="product.html?id=' + p.id + '">' + esc(p.name) + "</a></h3>" +
          '<p style="font-size:14px;color:var(--c-sub)">対象：' + esc(p.target) + "</p>" +
          "<ul>" + p.highlights.map(function (h) { return "<li>" + esc(h) + "</li>"; }).join("") + "</ul>" +
          '<div class="card__foot"><a class="btn btn--ghost btn--sm" href="product.html?id=' + p.id + '">詳しく見る</a>' +
          '<a class="btn btn--main btn--sm" href="contact.html?product=' + p.id + '">資料請求</a></div></article>';
      }).join("");
    },
    product: function () {
      var id = new URLSearchParams(location.search).get("id") || "";
      var p = K.products.filter(function (x) { return x.id === id; })[0];
      if (!p) return '<p>製品が見つかりません。<a href="products.html">製品一覧へ戻る</a></p>';
      document.title = p.name + "｜ECI株式会社（デモサイト）";
      document.body.dataset.product = p.id;
      document.querySelectorAll("[data-x=product-name]").forEach(function (h) { h.textContent = p.name; });
      return '<div class="product-detail" id="product" data-product-code="' + esc(p.code) + '">' +
        '<div class="card card--product"><div class="card__icon">' + (ICON[p.id] || "") + "</div>" +
        '<span class="cat">' + esc(p.category) + "</span><h2>" + esc(p.name) + "</h2>" +
        '<p class="product-code">商品コード：<b>' + esc(p.code) + "</b></p>" +
        "<dl class=\"spec\"><dt>対象</dt><dd>" + esc(p.target) + "</dd><dt>能力・容量</dt><dd>" + esc(p.capacity) + "</dd></dl>" +
        "<h3>特長</h3><ul>" + p.highlights.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" +
        '<div class="card__foot"><button class="btn btn--main btn--sm btn--ai" data-agent-open="product:' + p.id + '">この製品についてAIに聞く</button>' +
        '<a class="btn btn--ghost btn--sm" href="contact.html?product=' + p.id + '">資料請求</a></div></div></div>';
    },
    plans: function () {
      return K.plans.map(function (p) {
        return '<article class="plan' + (p.id === "standard" ? " is-recommend" : "") + '"><h3>' + esc(p.name) + "</h3>" +
          '<div class="plan__price"><b>¥' + p.price.toLocaleString() + "</b>/ 台・月〜（税別）</div>" +
          '<div class="plan__for">おすすめ：' + esc(p.recommend) + "</div>" +
          "<dl><dt>定期点検</dt><dd>" + esc(p.inspection) + "</dd><dt>故障時の駆けつけ</dt><dd>" + esc(p.response) + "</dd>" +
          "<dt>部品代</dt><dd>" + (p.partsFree ? "無償" : "実費（作業費は無償）") + "</dd><dt>サポート窓口</dt><dd>" + esc(p.support) + "</dd></dl>" +
          '<button class="btn ' + (p.id === "standard" ? "btn--main" : "btn--ghost") + ' btn--ai" data-agent-open="estimate" data-agent-payload="' + p.id + '">このプランで概算見積り</button></article>';
      }).join("");
    },
    terms: function () {
      var t = K.contractTerms;
      var rows = [["初期費用", t.initialCost], ["契約期間", t.term], ["中途解約", t.earlyCancel], ["契約満了時", t.ownership], ["お支払い", t.payment], ["対応エリア", t.area]];
      return "<dl>" + rows.map(function (r) { return "<div><dt>" + r[0] + "</dt><dd>" + esc(r[1]) + "</dd></div>"; }).join("") + "</dl>";
    },
    cases: function () {
      return K.cases.map(function (c) {
        var big = (c.result.match(/[-−]?\d+%/) || [c.product])[0];
        return '<article class="case"><div class="case__top">' + esc(big) + '</div><div class="case__body"><h3>' + esc(c.customer) + "</h3>" +
          "<p>導入：" + esc(c.product) + "<br>成果：" + esc(c.result) + "</p></div></article>";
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
      return rows.map(function (r) { return "<tr><th>" + r[0] + "</th><td>" + esc(r[1]) + "</td></tr>"; }).join("");
    },
  };
  document.querySelectorAll("[data-render]").forEach(function (el) {
    var fn = R[el.dataset.render];
    if (fn) el.innerHTML = fn(el);
  });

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

  // ---------- AIバンドのチップ ----------
  document.querySelectorAll("[data-agent-say]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (window.ECIAgent) window.ECIAgent.open(b.dataset.agentSay);
    });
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
