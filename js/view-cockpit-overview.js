/* cockpit-overview：F2 局级驾驶舱（由 view-cockpit.js 拆分）
   采购金额 / 采购物资 / 采购榜单；复用 D.ckUI 的共享区块与筛选 helper。 */
(function (D) {
  'use strict';
  const esc = D.esc;
  const CS = D.cockpitState;
  const UI = D.ckUI;
  const late = UI.late;
  const section = UI.section, subHead = UI.subHead;
  const field = late('field'), dateRange = late('dateRange'), actions = late('actions');
  const advActions = late('advActions'), advOpen = late('advOpen');
  const pageHead = late('pageHead'), scopePartialNote = late('scopePartialNote'), commonAfter = late('commonAfter');
  const MONTHS = UI.MONTHS;
  /* 物资图表统一配色：金额蓝、数量绿，物资进场 / 小类分析 / 下钻弹窗共用 */
  const MAT_SERIES = { amount: '#2F80ED', qty: '#34A853', qty2: '#7FC8F1' };

  /* 局驾驶舱各图表的图例熄灭状态（key → { 系列下标: true }）：
     in = 物资进场数据，lv0/lv1/lv2 = 全局 / 二级 / 三级单位物资分析 */
  const CS_LEGEND = { in: {}, lv0: {}, lv1: {}, lv2: {} };
  /* 只把「未熄灭」的系列交给图表 */
  function ckLegendOn(key, series) {
    const off = CS_LEGEND[key] || {};
    return series.filter(function (se, i) { return !off[i]; });
  }
  /* 图例项：可点亮 / 熄灭 */
  function ckLegendItem(key, i, swatch, text) {
    return '<span data-ck-legend="' + key + '|' + i + '"' +
      ((CS_LEGEND[key] || {})[i] ? ' class="is-off"' : '') +
      ' title="点击点亮 / 熄灭该系列">' + swatch + esc(text) + '</span>';
  }

  /* ============================================================
     视图一：局级驾驶舱
     ============================================================ */
  const SETTLE_MIX = [
    { name: '物资结算', value: 418.62, color: '#2677E8' },
    { name: '设备结算', value: 47.66, color: '#FF9B40' },
    { name: '劳务分包结算', value: 384.91, color: '#34AC73' },
    { name: '专业分包结算', value: 657.88, color: '#6E7DE7' },
    { name: '专业服务结算', value: 20.24, color: '#E66D72' }
  ];

  const ANNUAL_AMT = 1424.02;
  const LAST_ANNUAL_AMT = 818.84;
  const TARGET_AMT = 3000;
  const ANNUAL_YOY = D.round((ANNUAL_AMT - LAST_ANNUAL_AMT) / LAST_ANNUAL_AMT * 100, 2);
  const TARGET_RATE = D.round(ANNUAL_AMT / TARGET_AMT * 100, 2);
  const COST_DOWN = D.REPORT_BUREAU.cdSum;
  const CENTRAL = D.REPORT_BUREAU.central;
  const SAVE_AMT = D.round(ANNUAL_AMT * COST_DOWN / 100, 2);

  /* 本年 / 本月 / 上年度时间范围：报表深链接与卡片上年度跳转共用 */
  const THIS_MONTH = [D.today.slice(0, 7) + '-01', D.today];
  const LAST_MONTH = ['2025-09-01', '2025-09-30'];
  const LAST_YEAR = ['2025-01-01', '2025-12-31'];

  const BIG_KPI = [
    { key: 'annual', icon: '年', label: '本年度采购金额', value: D.fmtNum(ANNUAL_AMT, 2), unit: '亿元',
      last: D.fmtNum(LAST_ANNUAL_AMT, 2) + ' 亿元', yoy: '+' + D.fmtNum(ANNUAL_YOY, 2) + '%',
      jump: 'report', range: 'year' },
    { key: 'month', icon: '月', label: '本月度采购金额', value: '0.59', unit: '亿元',
      last: '0.56 亿元', yoy: '+4.80%', jump: 'report', range: 'month' },
    { key: 'suppliers', icon: 'supplier', label: '在库分供商数量', value: '61,854', unit: '家',
      last: '55,003 家', jump: 'supplier-board' },
    { key: 'costDown', icon: 'percent', label: '采购成本降低率', value: D.fmtNum(COST_DOWN, 2), unit: '%',
      last: D.fmtNum(D.round(COST_DOWN - 0.60, 2), 2) + '%', yoy: '+0.60%', jump: 'purchase-board' },
    { key: 'save', icon: 'money', label: '采购降本总金额', value: D.fmtNum(SAVE_AMT, 2), unit: '亿元',
      last: D.fmtNum(D.round(SAVE_AMT / 1.092, 2), 2) + ' 亿元', yoy: '+9.20%', jump: 'material-board' },
    { key: 'central', icon: 'central', label: '物资设备集中采购率', value: D.fmtNum(CENTRAL, 2), unit: '%',
      last: D.fmtNum(D.round(CENTRAL - 2.70, 2), 2) + '%', yoy: '+2.70%', jump: 'purchase-board' }
  ];

  const KPI_ICON = {
    supplier: '<path d="M2.2 14.6V5.4h5.1v9.2M7.3 14.6V3.2h3.5v11.4M10.8 14.6V7.2h3v7.4"/><path d="M3.7 7.2h1M5.5 7.2h1M3.7 9.6h1M5.5 9.6h1M3.7 12h1M5.5 12h1M8.5 5.6h1M8.5 8h1M8.5 10.4h1"/>',
    percent: '<circle cx="8" cy="8" r="5.5"/><path d="M5.5 10.5l5-5"/><circle cx="6" cy="6" r=".8" fill="currentColor"/><circle cx="10" cy="10" r=".8" fill="currentColor"/>',
    money: '<rect x="2.5" y="4.5" width="11" height="7" rx="1"/><circle cx="8" cy="8" r="1.6"/><path d="M4.8 6.6h.01M11.2 9.4h.01"/>',
    central: '<path d="M2.5 14.5h11"/><path d="M4 14.5V7l4-2.5L12 7v7.5"/><path d="M6.5 14.5v-3h3v3"/>'
  };

  function overviewView() {
    return '<div class="ck-view ck-view--overview">' +
      amountSection() +
      materialSection() +
      boardSection() +
      '</div>';
  }

  /* ---------- 采购金额 ---------- */
  function amountSection() {
    return section('采购金额',
      '<div class="ck-amount">' +
      '  <div class="ck-amount__pie">' + subHead('采购金额构成') +
      '    <div class="dsc-chart" id="ckPie" style="height:260px" role="button" tabindex="0" ' +
      'aria-label="采购金额构成环状图，点击查看采购报表局级总览（本年度）"></div>' +
      '    <div class="ck-amount__legend">' + SETTLE_MIX.map(function (r) {
        return '<span><i style="background:' + r.color + '"></i>' + esc(r.name) + '</span>';
      }).join('') + '</div></div>' +
      '  <div class="ck-amount__right">' +
      '    <div class="ck-amount__kpis">' + BIG_KPI.map(function (k) {
        return '<div class="ck-bigkpi" role="link" data-amt-key="' + esc(k.key) + '" data-amt-jump="' + esc(k.jump) + '"' +
          (k.range ? ' data-amt-range="' + esc(k.range) + '"' : '') +
          ' aria-label="' + esc(k.label + '：' + k.value + k.unit + '，点击查看对应详情') + '">' +
          '<div class="ck-bigkpi__icon">' + bigIcon(k.icon) + '</div>' +
          '<div class="ck-bigkpi__main">' +
          '<div class="ck-bigkpi__label">' + esc(k.label) + '</div>' +
          '<div class="ck-bigkpi__value">' + esc(k.value) + '<span>' + esc(k.unit) + '</span></div>' +
          (k.last ? '<div class="ck-bigkpi__last" role="link" tabindex="0" data-amt-last="' + esc(k.key) +
            '" aria-label="查看' + esc(k.label) + '上年度数据（' + esc(k.last) + '）">上年度：' + esc(k.last) + '</div>' : '') +
          (k.yoy ? '<div class="ck-bigkpi__yoy">同比 ' + esc(k.yoy) + '</div>' : '') +
          '</div></div>';
      }).join('') + '</div>' +
      '    <div class="ck-amount__target">' +
      '      <div class="ck-amount__target-head"><span>本年度采购目标完成率</span><b>' + D.fmtNum(TARGET_RATE, 2) + '%</b></div>' +
      '      <div class="ck-amount__bar" role="progressbar" aria-label="本年度采购目标完成率" ' +
      'aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + TARGET_RATE + '"><i style="width:' +
      TARGET_RATE.toFixed(2) + '%"></i></div>' +
      '      <div class="ck-amount__target-foot">目标采购额：3000亿元</div>' +
      '    </div>' +
      '  </div>' +
      '</div>');
  }
  function amtJump(key, lastYear) {
    if (key === 'annual' || key === 'month') {
      const range = lastYear
        ? (key === 'annual' ? LAST_YEAR : LAST_MONTH)
        : (key === 'annual' ? D.defaultRange : THIS_MONTH);
      D.nav('report', { ds: 'purchase', start: range[0], end: range[1] });
      return;
    }
    const target = {
      suppliers: 'supplier-board',
      costDown: 'purchase-board',
      save: 'material-board',
      central: 'purchase-board'
    }[key];
    if (target) D.nav(target, {});
  }

  function bigIcon(kind) {
    if (kind === '年' || kind === '月') {
      return '<svg viewBox="0 0 16 16" width="30" height="30" fill="none" stroke="currentColor" stroke-width="0.9" ' +
        'stroke-linecap="round" stroke-linejoin="round">' +
        '<rect x="2.2" y="2.7" width="11.6" height="11.3" rx="1.2"/>' +
        '<path d="M5 1.2v3M11 1.2v3M2.2 6h11.6"/>' +
        '<text x="8" y="12.2" text-anchor="middle" font-size="6.2" font-weight="700" ' +
        'fill="currentColor" stroke="none">' + esc(kind) + '</text></svg>';
    }
    if (KPI_ICON[kind]) {
      return '<svg viewBox="0 0 16 16" width="30" height="30" fill="none" stroke="currentColor" stroke-width="0.9" ' +
        'stroke-linecap="round" stroke-linejoin="round">' + KPI_ICON[kind] + '</svg>';
    }
    return '<span class="ck-bigkpi__glyph">' + esc(kind) + '</span>';
  }

  /* ---------- 采购物资 ---------- */
  const MAT_SMALLS = D.material.overviewSmalls;

  function regionField(key) {
    return '<div class="ck-filter__item"><span class="ck-filter__label">区域</span>' +
      D.regionPicker({ field: '区域', key: key, value: CS[key] || [] }) + '</div>';
  }
  /* 实施单位：组织树单选，取代原来的二级 / 三级单位两个下拉 */
  function orgTreeField(key) {
    return '<div class="ck-filter__item"><span class="ck-filter__label">实施单位</span>' +
      D.orgTreePicker({ field: '实施单位', key: key, value: CS[key] || [] }) + '</div>';
  }
  function matDateRange(label) {
    return '<div class="ck-filter__item"><span class="ck-filter__label">' + esc(label) + '</span>' +
      '<select class="ck-field ck-field--select ck-date-grain" data-ck-mat-grain>' +
      ['日', '月', '季', '年'].map(function (g) {
        return '<option value="' + g + '"' + (CS.matGrain === g ? ' selected' : '') + '>' + g + '</option>';
      }).join('') + '</select>' +
      '<span class="ck-field ck-field--date">' + esc(D.defaultRange[0]) + ' ~ ' + esc(D.defaultRange[1]) + '</span></div>';
  }
  function matLinkTags(key) {
    const L = CS.matLink || {};
    const tags = [];
    const tag = function (text, kind) {
      return '<span class="ck-matlink__tag">' + esc(text) +
        '<b data-mat-clear="' + kind + '" title="移除该条件">×</b></span>';
    };
    if (key !== 'all' && L.month) tags.push(tag(L.month, 'month'));
    if (key === 'l3' && L.org2) tags.push(tag(L.org2, 'org2'));
    let cancel = '';
    if (key === 'all' && (L.month || L.org2)) {
      cancel = '<span class="ck-matlink__cancel" data-mat-clear="month">取消下级联动</span>';
    } else if (key === 'l2' && L.org2) {
      cancel = '<span class="ck-matlink__cancel" data-mat-clear="org2">取消下级联动</span>';
    } else if (key === 'l3' && L.org2) {
      cancel = '<span class="ck-matlink__cancel" data-mat-clear="org2">取消下级联动</span>';
    }
    if (!tags.length && !cancel) return '';
    return '<div class="ck-matlink">' + tags.join('') + cancel + '</div>';
  }

  const MAT_MONTHS = ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06',
    '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];

  function materialSection() {
    const cats = MAT_SMALLS.slice(0, 20);
    const rnd = D.seedRand(20261008);
    const amt = cats.map(function (c, i) { return D.round(i === 0 ? 16.19 : 2 + rnd() * 14, 2); });
    const qty = cats.map(function () { return D.round(200 + rnd() * 1400, 2); });
    const price = cats.map(function () { return D.round(180 + rnd() * 3200, 2); });
    return section('采购物资',
      '<div class="ck-matblock">' +
      subHead('物资进场数据') +
      '<div class="ck-filter ck-filter--mat" data-ck-scope="overview-mat">' +
      '<div class="ck-filter__row">' +
      matDateRange('结算日期') +
      orgTreeField('orgIn') + field('项目状态', '') +
      '</div><div class="ck-filter__row">' +
      field('项目类型', '') + field('项目业态', '') +
      '</div>' +
      '<div class="ck-filter__more" ' + (advOpen('overview-mat') ? '' : 'hidden') + '>' +
      field('承包模式', '') + regionField('regionIn') +
      '</div>' +
      advActions('overview-mat') +
      '</div>' +
      '<div class="dsc-chart" id="ckInData" style="height:340px"></div>' +
      '<div class="ck-legend">' +
      ckLegendItem('in', 0, '<i style="background:' + MAT_SERIES.amount + '"></i>', '金额') +
      ckLegendItem('in', 1, '<i style="background:' + MAT_SERIES.qty + '"></i>', '数量') +
      ckLegendItem('in', 2, '<i class="ck-legend__line ck-legend__line--red"></i>', '均价') +
      '</div>' +

      subHead('物资小类分析') +
      '<div class="ck-filter ck-filter--mat ck-filter--inline">' +
      '<div class="ck-filter__row">' +
      matDateRange('日期') +
      regionField('regionSmall') +
      '</div>' +
      actions() + '</div>' +
      '<div class="ck-matcards">' +
      MAT_CARDS.map(function (c, i) { return matCardMarkup(c, i); }).join('') +
      matCustomCard() +
      '</div>' +
      LEVELS.map(function (lv, i) {
        return subHead(lv.title) + matLinkTags(lv.key) + '<div class="dsc-chart" id="ckLv' + i + '" style="height:240px"></div>' +
          '<div class="ck-legend">' +
          ckLegendItem('lv' + i, 0, '<i style="background:' + MAT_SERIES.amount + '"></i>', '金额') +
          ckLegendItem('lv' + i, 1, '<i style="background:' + MAT_SERIES.qty + '"></i>', '数量') +
          ckLegendItem('lv' + i, 2, '<i class="ck-legend__line ck-legend__line--red"></i>', '均价') +
          '</div>';
      }).join('') +
      '</div>');
  }

  const MAT_CARDS = [
    { name: '钢筋', icon: 0, amt: '172.84', qty: '487.37', qtyUnit: '万吨', price: '3,546.43', priceUnit: '元/吨', pct: 25.22 },
    { name: '混凝土', icon: 1, amt: '105.68', qty: '3,356.38', qtyUnit: '万立方米', price: '314.87', priceUnit: '元/立方米', pct: 15.42 },
    { name: '电力电缆', icon: 3, amt: '24.26', qty: '7,099.41', qtyUnit: '万米', price: '34.17', priceUnit: '元/米', pct: 3.54 }
  ];
  const MAT_CUSTOM_DATA = {
    '水泥': { amt: '10.25', qty: '324.47', qtyUnit: '万吨', price: '315.89', priceUnit: '元/吨', pct: 1.50 },
    '普通钢筋': { amt: '172.84', qty: '487.37', qtyUnit: '万吨', price: '3,546.43', priceUnit: '元/吨', pct: 25.22 },
    '普通混凝土': { amt: '105.68', qty: '3,356.38', qtyUnit: '万立方米', price: '314.87', priceUnit: '元/立方米', pct: 15.42 },
    '电力电缆': { amt: '24.26', qty: '7,099.41', qtyUnit: '万米', price: '34.17', priceUnit: '元/米', pct: 3.54 },
    '钢结构制作件': { amt: '25.29', qty: '12.60', qtyUnit: '万吨', price: '2,007.14', priceUnit: '元/吨', pct: 5.65 },
    '碎石': { amt: '9.13', qty: '45.65', qtyUnit: '万吨', price: '200.00', priceUnit: '元/吨', pct: 2.04 },
    '混凝土用砂': { amt: '5.22', qty: '26.10', qtyUnit: '万吨', price: '200.00', priceUnit: '元/吨', pct: 1.17 },
    '木模板': { amt: '6.34', qty: '21.10', qtyUnit: '万张', price: '300.00', priceUnit: '元/张', pct: 1.42 },
    '焊接钢管': { amt: '3.26', qty: '1.28', qtyUnit: '万吨', price: '2,546.88', priceUnit: '元/吨', pct: 0.73 }
  };
  function matCardRows(c) {
    return '<div class="ck-matcard__row"><span>采购总金额</span><b>' + esc(c.amt) + '</b><i>亿元</i></div>' +
      '<div class="ck-matcard__row"><span>采购总数量</span><b>' + esc(c.qty) + '</b><i>' + esc(c.qtyUnit) + '</i></div>' +
      '<div class="ck-matcard__row"><span>采购平均价</span><b>' + esc(c.price) + '</b><i>' + esc(c.priceUnit) + '</i></div>';
  }
  function matCardMarkup(c, i) {
    return '<div class="ck-matcard' + (i === 0 ? ' ck-matcard--active' : '') + '">' +
      '<div class="ck-matcard__left">' +
      '<div class="ck-matcard__head"><span class="ck-matcard__icon">' + matIcon(c.icon) + '</span>' +
      '<span class="ck-matcard__name">' + esc(c.name) + '</span></div>' +
      matCardRows(c) +
      '</div>' +
      '<div class="ck-matcard__right"><div class="dsc-chart" id="ckRing' + i + '" style="height:100px;width:100px"></div>' +
      '<div class="ck-matcard__pctlabel">采购总金额占比</div></div></div>';
  }
  function matCustomData(name) {
    if (MAT_CUSTOM_DATA[name]) return MAT_CUSTOM_DATA[name];
    let n = 0;
    String(name).split('').forEach(function (ch) { n += ch.charCodeAt(0); });
    const unit = D.material.unitOf(name);
    const unitTxt = { 'm³': '立方米', '㎡': '平方米' }[unit] || unit;
    return {
      amt: D.round(2 + (n % 1800) / 100, 2).toFixed(2),
      qty: D.round(50 + (n % 3000), 2).toLocaleString('zh-CN'),
      qtyUnit: '万' + unitTxt,
      price: D.round(80 + (n % 3200), 2).toLocaleString('zh-CN'),
      priceUnit: '元/' + unitTxt,
      pct: D.round(0.5 + (n % 400) / 100, 2)
    };
  }
  function matCustomCard() {
    const name = CS.matCustom || '水泥';
    const data = matCustomData(name);
    const options = D.material.small.slice();
    Object.keys(MAT_CUSTOM_DATA).forEach(function (n) {
      if (options.indexOf(n) < 0) options.push(n);
    });
    if (options.indexOf(name) < 0) options.unshift(name);
    return '<div class="ck-matcard ck-matcard--custom" data-ck-matcustom-card>' +
      '<div class="ck-matcard__head ck-matcard__head--custom">' +
      '<span class="ck-matcard__icon">' + matCustomIcon() + '</span>' +
      '<select class="ck-matcard__select" data-ck-matcustom aria-label="选择自定义主材">' +
      options.map(function (o) {
        return '<option value="' + esc(o) + '"' + (o === name ? ' selected' : '') + '>' + esc(o) + '</option>';
      }).join('') + '</select></div>' +
      '<div class="ck-matcard__left">' + matCardRows(data) + '</div>' +
      '<div class="ck-matcard__right"><div class="dsc-chart" id="ckRing3" style="height:100px;width:100px"></div>' +
      '<div class="ck-matcard__pctlabel">采购总金额占比</div></div></div>';
  }
  function matCustomIcon() {
    return '<svg viewBox="0 0 16 16" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.1" ' +
      'stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="4" height="4" rx=".5"/>' +
      '<rect x="9" y="3" width="4" height="4" rx=".5"/><rect x="3" y="9" width="4" height="4" rx=".5"/>' +
      '<rect x="9" y="9" width="4" height="4" rx=".5"/></svg>';
  }
  function matIcon(i) {
    const paths = [
      '<circle cx="5" cy="5" r="2.2"/><circle cx="11" cy="5" r="2.2"/><circle cx="5" cy="11" r="2.2"/><circle cx="11" cy="11" r="2.2"/><path d="M7 5h2M7 11h2M5 7v2M11 7v2"/>',
      '<path d="M1.5 13.5h13"/><path d="M4 13.5V7l4-2.5L12 7v6.5"/><circle cx="6" cy="15" r="1"/><circle cx="10" cy="15" r="1"/><path d="M4 9h8"/>',
      '<path d="M5 1.5h6v3H5z"/><path d="M3.5 4.5h9l1 10h-11z"/><path d="M6 8.5h4M6 11.5h4"/>',
      '<path d="M3 3v10"/><path d="M3 5h4M3 8h4M3 11h4"/><circle cx="9.5" cy="5" r="1.4"/><circle cx="12" cy="8" r="1.4"/><circle cx="9.5" cy="11" r="1.4"/>'
    ];
    return '<svg viewBox="0 0 16 16" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1" ' +
      'stroke-linecap="round" stroke-linejoin="round">' + paths[i % 4] + '</svg>';
  }

  const LEVELS = [
    { title: '全局物资分析', key: 'all' },
    { title: '二级单位物资分析', key: 'l2' },
    { title: '三级单位物资分析', key: 'l3' }
  ];

  /* ---------- 物资进场 / 小类分析：图表下钻 ---------- */
  const DRILL = {
    level: 0, material: '普通钢筋', org2: '', org3: '', org3Short: '', project: '',
    sortKey: '', sortDir: 1
  };
  function drillHash(s) {
    let h = 0;
    String(s).split('').forEach(function (ch) { h = (h * 31 + ch.charCodeAt(0)) >>> 0; });
    return h;
  }
  function drillUnit() {
    const u = D.material.unitOf(DRILL.material);
    return { 'm³': '立方米', '㎡': '平方米' }[u] || u;
  }
  function drillLabels(level) {
    if (level === 0) return D.orgs.slice(0, 14).map(function (o) { return o.name; });
    if (level === 1) {
      const subs = D.subOrgsByParent[DRILL.org2] || [];
      return subs.slice(0, 10).map(function (s) { return s.shortName; });
    }
    const list = D.projects.filter(function (p) { return p.subOrg === DRILL.org3; });
    return (list.length ? list : D.projects).slice(0, 10).map(function (p) { return p.name; });
  }
  function drillChartData(level) {
    const labels = drillLabels(level);
    const base = drillHash([DRILL.material, DRILL.org2, DRILL.org3, level].join('|'));
    const amount = labels.map(function (x, i) {
      return D.round(Math.max(1.2, 38.22 - i * 1.9 + ((base + i * 37) % 70) / 10), 2);
    });
    const qty = labels.map(function (x, i) {
      return D.round(Math.max(3, amount[i] * 0.42 + ((base + i * 13) % 30) / 10), 2);
    });
    const price = labels.map(function (x, i) {
      return D.round(3100 + ((base + i * 53) % 900), 2);
    });
    return { labels: labels, amount: amount, qty: qty, price: price };
  }
  function drillPathParts() {
    return [DRILL.material, DRILL.org2, DRILL.org3Short || DRILL.org3, DRILL.project]
      .filter(function (x) { return !!x; });
  }
  function drillTitle(level) {
    return ['二级单位物资分析', '三级单位物资分析', '项目物资分析', '结算物料明细'][level];
  }
  function drillBarHtml(showExport) {
    const parts = drillPathParts();
    const plain = parts.join(' / ');
    const path = parts.map(function (x) { return esc(x); }).join(' <i class="ck-drill__sep">/</i> ');
    return '<div class="ck-drill__bar">' +
      '<button class="dsc-btn dsc-btn--sm" data-drill-back>← 返回上一级</button>' +
      '<span class="ck-drill__path" title="' + esc(plain) + '">' + path + '</span>' +
      (showExport ? '<button class="dsc-btn dsc-btn--sm ck-drill__export" data-drill-export>导出</button>' : '') +
      '</div>';
  }
  function drillTableRows() {
    const unit = drillUnit();
    const base = drillHash([DRILL.material, DRILL.org2, DRILL.org3, DRILL.project].join('|'));
    const variants = ['采购', '中翔（三方）', '采购框架', '松晨', '中翔'];
    const rows = Array.from({ length: 12 }, function (_, i) {
      const amount = D.round(100 + ((base + i * 137) % 1500) / 2, 2);
      const qty = D.round(2 + ((base + i * 71) % 3600) / 10, 2);
      const avg = D.round(3000 + ((base + i * 43) % 900), 2);
      return {
        contract: DRILL.project + '-' + DRILL.material + '-' + variants[i % variants.length],
        code: 'ZJBJ-ZGJS-2026' + String(922 + i * 17).padStart(4, '0') + '-' + String(6483 + i * 31).padStart(5, '0'),
        date: '2026-' + String(1 + (i * 3) % 12).padStart(2, '0') + '-' + String(3 + (i * 5) % 25).padStart(2, '0'),
        dateVal: '2026-' + String(1 + (i * 3) % 12).padStart(2, '0') + '-' + String(3 + (i * 5) % 25).padStart(2, '0'),
        mat: DRILL.material + '牌号HRB400E公称直径' + (12 + (i % 5) * 2) + 'mm',
        amount: D.fmtNum(amount, 2) + '万元',
        qty: qty,
        qtyVal: qty,
        unit: unit,
        avg: D.fmtNum(avg, 2) + '元/' + unit,
        avgVal: avg
      };
    });
    if (DRILL.sortKey === 'date') rows.sort(function (a, b) { return a.dateVal.localeCompare(b.dateVal) * DRILL.sortDir; });
    if (DRILL.sortKey === 'qty') rows.sort(function (a, b) { return (a.qtyVal - b.qtyVal) * DRILL.sortDir; });
    if (DRILL.sortKey === 'avg') rows.sort(function (a, b) { return (a.avgVal - b.avgVal) * DRILL.sortDir; });
    return rows;
  }
  function drillTableBody() {
    const rows = drillTableRows();
    return drillBarHtml(true) +
      '<table class="dsc-table ck-drill__table"><thead><tr>' +
      '<th style="width:52px">序号</th><th style="width:220px">合同名称</th>' +
      '<th style="width:200px">结算单号</th><th style="width:100px" data-drill-sort="date">结算日期 <span class="ck-drill__sort">⇅</span></th>' +
      '<th style="width:64px">类型</th><th style="width:270px">物料名称</th>' +
      '<th style="width:110px">金额</th><th style="width:92px" data-drill-sort="qty">数量 <span class="ck-drill__sort">⇅</span></th>' +
      '<th style="width:78px">计量单位</th><th style="width:100px" data-drill-sort="avg">均价 <span class="ck-drill__sort">⇅</span></th>' +
      '</tr></thead><tbody>' + rows.map(function (r, i) {
        return '<tr><td class="is-center">' + (i + 1) + '</td>' +
          '<td class="ck-drill__ellipsis" title="' + esc(r.contract) + '">' + esc(r.contract) + '</td>' +
          '<td class="ck-drill__ellipsis" title="' + esc(r.code) + '">' + esc(r.code) + '</td>' +
          '<td>' + esc(r.date) + '</td><td><span class="ck-drill__tag">收验</span></td>' +
          '<td class="ck-drill__ellipsis" title="' + esc(r.mat) + '">' + esc(r.mat) + '</td>' +
          '<td class="is-num">' + esc(r.amount) + '</td><td class="is-num">' + D.fmtNum(r.qty, 2) + '</td>' +
          '<td>' + esc(r.unit) + '</td><td class="is-num">' + esc(r.avg) + '</td></tr>';
      }).join('') + '</tbody></table>' +
      '<div class="ck-drill__page"><span>共 12 条明细</span>' +
      '<span class="ck-drill__pager"><button type="button" disabled>‹</button><b>1</b><button type="button">›</button></span>' +
      '<span>15 条/页</span></div>';
  }
  function exportDrillTable() {
    const rows = [['序号', '合同名称', '结算单号', '结算日期', '类型', '物料名称', '金额', '数量', '计量单位', '均价']];
    drillTableRows().forEach(function (r, i) {
      rows.push([i + 1, r.contract, r.code, r.date, '收验', r.mat, r.amount, r.qty, r.unit, r.avg]);
    });
    D.toast(D.downloadCSV('结算物料明细.csv', rows) ? '已导出结算物料明细' : '导出任务已提交');
  }
  function drillChartBody() {
    return drillBarHtml(false) +
      '<div class="dsc-chart ck-drill__chart" id="drillChart"></div>' +
      '<div class="ck-drill__legend">' +
      '<span><i style="background:' + MAT_SERIES.amount + '"></i>金额</span>' +
      '<span><i style="background:' + MAT_SERIES.qty + '"></i>数量</span>' +
      '<span><i class="ck-drill__line"></i>均价</span></div>';
  }
  function drillBodyClick(e) {
    if (e.target.closest('[data-drill-back]')) {
      if (DRILL.level === 0) { D.closeModal(); return; }
      if (DRILL.level === 3) { DRILL.project = ''; DRILL.level = 2; }
      else if (DRILL.level === 2) { DRILL.org3 = ''; DRILL.org3Short = ''; DRILL.level = 1; }
      else { DRILL.org2 = ''; DRILL.level = 0; }
      drillModal(); return;
    }
    if (e.target.closest('[data-drill-export]')) {
      exportDrillTable(); return;
    }
    const sort = e.target.closest('[data-drill-sort]');
    if (sort) {
      const k = sort.getAttribute('data-drill-sort');
      if (DRILL.sortKey === k) DRILL.sortDir = -DRILL.sortDir;
      else { DRILL.sortKey = k; DRILL.sortDir = 1; }
      drillModal(); return;
    }
    const hit = e.target.closest('[data-combo-index]');
    if (!hit || DRILL.level >= 3) return;
    const i = +hit.getAttribute('data-combo-index');
    const labels = drillLabels(DRILL.level);
    if (!labels[i]) return;
    if (DRILL.level === 0) {
      DRILL.org2 = labels[i]; DRILL.org3 = ''; DRILL.org3Short = ''; DRILL.project = '';
      DRILL.level = 1;
    } else if (DRILL.level === 1) {
      const sub = (D.subOrgsByParent[DRILL.org2] || [])[i];
      if (!sub) return;
      DRILL.org3 = sub.name; DRILL.org3Short = sub.shortName; DRILL.project = '';
      DRILL.level = 2;
    } else {
      DRILL.project = labels[i]; DRILL.level = 3;
    }
    drillModal();
  }
  function drillModal() {
    const level = DRILL.level;
    D.modal({
      title: drillTitle(level), width: 1500,
      body: level === 3 ? drillTableBody() : drillChartBody(),
      buttons: []
    });
    const body = document.getElementById('modalBody');
    if (body) body.onclick = drillBodyClick;
    if (level < 3) {
      const el = document.getElementById('drillChart');
      if (!el) return;
      const d = drillChartData(level);
      D.comboChart(el, {
        categories: d.labels,
        series: [
          { name: '金额', data: d.amount, type: 'bar', color: MAT_SERIES.amount, color2: MAT_SERIES.amount, unit: '亿元' },
          { name: '数量', data: d.qty, type: 'bar', axis: 'right', color: MAT_SERIES.qty, color2: MAT_SERIES.qty2, unit: '万' + drillUnit() },
          { name: '均价', data: d.price, type: 'line', color: '#D0021B' }
        ]
      }, {
        height: 430, rotateX: level === 2 ? 30 : 0, yDigits: 0, yUnit: '亿元', y2Unit: '万',
        yTitle: '金额（元）', y2Title: '数量', lineBandTop: 0.55, lineBandBottom: 0.22,
        padB: level === 2 ? 88 : 46, padR: 54,
        lineLabelUnit: '元/' + drillUnit(), lineLabelDigits: 2, clickable: true
      });
    }
  }
  function openMaterialDrill(material) {
    DRILL.level = 0; DRILL.material = material || '普通钢筋';
    DRILL.org2 = ''; DRILL.org3 = ''; DRILL.org3Short = ''; DRILL.project = '';
    DRILL.sortKey = ''; DRILL.sortDir = 1;
    drillModal();
  }
  /* 物资小类分析三级单位图：直接从项目级开始，只下钻项目 → 结算明细两级 */
  function openProjectDrill(sub) {
    DRILL.level = 2;
    DRILL.material = '普通钢筋';
    DRILL.org2 = (CS.matLink && CS.matLink.org2) || (sub && sub.parent) || '';
    DRILL.org3 = sub ? sub.name : '';
    DRILL.org3Short = sub ? sub.shortName : '';
    DRILL.project = '';
    DRILL.sortKey = ''; DRILL.sortDir = 1;
    drillModal();
  }

  /* ---------- 采购榜单 ---------- */
  function medal(i) {
    if (i > 2) return '<span class="ck-medal__no">' + (i + 1) + '</span>';
    const c = ['#F5C518', '#B9C2CC', '#D08B4F'][i];
    return '<span class="ck-medal" style="color:' + c + '"><svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">' +
      '<path d="M5 1.5h6v3.2a3 3 0 0 1-6 0z"/><path d="M5 2.2H3.2v1.4a2 2 0 0 0 1.6 1.9M11 2.2h1.8v1.4a2 2 0 0 1-1.6 1.9"/>' +
      '<path d="M7.2 7.4h1.6v2H7.2z"/><path d="M5 14.5h6v-1.6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2z"/></svg></span>';
  }

  const BOARD = [
    { key: 'project', name: '项目履约情况', col: '项目名称' },
    { key: 'supplier', name: '供应商履约情况', col: '供应商名称' },
    { key: 'material', name: '物料品类采购金额', col: '物料小类' }
  ];
  const BOARD_NAMES = {};

  /* 三个榜单各补足 100 条演示数据：前段保留项目 / 分供商 / 物料真实名称，
     后段按城市 + 业态、城市 + 供应商类型、物料 + 规格扩展，保证 TOP 调整有足够行可展示。 */
  function boardNames(kind) {
    if (BOARD_NAMES[kind]) return BOARD_NAMES[kind];
    const seen = {};
    const push = function (arr, n) { if (n && !seen[n] && arr.length < 100) { seen[n] = 1; arr.push(n); } };
    const names = [];
    if (kind === 'project') {
      D.projects.forEach(function (p) { push(names, p.name); });
      const places = ['济南', '青岛', '上海', '南京', '杭州', '合肥', '武汉', '长沙', '成都', '重庆',
        '西安', '广州', '深圳', '北京', '天津', '郑州', '南昌', '昆明', '贵阳', '南宁',
        '海口', '厦门', '苏州', '宁波', '温州', '沈阳', '大连', '长春', '哈尔滨', '兰州',
        '西宁', '银川', '乌鲁木齐', '太原', '石家庄', '呼和浩特'];
      const themes = ['城市更新', '产业园区', '市政道路', '轨道交通', '医疗卫生', '教育配套',
        '安置房', '净水厂', '科创中心', '物流基地'];
      for (let i = 0; names.length < 100 && i < 1000; i++) {
        push(names, places[i % places.length] + themes[Math.floor(i / places.length) % themes.length] + '项目');
      }
    } else if (kind === 'supplier') {
      D.suppliers.forEach(function (s) { push(names, s.name); });
      const cities = ['济南', '青岛', '上海', '南京', '杭州', '合肥', '武汉', '长沙', '成都', '重庆',
        '西安', '广州', '深圳', '北京', '天津', '郑州', '南昌', '昆明', '贵阳', '南宁',
        '海口', '厦门', '苏州', '宁波', '温州', '沈阳', '大连', '长春', '哈尔滨', '兰州'];
      const kinds = ['建设工程', '供应链管理', '贸易', '材料科技', '劳务', '装饰工程'];
      for (let i = 0; names.length < 100 && i < 1000; i++) {
        push(names, cities[i % cities.length] + kinds[Math.floor(i / cities.length) % kinds.length] + '有限公司');
      }
    } else {
      D.material.small.forEach(function (m) { push(names, m); });
      const specs = ['HRB400E', 'C30', 'P.O42.5', 'YJV-4×25', 'Q235B', 'Φ8', 'Φ10', 'Ⅰ级'];
      for (let i = 0; names.length < 100 && i < 1000; i++) {
        push(names, D.material.small[i % D.material.small.length] + '（' + specs[Math.floor(i / D.material.small.length) % specs.length] + '）');
      }
    }
    BOARD_NAMES[kind] = names.slice(0, 100);
    return BOARD_NAMES[kind];
  }

  function boardRows(kind) {
    return boardNames(kind).map(function (n, i) {
      return { name: n, value: D.round(27.84 - i * 0.18, 2) };
    });
  }

  function boardJump(kind, name) {
    const range = D.defaultRange;
    if (kind === 'project') {
      D.nav('report', { ds: 'material', view: 'detail', project: name, start: range[0], end: range[1] });
    } else if (kind === 'supplier') {
      D.nav('report', { ds: 'supplier', tab: 'cooperation', name: name, start: range[0], end: range[1] });
    }
  }

  function boardTop(kind) {
    const n = +((CS.boardTops || {})[kind]) || 10;
    return Math.max(1, Math.min(100, Math.round(n)));
  }
  function boardColumns() {
    return BOARD.map(function (b) {
      const top = boardTop(b.key);
      return '<div class="ck-board__col" data-board-kind="' + b.key + '">' +
        '<div class="ck-board__title"><span>' + esc(b.name) + '</span>' +
        '<label class="ck-board__top">TOP <input type="number" min="1" max="100" step="1" ' +
        'value="' + top + '" data-board-top="' + b.key + '" aria-label="' + esc(b.name) + ' TOP 条数"/></label></div>' +
        '<table class="ck-table ck-table--board"><thead><tr>' +
        '<th style="width:56px">排序</th><th>' + esc(b.col) + '</th><th class="is-num">采购金额（亿元）</th>' +
        '</tr></thead><tbody>' +
        boardRows(b.key).slice(0, top).map(function (r, i) {
          const jump = b.key === 'project' || b.key === 'supplier';
          const name = jump
            ? '<span class="ck-board__link" role="link" data-board-jump="' + b.key + '" data-board-name="' +
              esc(r.name) + '" aria-label="查看' + esc(r.name) + '的' +
              (b.key === 'project' ? '物资明细' : '分供商合作分析') + '">' + esc(r.name) + '</span>'
            : esc(r.name);
          return '<tr><td class="is-center">' + medal(i) + '</td>' +
            '<td class="ck-table__name" title="' + esc(r.name) + '">' + name + '</td>' +
            '<td class="is-num">' + D.fmtNum(r.value, 2) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }).join('');
  }

  function boardSection() {
    return section('采购榜单',
      '<div class="ck-filter"><div class="ck-filter__row">' +
      '<div class="ck-filter__item"><span class="ck-filter__label">日期</span>' +
      '<span class="ck-field ck-field--date">' + esc(D.defaultRange[0]) + ' ~ ' + esc(D.defaultRange[1]) + '</span></div>' +
      orgTreeField('orgBoard') +
      '</div>' +
      actions(null, '<button class="ck-btn" data-board-export>导出</button>') + '</div>' +
      '<div class="ck-board" data-board-host>' + boardColumns() + '</div>');
  }

  function exportBoards() {
    const rows = [['榜单', '排名', '名称', '采购金额（亿元）']];
    BOARD.forEach(function (b) {
      boardRows(b.key).slice(0, boardTop(b.key)).forEach(function (r, i) {
        rows.push([b.name + ' TOP' + boardTop(b.key), i + 1, r.name, r.value]);
      });
    });
    const ok = D.downloadCSV('局驾驶舱_采购榜单.csv', rows);
    D.toast(ok ? '已导出三张榜单（项目 TOP' + boardTop('project') +
      ' / 供应商 TOP' + boardTop('supplier') + ' / 物料 TOP' + boardTop('material') + '）'
      : '导出任务已提交');
  }

  /* F2 局驾驶舱：局级驾驶舱（采购金额 / 采购物资 / 采购榜单） */
  D.pages.cockpit = function () {
    CS.view = 'overview';
    return '<div class="dsc-page cockpit-page">' +
      pageHead('局级驾驶舱', '局级采购全景：采购金额构成 → 采购物资 → 采购榜单') +
      scopePartialNote('局级驾驶舱当前为全局口径，未按组织权限过滤；受限视角下仍展示全部单位的汇总数据。') +
      overviewView() + '</div>';
  };

  D.pages.cockpit.after = function (root) {
    overviewAfter(root);
    commonAfter(root);
  };

  /* ---------- 局级驾驶舱 ---------- */
  function overviewAfter(root) {
    const pie = root.querySelector('#ckPie');
    if (pie) {
      D.pieChart(pie, SETTLE_MIX, { height: 260, unit: '亿元', digits: 2, hole: 0.55, labelGap: 34, labelValueFirst: true });
      pie.style.cursor = 'pointer';
      pie.title = '点击查看采购报表局级总览（本年度）';
      pie.addEventListener('click', function () { amtJump('annual', false); });
    }
    D.bindRegionPickers(root, D.REGION_TREE);
    D.bindOrgTreePickers(root, D.orgTree());
    if (!root.__regionStateBound) {
      root.__regionStateBound = true;
      root.addEventListener('regionchange', function (e) {
        const rp = e.target.closest && e.target.closest('[data-region]');
        if (!rp) return;
        const key = rp.getAttribute('data-region-key');
        if (key) CS[key] = (e.detail && e.detail.values ? e.detail.values : []).slice();
      });
    }
    if (!root.__orgTreeStateBound) {
      root.__orgTreeStateBound = true;
      root.addEventListener('orgchange', function (e) {
        const op = e.target.closest && e.target.closest('[data-orgtree]');
        if (!op) return;
        const key = op.getAttribute('data-orgtree-key');
        if (key) CS[key] = (e.detail && e.detail.values ? e.detail.values : []).slice();
      });
    }

    /* 物资进场数据：金额/数量柱 + 均价线 */
    const cats = MAT_SMALLS.slice(0, 20);
    const rnd = D.seedRand(20261008);
    const amt = cats.map(function (c, i) { return D.round(i === 0 ? 16.19 : 2 + rnd() * 14, 2); });
    const qty = cats.map(function () { return D.round(200 + rnd() * 1400, 2); });
    const price = cats.map(function () { return D.round(180 + rnd() * 3200, 2); });
    const inData = root.querySelector('#ckInData');
    if (inData) {
      D.comboChart(inData, {
        categories: cats,
        series: [
          { name: '金额', data: amt, type: 'bar', color: MAT_SERIES.amount, color2: MAT_SERIES.amount, unit: '亿元' },
          { name: '数量', data: qty.map(function (v) { return v / 20; }), type: 'bar', axis: 'right',
            color: MAT_SERIES.qty, color2: MAT_SERIES.qty2, unit: '万个' },
          { name: '均价', data: price, type: 'line', color: '#D0021B' }
        ].filter(function (se, i) { return !(CS_LEGEND.in || {})[i]; })
      }, { height: 340, rotateX: 45, yDigits: 0, yUnit: '亿元', y2Unit: '万个',
        yTitle: '金额（元）', y2Title: '数量', clickable: true, lineBandTop: 0.58, lineBandBottom: 0.24, padB: 96 });
      if (!inData.__drillBound) {
        inData.__drillBound = true;
        inData.addEventListener('click', function (e) {
          const hit = e.target.closest('[data-combo-index]');
          if (!hit) return;
          const i = +hit.getAttribute('data-combo-index');
          openMaterialDrill(cats[i] || '普通钢筋');
        });
      }
    }

    /* 物资小类四卡环图：前三张固定主材 + 第 4 张自定义主材 */
    MAT_CARDS.forEach(function (c, i) {
      const el = root.querySelector('#ckRing' + i);
      if (el) D.ringChart(el, c.pct, { size: 100 });
    });
    const customRing = root.querySelector('#ckRing3');
    if (customRing) D.ringChart(customRing, matCustomData(CS.matCustom).pct, { size: 100 });

    /* 第 4 张主材下拉：只替换卡片本身，保留筛选条与页面滚动位置 */
    if (!root.__matCustomBound) {
      root.__matCustomBound = true;
      root.addEventListener('change', function (e) {
        if (!e.target.matches || !e.target.matches('[data-ck-matcustom]')) return;
        CS.matCustom = e.target.value;
        const card = root.querySelector('[data-ck-matcustom-card]');
        if (card) card.outerHTML = matCustomCard();
        const ring = root.querySelector('#ckRing3');
        if (ring) D.ringChart(ring, matCustomData(CS.matCustom).pct, { size: 100 });
        D.toast('自定义主材切换为「' + CS.matCustom + '」');
      });
    }

    /* 三个榜单各自填 TOP 数量 */
    if (!root.__boardTopBound) {
      root.__boardTopBound = true;
      root.addEventListener('change', function (e) {
        const input = e.target.closest && e.target.closest('[data-board-top]');
        if (!input) return;
        const kind = input.getAttribute('data-board-top');
        let n = parseInt(input.value, 10);
        if (!isFinite(n)) n = 10;
        n = Math.max(1, Math.min(100, n));
        CS.boardTops[kind] = n;
        const host = root.querySelector('[data-board-host]');
        if (host) {
          host.innerHTML = boardColumns();
          if (D.markKeyFocus) D.markKeyFocus(host);
        }
        const b = BOARD.filter(function (x) { return x.key === kind; })[0];
        D.toast((b ? b.name : '榜单') + '展示条数设为 TOP' + n);
      });
    }

    if (!root.__matGrainBound) {
      root.__matGrainBound = true;
      root.addEventListener('change', function (e) {
        if (!e.target.matches || !e.target.matches('[data-ck-mat-grain]')) return;
        CS.matGrain = e.target.value;
        root.querySelectorAll('[data-ck-mat-grain]').forEach(function (s) { s.value = CS.matGrain; });
        D.toast('日期粒度切换为「' + CS.matGrain + '」');
      });
    }

    D.delegate(root, [
      { sel: '[data-board-export]', fn: function () { exportBoards(); } },
      { sel: '[data-board-jump]', fn: function (el) {
        boardJump(el.getAttribute('data-board-jump'), el.getAttribute('data-board-name'));
      } },
      /* 卡片上年度小字：优先于卡片点击，按对应时间跳转 */
      { sel: '[data-amt-last]', fn: function (el) {
        amtJump(el.getAttribute('data-amt-last'), true);
      } },
      { sel: '[data-amt-jump]', fn: function (el) {
        amtJump(el.getAttribute('data-amt-key'), false);
      } },
      /* 多坐标柱状图（物资进场数据 + 三级物资分析）：点图例点亮 / 熄灭对应系列 */
      { sel: '[data-ck-legend]', fn: function (el) {
        const pr = el.getAttribute('data-ck-legend').split('|');
        const key = pr[0], i = +pr[1];
        if (!CS_LEGEND[key]) CS_LEGEND[key] = {};
        CS_LEGEND[key][i] = !CS_LEGEND[key][i];
        D.render();
      } }]);

    /* 全局 / 二级 / 三级物资分析 */
    const ML = CS.matLink || (CS.matLink = { month: '', org2: '', org3: '', org3Short: '' });
    if (!root.__matLinkClearBound) {
      root.__matLinkClearBound = true;
      root.addEventListener('click', function (e) {
        const clear = e.target.closest && e.target.closest('[data-mat-clear]');
        if (!clear) return;
        const kind = clear.getAttribute('data-mat-clear');
        if (kind === 'month') {
          ML.month = ''; ML.org2 = ''; ML.org3 = ''; ML.org3Short = '';
        } else if (kind === 'org2') {
          ML.org2 = ''; ML.org3 = ''; ML.org3Short = '';
        }
        D.render();
      });
    }
    LEVELS.forEach(function (lv, i) {
      const el = root.querySelector('#ckLv' + i);
      if (!el) return;
      let subs = null;
      let labels;
      if (lv.key === 'all') {
        labels = MAT_MONTHS;
      } else if (lv.key === 'l2') {
        labels = D.orgs.slice(0, 14).map(function (o) { return o.name; });
      } else {
        subs = ML.org2 ? (D.subOrgsByParent[ML.org2] || []) : D.subOrgs.slice(0, 14);
        labels = subs.map(function (s) { return s.shortName; });
      }
      const salt = lv.key === 'all' ? 3300 : lv.key === 'l2'
        ? 3400 + drillHash(ML.month)
        : 3500 + drillHash(ML.month + '|' + ML.org2);
      const rnd2 = D.seedRand(salt + i * 17);
      const a = labels.map(function (x, k) { return D.round(2 + rnd2() * 26, 2); });
      const q = labels.map(function () { return D.round(400 + rnd2() * 3000, 0); });
      const p = labels.map(function () { return D.round(300 + rnd2() * 2600, 2); });
      let active = -1;
      if (lv.key === 'all') active = MAT_MONTHS.indexOf(ML.month);
      else if (lv.key === 'l2') active = labels.indexOf(ML.org2);
      else active = labels.indexOf(ML.org3Short);
      D.comboChart(el, {
        categories: labels,
        series: ckLegendOn('lv' + i, [
          { name: '金额', data: a, type: 'bar', color: MAT_SERIES.amount, color2: MAT_SERIES.amount, unit: '亿元' },
          { name: '数量', data: q.map(function (v) { return v / 10; }), type: 'bar', axis: 'right',
            color: MAT_SERIES.qty, color2: MAT_SERIES.qty2, unit: '万吨' },
          { name: '均价', data: p, type: 'line', color: '#D0021B' }
        ])
      }, { height: 240, rotateX: 0, yDigits: 0, yUnit: '亿元', y2Unit: '万吨',
        yTitle: '金额（元）', y2Title: '数量', lineBandTop: 0.58, lineBandBottom: 0.24,
        activeIndex: active >= 0 ? active : null, clickable: true,
        padB: 44, padR: 42 });
      if (!el.__matLinkBound) {
        el.__matLinkBound = true;
        el.addEventListener('click', function (e) {
          const hit = e.target.closest('[data-combo-index]');
          if (!hit) return;
          const idx = +hit.getAttribute('data-combo-index');
          if (!labels[idx]) return;
          if (lv.key === 'all') {
            ML.month = labels[idx]; ML.org2 = ''; ML.org3 = ''; ML.org3Short = '';
            D.render();
          } else if (lv.key === 'l2') {
            ML.org2 = D.orgs.slice(0, 14)[idx] ? D.orgs.slice(0, 14)[idx].name : '';
            ML.org3 = ''; ML.org3Short = '';
            D.render();
          } else {
            const sub = subs && subs[idx];
            if (!sub) return;
            ML.org2 = ML.org2 || sub.parent || '';
            ML.org3 = sub.name; ML.org3Short = sub.shortName;
            D.render();
            openProjectDrill(sub);
          }
        });
      }
    });
  }

})(window.APP);
