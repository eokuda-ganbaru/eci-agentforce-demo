/*
 * ===========================================================
 *  Agent 差し込み設定（研究用）— ここだけ触れば Agent を切り替えられる
 * ===========================================================
 *
 *  mode:
 *    "mock"       … ローカルのモックAgent（Salesforce未接続でもUI・導線を検証できる）
 *    "agentforce" … Salesforce Agentforce（Embedded Service / Messaging for In-App and Web）
 *    "custom"     … 任意のスニペット（Dify / Intercom / 自作Agent 等）を customSnippet で読み込む
 *    "off"        … Agentを表示しない（ベースライン比較用）
 *
 *  URLで一時的に上書きできる： ?agent=mock / ?agent=agentforce / ?agent=off
 *  研究用デバッグパネル：      ?debug=1
 */
window.ECI_AGENT_CONFIG = {
  mode: "agentforce",

  // ---- Agentforce（Embedded Service Deployment の「コードスニペット」から転記） ----
  // 設定 > 組み込みサービスリリース > [リリース名] > コードスニペットをインストール
  agentforce: {
    orgId: "00Dbm000016rTpV",                       // embeddedservice_bootstrap.init の第1引数（検証組織）
    deploymentName: "Web_Site_Chat",                // 第2引数（リリースのAPI参照名）
    siteURL: "https://orgfarm-90e5daceee-dev-ed.develop.my.site.com/ESWWebSiteChat1796374575586", // 第3引数
    scrt2URL: "https://orgfarm-90e5daceee-dev-ed.develop.my.salesforce-scrt.com", // 第4引数 { scrt2URL }
    language: "ja",

    // 非表示の事前チャット項目（Messaging Channel 側で同名の項目を定義しておくこと）
    // 値は関数：ページ文脈を Agent に渡す → トピック分類・回答精度の検証に使う
    hiddenPrechatFields: {
      // 商品ページの商品コード（チャネルのカスタムパラメータ Product_Code と同名）。商品ページ以外は空
      Product_Code: () => { const el = document.querySelector("[data-product-code]"); return el ? el.dataset.productCode : ""; },
      // 以下はチャネルにパラメータを足してから有効にする（未定義の項目を送ると Pre-Chat 全体が失敗するおそれがあるため）
      // Page_URL: () => location.href,
      // Page_Title: () => document.title,
      // Entry_Point: () => (window.ECIAgent && window.ECIAgent.lastEntryPoint) || "launcher",
    },

    // ページを開くたびに「今いるページ」を Agent に送るか（Enhanced Chat v2 の setSessionContext）。
    // 送るもの：currentPage（URL。? 以降は含めない）と PageProductCode（商品ページの data-product-code）。
    // Hidden Pre-Chat は会話の開始時に1回しか届かないので、会話の途中でページを移ったときはこちらで伝える。
    sendPageContext: true,

    // 起動ボタン（「AIに相談」）から開くか。false ならSalesforce標準のボタンのみ
    launchFromSiteButtons: true,

    // 会話中にページを移ったとき、チャット窓を開いたままにするか。
    // false（既定）：ページを移ると閉じた状態で読み込み、ボタンを押したときだけ開く
    // true：Salesforce 標準の動きどおり、開いた状態で読み込む
    keepWindowOpenAcrossPages: false,
  },

  // ---- 任意のスニペット（mode: "custom" のとき） ----
  customSnippet: {
    scriptSrc: "",          // 例: "https://example.com/widget.js"
    onload: null,           // 例: function () { window.MyWidget.init({...}) }
    open: null,             // 「AIに相談」ボタン押下時の処理
  },

  // ---- モックAgent ----
  mock: {
    // 名前とあいさつは Agentforce 側（組織で有効な v6。原本は ECI設定/agentforce/Web_Site_Agent.agent）とそろえる
    agentName: "ECI AIアシスタント ソラ（モック）",
    greeting: "こんにちは、ECIのAIアシスタント「ソラ」です。業務用エアコン・給湯機のプランや料金のご相談、概算見積り、故障や点検のご連絡を承ります。ご用件をお聞かせください。",
    typingDelayMs: 600,
  },
};
