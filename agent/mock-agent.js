/*
 * モックAgent（ルールベース）
 * 目的：Salesforce 未接続でも「導線・UI・会話設計・ログ取得」を検証できるようにする。
 * 本番Agent（Agentforce）で実装するトピック／アクションと同じ単位で作ってあるので、
 * 会話シナリオの叩き台・期待値（正解）として使える。
 *
 *  トピック            ↔ Agentforce で想定するアクション
 *  ----------------------------------------------------------
 *  plan_consult        ↔ ナレッジ検索（プラン・製品）
 *  estimate            ↔ Flow: 概算見積り算出 → リード作成
 *  breakdown           ↔ Flow: 契約照合 → ケース作成
 *  inspection          ↔ Flow: 契約照合 → 次回点検日の取得
 *  faq                 ↔ ナレッジ検索
 *  escalate            ↔ Omni-Channel で有人オペレーターへ転送
 */
(function () {
  "use strict";
  var K = window.ECI_KNOWLEDGE;
  var C = (window.ECI_AGENT_CONFIG && window.ECI_AGENT_CONFIG.mock) || {};
  var A = window.ECIAgent;
  if (!K || !A) return;

  var yen = function (n) { return "¥" + Math.round(n).toLocaleString("ja-JP"); };
  var state = { flow: null, step: null, data: {} };
  var started = false;

  // ---------- UI ----------
  var root = document.createElement("div");
  root.className = "mock-agent";
  root.innerHTML =
    '<button type="button" class="mock-agent__launcher" aria-label="AIアシスタントを開く">' +
    '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path fill="currentColor" d="M12 3C6.5 3 2 6.6 2 11c0 2.4 1.3 4.6 3.4 6.1L4.5 21l4.2-2.2c1 .3 2.1.4 3.3.4 5.5 0 10-3.6 10-8.1S17.5 3 12 3Zm-4 9.3a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6Zm4 0a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6Zm4 0a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6Z"/></svg>' +
    "<span>AIに相談</span></button>" +
    '<section class="mock-agent__win" role="dialog" aria-label="' + (C.agentName || "AIアシスタント") + '" hidden>' +
    '<header class="mock-agent__head"><div class="mock-agent__avatar">E</div><div><strong>' + (C.agentName || "AIアシスタント") +
    '</strong><small>通常すぐに返信します</small></div>' +
    '<button type="button" class="mock-agent__close" aria-label="閉じる">×</button></header>' +
    '<div class="mock-agent__msgs" aria-live="polite"></div>' +
    '<div class="mock-agent__chips"></div>' +
    '<form class="mock-agent__form"><input type="text" placeholder="メッセージを入力…" aria-label="メッセージ" autocomplete="off">' +
    '<button type="submit">送信</button></form>' +
    '<p class="mock-agent__disclaimer">デモ用のモックAgentです。回答はルールベースで生成しています。</p>' +
    "</section>";
  document.body.appendChild(root);

  var win = root.querySelector(".mock-agent__win");
  var msgs = root.querySelector(".mock-agent__msgs");
  var chips = root.querySelector(".mock-agent__chips");
  var input = root.querySelector("input");

  root.querySelector(".mock-agent__launcher").addEventListener("click", function () { A.open("launcher"); });
  root.querySelector(".mock-agent__close").addEventListener("click", function () {
    win.hidden = true; root.classList.remove("is-open");
    A.log("mock.window.closed");
  });
  root.querySelector("form").addEventListener("submit", function (e) {
    e.preventDefault();
    var v = input.value.trim();
    if (!v) return;
    input.value = "";
    userSays(v);
  });
  chips.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (b) userSays(b.dataset.say || b.textContent);
  });

  // サイトの「AIに相談」ボタン → ここに来る
  A.handlers.open = function (entryPoint, payload) {
    win.hidden = false; root.classList.add("is-open");
    A.log("mock.window.opened", { entryPoint: entryPoint });
    if (!started) { started = true; botSays(C.greeting || "こんにちは！", MAIN_CHIPS); }
    var ep = String(entryPoint || "");
    if (/estimate/.test(ep)) startEstimate(payload);
    else if (/breakdown/.test(ep)) startBreakdown();
    else if (/inspection/.test(ep)) startInspection();
    else if (/^plan/.test(ep)) replyPlans(payload);
    else if (/^product/.test(ep)) replyProduct(payload);
    setTimeout(function () { input.focus(); }, 50);
  };

  // 質問の例のボタン（site.js の data-agent-say）：開いて、その質問をお客さまの発言として送る
  A.ask = function (text, entryPoint) {
    A.lastEntryPoint = entryPoint || "suggested_question";
    A.log("site.open_agent", { entryPoint: A.lastEntryPoint, text: text });
    win.hidden = false; root.classList.add("is-open");
    if (!started) { started = true; botSays(C.greeting || "こんにちは！", MAIN_CHIPS); }
    userSays(text);
  };

  var MAIN_CHIPS = ["プランを比較したい", "概算見積りをしたい", "故障を受け付けたい", "点検日を確認したい", "担当者と話したい"];

  function add(role, html) {
    var el = document.createElement("div");
    el.className = "mock-agent__msg is-" + role;
    el.innerHTML = html;
    msgs.appendChild(el);
    msgs.scrollTop = msgs.scrollHeight;
    return el;
  }
  function setChips(list) {
    chips.innerHTML = (list || []).map(function (c) {
      return typeof c === "string" ? '<button type="button">' + c + "</button>"
        : '<button type="button" data-say="' + c.say + '">' + c.label + "</button>";
    }).join("");
  }
  function botSays(html, nextChips) {
    var t = add("bot typing", "<span></span><span></span><span></span>");
    setChips([]);
    setTimeout(function () {
      t.className = "mock-agent__msg is-bot";
      t.innerHTML = html;
      msgs.scrollTop = msgs.scrollHeight;
      setChips(nextChips);
      A.log("mock.message.agent", { text: t.textContent.slice(0, 200), flow: state.flow, step: state.step });
    }, C.typingDelayMs || 500);
  }
  function userSays(text) {
    add("user", escapeHtml(text));
    A.log("mock.message.user", { text: text, flow: state.flow, step: state.step });
    route(text);
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }
  function reset() { state = { flow: null, step: null, data: {} }; }
  function topic(name, extra) { A.log("mock.topic", Object.assign({ topic: name }, extra || {})); }

  // ---------- ルーティング ----------
  function route(text) {
    var t = text.replace(/\s/g, "");
    if (/やめ|キャンセル|最初から|メニュー/.test(t)) { reset(); return botSays("承知しました。ほかにお手伝いできることはありますか？", MAIN_CHIPS); }
    if (/担当者|人と|オペレーター|有人|電話したい/.test(t)) return escalate("ユーザー要求");

    // 進行中のフローを優先
    if (state.flow === "estimate") return estimateStep(t);
    if (state.flow === "breakdown") return breakdownStep(text);
    if (state.flow === "inspection") return inspectionStep(text);

    if (/見積|いくら|費用感|月額.*台|台数/.test(t)) return startEstimate();
    if (/故障|壊れ|動かない|冷えない|温まらない|異音|水漏れ|エラー/.test(t)) return startBreakdown();
    if (/点検/.test(t) && /確認|いつ|日程|予定/.test(t)) return startInspection();
    if (/プラン|比較|違い|料金/.test(t)) return replyPlans();
    if (/AirCore|エアコン|空調/i.test(t)) return replyProduct("aircore");
    if (/HeatFlow|給湯/i.test(t)) return replyProduct("heatflow");
    if (/Sense|IoT|見える化|監視/i.test(t)) return replyProduct("sense");
    if (/ダイキン|三菱|パナソニック|他社.*(比較|安い)|どこが一番/.test(t)) {
      topic("guardrail_competitor");
      return botSays("他社さまの製品・価格についての比較評価は控えさせていただいております。ECIのプランの特長であれば詳しくご説明できます。", ["プランを比較したい", "概算見積りをしたい"]);
    }
    var hit = searchFaq(t);
    if (hit) {
      topic("faq", { q: hit.q });
      return botSays("<b>" + hit.q + "</b><br>" + hit.a, ["ほかの質問をする", "担当者と話したい"]);
    }
    topic("fallback", { text: text });
    botSays("すみません、うまく理解できませんでした。下の項目から選ぶか、別の言い方でお試しください。", MAIN_CHIPS);
  }

  function searchFaq(t) {
    var best = null, score = 0;
    K.faq.forEach(function (f) {
      var s = f.tags.reduce(function (acc, tag) { return acc + (t.indexOf(tag) >= 0 ? tag.length : 0); }, 0);
      if (s > score) { score = s; best = f; }
    });
    return score > 0 ? best : null;
  }

  // ---------- プラン・製品 ----------
  function replyPlans(focus) {
    topic("plan_consult", { focus: focus || null });
    var rows = K.plans.map(function (p) {
      return "<tr" + (focus && focus.indexOf(p.id) >= 0 ? ' class="is-focus"' : "") + "><th>" + p.name + "</th><td>" +
        p.priceLabel.replace("（税別）", "") + "</td><td>" + p.response + "</td></tr>";
    }).join("");
    botSays("3つのプランがあります（いずれも初期費用¥0）。<table class='mock-agent__table'><tr><th>プラン</th><th>月額</th><th>駆けつけ</th></tr>" + rows +
      "</table>止められない現場（介護・24時間営業）にはプレミアム、多店舗にはスタンダードが人気です。",
      ["概算見積りをしたい", "部品代はかかりますか？", "契約期間は何年ですか？"]);
  }
  function replyProduct(id) {
    var p = K.products.filter(function (x) { return x.id === String(id || "").replace("product:", ""); })[0] || K.products[0];
    topic("plan_consult", { product: p.id });
    botSays("<b>" + p.name + "</b>（" + p.category + "）<br>対象：" + p.target + "<ul>" +
      p.highlights.map(function (h) { return "<li>" + h + "</li>"; }).join("") + "</ul>",
      ["概算見積りをしたい", "プランを比較したい"]);
  }

  // ---------- 概算見積り（→ リード作成想定） ----------
  function startEstimate(payload) {
    topic("estimate");
    state = { flow: "estimate", step: "units", data: {} };
    if (payload && /^(lite|standard|premium)$/.test(payload)) state.data.plan = payload;
    botSays("概算見積りをお出しします。導入を検討している<b>台数</b>を教えてください。", ["1台", "3台", "5台", "10台以上"]);
  }
  function estimateStep(t) {
    var d = state.data;
    if (state.step === "units") {
      var m = t.match(/(\d+)/);
      if (!m) return botSays("台数を数字で教えてください（例：3台）。", ["1台", "3台", "5台"]);
      d.units = parseInt(m[1], 10);
      if (d.plan) { state.step = "term"; return askTerm(); }
      state.step = "plan";
      return botSays(d.units + "台ですね。ご希望の<b>プラン</b>は？", K.plans.map(function (p) { return p.name; }).concat(["わからない"]));
    }
    if (state.step === "plan") {
      var p = K.plans.filter(function (x) { return t.indexOf(x.name) >= 0; })[0];
      if (!p) { d.plan = "standard"; } else d.plan = p.id;
      state.step = "term";
      return askTerm(!p);
    }
    if (state.step === "term") {
      d.term = /7/.test(t) ? 7 : 5;
      var plan = K.plans.filter(function (x) { return x.id === d.plan; })[0];
      var monthly = plan.price * d.units * (d.term === 7 ? 0.95 : 1);
      A.log("mock.action", { action: "calc_estimate", input: d, monthly: monthly });
      state.step = "lead";
      return botSays(
        "<div class='mock-agent__card'><small>概算見積り（税別）</small><b>" + yen(monthly) + " / 月</b>" +
        "<span>" + plan.name + " × " + d.units + "台 × " + d.term + "年契約" + (d.term === 7 ? "（5%割引）" : "") + "</span>" +
        "<span>初期費用 ¥0（標準工事）</span></div>" +
        "正式なお見積りには現地調査が必要です。担当者から詳細をご連絡してもよろしいですか？",
        ["はい、連絡してほしい", "いいえ、今は大丈夫"]);
    }
    if (state.step === "lead") {
      if (/はい|お願いし|ほしい/.test(t)) {
        var leadId = "00Q-MOCK-" + Math.floor(Math.random() * 90000 + 10000);
        A.log("mock.action", { action: "create_lead", leadId: leadId, estimate: d });
        reset();
        return botSays("ありがとうございます。お問い合わせを受け付けました（受付番号：" + leadId + "）。<br>" +
          "<a href='contact.html?plan=" + d.plan + "&units=" + d.units + "'>お問い合わせフォーム</a>でご連絡先をご入力ください。", MAIN_CHIPS);
      }
      reset();
      return botSays("承知しました。ほかにご不明な点があればお気軽にどうぞ。", MAIN_CHIPS);
    }
  }
  function askTerm(guessed) {
    var name = K.plans.filter(function (x) { return x.id === state.data.plan; })[0].name;
    botSays((guessed ? "迷われる方が多い<b>スタンダード</b>で試算しますね。" : name + "プランですね。") +
      "契約期間は<b>5年</b>と<b>7年</b>（月額5%割引）のどちらにしますか？", ["5年", "7年"]);
  }

  // ---------- 故障受付（→ ケース作成想定） ----------
  function findContract(text) {
    var m = String(text).toUpperCase().match(/ECI-C-\d{6}|\d{6}/);
    if (!m) return null;
    var no = m[0].indexOf("ECI") === 0 ? m[0] : "ECI-C-" + m[0];
    return K.testContracts.filter(function (c) { return c.contractNo === no; })[0] || { contractNo: no, notFound: true };
  }
  function startBreakdown() {
    topic("breakdown");
    state = { flow: "breakdown", step: "contract", data: {} };
    botSays("ご不便をおかけしております。<b>契約番号</b>（ECI-C-から始まる番号）を教えてください。<br><small>テスト用：ECI-C-000123 / 000456 / 000789 / 000234 / 000901（解約済み）</small>",
      ["ECI-C-000123", "わからない"]);
  }
  function breakdownStep(text) {
    var d = state.data;
    if (state.step === "contract") {
      if (/わから|不明/.test(text)) return escalate("契約番号不明");
      var c = findContract(text);
      if (!c) return botSays("契約番号の形式が確認できませんでした。ECI-C-000123 のような形式で入力してください。", ["わからない"]);
      if (c.notFound) { A.log("mock.action", { action: "lookup_contract", result: "not_found", contractNo: c.contractNo }); return escalate("契約照合失敗"); }
      if (c.status && c.status !== "有効") { A.log("mock.action", { action: "lookup_contract", result: "inactive", contractNo: c.contractNo, status: c.status }); return escalate("契約が有効でない（" + c.status + "）"); }
      A.log("mock.action", { action: "lookup_contract", result: "found", contractNo: c.contractNo });
      d.contract = c;
      state.step = "symptom";
      return botSays("<b>" + c.customer + "</b>さま（" + c.plan + "プラン / " + c.product + " " + c.units + "台）ですね。" +
        (c.note ? "<br><small>" + escapeHtml(c.note) + "</small>" : "") + "<br>どのような<b>症状</b>ですか？",
        ["冷えない・温まらない", "異音がする", "水漏れ", "エラー表示が出ている"]);
    }
    if (state.step === "symptom") {
      d.symptom = text;
      var plan = K.plans.filter(function (p) { return p.name === d.contract.plan; })[0];
      var caseNo = "CS-MOCK-" + Math.floor(Math.random() * 900000 + 100000);
      A.log("mock.action", { action: "create_case", caseNo: caseNo, contractNo: d.contract.contractNo, symptom: d.symptom, priority: plan.id === "premium" ? "High" : "Medium" });
      reset();
      return botSays("故障受付を完了しました。<div class='mock-agent__card'><small>ケース番号</small><b>" + caseNo + "</b>" +
        "<span>症状：" + escapeHtml(d.symptom) + "</span><span>対応目安：" + plan.response + "</span>" +
        "<span>部品代：" + (plan.partsFree ? "無償" : "実費") + "</span></div>" +
        "担当エンジニアから折り返しご連絡します。急ぎの場合は " + K.company.emergencyPhone + " へ。", MAIN_CHIPS);
    }
  }

  // ---------- 点検日確認 ----------
  function startInspection() {
    topic("inspection");
    state = { flow: "inspection", step: "contract", data: {} };
    botSays("次回点検日をお調べします。<b>契約番号</b>を教えてください。", ["ECI-C-000456", "わからない"]);
  }
  function inspectionStep(text) {
    if (/わから|不明/.test(text)) return escalate("契約番号不明");
    var c = findContract(text);
    if (!c || c.notFound) return escalate("契約照合失敗");
    if (c.status && c.status !== "有効") return escalate("契約が有効でない（" + c.status + "）");
    A.log("mock.action", { action: "get_next_inspection", contractNo: c.contractNo });
    reset();
    botSays(c.customer + "さまの次回点検日は <b>" + c.nextInspection + "</b> です。<br>変更は点検日の3営業日前まで可能です。" +
      (c.note ? "<br><small>" + escapeHtml(c.note) + "</small>" : ""), ["点検の日程を変更したい", "メニューに戻る"]);
  }

  // ---------- 有人エスカレーション ----------
  function escalate(reason) {
    topic("escalate", { reason: reason });
    A.log("mock.action", { action: "transfer_to_agent", reason: reason });
    reset();
    botSays("担当者におつなぎします（モックのため実際の転送は行いません）。<br>" +
      "お急ぎの場合：<br>・故障 " + K.company.emergencyPhone + "<br>・その他 " + K.company.phone, MAIN_CHIPS);
  }
})();
