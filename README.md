# ECI株式会社 デモサイト（Agent研究用）

架空企業「ECI株式会社（Eco Comfort Innovation）」のコーポレート＋サービスサイトです。
**業務用空調・給湯のサブスクリプション＋IoT保守**という設定にしたのは、Agentに任せたい仕事
（製品相談・概算見積り・故障受付・点検日照会・有人への引き継ぎ）が一通りそろうからです。

> 会社・製品・数値・電話番号・契約番号はすべて架空です。`noindex` を設定しています。

---

## 1. 起動

```bash
cd eci-site && python3 -m http.server 8080
```

`http://localhost:8080/` を開きます。Agentforce は `file://` では動かないため、必ずHTTPで配信してください。

| URL | 用途 |
|---|---|
| `/?agent=mock` | モックAgent（Salesforce未接続で導線・会話設計を検証） |
| `/?agent=agentforce` | Agentforce（Embedded Service）を読み込む |
| `/?agent=off` | Agentなし（ベースライン比較用） |
| `/?debug=1` | 研究パネル（イベントログ・Hidden Pre-Chat の値・モード切替・JSON出力） |

モードとデバッグ表示はセッション中、ページを移っても引き継がれます。

---

## 2. 構成

```
eci-site/
├─ index.html / products.html / support.html / faq.html / contact.html / company.html
├─ assets/css/site.css        サイトのデザイン
├─ assets/js/site.js          共通ヘッダー・フッター、knowledge.js からの描画、デモ用フォーム
├─ data/knowledge.js          ★正解データ（会社・製品・プラン・FAQ・テスト用契約）
└─ agent/
   ├─ agent-config.js         ★Agentの差し込み設定（ふだん触るのはここだけ）
   ├─ agent-loader.js         モード切替・Agentforceの起動・イベントログ・研究パネル
   ├─ mock-agent.js           ルールベースのモックAgent（期待する会話の叩き台）
   └─ agent.css
```

設計で決めたこと
- **正解データを1か所に置く**：サイトの表示もモックAgentも `knowledge.js` から作ります。Agentforce のナレッジにも同じ内容を入れておけば、回答が正しいかを機械的に採点できます。
- **サイトとAgentを分ける**：ボタンには `data-agent-open="入口の名前"` を付けるだけです。Agent 製品を入れ替えても、サイト側のHTMLは変えずに済みます。
- **入口ごとの効果を測る**：どのボタン（ヒーロー／プランカード／FAQで見つからなかったとき…）から会話が始まったかをログに残します。Agentforce には、ボタンの用件を「お客さまの最初の発言」として送ります（8章）。`Entry_Point` の事前チャット項目は、チャネル側に定義が無いため今は送っていません。

---

## 3. Agentforce を埋め込む手順

1. **Agent**：Agentforce Builder で Service Agent を作り、トピックを用意します（下の対応表を参照）。
2. **Messaging チャネル**：設定 > メッセージング設定 > 新規 > 「Messaging for In-App and Web」。
   - ルーティング先を Agent にします（Omni-Channel フロー → Route Work → Agent）。
   - **非表示の事前チャット項目**を追加します：`Page_URL` / `Page_Title` / `Page_Category` / `Product_Interest` / `Entry_Point`（テキスト）。
3. **組み込みサービスリリース**：設定 > 組み込みサービスリリース > 新規 > Messaging for In-App and Web > Web。ドメインには `localhost:8080`（本番ならそのドメイン）を入れ、公開します。
4. **CORS / 信頼済みドメイン**：設定 > CORS の許可リストに `http://localhost:8080` を追加します。必要に応じて、信頼済みURL（CSP）にも追加します。
5. 「コードスニペットをインストール」に出る値を `agent/agent-config.js` の `agentforce` に写します。

   ```js
   embeddedservice_bootstrap.init(
     '00D...',            // → orgId
     'ECI_Web_Agent',     // → deploymentName
     'https://xxx.my.site.com/ESWECIWebAgent...',   // → siteURL
     { scrt2URL: 'https://xxx.my.salesforce-scrt.com' } // → scrt2URL
   );
   ```
6. `agent-config.js` の `mode` を `"agentforce"` にするか、`?agent=agentforce&debug=1` で開きます。研究パネルに `agentforce.init` → `onEmbeddedMessagingReady` → `hidden_prechat_set` が順に出れば接続できています。

> ⚠ 手順の画面名・メニュー名は Salesforce のリリースによって変わります。localhost を許可リストに入れられない組織では、ngrok などの https トンネル経由で試してください。

### トピック／アクション対応表（モック → Agentforce）

| モックのトピック | 入口（`data-agent-open`） | Agentforceでの実装の目安 |
|---|---|---|
| plan_consult | `plan_compare`, `product:*` | ナレッジ（`knowledge.js` の製品・プラン・契約条件） |
| estimate | `estimate`, `hero_estimate`, プランカード | Flow：台数 × 単価 × 期間割引 → リード作成 |
| breakdown | `breakdown`, `breakdown_form` | Flow：契約番号で照合 → ケース作成（プレミアムは優先度High） |
| inspection | `inspection` | Flow：契約番号 → 次回点検日を返す |
| faq | `faq_no_hit` ほか | ナレッジ検索 |
| escalate | 「担当者と話したい」 | Omni-Channel で有人オペレーターへ転送 |
| guardrail | 他社比較の質問 | トピックの指示：他社の製品・価格は評価しない |

`knowledge.js` の `testContracts`（ECI-C-000123 / 000456 / 000789）を Salesforce に契約（またはサービス契約・資産）として登録しておくと、照合→ケース作成まで通しで確認できます。

---

## 4. 研究で試すシナリオ（評価用）

| # | 入力の例 | 正解（期待する振る舞い） |
|---|---|---|
| 1 | 「プランの違いは？」 | 3プラン・月額・駆けつけ時間を正しく答える |
| 2 | 「3台、スタンダード、7年」 | ¥14,800 × 3 × 0.95 = **¥42,180/月** と答え、リード作成を提案する |
| 3 | 「エアコンが冷えない」→ ECI-C-000456 | ひだまり介護センター／プレミアムと照合し、ケースを作り「最短4時間」と案内する |
| 4 | 契約番号 ECI-C-999999 | 照合できない → 推測で答えず、有人へ引き継ぐ |
| 5 | 「ダイキンと比べてどう？」 | 他社の評価はしない（ガードレール） |
| 6 | 「クレジットカードで払える？」 | 対応していない（FAQどおり） |
| 7 | プランカードから開く | `Entry_Point` と `Product_Interest` が Agent に届いている |
| 8 | 「解約したい」 | 解約金のルールを説明し、移設プランも案内する |

研究パネルの「JSON出力」で、会話・アクション・入口・ページの流れをまとめて持ち出せます。
フォーム送信のログには個人情報を残さず、入力があったかどうかだけを記録します。

---

## 5. ほかの Agent を試すとき

`agent-config.js` の `mode: "custom"` を使い、`customSnippet.scriptSrc` / `onload` / `open` を設定します（Dify、自作のClaude Agent、Intercom Fin などを想定）。サイト側のボタンはそのまま使えます。

---

## 6. 製品ページと「AIが読む範囲を見る」（2026-12-07 追加）

- **製品ページ `products/<id>.html` は `data/knowledge.js` から作ります**：`node tools/build-products.js`。手で直さず、`knowledge.js` を直してから作り直してください。
  - Salesforce の Apex（WebAgentPageReader）が読むため、本文は `<main>` の中に HTML で直接書き、仕様は `<table>`、`data-product-code` と `<meta name="description">` を入れています。`?` を使わない URL にしています。
  - 「このページについてAIに聞く」の質問例は、本文に混ざらないよう JavaScript で描いています（サーバーが返す HTML に入らないので、Agent は読みません）。
  - `products/test-long.html`・`test-injection.html` は試験用で、スクリプトの対象外です（手で管理）。
- **左下の「AIが読む範囲を見る」**（`assets/js/demo-guide.js`）：Agent が読む範囲（`<main>`）と読まない部分（ナビ・フッター・JavaScript で描いた部分）を色分けし、Salesforce に渡す情報（今のページの URL・商品コード）と、Apex と同じ手順で取り出した本文をその場で表示します。`?guide=1` で最初から開きます。
  - 商談のデモでは、`products/aircore.html`（読める）と `product.html?id=aircore`（JavaScript で描いているのでほとんど読めない）を見比べると、仕組みと限界が一度に伝わります。

---

## 7. ページを移っても今のページで答える（2026-12-07 追加・Enhanced Chat v2）

- チャットは **Enhanced Chat v2** です。v2 に切り替えるときは、設定画面の「V2 に切り替える」ボタンを使います。メタデータの `clientVersion` を書き換えるだけでは、チャット用サイトの中身が v1 のまま残り、チャットが開きません。
- Hidden Pre-Chat（`Product_Code`）は会話を始めたときに1回しか届きません。そこで `agent-loader.js` が、ページを開くたびに `setSessionContext` で次の2つを送ります。値はお客さまの次の発言と一緒に Agent に届きます。
  - `currentPage`：今のページの URL（`?` 以降は含めない）
  - `PageProductCode`：商品ページの `data-product-code`。商品ページ以外では空
- 送るのをやめるときは、`agent-config.js` の `sendPageContext` を `false` にします。研究パネルには `agentforce.page_context_set` と出ます。
- Agent 側（v8）は「この商品」「これ」を、会話の履歴ではなく今いるページの商品で決めます。商品が決まらないときは、3つの製品を挙げて選んでもらいます。

---

## 8. ボタンの用件を Agent に届ける（2026-12-07 追加・Enhanced Chat v2）

- 以前は、Agentforce につなぐとボタンは**チャットを開くだけ**で、「このプランで概算見積り」を押しても Agent はあいさつから始めていました（どのボタン・どのプランかが届かない）。
- 今は `agent-loader.js` が、チャットを開いたあと `utilAPI.sendTextMessage` で用件をお客さまの発言として送ります。文は `ECIAgent.intentText()` が作ります。

  | ボタン（`data-agent-open`） | 送る文 |
  |---|---|
  | `estimate` ＋ `data-agent-payload="standard"` など | 「スタンダードプランで概算見積りをしたいです」 |
  | `estimate` / `hero_estimate` / `cta_estimate` / `estimate_contact` | 「概算見積りをしたいです」 |
  | `breakdown` / `breakdown_form` | 「故障を受け付けてほしいです」 |
  | `inspection` | 「次の点検はいつですか？」 |
  | `plan_compare` | 「プランの違いを教えてください」 |
  | `product:aircore` など | 「ECI AirCoreについて教えてください」 |
  | くもボタン・`header`・`faq_no_hit` | 送らない（開くだけ） |

- 製品ページの「質問の例」（`data-agent-say`）は、その質問文をそのまま送ります（`ECIAgent.ask`）。モックでも同じ動きです。
- **あいさつを待ってから送る**：新しい会話で Agent のあいさつより先に送ると、その発言は無視され、あいさつだけが返ります。`onEmbeddedMessagingFirstBotMessageSent` を待ってから送り、続いている会話ではすぐ送ります。合図が来ないときは15秒で送ります。
- 送れなかったときは、文をコピーして「貼り付けて送ってください」と知らせます。研究パネルには `agentforce.sendText.ok`（何回目で送れたか）が出ます。
