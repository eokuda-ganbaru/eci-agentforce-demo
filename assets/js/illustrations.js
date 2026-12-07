/*
 * 製品のイラスト（SVG）。トップの製品カード・製品ページの両方で使う。
 * ブラウザでは window.ECI_ILLUST、商品ページの生成（tools/build-products.js）でも同じものを使う。
 */
(function (root) {
  "use strict";
  var ILLUST = {
    aircore:
      '<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<defs>' +
      '<linearGradient id="ac-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dfeceb"/></linearGradient>' +
      '<linearGradient id="ac-front" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3f8f8"/><stop offset="1" stop-color="#c9dcdb"/></linearGradient>' +
      '<linearGradient id="ac-air" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fe0c9" stop-opacity=".9"/><stop offset="1" stop-color="#5fe0c9" stop-opacity="0"/></linearGradient>' +
      '</defs>' +
      '<ellipse cx="200" cy="270" rx="150" ry="12" fill="#0b1f24" opacity=".08"/>' +
      '<rect x="48" y="58" width="304" height="104" rx="30" fill="url(#ac-body)" stroke="#cfe0df" stroke-width="2"/>' +
      '<rect x="48" y="122" width="304" height="40" rx="20" fill="url(#ac-front)"/>' +
      '<rect x="78" y="138" width="244" height="8" rx="4" fill="#0e5a60" opacity=".22"/>' +
      '<rect x="78" y="88" width="120" height="10" rx="5" fill="#0e5a60" opacity=".85"/>' +
      '<rect x="78" y="104" width="70" height="6" rx="3" fill="#0e5a60" opacity=".25"/>' +
      '<g transform="translate(300 92)"><circle r="13" fill="#e3f3f1"/><circle r="5.5" fill="#14a199"><animate attributeName="r" values="5.5;7;5.5" dur="2.4s" repeatCount="indefinite"/></circle></g>' +
      '<g fill="none" stroke="url(#ac-air)" stroke-width="7" stroke-linecap="round">' +
      '<path d="M110 176c-6 24 10 36 4 64"><animate attributeName="opacity" values=".25;1;.25" dur="3s" repeatCount="indefinite"/></path>' +
      '<path d="M170 176c-6 24 10 36 4 64"><animate attributeName="opacity" values="1;.25;1" dur="3s" repeatCount="indefinite"/></path>' +
      '<path d="M230 176c-6 24 10 36 4 64"><animate attributeName="opacity" values=".25;1;.25" dur="3.4s" repeatCount="indefinite"/></path>' +
      '<path d="M290 176c-6 24 10 36 4 64"><animate attributeName="opacity" values="1;.25;1" dur="3.4s" repeatCount="indefinite"/></path>' +
      '</g>' +
      '<g transform="translate(286 196)"><rect width="92" height="50" rx="12" fill="#fff" stroke="#e2eaea"/><text x="12" y="20" font-family="Inter,sans-serif" font-size="10" fill="#5b7075">室温</text><text x="12" y="40" font-family="Inter,sans-serif" font-size="18" font-weight="800" fill="#0b1f24">24.0℃</text></g>' +
      '</svg>',

    heatflow:
      '<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<defs>' +
      '<linearGradient id="hf-tank" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e3ecec"/><stop offset=".45" stop-color="#ffffff"/><stop offset="1" stop-color="#d4e2e1"/></linearGradient>' +
      '<linearGradient id="hf-unit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dce8e7"/></linearGradient>' +
      '<linearGradient id="hf-heat" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#e8833a"/><stop offset="1" stop-color="#ffb547"/></linearGradient>' +
      '</defs>' +
      '<ellipse cx="200" cy="274" rx="160" ry="12" fill="#0b1f24" opacity=".08"/>' +
      '<rect x="72" y="30" width="110" height="236" rx="34" fill="url(#hf-tank)" stroke="#cfe0df" stroke-width="2"/>' +
      '<rect x="94" y="70" width="20" height="170" rx="10" fill="#eef3f3"/>' +
      '<rect x="94" y="120" width="20" height="120" rx="10" fill="url(#hf-heat)"><animate attributeName="y" values="150;110;150" dur="6s" repeatCount="indefinite"/><animate attributeName="height" values="90;130;90" dur="6s" repeatCount="indefinite"/></rect>' +
      '<text x="127" y="86" font-family="Inter,sans-serif" font-size="11" font-weight="700" fill="#5b7075">HOT</text>' +
      '<text x="127" y="104" font-family="Inter,sans-serif" font-size="18" font-weight="800" fill="#0b1f24">65℃</text>' +
      '<path d="M182 196h34" stroke="#cfe0df" stroke-width="8" stroke-linecap="round"/>' +
      '<rect x="212" y="138" width="134" height="114" rx="20" fill="url(#hf-unit)" stroke="#cfe0df" stroke-width="2"/>' +
      '<circle cx="268" cy="195" r="38" fill="#eef4f4" stroke="#d4e2e1" stroke-width="2"/>' +
      '<g transform="translate(268 195)"><g><path d="M0 -30c10 6 10 20 0 30-10-10-10-24 0-30z" fill="#0e5a60" opacity=".75"/><path d="M0 -30c10 6 10 20 0 30-10-10-10-24 0-30z" fill="#0e5a60" opacity=".75" transform="rotate(120)"/><path d="M0 -30c10 6 10 20 0 30-10-10-10-24 0-30z" fill="#0e5a60" opacity=".75" transform="rotate(240)"/><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="2.4s" repeatCount="indefinite"/></g><circle r="6" fill="#fff"/></g>' +
      '<rect x="316" y="152" width="18" height="86" rx="6" fill="#0e5a60" opacity=".12"/>' +
      '<g fill="none" stroke="#ffb547" stroke-width="4" stroke-linecap="round" opacity=".8"><path d="M226 124c-6-10 6-16 0-26"><animate attributeName="opacity" values=".2;.9;.2" dur="2.6s" repeatCount="indefinite"/></path><path d="M250 124c-6-10 6-16 0-26"><animate attributeName="opacity" values=".9;.2;.9" dur="2.6s" repeatCount="indefinite"/></path></g>' +
      '</svg>',

    sense:
      '<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<defs>' +
      '<linearGradient id="sn-screen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b2a30"/><stop offset="1" stop-color="#061a1e"/></linearGradient>' +
      '<linearGradient id="sn-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fe0c9" stop-opacity=".45"/><stop offset="1" stop-color="#5fe0c9" stop-opacity="0"/></linearGradient>' +
      '</defs>' +
      '<ellipse cx="200" cy="272" rx="160" ry="12" fill="#0b1f24" opacity=".08"/>' +
      '<rect x="46" y="34" width="276" height="196" rx="20" fill="#dfe9e8"/>' +
      '<rect x="56" y="44" width="256" height="176" rx="14" fill="url(#sn-screen)"/>' +
      '<rect x="72" y="60" width="70" height="8" rx="4" fill="#5fe0c9" opacity=".8"/>' +
      '<g font-family="Inter,sans-serif"><text x="72" y="92" font-size="10" fill="#8fb0b1">今月の電力</text><text x="72" y="112" font-size="20" font-weight="800" fill="#fff">-28%</text>' +
      '<text x="170" y="92" font-size="10" fill="#8fb0b1">稼働中</text><text x="170" y="112" font-size="20" font-weight="800" fill="#fff">42/42</text></g>' +
      '<path d="M72 196 L104 180 L136 186 L168 160 L200 168 L232 146 L264 150 L296 128 L296 206 L72 206 Z" fill="url(#sn-area)"/>' +
      '<path d="M72 196 L104 180 L136 186 L168 160 L200 168 L232 146 L264 150 L296 128" fill="none" stroke="#5fe0c9" stroke-width="3" stroke-linejoin="round"/>' +
      '<circle cx="296" cy="128" r="5" fill="#5fe0c9"><animate attributeName="r" values="4;7;4" dur="2s" repeatCount="indefinite"/></circle>' +
      '<g transform="translate(250 64)"><rect width="50" height="20" rx="10" fill="#ffb547" opacity=".18"/><circle cx="12" cy="10" r="4" fill="#ffb547"/><text x="21" y="14" font-family="Inter,sans-serif" font-size="9" font-weight="700" fill="#ffb547">予兆1</text></g>' +
      '<g transform="translate(300 186)"><circle r="44" fill="#fff" stroke="#e2eaea" stroke-width="2"/><circle r="30" fill="#f4f8f7"/><circle r="9" fill="#14a199"/>' +
      '<g fill="none" stroke="#14a199" stroke-width="3" stroke-linecap="round"><path d="M-18 -18a26 26 0 0 1 36 0" opacity=".5"><animate attributeName="opacity" values=".1;.8;.1" dur="2s" repeatCount="indefinite"/></path><path d="M-11 -11a16 16 0 0 1 22 0"><animate attributeName="opacity" values=".8;.1;.8" dur="2s" repeatCount="indefinite"/></path></g></g>' +
      '</svg>',
  };
  root.ECI_ILLUST = ILLUST;
})(typeof window !== "undefined" ? window : globalThis);
