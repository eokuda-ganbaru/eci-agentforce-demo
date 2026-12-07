/*
 * デモ用「AIが読む範囲を見る」
 * - 左下のボタンで切り替え（?guide=1 で最初から開く）
 * - <main> を「AI が読む範囲」として囲み、ヘッダー・フッター・JavaScript で描いた部分を「読まない」と示す
 * - Salesforce に渡す情報（今のページの URL・商品コード）と、
 *   Apex（WebAgentPageReader）と同じ手順でサーバーの HTML から取り出した本文を、その場で見せる
 * 研究・商談のデモ用。サイトの動きには影響しない。
 */
(function () {
  "use strict";
  var MAX_TEXT = 8000;
  var KEY = "eci_guide";
  var params = new URLSearchParams(location.search);
  if (params.get("guide") === "1") sessionStorage.setItem(KEY, "1");
  if (params.get("guide") === "0") sessionStorage.removeItem(KEY);

  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

  // ---------- Apex（WebAgentPageReader.toText）と同じ手順で本文を取り出す ----------
  var DROP = ["head", "script", "style", "noscript", "template", "svg", "iframe", "nav", "footer"];
  var BLOCK = ["p", "div", "section", "article", "aside", "header", "ul", "ol", "dl", "dt", "dd", "table", "thead", "tbody", "tfoot", "tr", "blockquote", "pre", "figure", "figcaption", "address", "form", "fieldset", "details", "summary", "caption", "hr", "br"];
  function inner(html, tag) {
    var m = new RegExp("<" + tag + "(?=[\\s>/])[^>]*>([\\s\\S]*?)</" + tag + "\\s*>", "i").exec(html);
    return m ? m[1] : null;
  }
  function decode(s) { var t = document.createElement("textarea"); t.innerHTML = s; return t.value; }
  function toText(html) {
    var s = html.replace(/<!--[\s\S]*?-->/g, "");
    DROP.forEach(function (tag) {
      s = s.replace(new RegExp("<" + tag + "(?=[\\s>/])[^>]*>[\\s\\S]*?</" + tag + "\\s*>", "gi"), " ");
      s = s.replace(new RegExp("<" + tag + "(?=[\\s>/])[^>]*>", "gi"), " ");
    });
    var main = inner(s, "main");
    if (main != null) s = main; else { var body = inner(s, "body"); if (body != null) s = body; }
    s = s.replace(/\s+/g, " ");
    s = s.replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>/g, function (all, name) {
      name = name.toLowerCase();
      var closing = all.charAt(1) === "/";
      if (/^h[1-6]$/.test(name)) return closing ? "\n" : "\n## ";
      if (name === "li") return closing ? "\n" : "\n- ";
      if (name === "td" || name === "th") return closing ? " | " : " ";
      if (BLOCK.indexOf(name) >= 0) return "\n";
      return "";
    });
    s = decode(s).replace(/ /g, " ");
    return s.split("\n").map(function (l) {
      var t = l.replace(/\s+/g, " ").trim();
      if (t.indexOf("| ") === 0) t = t.slice(2);
      if (t.slice(-2) === " |") t = t.slice(0, -2);
      return t;
    }).filter(function (t) { return t && t !== "|" && t !== "-" && t !== "##"; }).join("\n");
  }

  // ---------- 画面 ----------
  var pill = document.createElement("button");
  pill.type = "button";
  pill.className = "guide-pill";
  pill.innerHTML = '<span class="guide-pill__dot"></span><span class="guide-pill__on">AIが読む範囲を見る</span><span class="guide-pill__off">表示を閉じる</span>';
  document.body.appendChild(pill);

  var panel = document.createElement("aside");
  panel.className = "guide-panel";
  panel.setAttribute("aria-label", "AIが読む範囲");
  document.body.appendChild(panel);

  var marks = [];
  function mark(el, cls, label) {
    if (!el) return;
    el.classList.add(cls);
    el.setAttribute("data-guide-label", label);
    marks.push([el, cls]);
  }
  function clearMarks() {
    marks.forEach(function (m) { m[0].classList.remove(m[1]); m[0].removeAttribute("data-guide-label"); });
    marks = [];
  }

  function pageUrl() { return location.origin + location.pathname; }
  function productCode() { var el = document.querySelector("[data-product-code]"); return el ? el.dataset.productCode : ""; }

  function renderPanel(state) {
    var code = productCode();
    var verdict = "", body = "";
    if (state.loading) {
      body = '<p class="guide-muted">サーバーから HTML を取ってきて、本文を取り出しています…</p>';
    } else if (state.error) {
      body = '<p class="guide-muted">本文を取り出せませんでした（' + esc(state.error) + "）。</p>";
    } else {
      var len = state.text.length, cut = len > MAX_TEXT;
      var ok = len >= 200;
      verdict = '<div class="guide-verdict ' + (ok ? "is-ok" : "is-ng") + '"><b>' + (ok ? "AI はこのページを読めます" : "AI はこのページをほとんど読めません") + "</b>" +
        "<span>" + (ok ? "本文が HTML に直接書いてあるため、開いているページの内容で答えられます。" : "本文を JavaScript で描いているため、サーバーの HTML にはほとんど文章がありません。") + "</span></div>";
      body = '<div class="guide-meter"><span>取り出した本文</span><b class="num">' + len.toLocaleString() + "</b> 文字" +
        (cut ? '<em>8,000 文字で切って渡します</em>' : "") + "</div>" +
        '<pre class="guide-text">' + esc(state.text.slice(0, 1800) || "（文章なし）") + (len > 1800 ? "\n…" : "") + "</pre>";
    }
    panel.innerHTML =
      '<header><b>AI が読む範囲</b><button type="button" data-x="close" aria-label="閉じる">×</button></header>' +
      '<section><h4>① Salesforce に渡す情報</h4>' +
      '<dl><dt>今のページ（currentPage）</dt><dd class="num">' + esc(pageUrl()) + "</dd>" +
      "<dt>商品コード</dt><dd>" + (code ? '<span class="guide-code">' + esc(code) + "</span>" : '<span class="guide-muted">なし（商品ページではない）</span>') + "</dd></dl>" +
      (location.search ? '<p class="guide-note">URL の「?」以降（' + esc(location.search.slice(0, 40)) + (location.search.length > 40 ? "…" : "") + "）は、個人情報が入ることがあるため渡しません。</p>" : "") +
      "</section>" +
      "<section><h4>② AI が読む本文</h4>" + verdict + body +
      '<p class="guide-note">Salesforce の Apex（WebAgentPageReader）と同じ手順で、この画面の中で再現しています。&lt;main&gt; の中だけを読み、ナビ・フッター・スクリプトは読みません。</p></section>';
  }

  function on() {
    document.body.classList.add("is-guide");
    mark(document.querySelector("main"), "guide-read", "AI が読む範囲（<main> の中）");
    mark(document.querySelector(".site-header"), "guide-skip", "読まない（ナビ）");
    mark(document.querySelector(".site-footer"), "guide-skip", "読まない（フッター）");
    document.querySelectorAll("main [data-render], main [data-ask-box]").forEach(function (el) {
      mark(el, "guide-js", "読めない（JavaScript で描いた部分）");
    });
    renderPanel({ loading: true });
    fetch(location.pathname, { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.text();
    }).then(function (html) {
      renderPanel({ text: toText(html) });
    }).catch(function (e) { renderPanel({ error: String(e.message || e) }); });
    if (window.ECIAgent) window.ECIAgent.log("guide.open", { page: pageUrl() });
  }
  function off() {
    document.body.classList.remove("is-guide");
    clearMarks();
  }
  function toggle(force) {
    var next = typeof force === "boolean" ? force : !document.body.classList.contains("is-guide");
    if (next) { sessionStorage.setItem(KEY, "1"); on(); } else { sessionStorage.removeItem(KEY); off(); }
  }
  pill.addEventListener("click", function () { toggle(); });
  panel.addEventListener("click", function (e) { if (e.target.dataset.x === "close") toggle(false); });
  if (sessionStorage.getItem(KEY) === "1") setTimeout(function () { toggle(true); }, 300);
})();
