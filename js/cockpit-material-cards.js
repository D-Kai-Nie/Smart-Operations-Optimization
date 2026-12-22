/* ============================================================
   F2 局驾驶舱 · 主材卡片数据 / 图标 / 自定义主材渲染
   自 view-cockpit-overview.js 拆出：MAT_CARDS / MAT_CUSTOM_DATA / 备用大屏主材卡片 / 卡片行与图标
   ============================================================ */
window.APP = window.APP || {};

(function (D) {
  'use strict';
  const esc = D.esc;

  const MAT_CARDS = [
    { name: '钢筋', icon: 0, amt: '172.84', qty: '487.37', qtyUnit: '万吨', price: '3,546.43', priceUnit: '元/吨', pct: 25.22 },
    { name: '混凝土', icon: 1, amt: '105.68', qty: '3,356.38', qtyUnit: '万立方米', price: '314.87', priceUnit: '元/立方米', pct: 15.42 },
    { name: '电力电缆', icon: 3, amt: '24.26', qty: '7,099.41', qtyUnit: '万米', price: '34.17', priceUnit: '元/米', pct: 3.54 }
  ];
  /* 原大屏「主材采购」复用同一组三类主材数量与金额 */
  D.mainMaterialCards = MAT_CARDS;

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
  /* 备用大屏主材采购：一次完整展示一种材料（名称 / 数量 / 金额），
     在原有钢筋、混凝土、电力电缆基础上追加钢结构、水泥，数值复用物资小类口径 */
  D.mainMaterialAltCards = [
    { name: '钢筋', qty: MAT_CUSTOM_DATA['普通钢筋'].qty, qtyUnit: MAT_CUSTOM_DATA['普通钢筋'].qtyUnit, amt: MAT_CUSTOM_DATA['普通钢筋'].amt },
    { name: '混凝土', qty: MAT_CUSTOM_DATA['普通混凝土'].qty, qtyUnit: MAT_CUSTOM_DATA['普通混凝土'].qtyUnit, amt: MAT_CUSTOM_DATA['普通混凝土'].amt },
    { name: '电力电缆', qty: MAT_CUSTOM_DATA['电力电缆'].qty, qtyUnit: MAT_CUSTOM_DATA['电力电缆'].qtyUnit, amt: MAT_CUSTOM_DATA['电力电缆'].amt },
    { name: '钢结构', qty: MAT_CUSTOM_DATA['钢结构制作件'].qty, qtyUnit: MAT_CUSTOM_DATA['钢结构制作件'].qtyUnit, amt: MAT_CUSTOM_DATA['钢结构制作件'].amt },
    { name: '水泥', qty: MAT_CUSTOM_DATA['水泥'].qty, qtyUnit: MAT_CUSTOM_DATA['水泥'].qtyUnit, amt: MAT_CUSTOM_DATA['水泥'].amt }
  ];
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
    const name = (D.cockpitState && D.cockpitState.matCustom) || '水泥';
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

  D.cockpitMaterialCards = {
    MAT_CARDS: MAT_CARDS, MAT_CUSTOM_DATA: MAT_CUSTOM_DATA,
    matCardRows: matCardRows, matCardMarkup: matCardMarkup, matCustomData: matCustomData,
    matCustomCard: matCustomCard, matCustomIcon: matCustomIcon, matIcon: matIcon
  };
})(window.APP);
