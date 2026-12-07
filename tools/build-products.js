#!/usr/bin/env node
/*
 * 製品ページ（products/<id>.html）を data/knowledge.js から作る。
 *
 *   node tools/build-products.js
 *
 * 約束（Salesforce の WebAgentPageReader が読むため。崩さないこと）
 * - URL は製品ごとに分ける（? を使わない）
 * - 本文は <main> の中に HTML で直接書く（JavaScript で描かない）
 * - 仕様は <table> にする
 * - data-product-code（商品コード）の目印を入れる
 * - <meta name="description"> を入れる
 * - AI への質問例など、本文ではないものは <main> の外に置くか、JavaScript で描く
 *
 * 試験用の products/test-long.html・test-injection.html はこのスクリプトでは作らない（手で管理）。
 */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..");
const sandbox = { window: {}, globalThis: {} };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root, "data/knowledge.js"), "utf8"), sandbox);
vm.runInContext(fs.readFileSync(path.join(root, "assets/js/illustrations.js"), "utf8"), sandbox);
const K = sandbox.window.ECI_KNOWLEDGE;
const ILL = sandbox.window.ECI_ILLUST;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const BADGES = {
  aircore: [["消費電力", "-35%"], ["最短設置", "5営業日"]],
  heatflow: [["CO2排出量", "-60%"], ["貯湯量", "最大560L"]],
  sense: [["故障予兆", "9日前"], ["データ間隔", "1分"]],
};

function description(p) {
  return `${p.name}（商品コード ${p.code}）は、ECI株式会社の${p.category}です。対象：${p.target}。能力・容量：${p.capacity}。特長：${p.highlights.join("／")}。`;
}

function page(p) {
  const badges = BADGES[p.id] || [];
  const sizing = p.sizing && p.sizing.length
    ? `
          <h2>選び方の目安</h2>
          <p>実際の能力・容量は、現地調査で担当エンジニアが決めます。下の表はおおよその目安です。</p>
          <table class="spec-table">
            <thead><tr><th>${p.id === "heatflow" ? "施設の例" : "床面積"}</th><th>${p.id === "heatflow" ? "貯湯量の目安" : "能力の目安"}</th></tr></thead>
            <tbody>
${p.sizing.map((r) => `              <tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join("\n")}
            </tbody>
          </table>`
    : "";
  const plans = K.plans.map((pl) => `              <tr><td>${esc(pl.name)}</td><td>${esc(pl.priceLabel)}</td><td>${esc(pl.inspection)}</td><td>${esc(pl.response)}</td></tr>`).join("\n");

  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(p.name)}｜ECI株式会社（デモサイト）</title>
  <meta name="description" content="${esc(description(p))}">
  <meta name="robots" content="noindex, nofollow">
  <base href="../">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800&family=Noto+Sans+JP:wght@400;500;700;800&display=swap">
  <link rel="stylesheet" href="assets/css/site.css">
  <link rel="stylesheet" href="agent/agent.css">
</head>
<body data-page="product" data-product="${p.id}">
  <!-- 自動生成：tools/build-products.js（data/knowledge.js から作る。手で直さない） -->
  <div data-slot="header"></div>
  <main>
    <section class="pd-hero" style="--pc:${esc(p.color)}">
      <div class="wrap">
        <div>
          <div class="breadcrumb"><a href="index.html">トップ</a> / <a href="products.html">製品・プラン</a> / ${esc(p.name)}</div>
          <span class="cat">${esc(p.category)}</span>
          <h1>${esc(p.name)}</h1>
          <p class="pd-copy">${esc(p.catchcopy)}</p>
          <p class="pd-lead">${esc(p.lead)}</p>
          <div class="pd-code">商品コード ${esc(p.code)}</div>
          <div class="pd-hero__cta">
            <button type="button" class="btn btn--accent btn--ai" data-agent-open="product:${p.id}">この製品についてAIに聞く</button>
            <a class="btn btn--glass btn--arrow" href="contact.html?product=${p.id}">資料請求・お見積り</a>
          </div>
        </div>
        <div class="pd-visual">
          ${ILL[p.id] || ""}
${badges.map((b, i) => `          <div class="badge badge--${i ? "b" : "a"}">${esc(b[0])}<b>${esc(b[1])}</b></div>`).join("\n")}
        </div>
      </div>
    </section>

    <section class="section" style="padding-top:0">
      <div class="wrap">
        <div class="pd-highlights">
${p.highlights.map((h, i) => `          <div><i>${String(i + 1).padStart(2, "0")}</i>${esc(h)}</div>`).join("\n")}
        </div>
      </div>
      <div class="wrap pd-layout" style="margin-top:72px">
        <div class="pd-body" id="product" data-product-code="${esc(p.code)}">
          <h2>特長</h2>
          <div class="pd-features">
${p.features.map((f) => `            <div class="pd-feature"><h3>${esc(f[0])}</h3><p>${esc(f[1])}</p></div>`).join("\n")}
          </div>

          <h2>仕様</h2>
          <table class="spec-table">
            <tr><th>商品名</th><td>${esc(p.name)}</td></tr>
            <tr><th>商品コード</th><td>${esc(p.code)}</td></tr>
            <tr><th>カテゴリ</th><td>${esc(p.category)}</td></tr>
            <tr><th>対象</th><td>${esc(p.target)}</td></tr>
${p.specs.map((r) => `            <tr><th>${esc(r[0])}</th><td>${esc(r[1])}</td></tr>`).join("\n")}
          </table>
${sizing}
          <h2>使えるプラン</h2>
          <p>すべてのプランで初期費用0円（標準工事）、ECI Sense による遠隔監視が付きます。</p>
          <table class="spec-table">
            <thead><tr><th>プラン</th><th>月額</th><th>定期点検</th><th>故障時の駆けつけ</th></tr></thead>
            <tbody>
${plans}
            </tbody>
          </table>
        </div>
        <aside class="pd-aside" data-ask-box="${p.id}"></aside>
      </div>
    </section>
  </main>
  <div class="wrap"><p class="research-note">研究用メモ：このページは本文を HTML に直接書いた版です（Salesforce の Agent が読めるように、JavaScript で描いていません）。同じ製品を JavaScript で描いた比較用の版：<a href="product.html?id=${p.id}">product.html?id=${p.id}</a></p></div>
  <div data-slot="footer"></div>
  <script src="data/knowledge.js"></script>
  <script src="assets/js/illustrations.js"></script>
  <script src="agent/agent-config.js"></script>
  <script src="agent/agent-loader.js"></script>
  <script src="assets/js/site.js"></script>
  <script src="assets/js/demo-guide.js"></script>
</body>
</html>
`;
}

for (const p of K.products) {
  const out = path.join(root, "products", `${p.id}.html`);
  fs.writeFileSync(out, page(p));
  console.log("wrote", path.relative(root, out));
}
