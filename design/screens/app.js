/* Vectant app prototype. Plain JS, no build step. It exists to show layout, hierarchy, copy and flow;
   the production app is React + Tailwind + Radix (see design/README.md). All data here is sample data. */
(function () {
  'use strict';
  var root = document.documentElement;
  var S = { lang: 'en', route: 'home', collapsed: false, menu: false, overlay: null, flow: null, period: '90d', outcome: 'auto' };
  var T = function (en, zh) { return S.lang === 'zh' ? zh : en; };

  // ---------- icons (Lucide style, 24 grid, 1.5 stroke) ----------
  var I = {
    home: '<path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.500v-5.500h-5V20H5a1 1 0 0 1-1-1v-8.500Z"/>',
    wallet: '<path d="M4 7.500A2.500 2.500 0 0 1 6.500 5H18v3M4 7.500V17a2.500 2.500 0 0 0 2.500 2.500H20V8H6.500A2.500 2.500 0 0 1 4 7.500ZM16 13.700v.1"/>',
    swap: '<path d="M4 8h15l-3.500-3.500M20 16H5l3.500 3.500"/>',
    card: '<rect x="3" y="5.500" width="18" height="13" rx="2.500"/><path d="M3 10h18"/>',
    earn: '<path d="M7 17 17 7"/><circle cx="8" cy="8" r="2"/><circle cx="16" cy="16" r="2"/>',
    borrow: '<path d="M12 4 3.500 8.500 12 13l8.500-4.500L12 4ZM3.500 12.500 12 17l8.500-4.500M3.500 16.500 12 21l8.500-4.500"/>',
    trade: '<path d="M8 4v3M8 15v5M16 4v6M16 17v3"/><rect x="6" y="7" width="4" height="8" rx="1"/><rect x="14" y="10" width="4" height="7" rx="1"/>',
    users: '<circle cx="9" cy="8.500" r="3.500"/><path d="M2.500 19.500c.6-3.200 3.200-5 6.500-5s5.900 1.800 6.500 5M16 5.200a3.500 3.500 0 0 1 0 6.600M18.500 14.800c1.700.7 2.700 2.300 3 4.700"/>',
    settings: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    search: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4 4"/>',
    bell: '<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 2h-15l1.500-2ZM10 20.500a2.200 2.200 0 0 0 4 0"/>',
    chev: '<path d="m7 10 5 5 5-5"/>',
    updown: '<path d="m8 9.500 4-4 4 4M8 14.500l4 4 4-4"/>',
    left: '<path d="m14.500 6-6 6 6 6"/>',
    right: '<path d="m9.500 6 6 6-6 6"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
    clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
    alert: '<path d="M12 4 2.800 19.500h18.400L12 4ZM12 10v4.500M12 17.200v.1"/>',
    scan: '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M7 12h10"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    send: '<path d="M7 17 17 7M8 7h9v9"/>',
    receive: '<path d="M17 7 7 17M16 17H7V8"/>',
    convert: '<path d="M4 12a8 8 0 0 1 13.700-5.600L20 8.500M20 4.500v4h-4M20 12a8 8 0 0 1-13.700 5.600L4 15.500M4 19.500v-4h4"/>',
    panel: '<rect x="3.500" y="4.500" width="17" height="15" rx="2.500"/><path d="M9.500 4.500v15"/>',
    more: '<circle cx="5" cy="12" r="1.200"/><circle cx="12" cy="12" r="1.200"/><circle cx="19" cy="12" r="1.200"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12 19.500 3.500M16 7l3 3"/>',
    globe: '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c2.500 2.700 2.500 14.300 0 17M12 3.500c-2.500 2.700-2.500 14.300 0 17"/>',
    moon: '<path d="M19.500 14A8 8 0 0 1 10 4.500a8 8 0 1 0 9.500 9.500Z"/>',
    logout: '<path d="M14 4.500h3.500a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14M10 8l-4 4 4 4M6 12h9"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    eye: '<path d="M2.500 12s3.500-6.500 9.500-6.500 9.500 6.500 9.500 6.500-3.500 6.500-9.500 6.500S2.500 12 2.500 12Z"/><circle cx="12" cy="12" r="2.500"/>',
    snow: '<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9"/>',
    phone: '<rect x="7" y="3" width="10" height="18" rx="2.500"/><path d="M11 17.500h2"/>',
    file: '<path d="M7 3.500h7l4 4V19a1.500 1.500 0 0 1-1.500 1.500H7A1.500 1.500 0 0 1 5.500 19V5A1.500 1.500 0 0 1 7 3.500ZM14 3.500v4h4"/>'
  };
  var ic = function (n, cls) { return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + I[n].replace(/(\.\d)00\b/g, '$1') + '</svg>'; };
  var BARS = ['M2 27h5l3.2 -8h-5z', 'M9.5 27h5l6 -15h-5z', 'M17 27h5l8.800 -22h-5z'];
  var sym = function (cls) { return '<svg class="' + (cls || '') + '" viewBox="0 0 32 32" aria-hidden="true">' + BARS.map(function (d) { return '<path class="bar" fill="currentColor" d="' + d + '"/>'; }).join('') + '</svg>'; };

  // ---------- sample data ----------
  var BIZ = 'Harbourline Logistics (Asia Pacific) Holdings Limited';
  var ACCOUNTS = [
    { id: 'usd', code: 'USD', flag: 'US', name: function () { return T('Operating', '运营账户'); }, place: function () { return T('United States', '美国'); }, bal: 'US$284,930.42', num: 284930.42 },
    { id: 'hkd', code: 'HKD', flag: 'HK', name: function () { return T('Hong Kong payroll', '香港薪资账户'); }, place: function () { return T('Hong Kong', '中国香港'); }, bal: 'HK$1,204,880.00' },
    { id: 'eur', code: 'EUR', flag: 'EU', name: function () { return T('Europe suppliers', '欧洲供应商账户'); }, place: function () { return T('Lithuania', '立陶宛'); }, bal: '€86,410.55' },
    { id: 'sgd', code: 'SGD', flag: 'SG', name: function () { return T('Singapore reserve', '新加坡储备账户'); }, place: function () { return T('Singapore', '新加坡'); }, bal: 'S$0.00' }
  ];
  var WALLETS = [
    { chain: 'Ethereum', sym: 'ETH', name: function () { return T('Treasury wallet', '资金库钱包'); }, assets: function () { return T('3 assets', '3 种资产'); }, bal: 'US$571,150.00', sub: '112.4000 ETH · 250,000.00 USDC' },
    { chain: 'Aptos', sym: 'APT', name: function () { return T('Aptos wallet', 'Aptos 钱包'); }, assets: function () { return T('1 asset', '1 种资产'); }, bal: 'US$11,250.00', sub: '1,250.00 APT' }
  ];
  var RECIPIENTS = [
    { id: 'kestrel', name: 'Kestrel Robotics Pte. Ltd.', sub: function () { return T('SGD account ending 4471 · Singapore', 'SGD 账户，尾号 4471 · 新加坡'); }, ini: 'KR' },
    { id: 'harbour', name: 'Shenzhen Brightway Components Co., Ltd.', sub: function () { return T('HKD account ending 9268 · Hong Kong', 'HKD 账户，尾号 9268 · 中国香港'); }, ini: 'SB' },
    { id: 'nordwind', name: 'Nordwind GmbH', sub: function () { return T('IBAN ending 3000 · Germany', 'IBAN 尾号 3000 · 德国'); }, ini: 'NG' },
    { id: 'amara', name: 'Amara Okafor', sub: function () { return T('Contractor · USD account ending 0142', '承包商 · USD 账户，尾号 0142'); }, ini: 'AO' }
  ];
  var RATE = 7.8003, LIMIT = 10000;
  var NUM = { usd: 284930.42, hkd: 1204880, eur: 86410.55, sgd: 0 }, PRE = { usd: 'US$', hkd: 'HK$', eur: '€', sgd: 'S$' }, PER_USD = { usd: 1, hkd: 7.8003, eur: 0.9512, sgd: 1.3421 };
  var acct = function (id) { return ACCOUNTS.filter(function (a) { return a.id === id; })[0]; };
  var CARDS = [
    { id: 'c1', holder: 'Mei Ling Chen', ini: 'MC', label: function () { return T('Company card', '公司卡'); }, type: 'physical', last4: '7716', exp: '11/29', frozen: false, spent: 18240.50, limit: 50000 },
    { id: 'c2', holder: 'Amara Okafor', ini: 'AO', label: function () { return T('Cloud and software', '云服务与软件'); }, type: 'virtual', last4: '4821', exp: '09/29', frozen: false, spent: 3912.77, limit: 5000 },
    { id: 'c3', holder: 'Priya Raman', ini: 'PR', label: function () { return T('Marketing', '市场推广'); }, type: 'virtual', last4: '2250', exp: '03/30', frozen: false, spent: 9870.00, limit: 10000 },
    { id: 'c4', holder: 'Daniel Wong', ini: 'DW', label: function () { return T('Travel', '差旅'); }, type: 'physical', last4: '0937', exp: '02/28', frozen: true, spent: 0, limit: 20000 }
  ];
  var MEMBERS = [['Mei Ling Chen', 'MC', function () { return T('Finance', '财务'); }], ['Daniel Wong', 'DW', function () { return T('Owner', '所有者'); }], ['Priya Raman', 'PR', function () { return T('Finance', '财务'); }], ['Amara Okafor', 'AO', function () { return T('Cardholder', '持卡人'); }], ['Tomás Herrera', 'TH', function () { return T('Trader', '交易员'); }]];
  var FUNDS = [['usdc', 'USDC', function () { return T('Treasury wallet · Ethereum', '资金库钱包 · Ethereum'); }, '250,000.00 USDC'], ['eth', 'ETH', function () { return T('Treasury wallet · Ethereum', '资金库钱包 · Ethereum'); }, '112.4000 ETH'], ['apt', 'APT', function () { return T('Aptos wallet', 'Aptos 钱包'); }, '1,250.00 APT']];
  var fmt = function (n, d) { return n.toLocaleString('en-US', { minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d }); };
  var amtHtml = function (s) { var m = s.match(/^(.*)(\.\d+)$/); return m ? m[1] + '<span class="amt-minor">' + m[2] + '</span>' : s; };

  // ---------- shell ----------
  var NAV = [
    { group: function () { return T('Banking', '银行'); }, items: [
      { id: 'home', icon: 'home', label: function () { return T('Home', '首页'); } },
      { id: 'accounts', icon: 'wallet', label: function () { return T('Accounts', '账户'); } },
      { id: 'payments', icon: 'swap', label: function () { return T('Payments', '付款'); }, badge: 2 },
      { id: 'cards', icon: 'card', label: function () { return T('Cards', '卡片'); } } ] },
    { group: function () { return T('Capital', '资本'); }, items: [
      { id: 'earn', icon: 'earn', label: function () { return T('Earn', '理财'); } },
      { id: 'borrow', icon: 'borrow', label: function () { return T('Borrow', '借贷'); } },
      { id: 'trade', icon: 'trade', label: function () { return T('Trade', '交易'); } } ] }
  ];
  var navLabel = function (id) { var r; NAV.forEach(function (g) { g.items.forEach(function (i) { if (i.id === id) r = i.label(); }); }); return r || (id === 'team' ? T('Team', '团队') : T('Settings', '设置')); };

  var TABLET = window.matchMedia('(max-width: 1023px)');
  function shell() {
    var nav = NAV.map(function (g) {
      return '<div class="nav-group"><div class="nav-label">' + g.group() + '</div>' + g.items.map(function (i) {
        return '<button class="nav-item" data-go="' + i.id + '"' + (S.route === i.id ? ' aria-current="page"' : '') + ' title="' + i.label() + '">' + ic(i.icon) + '<span class="lbl">' + i.label() + '</span>' + (i.badge ? '<span class="badge" aria-label="' + T(i.badge + ' waiting', i.badge + ' 项待处理') + '">' + i.badge + '</span>' : '') + '</button>';
      }).join('') + '</div>';
    }).join('');
    var menu = !S.menu ? '' : '<div class="menu" role="menu">' +
      '<button class="nav-item" role="menuitem" data-act="toast" data-msg="' + T('Business switcher comes with the shell detail screens', '企业切换器将在后续界面中提供') + '">' + ic('updown') + T('Switch business', '切换企业') + '</button><hr>' +
      '<button class="nav-item" role="menuitem" data-go="team">' + ic('users') + T('Team', '团队') + '</button>' +
      '<button class="nav-item" role="menuitem" data-go="settings">' + ic('settings') + T('Settings', '设置') + '</button><hr>' +
      '<button class="nav-item" role="menuitem" data-act="lang">' + ic('globe') + T('Language', '语言') + '<small>' + T('English', '简体中文') + '</small></button>' +
      '<button class="nav-item" role="menuitem" data-act="theme">' + ic('moon') + T('Theme', '主题') + '<small>' + (isDark() ? T('Dark', '深色') : T('Light', '浅色')) + '</small></button><hr>' +
      '<button class="nav-item" role="menuitem" data-act="toast" data-msg="' + T('Signed out (prototype)', '已退出（原型）') + '">' + ic('logout') + T('Sign out', '退出登录') + '</button></div>';
    var tab = function (id, icon) { return '<button class="tab-item" data-go="' + id + '"' + (S.route === id ? ' aria-current="page"' : '') + '>' + ic(icon, 'ico-24') + '<span>' + navLabel(id) + '</span></button>'; };
    var narrow = TABLET.matches;   // 768-1023: icon-only sidebar, no toggle
    return '<div class="app' + (S.collapsed || narrow ? ' collapsed' : '') + '">' +
      '<aside class="side" aria-label="' + T('Main navigation', '主导航') + '">' +
        '<div class="side-top"><svg class="logo" viewBox="0 0 131.6 32" aria-label="Vectant"><use href="#lockup"/></svg>' + sym('logo-sym') +
          '<button class="ibtn collapse" data-act="collapse" aria-label="' + T('Collapse sidebar', '收起侧边栏') + '" style="width:32px;height:32px">' + ic('panel') + '</button></div>' +
        '<button class="btn btn-primary" data-act="launch" title="' + T('Move money', '转账付款') + '">' + ic('swap', 'ico-16') + '<span class="lbl">' + T('Move money', '转账付款') + '</span></button>' +
        nav +
        '<div class="side-foot">' + menu + '<button class="ws" data-act="menu" aria-haspopup="menu" aria-expanded="' + S.menu + '" title="' + BIZ + '"><span class="avatar">HL</span><span class="ws-name"><span class="t-small t-strong">' + BIZ + '</span><span class="t-caption t-muted">Mei Ling Chen · ' + T('Finance', '财务') + '</span></span>' + ic('updown', 'ico-16') + '</button></div>' +
      '</aside>' +
      '<div class="main">' +
        '<header class="topbar">' +
          '<button class="m-switch" data-act="toast" data-msg="' + T('Business switcher comes with the shell detail screens', '企业切换器将在后续界面中提供') + '"><span class="avatar">HL</span><span>' + BIZ + '</span>' + ic('chev', 'ico-16') + '</button>' +
          (S.collapsed && !narrow ? '<button class="ibtn collapse-hint" data-act="collapse" aria-label="' + T('Expand sidebar', '展开侧边栏') + '">' + ic('panel') + '</button>' : '') +
          '<button class="search" data-act="toast" data-msg="' + T('Command palette is designed in the next round', '命令面板将在下一轮设计') + '">' + ic('search', 'ico-16') + '<span>' + T('Search or jump to', '搜索或跳转') + '</span><kbd>⌘K</kbd></button>' +
          '<div class="top-end"><button class="ibtn m-only" aria-label="' + T('Search', '搜索') + '" data-act="toast" data-msg="' + T('Search is designed in the next round', '搜索将在下一轮设计') + '">' + ic('search') + '</button>' +
          '<button class="ibtn" aria-label="' + T('Notifications, 3 new', '通知，3 条新消息') + '" data-act="toast" data-msg="' + T('Notifications panel is designed in the next round', '通知面板将在下一轮设计') + '">' + ic('bell') + '<span class="dot"></span></button></div>' +
        '</header>' +
        '<main class="content" id="content"><div class="content-in">' + page() + '</div></main>' +
      '</div>' +
      '<nav class="tabbar" aria-label="' + T('Main navigation', '主导航') + '">' + tab('home', 'home') + tab('accounts', 'wallet') +
        '<button class="tab-move" data-act="launch" aria-label="' + T('Move money', '转账付款') + '">' + ic('swap', 'ico-24') + '</button>' + tab('cards', 'card') +
        '<button class="tab-item" data-act="more">' + ic('more', 'ico-24') + '<span>' + T('More', '更多') + '</span></button></nav>' +
    '</div>';
  }

  // ---------- pages ----------
  function page() {
    if (S.route === 'home') return home();
    if (S.route === 'accounts') return accounts();
    if (S.route === 'cards') return S.card ? cardDetail() : cards();
    return '<div class="card placeholder"><div class="row-icon acc" style="width:56px;height:56px">' + ic('clock', 'ico-24') + '</div><h1 class="t-h2">' + navLabel(S.route) + '</h1><p class="t-muted" style="max-width:44ch">' +
      T('This area is designed in a later phase. Home, Accounts and Move money are ready to review.', '此模块将在后续阶段设计。首页、账户和转账付款已可预览。') + '</p><button class="btn btn-secondary" data-go="home">' + T('Back to Home', '返回首页') + '</button></div>';
  }

  var SPLIT = [
    { k: function () { return T('Cash', '现金'); }, v: 'US$532,180.42', w: 41.4, c: 'var(--color-chart-1)' },
    { k: function () { return T('Crypto', '加密资产'); }, v: 'US$582,400.00', w: 45.3, c: 'var(--color-chart-3)' },
    { k: function () { return T('Invested', '已投资'); }, v: 'US$170,350.00', w: 13.3, c: 'var(--color-chart-4)' },
    { k: function () { return T('Borrowed', '已借款'); }, v: '−US$120,000.00', w: 0, c: 'var(--color-chart-7)' }
  ];
  var FLOW = {
    '30d': { labels: function () { return [T('17 Nov', '11月17日'), T('24 Nov', '11月24日'), T('1 Dec', '12月1日'), T('8 Dec', '12月8日')]; }, inn: [62, 48, 91, 74], out: [41, 55, 38, 63], tin: 'US$275,400.00', tout: 'US$197,120.00' },
    '90d': { labels: function () { return [T('Oct', '10月'), T('Nov', '11月'), T('Dec', '12月')]; }, inn: [318, 402, 275], out: [286, 331, 197], tin: 'US$995,210.00', tout: 'US$814,630.00' },
    '12m': { labels: function () { return ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map(function (m) { return T(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1], m + '月'); }); }, inn: [210, 244, 198, 265, 301, 280, 322, 296, 340, 318, 402, 275], out: [188, 201, 214, 230, 262, 255, 270, 301, 288, 286, 331, 197], tin: 'US$3,451,900.00', tout: 'US$3,023,400.00' }
  };

  function chart() {
    var d = FLOW[S.period], labels = d.labels(), n = labels.length, W = 720, H = 220, L = 44, B = 28, top = 8;
    var max = Math.ceil(Math.max.apply(null, d.inn.concat(d.out)) / 100) * 100, plotH = H - B - top, slot = (W - L) / n, bw = Math.min(28, slot / 3.2), out = '';
    for (var g = 0; g <= 4; g++) {
      var y = top + plotH - (plotH * g / 4), v = max * g / 4;
      out += '<line x1="' + L + '" x2="' + W + '" y1="' + (y + 0.5) + '" y2="' + (y + 0.5) + '" stroke="var(--color-border)"' + (g ? ' stroke-dasharray="2 4"' : '') + '/><text x="' + (L - 8) + '" y="' + (y + 4) + '" text-anchor="end">' + (v ? v + 'k' : '0') + '</text>';
    }
    for (var i = 0; i < n; i++) {
      var cx = L + slot * i + slot / 2, hi = plotH * d.inn[i] / max, ho = plotH * d.out[i] / max;
      out += '<rect x="' + (cx - bw - 2) + '" y="' + (top + plotH - hi) + '" width="' + bw + '" height="' + hi + '" rx="3" fill="var(--color-chart-1)"><title>' + labels[i] + ' · ' + T('Money in', '收入') + ' US$' + d.inn[i] + 'k</title></rect>' +
             '<rect x="' + (cx + 2) + '" y="' + (top + plotH - ho) + '" width="' + bw + '" height="' + ho + '" rx="3" fill="var(--color-chart-7)"><title>' + labels[i] + ' · ' + T('Money out', '支出') + ' US$' + d.out[i] + 'k</title></rect>' +
             '<text x="' + cx + '" y="' + (H - 8) + '" text-anchor="middle">' + labels[i] + '</text>';
    }
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + T('Money in and money out by period, in thousands of US dollars', '各期间收入与支出，单位：千美元') + '">' + out + '</svg>';
  }

  function activityRow(o) {
    return '<button class="row row-btn" data-act="toast" data-msg="' + T('Transaction detail is designed with Payments', '交易详情将随付款模块设计') + '"><span class="row-icon">' + ic(o.icon) + '</span><span class="row-main"><span class="t-strong" style="display:block">' + o.title + '</span><span class="t-small t-muted" style="display:block">' + o.sub + '</span></span><span class="col-account">' + o.acct + '</span><span class="row-end"><span class="t-strong num' + (o.pos ? ' amt-in' : '') + '" style="display:block">' + o.amt + '</span>' + (o.chip || '') + '</span></button>';
  }

  function home() {
    var seg = ['30d', '90d', '12m'].map(function (p) { return '<button data-period="' + p + '" aria-pressed="' + (S.period === p) + '">' + T({ '30d': '30 days', '90d': '90 days', '12m': '12 months' }[p], { '30d': '30 天', '90d': '90 天', '12m': '12 个月' }[p]) + '</button>'; }).join('');
    var d = FLOW[S.period];
    var attention = [
      { cls: 'warn', icon: 'clock', t: T('2 payments need your approval', '2 笔付款待您审批'), s: T('HK$97,344.00 to Shenzhen Brightway and 1 more', '向 Shenzhen Brightway 支付 HK$97,344.00 等 2 笔') },
      { cls: 'neg', icon: 'x', t: T('Payment to Nordwind GmbH failed', '向 Nordwind GmbH 的付款失败'), s: T('€4,200.00 · The recipient\'s bank rejected it', '€4,200.00 · 收款银行拒收') },
      { cls: 'warn', icon: 'alert', t: T('Loan health needs attention', '贷款健康度需留意'), s: T('ETH-backed loan is at 68% loan-to-value. Liquidation at 85%.', 'ETH 抵押贷款的贷款价值比为 68%，清算线为 85%。') },
      { cls: 'acc', icon: 'file', t: T('One document is needed', '需补充一份文件'), s: T('Proof of address for director Daniel Wong', '董事 Daniel Wong 的地址证明') }
    ].map(function (a) { return '<button class="row row-btn" data-act="toast" data-msg="' + T('This opens the related screen in a later phase', '相关界面将在后续阶段提供') + '"><span class="row-icon ' + a.cls + '">' + ic(a.icon) + '</span><span class="row-main" style="white-space:normal"><span class="t-strong" style="display:block;white-space:normal">' + a.t + '</span><span class="t-small t-muted" style="display:block;white-space:normal">' + a.s + '</span></span>' + ic('right', 'ico-16') + '</button>'; }).join('');
    var act = [
      { icon: 'receive', title: 'Kestrel Robotics Pte. Ltd.', sub: T('Received · Today 09:14', '收款 · 今天 09:14'), acct: T('Operating · USD', '运营账户 · USD'), amt: '+US$42,000.00', pos: 1 },
      { icon: 'send', title: 'Shenzhen Brightway Components Co., Ltd.', sub: T('Needs approval · 1 of 2', '待审批 · 已批准 1/2'), acct: T('Hong Kong payroll · HKD', '香港薪资账户 · HKD'), amt: '−HK$97,344.00', chip: '<span class="chip chip-warning">' + ic('clock') + T('Pending', '待审批') + '</span>' },
      { icon: 'convert', title: T('Converted USD to ETH', 'USD 兑换为 ETH'), sub: T('Yesterday 16:40', '昨天 16:40'), acct: T('Treasury wallet', '资金库钱包'), amt: '+0.8421 ETH' },
      { icon: 'card', title: 'Amazon Web Services', sub: T('Card ending 4821 · Yesterday 03:02', '卡片尾号 4821 · 昨天 03:02'), acct: T('Operating · USD', '运营账户 · USD'), amt: '−US$3,912.77' },
      { icon: 'send', title: 'Nordwind GmbH', sub: T('11 Dec', '12月11日'), acct: T('Europe suppliers · EUR', '欧洲供应商账户 · EUR'), amt: '−€4,200.00', chip: '<span class="chip chip-negative">' + ic('x') + T('Failed', '失败') + '</span>' },
      { icon: 'send', title: 'Amara Okafor', sub: T('Contractor payout · 10 Dec', '承包商付款 · 12月10日'), acct: T('Operating · USD', '运营账户 · USD'), amt: '−US$6,500.00' }
    ].map(activityRow).join('');
    return '<div class="page-head"><h1 class="t-h1">' + T('Good morning, Mei Ling', '上午好，美玲') + '</h1></div>' +
      '<div class="cols cols-2-1"><div class="stack" style="gap:var(--space-6)">' +
        '<section class="card card-pad balance" aria-label="' + T('Total balance', '总余额') + '"><div class="balance-top"><span class="t-small t-muted">' + T('Total balance · USD', '总余额 · USD') + '</span><span class="amt-xl">' + amtHtml('US$1,164,930.42') + '</span>' +
          '<span class="delta delta-up">' + ic('send', 'ico-16') + '+US$18,204.10 <span class="t-muted" style="font-weight:400">' + T('this month', '本月') + '</span></span></div>' +
          '<div class="split-bar" aria-hidden="true">' + SPLIT.filter(function (s) { return s.w; }).map(function (s) { return '<i style="flex:' + s.w + ';background:' + s.c + '"></i>'; }).join('') + '</div>' +
          '<div class="split">' + SPLIT.map(function (s) { return '<div class="stat"><span class="label"><i style="background:' + s.c + '"></i>' + s.k() + '</span><span class="amt-md">' + amtHtml(s.v) + '</span></div>'; }).join('') + '</div></section>' +
        '<section class="card"><div class="card-head"><h2 class="t-h3">' + T('Money in and out', '收入与支出') + '</h2><div class="seg" role="group" aria-label="' + T('Period', '期间') + '">' + seg + '</div></div>' +
          '<div class="flow-totals"><div class="stat"><span class="label"><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:var(--color-chart-1);margin-inline-end:8px"></i>' + T('Money in', '收入') + '</span><span class="amt-md">' + amtHtml(d.tin) + '</span></div>' +
          '<div class="stat"><span class="label"><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:var(--color-chart-7);margin-inline-end:8px"></i>' + T('Money out', '支出') + '</span><span class="amt-md">' + amtHtml(d.tout) + '</span></div></div>' + chart() + '</section>' +
      '</div><div class="stack" style="gap:var(--space-6)">' +
        '<section class="card"><div class="card-head"><h2 class="t-h3">' + T('Needs attention', '需要您处理') + '</h2><span class="badge">4</span></div>' + attention + '</section>' +
      '</div></div>' +
      '<section class="card"><div class="card-head"><h2 class="t-h3">' + T('Recent activity', '最近动态') + '</h2><button class="btn btn-ghost btn-sm" data-go="payments">' + T('See all', '查看全部') + '</button></div>' + act + '</section>';
  }

  function accounts() {
    var cash = ACCOUNTS.map(function (a) {
      return '<button class="card card-interactive acct" data-act="toast" data-msg="' + T('Account detail is designed in the next round', '账户详情将在下一轮设计') + '"><span class="acct-top"><span class="flag">' + a.flag + '</span><span><span class="t-strong" style="display:block">' + a.name() + '</span><span class="t-small t-muted" style="display:block">' + a.code + ' · ' + a.place() + '</span></span></span><span class="amt-md">' + amtHtml(a.bal) + '</span></button>';
    }).join('');
    var wal = WALLETS.map(function (w) {
      return '<button class="card card-interactive acct" data-act="toast" data-msg="' + T('Wallet detail is designed in the next round', '钱包详情将在下一轮设计') + '"><span class="acct-top"><span class="flag">' + w.sym + '</span><span><span class="t-strong" style="display:block">' + w.name() + '</span><span class="t-small t-muted" style="display:block">' + w.chain + ' · ' + w.assets() + '</span></span></span><span><span class="amt-md" style="display:block">' + amtHtml(w.bal) + '</span><span class="t-small t-muted num" style="display:block">' + w.sub + '</span></span></button>';
    }).join('');
    var add = function (l) { return '<button class="acct-new" data-act="toast" data-msg="' + T('This flow is designed in the next round', '此流程将在下一轮设计') + '"><span style="display:grid;justify-items:center;gap:8px">' + ic('plus') + l + '</span></button>'; };
    return '<div class="page-head"><h1 class="t-h1">' + T('Accounts', '账户') + '</h1><button class="btn btn-secondary" data-act="toast" data-msg="' + T('This flow is designed in the next round', '此流程将在下一轮设计') + '">' + ic('plus', 'ico-16') + T('Open account', '开立账户') + '</button></div>' +
      '<section class="stack"><div class="group-head"><h2 class="t-h3">' + T('Cash accounts', '现金账户') + '</h2><span class="t-small t-muted num">' + T('Total', '合计') + ' US$532,180.42</span></div><div class="acct-grid">' + cash + add(T('Open a cash account', '开立现金账户')) + '</div></section>' +
      '<section class="stack"><div class="group-head"><h2 class="t-h3">' + T('Crypto wallets', '加密钱包') + '</h2><span class="t-small t-muted num">' + T('Total', '合计') + ' US$582,400.00</span></div><div class="acct-grid">' + wal + add(T('Create a wallet', '创建钱包')) + '</div></section>';
  }

  // ---------- overlays ----------
  function launcher() {
    var items = [
      ['send', 'send', T('Send', '付款'), T('Pay a business or a person', '向企业或个人付款')],
      ['xfer', 'swap', T('Transfer between my accounts', '账户间转账'), T('Move funds you already hold', '在自有账户之间调拨资金')],
      ['conv', 'convert', T('Convert', '兑换'), T('Change one currency or asset into another', '在币种或资产之间兑换')],
      ['soon', 'receive', T('Receive', '收款'), T('Share account details or a deposit address', '分享账户信息或充值地址')],
      ['soon', 'scan', T('Scan to pay', '扫码支付'), T('Pay a merchant QR code', '扫描商户二维码付款')]
    ].map(function (i) { return '<button class="row row-btn" data-act="' + ({ send: 'flow', xfer: 'xfer', conv: 'conv' }[i[0]] || 'toast') + '" data-msg="' + T('This variant is designed in the next round', '此流程将在下一轮设计') + '"><span class="row-icon' + (i[0] === 'send' ? ' acc' : '') + '">' + ic(i[1]) + '</span><span class="row-main"><span class="t-strong" style="display:block">' + i[2] + '</span><span class="t-small t-muted" style="display:block">' + i[3] + '</span></span>' + ic('right', 'ico-16') + '</button>'; }).join('');
    return dialog(T('Move money', '转账付款'), '<div class="launch">' + items + '</div>', '', 'dialog-sm');
  }
  function moreSheet() {
    var items = [['payments', 'swap'], ['earn', 'earn'], ['borrow', 'borrow'], ['trade', 'trade'], ['team', 'users'], ['settings', 'settings']].map(function (i) {
      return '<button class="row row-btn" data-go="' + i[0] + '"><span class="row-icon">' + ic(i[1]) + '</span><span class="row-main"><span class="t-strong">' + navLabel(i[0]) + '</span></span>' + (i[0] === 'payments' ? '<span class="badge">2</span>' : '') + ic('right', 'ico-16') + '</button>';
    }).join('');
    return dialog(T('More', '更多'), '<div class="launch">' + items + '</div>', '', 'dialog-sm');
  }
  function dialog(title, body, foot, cls, opts) {
    opts = opts || {};
    return '<div class="overlay' + (S.still ? ' still' : '') + '" data-act="close-bg"><div class="dialog ' + (cls || '') + '" role="dialog" aria-modal="true" aria-label="' + title + '"><span class="grabber"></span>' +
      '<div class="dialog-head"><button class="ibtn" data-act="back" aria-label="' + T('Back', '返回') + '"' + (opts.back ? '' : ' hidden') + '>' + ic('left') + '</button><h2>' + title + '</h2><button class="ibtn" data-act="close" aria-label="' + T('Close', '关闭') + '">' + ic('x') + '</button></div>' +
      (opts.step ? '<div class="stepper" role="img" aria-label="' + T('Step ' + opts.step + ' of ' + (opts.of || 4), '第 ' + opts.step + ' 步，共 ' + (opts.of || 4) + ' 步') + '">' + [1, 2, 3, 4].slice(0, opts.of || 4).map(function (n) { return '<i class="' + (n <= opts.step ? 'done' : '') + '"></i>'; }).join('') + '</div>' : '') +
      body + foot + '</div></div>';
  }

  // ---------- Move money: Send ----------
  function quote(a) { var fee = Math.max(2, Math.round(a * 0.05) / 100); return { fee: fee, gets: Math.max(0, (a - fee) * RATE) }; }
  function flow() {
    var f = S.flow, from = ACCOUNTS[0], to = RECIPIENTS.filter(function (r) { return r.id === f.to; })[0], q = quote(f.amount), needs = f.amount > LIMIT, body, foot, title = T('Send money', '付款'), back = f.step > 1 && f.step < 5;
    if (f.step === 1) {
      body = '<div class="stack"><h3 class="t-small t-strong">' + T('From', '付款账户') + '</h3><button class="pick" role="radio" aria-checked="true"><span class="flag">' + from.flag + '</span><span class="row-main"><span class="t-strong" style="display:block">' + from.name() + ' · ' + from.code + '</span><span class="t-small t-muted num" style="display:block">' + T('Available', '可用余额') + ' ' + from.bal + '</span></span>' + ic('chev', 'ico-16') + '</button></div>' +
        '<div class="stack"><div class="group-head"><h3 class="t-small t-strong">' + T('To', '收款方') + '</h3><button class="btn btn-ghost btn-sm" data-act="toast" data-msg="' + T('Add recipient is designed in the next round', '添加收款人将在下一轮设计') + '">' + ic('plus', 'ico-16') + T('New recipient', '新收款人') + '</button></div>' +
        '<div class="tabs" role="tablist"><button class="tab" role="tab" aria-selected="true">' + T('Recipients', '收款人') + '</button><button class="tab" role="tab" aria-selected="false" data-act="toast" data-msg="' + T('This variant is designed in the next round', '此流程将在下一轮设计') + '">' + T('My accounts', '我的账户') + '</button><button class="tab" role="tab" aria-selected="false" data-act="toast" data-msg="' + T('This variant is designed in the next round', '此流程将在下一轮设计') + '">' + T('Wallet address', '钱包地址') + '</button></div>' +
        '<div class="picks" role="radiogroup" aria-label="' + T('Recipient', '收款人') + '">' + RECIPIENTS.map(function (r) { return '<button class="pick" role="radio" data-to="' + r.id + '" aria-checked="' + (f.to === r.id) + '"><span class="avatar">' + r.ini + '</span><span class="row-main"><span class="t-strong" style="display:block">' + r.name + '</span><span class="t-small t-muted" style="display:block">' + r.sub() + '</span></span><span class="radio"></span></button>'; }).join('') + '</div></div>';
      foot = '<button class="btn btn-primary btn-lg" data-act="next"' + (f.to ? '' : ' disabled') + '>' + T('Continue', '继续') + '</button>';
    } else if (f.step === 2) {
      body = '<div class="amount"><label class="t-small t-muted" for="amt">' + T('You send', '您发送') + '</label><div class="amount-row"><input id="amt" inputmode="decimal" autocomplete="off" value="' + fmt(f.amount) + '"><button class="currency-select" type="button"><span class="flag flag-sm">US</span>USD' + ic('chev', 'ico-16') + '</button></div><span class="t-small num" id="amt-help"></span></div>' +
        '<div class="swap-line">' + ic('swap', 'ico-16') + '<span class="num">1 USD = ' + RATE + ' HKD</span></div>' +
        '<div class="amount" style="background:var(--color-surface-sunken)"><span class="t-small t-muted">' + T('Recipient gets', '收款人收到') + '</span><div class="amount-row"><span class="amt-lg" id="gets" style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis"></span><button class="currency-select" type="button"><span class="flag flag-sm">HK</span>HKD' + ic('chev', 'ico-16') + '</button></div></div>' +
        '<dl class="quote"><div><dt>' + T('Fee', '手续费') + '</dt><dd id="fee"></dd></div><div><dt>' + T('Arrives', '预计到账') + '</dt><dd>' + T('Today by 17:00', '今天 17:00 前') + '</dd></div><div class="quote-expiry">' + ic('clock', 'ico-16') + '<span>' + T('Rate held for 24 s', '汇率锁定 24 秒') + '</span><i></i></div></dl>';
      foot = '<button class="btn btn-primary btn-lg" data-act="next" id="amt-next">' + T('Review', '核对') + '</button>';
    } else if (f.step === 3) {
      body = '<p class="summary">' + T('You\'re sending <b class="num">US$' + fmt(f.amount) + '</b> from <b>' + from.name() + '</b> to <b>' + to.name + '</b>. They get <b class="num">HK$' + fmt(q.gets) + '</b> today by 17:00.',
          '您将从<b>' + from.name() + '</b>向 <b>' + to.name + '</b> 支付 <b class="num">US$' + fmt(f.amount) + '</b>。对方将于今天 17:00 前收到 <b class="num">HK$' + fmt(q.gets) + '</b>。') + '</p>' +
        '<dl class="kv"><div><dt>' + T('To account', '收款账户') + '</dt><dd>' + to.sub() + '</dd></div><div><dt>' + T('Exchange rate', '汇率') + '</dt><dd>1 USD = ' + RATE + ' HKD</dd></div><div><dt>' + T('Fee', '手续费') + '</dt><dd>US$' + fmt(q.fee) + '</dd></div><div><dt>' + T('Reference', '付款参考') + '</dt><dd class="t-mono">INV-2291</dd></div></dl>' +
        (needs ? '<div class="alert alert-info">' + ic('users') + '<div><strong>' + T('Needs 1 more approval.', '还需 1 人批准。') + '</strong> ' + T('Payments above US$10,000 need 2 approvals from Finance. Yours counts as the first. Daniel Wong or Priya Raman can give the second.', '超过 US$10,000 的付款需财务团队 2 人批准，您的确认计为第 1 人，第 2 人可由 Daniel Wong 或 Priya Raman 批准。') + '</div></div>' : '') ;
      foot = '<button class="btn btn-primary btn-lg" data-act="next">' + (needs ? T('Send for approval', '提交审批') : T('Send US$' + fmt(f.amount), '付款 US$' + fmt(f.amount))) + '</button>';
    } else if (f.step === 4) {
      title = T('Confirm it\'s you', '确认是您本人');
      body = '<div class="result"><div class="result-mark">' + ic('key') + '</div><h3 class="t-h2">' + T('Confirm it\'s you', '确认是您本人') + '</h3><p class="t-muted" style="max-width:36ch">' + T('Use your passkey to confirm this payment of US$' + fmt(f.amount) + '.', '请使用通行密钥确认这笔 US$' + fmt(f.amount) + ' 的付款。') + '</p></div>' +
        '<div class="swap-line">' + T('or enter the code from your authenticator app', '或输入身份验证器应用中的验证码') + '</div>' +
        '<div class="otp" role="group" aria-label="' + T('6-digit code', '6 位验证码') + '">' + [1, 2, 3, 4, 5, 6].map(function (n) { return '<input id="otp' + n + '" inputmode="numeric" maxlength="1" aria-label="' + T('Digit ' + n, '第 ' + n + ' 位') + '">'; }).join('') + '</div>';
      foot = '<button class="btn btn-primary btn-lg" data-act="next">' + ic('key', 'ico-16') + T('Use passkey', '使用通行密钥') + '</button>';
    } else {
      var failed = S.outcome === 'failed', tl = function (cls, t, s) { return '<div class="tl ' + cls + '"><span class="tl-dot">' + (cls === 'done' ? ic('check') : cls === 'fail' ? ic('x') : '') + '</span><div><div class="t-strong">' + t + '</div><div class="t-small t-muted">' + s + '</div></div></div>'; };
      title = T('Send money', '付款');
      if (failed) {
        body = '<div class="result"><div class="result-mark neg">' + ic('x', 'ico-24') + '</div><h3 class="t-h2">' + T('Payment failed', '付款失败') + '</h3><p class="t-muted" style="max-width:40ch">' + T('We couldn\'t send US$' + fmt(f.amount) + ' to ' + to.name + '. No money has left your account.', '未能向 ' + to.name + ' 支付 US$' + fmt(f.amount) + '。您的账户未被扣款。') + '</p></div>' +
          '<div class="alert alert-negative">' + ic('alert') + '<div>' + T('The recipient\'s bank didn\'t accept the account details. Check them with the recipient and try again.', '收款银行未接受该账户信息。请与收款人核对后重试。') + ' <span class="t-mono t-muted">VT-8842-1907</span></div></div>';
        foot = '<button class="btn btn-secondary btn-lg" data-act="close">' + T('Close', '关闭') + '</button><button class="btn btn-primary btn-lg" data-act="retry">' + T('Try again', '重试') + '</button>';
      } else if (needs) {
        body = '<div class="result"><div class="result-mark warn">' + ic('clock', 'ico-24') + '</div><h3 class="t-h2">' + T('Sent for approval', '已提交审批') + '</h3><p class="t-muted" style="max-width:40ch">' + T('US$' + fmt(f.amount) + ' to ' + to.name + ' will go out as soon as one more person in Finance approves it.', '向 ' + to.name + ' 支付的 US$' + fmt(f.amount) + ' 将在财务团队再有 1 人批准后发出。') + '</p></div>' +
          '<div class="card card-pad timeline">' + tl('done', T('Created by you', '由您创建'), T('Today 10:42', '今天 10:42')) + tl('now', T('Waiting for approval', '等待审批'), T('1 of 2 approved · Daniel Wong and Priya Raman notified', '已批准 1/2 · 已通知 Daniel Wong 和 Priya Raman')) + tl('todo', T('Sent', '已发出'), T('Right after approval', '批准后立即发出')) + tl('todo', T('Arrives', '到账'), T('Same day if approved by 15:00', '15:00 前批准可当日到账')) + '</div>';
        foot = '<button class="btn btn-secondary btn-lg" data-act="toast" data-msg="' + T('Transaction detail is designed with Payments', '交易详情将随付款模块设计') + '">' + T('View payment', '查看付款') + '</button><button class="btn btn-primary btn-lg" data-act="close">' + T('Done', '完成') + '</button>';
      } else {
        body = '<div class="result"><div class="result-mark">' + sym() + '</div><h3 class="t-h2">' + T('Payment sent', '付款已发出') + '</h3><p class="t-muted" style="max-width:40ch">' + T('US$' + fmt(f.amount) + ' is on its way to ' + to.name + '.', 'US$' + fmt(f.amount) + ' 正在汇往 ' + to.name + '。') + '</p></div>' +
          '<div class="card card-pad timeline">' + tl('done', T('Created by you', '由您创建'), T('Today 10:42', '今天 10:42')) + tl('done', T('Sent', '已发出'), T('Today 10:42', '今天 10:42')) + tl('now', T('On its way', '汇款途中'), T('With the recipient\'s bank', '收款银行处理中')) + tl('todo', T('Arrives', '到账'), T('Today by 17:00', '今天 17:00 前')) + '</div>';
        foot = '<button class="btn btn-secondary btn-lg" data-act="toast" data-msg="' + T('Transaction detail is designed with Payments', '交易详情将随付款模块设计') + '">' + T('View payment', '查看付款') + '</button><button class="btn btn-primary btn-lg" data-act="close">' + T('Done', '完成') + '</button>';
      }
    }
    return dialog(title, '<div class="dialog-body' + (S.still ? ' step' : '') + '">' + body + '</div>', '<div class="dialog-foot">' + foot + '</div>', 'full', { back: back, step: Math.min(f.step, 4) });
  }
  function syncAmount() {
    var el = document.getElementById('amt'); if (!el) return;
    var a = parseFloat(el.value.replace(/[^0-9.]/g, '')) || 0, q = quote(a), over = a > ACCOUNTS[0].num, help = document.getElementById('amt-help');
    S.flow.amount = a;
    document.getElementById('gets').textContent = fmt(q.gets);
    document.getElementById('fee').textContent = 'US$' + fmt(q.fee);
    help.textContent = over ? T('That\'s more than your available ', '超出可用余额 ') + ACCOUNTS[0].bal : T('Available ', '可用余额 ') + ACCOUNTS[0].bal;
    help.style.color = over ? 'var(--color-negative)' : 'var(--color-text-muted)';
    document.getElementById('amt-next').disabled = over || a <= 0;
  }

  // ---------- Cards ----------
  function cardFace(c, big) {
    return '<div class="pay-card' + (c.type === 'virtual' ? ' pay-card-virtual' : '') + (c.frozen ? ' pay-card-frozen' : '') + '"' + (big ? ' style="max-width:380px"' : '') + '>' + sym('pay-card-art') +
      '<div class="pay-card-top"><svg class="pay-card-logo" viewBox="0 0 131.6 32" aria-label="Vectant"><use href="#lockup"/></svg>' +
      (c.frozen ? '<span class="chip">' + ic('snow') + T('Frozen', '已冻结') + '</span>' : c.type === 'virtual' ? '<span class="chip">' + T('Virtual', '虚拟卡') + '</span>' : '<span class="pay-card-chip" aria-hidden="true"></span>') + '</div>' +
      '<div class="pay-card-bottom"><div style="min-width:0"><div class="pay-card-name">' + c.holder + '</div><div class="pay-card-meta">' + (c.type === 'virtual' ? '•••• ' + c.last4 + ' · ' + c.exp : BIZ) + '</div></div><span class="pay-card-scheme">' + T('Scheme mark', '卡组织标识') + '</span></div></div>';
  }
  function spend(c) {
    var pct = Math.min(100, Math.round(c.spent / c.limit * 100)), near = pct >= 90;
    return '<div class="spend"><div class="spend-row"><span class="t-small"><span class="t-strong num">US$' + fmt(c.spent) + '</span> <span class="t-muted num">' + T('of US$' + fmt(c.limit, 0), '/ US$' + fmt(c.limit, 0)) + '</span></span>' +
      (near ? '<span class="chip chip-warning">' + ic('alert') + T(pct + '% used', '已用 ' + pct + '%') + '</span>' : '<span class="t-small t-muted num">' + pct + '%</span>') + '</div>' +
      '<div class="meter" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="' + T('Spent this month', '本月已消费') + '"><i style="width:' + pct + '%"' + (near ? ' class="near"' : '') + '></i></div></div>';
  }
  function cards() {
    var tiles = CARDS.map(function (c) {
      return '<button class="card card-interactive card-tile" data-card="' + c.id + '">' + cardFace(c) +
        '<span class="card-tile-info"><span class="acct-top"><span class="avatar">' + c.ini + '</span><span><span class="t-strong" style="display:block">' + c.holder + '</span><span class="t-small t-muted" style="display:block">' + c.label() + ' · ' + (c.type === 'virtual' ? T('Virtual', '虚拟卡') : T('Physical', '实体卡')) + ' · •••• ' + c.last4 + '</span></span></span>' + spend(c) + '</span></button>';
    }).join('');
    return '<div class="page-head"><h1 class="t-h1">' + T('Cards', '卡片') + '</h1><button class="btn btn-primary" data-act="issue">' + ic('plus', 'ico-16') + T('Issue a card', '发卡') + '</button></div>' +
      '<section class="card card-pad split"><div class="stat"><span class="label">' + T('Spent this month', '本月消费') + '</span><span class="amt-md">' + amtHtml('US$32,023.27') + '</span></div><div class="stat"><span class="label">' + T('Active cards', '有效卡片') + '</span><span class="amt-md">3 <span class="amt-minor">' + T('of 4', '/ 4') + '</span></span></div><div class="stat"><span class="label">' + T('Funded from', '资金来源') + '</span><span class="amt-md">250,000<span class="amt-minor">.00 USDC</span></span></div></section>' +
      '<div class="tabs" role="tablist"><button class="tab" role="tab" aria-selected="true">' + T('All', '全部') + ' · 4</button><button class="tab" role="tab" aria-selected="false">' + T('Active', '有效') + ' · 3</button><button class="tab" role="tab" aria-selected="false">' + T('Frozen', '已冻结') + ' · 1</button></div>' +
      '<div class="card-grid">' + tiles + '</div>';
  }
  function cardDetail() {
    var c = CARDS.filter(function (x) { return x.id === S.card; })[0], rev = S.reveal;
    var act = function (a, icon, label, cls) { return '<button class="btn ' + (cls || 'btn-secondary') + '" data-act="' + a + '">' + ic(icon, 'ico-16') + label + '</button>'; };
    var sw = function (label, hint, on) { return '<div class="row" style="padding-inline:0"><span class="row-main" style="white-space:normal"><span class="t-strong" style="display:block;white-space:normal">' + label + '</span><span class="t-small t-muted" style="display:block;white-space:normal">' + hint + '</span></span><button class="switch" role="switch" data-act="switch" aria-checked="' + on + '" aria-label="' + label + '"></button></div>'; };
    var tx = [
      { icon: 'card', title: 'Amazon Web Services', sub: T('Cloud services · Yesterday 03:02', '云服务 · 昨天 03:02'), acct: '', amt: '−US$3,912.77' },
      { icon: 'card', title: 'Cathay Pacific', sub: T('Airlines · 9 Dec', '航空 · 12月9日'), acct: '', amt: '−US$1,284.00' },
      { icon: 'card', title: 'Figma', sub: T('Software · 7 Dec', '软件 · 12月7日'), acct: '', amt: '−US$540.00' },
      { icon: 'card', title: 'Grand Hyatt Singapore', sub: T('Declined · Over the per-payment limit · 5 Dec', '已拒绝 · 超出单笔限额 · 12月5日'), acct: '', amt: 'US$6,120.00', chip: '<span class="chip chip-negative">' + ic('x') + T('Declined', '已拒绝') + '</span>' }
    ].map(activityRow).join('');
    return '<nav class="crumbs" aria-label="' + T('Breadcrumb', '路径') + '"><button class="link-btn" data-act="cards-back">' + ic('left', 'ico-16') + T('Cards', '卡片') + '</button></nav>' +
      '<div class="page-head"><div><h1 class="t-h1">' + c.label() + '</h1><p class="t-muted">' + c.holder + ' · ' + (c.type === 'virtual' ? T('Virtual', '虚拟卡') : T('Physical', '实体卡')) + ' · •••• ' + c.last4 + '</p></div>' +
        (c.frozen ? '<span class="chip chip-info">' + ic('snow') + T('Frozen', '已冻结') + '</span>' : '<span class="chip chip-positive">' + ic('check') + T('Active', '有效') + '</span>') + '</div>' +
      '<div class="cols cols-card"><div class="stack" style="gap:var(--space-5)">' + cardFace(c, true) +
        '<div class="actions">' + (c.frozen ? act('freeze', 'snow', T('Unfreeze', '解冻'), 'btn-primary') : act('freeze', 'snow', T('Freeze', '冻结'))) + act('toast-wallet', 'phone', T('Add to phone wallet', '添加到手机钱包')) + '</div>' +
        '<section class="secure" aria-label="' + T('Card details, secure area', '卡片信息，安全区域') + '"><div class="secure-head"><span class="t-small t-strong">' + ic('lock', 'ico-16') + T('Card details', '卡片信息') + '</span>' +
          (rev ? '<button class="btn btn-ghost btn-sm" data-act="reveal">' + T('Hide', '隐藏') + '</button>' : '<button class="btn btn-secondary btn-sm" data-act="reveal"' + (c.frozen ? ' disabled' : '') + '>' + ic('eye', 'ico-16') + T('Show details', '显示信息') + '</button>') + '</div>' +
          '<dl class="kv"><div><dt>' + T('Card number', '卡号') + '</dt><dd class="t-mono">' + (rev ? '4539 6712 0048 ' + c.last4 : '•••• •••• •••• ' + c.last4) + '</dd></div><div><dt>' + T('Expires', '有效期') + '</dt><dd class="t-mono">' + (rev ? c.exp : '••/••') + '</dd></div><div><dt>' + T('Security code', '安全码') + '</dt><dd class="t-mono">' + (rev ? '418' : '•••') + '</dd></div></dl>' +
          '<p class="t-caption t-muted">' + (c.frozen ? T('Unfreeze the card to see its details.', '解冻卡片后才能查看信息。') : rev ? T('Hidden again in 30 seconds. Don\'t share these details in chat or email.', '30 秒后自动隐藏。请勿通过聊天或邮件分享这些信息。') : T('We\'ll ask you to confirm it\'s you first.', '查看前需确认是您本人。')) + '</p></section>' +
      '</div><div class="stack" style="gap:var(--space-5)">' +
        '<section class="card card-pad stack"><div class="group-head"><h2 class="t-h3">' + T('Limits', '限额') + '</h2><button class="btn btn-ghost btn-sm" data-act="toast" data-msg="' + T('Limit editing uses the same amount input as the Issue a card flow', '限额编辑使用与发卡流程相同的金额输入') + '">' + T('Edit', '编辑') + '</button></div>' + spend(c) +
          '<dl class="kv"><div><dt>' + T('Monthly limit', '每月限额') + '</dt><dd>US$' + fmt(c.limit) + '</dd></div><div><dt>' + T('Per payment', '单笔限额') + '</dt><dd>US$5,000.00</dd></div><div><dt>' + T('Resets', '重置日期') + '</dt><dd>' + T('1 Jan 2027', '2027年1月1日') + '</dd></div><div><dt>' + T('Funded from', '资金来源') + '</dt><dd>' + T('Treasury wallet · USDC', '资金库钱包 · USDC') + '</dd></div></dl></section>' +
        '<section class="card card-pad stack" style="gap:0"><h2 class="t-h3" style="margin-bottom:var(--space-2)">' + T('Where it can be used', '可用范围') + '</h2>' +
          sw(T('Online payments', '线上支付'), T('Websites, apps and subscriptions', '网站、应用和订阅'), true) + sw(T('Payments abroad', '境外支付'), T('Outside the cardholder\'s home country', '持卡人常驻国家以外'), true) + sw(T('Cash withdrawals', '取现'), T('ATMs, up to US$500.00 a day', 'ATM，每日最高 US$500.00'), false) + sw(T('Gambling and betting', '博彩'), T('Blocked for all cards by company policy', '公司政策禁止所有卡片使用'), false) + '</section>' +
      '</div></div>' +
      '<section class="card"><div class="card-head"><h2 class="t-h3">' + T('Card payments', '卡片交易') + '</h2><button class="btn btn-ghost btn-sm" data-go="payments">' + T('See all', '查看全部') + '</button></div>' + tx + '</section>';
  }

  // ---------- Issue a card ----------
  function issue() {
    var f = S.flow, body, foot, m = MEMBERS.filter(function (x) { return x[0] === f.holder; })[0], fu = FUNDS.filter(function (x) { return x[0] === f.fund; })[0];
    var pick = function (key, val, lead, title, sub, end) { return '<button class="pick" role="radio" data-pick="' + key + ':' + val + '" aria-checked="' + (f[key] === val) + '">' + lead + '<span class="row-main"><span class="t-strong" style="display:block;white-space:normal">' + title + '</span><span class="t-small t-muted" style="display:block;white-space:normal">' + sub + '</span></span>' + (end || '') + '<span class="radio"></span></button>'; };
    if (f.step === 1) {
      body = '<div class="stack"><h3 class="t-h3">' + T('Who is the card for?', '这张卡给谁用？') + '</h3><div class="picks" role="radiogroup">' + MEMBERS.map(function (x) { return pick('holder', x[0], '<span class="avatar">' + x[1] + '</span>', x[0], x[2]()); }).join('') + '</div><button class="btn btn-ghost btn-sm" style="justify-self:start" data-act="toast" data-msg="' + T('Inviting a teammate is designed with Team', '邀请成员将随团队模块设计') + '">' + ic('plus', 'ico-16') + T('Invite someone new', '邀请新成员') + '</button></div>';
      foot = '<button class="btn btn-primary btn-lg" data-act="next"' + (f.holder ? '' : ' disabled') + '>' + T('Continue', '继续') + '</button>';
    } else if (f.step === 2) {
      body = '<div class="stack"><h3 class="t-h3">' + T('Which kind of card?', '选择卡片类型') + '</h3><div class="picks" role="radiogroup">' +
        pick('type', 'virtual', '<span class="row-icon acc">' + ic('phone') + '</span>', T('Virtual', '虚拟卡'), T('Ready in seconds. For online payments and phone wallets.', '数秒即可使用，适用于线上支付和手机钱包。')) +
        pick('type', 'physical', '<span class="row-icon acc">' + ic('card') + '</span>', T('Physical', '实体卡'), T('Cobalt metal card. Arrives in 5 to 7 business days. A virtual copy works straight away.', '钴蓝金属卡，5 至 7 个工作日送达。虚拟卡可立即使用。')) + '</div>' +
        (f.type === 'physical' ? '<div class="field"><label for="addr">' + T('Deliver to', '寄送地址') + '</label><input class="input" id="addr" value="' + T('18/F, 88 Queensway, Admiralty, Hong Kong', '中国香港金钟道 88 号 18 楼') + '"><span class="hint">' + T('The business address. You can change it.', '默认为企业地址，可修改。') + '</span></div>' : '') + '</div>';
      foot = '<button class="btn btn-primary btn-lg" data-act="next">' + T('Continue', '继续') + '</button>';
    } else if (f.step === 3) {
      body = '<div class="stack"><h3 class="t-h3">' + T('Where does the money come from?', '资金从哪里扣除？') + '</h3><p class="t-small t-muted">' + T('Card payments are taken from this balance and converted at the time of each payment.', '卡片消费将从该余额扣除，并在每笔交易时兑换。') + '</p><div class="picks" role="radiogroup">' + FUNDS.map(function (x) { return pick('fund', x[0], '<span class="flag">' + x[1] + '</span>', x[1], x[2](), '<span class="t-small num" style="flex:none">' + x[3] + '</span>'); }).join('') + '</div></div>';
      foot = '<button class="btn btn-primary btn-lg" data-act="next">' + T('Continue', '继续') + '</button>';
    } else if (f.step === 4) {
      body = '<div class="amount"><label class="t-small t-muted" for="lim">' + T('Monthly limit', '每月限额') + '</label><div class="amount-row"><input id="lim" inputmode="decimal" autocomplete="off" value="' + fmt(f.limit) + '"><span class="currency-select"><span class="flag flag-sm">US</span>USD</span></div><span class="t-small t-muted">' + T('Resets on the 1st of each month', '每月 1 日重置') + '</span></div>' +
        '<div class="field"><label for="per">' + T('Limit per payment', '单笔限额') + '</label><input class="input num" id="per" inputmode="decimal" value="US$1,000.00"></div>' +
        '<div class="alert alert-info">' + ic('users') + '<div>' + T('Finance can change these limits at any time. ' + f.holder + ' will see them in the app.', '财务团队可随时调整限额，' + f.holder + ' 可在应用中查看。') + '</div></div>' +
        '<dl class="kv"><div><dt>' + T('Cardholder', '持卡人') + '</dt><dd>' + f.holder + ' · ' + m[2]() + '</dd></div><div><dt>' + T('Card', '卡片') + '</dt><dd>' + (f.type === 'virtual' ? T('Virtual', '虚拟卡') : T('Physical, arrives in 5 to 7 business days', '实体卡，5 至 7 个工作日送达')) + '</dd></div><div><dt>' + T('Funded from', '资金来源') + '</dt><dd>' + fu[2]() + ' · ' + fu[1] + '</dd></div></dl>';
      foot = '<button class="btn btn-primary btn-lg" data-act="next">' + T('Issue card', '确认发卡') + '</button>';
    } else {
      var nc = { holder: f.holder, type: 'virtual', last4: '6103', exp: '12/30', frozen: false };
      body = '<div class="result">' + cardFace(nc) + '<h3 class="t-h2" style="margin-top:var(--space-3)">' + T('Card issued', '发卡成功') + '</h3><p class="t-muted" style="max-width:40ch">' + (f.type === 'physical' ? T(f.holder + ' can use the virtual copy now. The physical card arrives in 5 to 7 business days.', f.holder + ' 现在即可使用虚拟卡，实体卡将在 5 至 7 个工作日内送达。') : T(f.holder + ' can use it now. We\'ve let them know.', f.holder + ' 现在即可使用，我们已通知对方。')) + '</p></div>';
      foot = '<button class="btn btn-secondary btn-lg" data-act="close">' + T('Done', '完成') + '</button><button class="btn btn-primary btn-lg" data-act="toast" data-msg="' + T('Opens the new card\'s detail page', '将打开新卡片的详情页') + '">' + T('View card', '查看卡片') + '</button>';
    }
    return dialog(T('Issue a card', '发卡'), '<div class="dialog-body' + (S.still ? ' step' : '') + '">' + body + '</div>', '<div class="dialog-foot">' + foot + '</div>', 'full', { back: f.step > 1 && f.step < 5, step: Math.min(f.step, 4) });
  }

  // ---------- Transfer and Convert between own accounts (cash and crypto) ----------
  // One list of everything the business holds. perUsd = units of this asset per 1 USD.
  function holdings() {
    var cash = ACCOUNTS.map(function (a) { return { id: a.id, kind: 'cash', code: a.code, mark: a.flag, name: a.name, sub: a.place, num: NUM[a.id], perUsd: PER_USD[a.id], dp: 2, pre: PRE[a.id] }; });
    var eth = function () { return T('Treasury wallet · Ethereum', '资金库钱包 · Ethereum'); }, apt = function () { return T('Aptos wallet · Aptos', 'Aptos 钱包 · Aptos'); };
    return cash.concat([
      { id: 'usdc', kind: 'crypto', stable: true, code: 'USDC', mark: 'USDC', name: function () { return 'USDC'; }, sub: eth, num: 250000, perUsd: 1, dp: 2 },
      { id: 'eth', kind: 'crypto', code: 'ETH', mark: 'ETH', name: function () { return 'ETH'; }, sub: eth, num: 112.4, perUsd: 1 / 2857.2064, dp: 4 },
      { id: 'apt', kind: 'crypto', code: 'APT', mark: 'APT', name: function () { return 'APT'; }, sub: apt, num: 1250, perUsd: 1 / 9, dp: 2 }
    ]);
  }
  var hold = function (id) { return holdings().filter(function (h) { return h.id === id; })[0]; };
  var money = function (h, n) { return h.kind === 'cash' ? h.pre + fmt(n, 2) : fmt(n, h.dp) + ' ' + h.code; };
  var label = function (h) { return h.kind === 'cash' ? h.name() + ' · ' + h.code : h.code + ' · ' + h.sub().split(' · ')[0]; };
  function rateLine(A, B) {   // always quote the dearer unit first, so the number is readable: "1 ETH = US$2,857.21"
    var r = B.perUsd / A.perUsd; if (r < 1) { var x = A; A = B; B = x; r = 1 / r; }
    return '1 ' + A.code + ' = ' + (B.kind === 'cash' ? B.pre + fmt(r, r >= 100 ? 2 : 4) : fmt(r, 4) + ' ' + B.code);
  }
  function xquote(f) {
    var A = hold(f.from), B = hold(f.to), crypto = A.kind === 'crypto' || B.kind === 'crypto', pct = crypto ? 0.5 : 0.1, fee = f.amount * pct / 100;
    return { pct: pct, fee: fee, gets: Math.max(0, (f.amount - fee) * B.perUsd / A.perUsd), crypto: crypto, volatile: (A.kind === 'crypto' && !A.stable) || (B.kind === 'crypto' && !B.stable) };
  }
  function xfer() {
    var f = S.flow, A = hold(f.from), B = f.to && hold(f.to), q = B ? xquote(f) : null, body, foot, conv = f.kind === 'conv', title = conv ? T('Convert', '兑换') : T('Transfer', '转账');
    var row = function (key, h) { return '<button class="pick" role="radio" data-pick="' + key + ':' + h.id + '" aria-checked="' + (f[key] === h.id) + '"><span class="flag"' + (h.mark.length > 3 ? ' style="font-size:9px"' : '') + '>' + h.mark + '</span><span class="row-main"><span class="t-strong" style="display:block">' + (h.kind === 'cash' ? h.name() + ' · ' + h.code : h.code) + '</span><span class="t-small t-muted num" style="display:block">' + (h.kind === 'cash' ? '' : h.sub().split(' · ')[0] + ' · ') + money(h, h.num) + '</span></span><span class="radio"></span></button>'; };
    var group = function (key, list) {
      var cash = list.filter(function (h) { return h.kind === 'cash'; }), cr = list.filter(function (h) { return h.kind === 'crypto'; });
      return '<div class="picks" role="radiogroup">' + (cash.length ? '<div class="t-caption t-muted">' + T('Cash accounts', '现金账户') + '</div>' + cash.map(function (h) { return row(key, h); }).join('') : '') + (cr.length ? '<div class="t-caption t-muted" style="margin-top:var(--space-2)">' + T('Crypto wallets', '加密钱包') + '</div>' + cr.map(function (h) { return row(key, h); }).join('') : '') + '</div>';
    };
    if (f.step === 1) {
      body = (f.pickFrom ? '<div class="stack"><h3 class="t-small t-strong">' + T('From', '转出') + '</h3>' + group('from', holdings().filter(function (h) { return h.num > 0; })) + '</div>'
        : '<div class="stack"><h3 class="t-small t-strong">' + T('From', '转出') + '</h3><button class="pick" data-act="pick-from"><span class="flag"' + (A.mark.length > 3 ? ' style="font-size:9px"' : '') + '>' + A.mark + '</span><span class="row-main"><span class="t-strong" style="display:block">' + label(A) + '</span><span class="t-small t-muted num" style="display:block">' + T('Available ', '可用余额 ') + money(A, A.num) + '</span></span><span class="t-small" style="color:var(--color-accent-text);font-weight:550">' + T('Change', '更改') + '</span></button></div>' +
          '<div class="stack"><h3 class="t-small t-strong">' + T('To', '转入') + '</h3>' + group('to', holdings().filter(function (h) { return h.id !== f.from; })) + '</div>');
      foot = f.pickFrom ? '' : '<button class="btn btn-primary btn-lg" data-act="next"' + (B ? '' : ' disabled') + '>' + T('Continue', '继续') + '</button>';
    } else if (f.step === 2) {
      var pill = function (h) { return '<span class="currency-select"><span class="flag flag-sm"' + (h.mark.length > 2 ? ' style="font-size:7px"' : '') + '>' + h.mark + '</span>' + h.code + '</span>'; };
      body = '<div class="amount"><label class="t-small t-muted" for="xamt">' + T('From ', '从 ') + label(A) + '</label><div class="amount-row"><input id="xamt" inputmode="decimal" autocomplete="off" value="' + fmt(f.amount, A.dp) + '">' + pill(A) + '</div><span class="t-small num" id="xhelp"></span></div>' +
        '<div class="swap-line">' + ic('convert', 'ico-16') + '<span class="num">' + rateLine(A, B) + '</span></div>' +
        '<div class="amount" style="background:var(--color-surface-sunken)"><span class="t-small t-muted">' + T('To ', '到 ') + label(B) + '</span><div class="amount-row"><span class="amt-lg" id="xgets" style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis"></span>' + pill(B) + '</div></div>' +
        '<dl class="quote"><div><dt>' + T('Conversion fee (' + q.pct.toFixed(2) + '%)', '兑换手续费（' + q.pct.toFixed(2) + '%）') + '</dt><dd id="xfee"></dd></div>' +
        (q.crypto ? '<div><dt>' + T('Network fee', '网络费') + '</dt><dd>' + T('None, it stays inside Vectant', '无，资金未离开 Vectant') + '</dd></div>' : '') +
        '<div><dt>' + T('Arrives', '预计到账') + '</dt><dd>' + T('In a few seconds', '几秒内') + '</dd></div><div class="quote-expiry">' + ic('clock', 'ico-16') + '<span>' + (q.volatile ? T('Price held for 24 s', '价格锁定 24 秒') : T('Rate held for 24 s', '汇率锁定 24 秒')) + '</span><i></i></div></dl>';
      foot = '<button class="btn btn-primary btn-lg" data-act="next" id="xnext">' + T('Review', '核对') + '</button>';
    } else if (f.step === 3) {
      var volCoin = (B.kind === 'crypto' && !B.stable) ? B : (A.kind === 'crypto' && !A.stable) ? A : null;
      body = '<p class="summary">' + T('You\'re converting <b class="num">' + money(A, f.amount) + '</b> from <b>' + label(A) + '</b> into <b class="num">' + money(B, q.gets) + '</b> in <b>' + label(B) + '</b>. It arrives in a few seconds.', '您将把<b>' + label(A) + '</b>中的 <b class="num">' + money(A, f.amount) + '</b> 兑换为 <b class="num">' + money(B, q.gets) + '</b>，转入<b>' + label(B) + '</b>，几秒内到账。') + '</p>' +
        '<dl class="kv"><div><dt>' + (q.volatile ? T('Price', '价格') : T('Exchange rate', '汇率')) + '</dt><dd>' + rateLine(A, B) + '</dd></div><div><dt>' + T('Conversion fee', '兑换手续费') + '</dt><dd>' + money(A, q.fee) + '</dd></div><div><dt>' + label(A) + T(' after', ' 兑换后') + '</dt><dd>' + money(A, A.num - f.amount) + '</dd></div><div><dt>' + label(B) + T(' after', ' 兑换后') + '</dt><dd>' + money(B, B.num + q.gets) + '</dd></div></dl>' +
        (volCoin ? '<div class="alert alert-warning">' + ic('alert') + '<div><strong>' + T('The price of ' + volCoin.code + ' moves.', volCoin.code + ' 的价格会波动。') + '</strong> ' + (volCoin === B ? T('After this, the value of your ' + B.code + ' will rise and fall with the market. You can convert back at any time at the price then.', '兑换后，您持有的 ' + B.code + ' 价值将随市场涨跌。您可随时按当时价格换回。') : T('You\'re selling at the price shown. If you buy back later, the price may be different.', '您将按所示价格卖出。之后买回时价格可能不同。')) + '</div></div>' : '') +
        '<div class="alert alert-info">' + ic('check') + '<div>' + T('Moving money between your own accounts and wallets doesn\'t need approval.', '自有账户与钱包之间的资金调拨无需审批。') + '</div></div>';
      foot = '<button class="btn btn-primary btn-lg" data-act="next">' + (conv ? T('Convert ', '兑换 ') : T('Transfer ', '转账 ')) + money(A, f.amount) + '</button>';
    } else {
      body = '<div class="result"><div class="result-mark">' + sym() + '</div><h3 class="t-h2">' + (conv ? T('Converted', '兑换完成') : T('Transfer complete', '转账完成')) + '</h3><p class="t-muted" style="max-width:40ch">' + T(money(B, q.gets) + ' is now in ' + label(B) + '.', money(B, q.gets) + ' 已转入' + label(B) + '。') + '</p></div>' +
        '<dl class="kv card card-pad"><div><dt>' + label(A) + '</dt><dd>' + money(A, A.num - f.amount) + '</dd></div><div><dt>' + label(B) + '</dt><dd>' + money(B, B.num + q.gets) + '</dd></div><div><dt>' + T('Price you got', '成交价格') + '</dt><dd>' + rateLine(A, B) + '</dd></div></dl>';
      foot = '<button class="btn btn-secondary btn-lg" data-act="' + f.kind + '">' + T('Make another', '再来一笔') + '</button><button class="btn btn-primary btn-lg" data-act="close">' + T('Done', '完成') + '</button>';
    }
    return dialog(title, '<div class="dialog-body' + (S.still ? ' step' : '') + '">' + body + '</div>', foot ? '<div class="dialog-foot">' + foot + '</div>' : '', 'full', { back: (f.step > 1 && f.step < 4) || f.pickFrom, step: Math.min(f.step, 3), of: 3 });
  }
  function syncXfer() {
    var el = document.getElementById('xamt'); if (!el) return;
    var f = S.flow, A = hold(f.from), B = hold(f.to), a = parseFloat(el.value.replace(/[^0-9.]/g, '')) || 0, over = a > A.num, help = document.getElementById('xhelp');
    f.amount = a; var q = xquote(f);
    document.getElementById('xgets').textContent = fmt(q.gets, B.dp);
    document.getElementById('xfee').textContent = money(A, q.fee);
    help.textContent = (over ? T('That\'s more than your available ', '超出可用余额 ') : T('Available ', '可用余额 ')) + money(A, A.num);
    help.style.color = over ? 'var(--color-negative)' : 'var(--color-text-muted)';
    document.getElementById('xnext').disabled = over || a <= 0;
  }
  var XDEF = { usd: 25000, hkd: 100000, eur: 20000, usdc: 25000, eth: 5, apt: 500 };

  // ---------- render ----------
  function isDark() { var t = root.getAttribute('data-theme'); return t ? t === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches; }
  function renderShell() { var c = document.getElementById('content'), y = c ? c.scrollTop : 0; document.getElementById('shell').innerHTML = shell(); document.getElementById('content').scrollTop = y; renderBar(); }
  function renderOverlay(still) {
    S.still = !!still;
    document.getElementById('overlay').innerHTML = S.overlay === 'launch' ? launcher() : S.overlay === 'more' ? moreSheet() : S.overlay === 'flow' ? flow() : S.overlay === 'issue' ? issue() : S.overlay === 'xfer' ? xfer() : '';
    if (S.still) { var o = document.querySelector('.overlay'); if (o) { o.style.animation = 'none'; o.firstChild.style.animation = 'none'; } }
    syncAmount(); syncXfer();
    var d = document.querySelector('.dialog'); if (d && !still) { var b = d.querySelector('[data-act="close"]'); if (b) b.focus(); }
  }
  function renderBar() {
    document.getElementById('bar').innerHTML = '<span class="t-caption">' + T('Preview', '预览') + '</span>' +
      '<div class="seg"><button data-act="set-lang" data-v="en" aria-pressed="' + (S.lang === 'en') + '">EN</button><button data-act="set-lang" data-v="zh" aria-pressed="' + (S.lang === 'zh') + '">中文</button></div>' +
      '<div class="seg"><button data-act="set-theme" data-v="light" aria-pressed="' + !isDark() + '">' + T('Light', '浅色') + '</button><button data-act="set-theme" data-v="dark" aria-pressed="' + isDark() + '">' + T('Dark', '深色') + '</button></div>' +
      '<div class="seg" title="' + T('Result of the Send flow', '付款流程的结果') + '"><button data-act="set-outcome" data-v="auto" aria-pressed="' + (S.outcome === 'auto') + '">' + T('Succeeds', '成功') + '</button><button data-act="set-outcome" data-v="failed" aria-pressed="' + (S.outcome === 'failed') + '">' + T('Fails', '失败') + '</button></div>';
  }
  function setLang(l) { S.lang = l; root.lang = l === 'zh' ? 'zh-Hans' : 'en'; renderShell(); renderOverlay(true); }
  function toast(msg) {
    var w = document.getElementById('toasts'); w.innerHTML = '<span class="toast" role="status">' + msg + '</span>';
    clearTimeout(toast.t); toast.t = setTimeout(function () { w.innerHTML = ''; }, 3200);
  }
  function go(r) { S.card = null; S.reveal = false; S.route = r; S.menu = false; S.overlay = null; try { history.replaceState(null, '', '#' + r); } catch (e) { location.hash = r; } renderShell(); renderOverlay(); document.getElementById('content').scrollTop = 0; }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-go],[data-act],[data-period],[data-to],[data-card],[data-pick]');
    if (S.menu && (!t || t.dataset.act !== 'menu') && !e.target.closest('.menu')) { S.menu = false; renderShell(); }
    if (!t) return;
    if (t.dataset.go) return go(t.dataset.go);
    if (t.dataset.period) { S.period = t.dataset.period; return renderShell(); }
    if (t.dataset.to) { S.flow.to = t.dataset.to; return renderOverlay(true); }
    if (t.dataset.card) { S.card = t.dataset.card; S.reveal = false; renderShell(); document.getElementById('content').scrollTop = 0; return; }
    if (t.dataset.pick) { var kv = t.dataset.pick.split(':'); S.flow[kv[0]] = kv[1]; if (kv[0] === 'from' && S.overlay === 'xfer') { if (S.flow.to === kv[1]) S.flow.to = null; S.flow.amount = XDEF[kv[1]]; S.flow.pickFrom = false; } return renderOverlay(true); }
    var a = t.dataset.act, f = S.flow;
    if (a === 'close-bg') { if (e.target !== t) return; a = 'close'; }
    if (a === 'toast') toast(t.dataset.msg);
    else if (a === 'collapse') { S.collapsed = !S.collapsed; renderShell(); }
    else if (a === 'menu') { S.menu = !S.menu; renderShell(); }
    else if (a === 'lang') setLang(S.lang === 'en' ? 'zh' : 'en');
    else if (a === 'theme') { root.setAttribute('data-theme', isDark() ? 'light' : 'dark'); }
    else if (a === 'set-lang') setLang(t.dataset.v);
    else if (a === 'set-theme') root.setAttribute('data-theme', t.dataset.v);
    else if (a === 'set-outcome') { S.outcome = t.dataset.v; renderBar(); if (f && f.step === 5) renderOverlay(true); }
    else if (a === 'launch') { S.overlay = 'launch'; renderOverlay(); }
    else if (a === 'more') { S.overlay = 'more'; renderOverlay(); }
    else if (a === 'flow') { S.flow = { step: 1, to: null, amount: 12480 }; S.overlay = 'flow'; renderOverlay(true); }
    else if (a === 'close') { S.overlay = null; S.flow = null; renderOverlay(); }
    else if (a === 'next') { f.step += 1; renderOverlay(true); }
    else if (a === 'back') { if (f.pickFrom) f.pickFrom = false; else f.step -= 1; renderOverlay(true); }
    else if (a === 'retry') { f.step = 3; renderOverlay(true); }
    else if (a === 'issue') { S.flow = { step: 1, holder: null, type: 'virtual', fund: 'usdc', limit: 2000 }; S.overlay = 'issue'; renderOverlay(true); }
    else if (a === 'xfer' || a === 'conv') { S.flow = { step: 1, kind: a, from: 'usd', to: a === 'conv' ? 'eth' : null, amount: 25000 }; S.overlay = 'xfer'; renderOverlay(true); }
    else if (a === 'pick-from') { f.pickFrom = true; renderOverlay(true); }
    else if (a === 'cards-back') { S.card = null; S.reveal = false; renderShell(); }
    else if (a === 'reveal') { S.reveal = !S.reveal; renderShell(); if (S.reveal) toast(T('Confirmed with passkey (prototype)', '已通过通行密钥确认（原型）')); }
    else if (a === 'freeze') { var c = CARDS.filter(function (x) { return x.id === S.card; })[0]; c.frozen = !c.frozen; S.reveal = false; renderShell(); toast(c.frozen ? T('Card frozen. New payments will be declined.', '卡片已冻结，新的交易将被拒绝。') : T('Card unfrozen', '卡片已解冻')); }
    else if (a === 'switch') { t.setAttribute('aria-checked', t.getAttribute('aria-checked') !== 'true'); }
    else if (a === 'toast-wallet') toast(T('Opens Apple Wallet or Google Wallet on the phone', '将在手机上打开 Apple 钱包或 Google 钱包'));
  });
  document.addEventListener('input', function (e) {
    if (e.target.id === 'amt') syncAmount();
    if (e.target.id === 'xamt') syncXfer();
    if (e.target.id === 'lim') S.flow.limit = parseFloat(e.target.value.replace(/[^0-9.]/g, '')) || 0;
    if (/^otp\d$/.test(e.target.id) && e.target.value) { var n = document.getElementById('otp' + (+e.target.id.slice(3) + 1)); if (n) n.focus(); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && S.overlay) { S.overlay = null; S.flow = null; renderOverlay(); } });
  new MutationObserver(function () { renderShell(); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  TABLET.addEventListener('change', function () { renderShell(); });
  window.addEventListener('hashchange', function () { var r = location.hash.slice(1); if (r && r !== S.route) go(r); });

  var h = location.hash.slice(1);
  if (h === 'send') { S.flow = { step: 1, to: null, amount: 12480 }; S.overlay = 'flow'; }
  else if (h === 'convert') { S.flow = { step: 1, kind: 'conv', from: 'usd', to: 'eth', amount: 25000 }; S.overlay = 'xfer'; }
  else if (h === 'transfer') { S.flow = { step: 1, kind: 'xfer', from: 'usd', to: null, amount: 25000 }; S.overlay = 'xfer'; }
  else if (h === 'issue-card') { S.route = 'cards'; S.flow = { step: 1, holder: null, type: 'virtual', fund: 'usdc', limit: 2000 }; S.overlay = 'issue'; }
  else if (h) S.route = h;
  renderShell(); renderOverlay(!!S.overlay);
  window.__vt = { S: S, renderOverlay: renderOverlay, renderShell: renderShell, setLang: setLang };   // for screenshots and debugging
})();
