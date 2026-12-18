/* ============================================================
   局驾驶舱 / 四个看板共享基础片段
   区块、副标题、指标卡、指标明细表标题、筛选底栏
   ============================================================ */
window.APP = window.APP || {};
(function (D) {
  'use strict';
  const esc = D.esc;
  const CARET = '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 6.5l4 4 4-4"/></svg>';
  const MONTHS = ['2026年01月', '2026年02月', '2026年03月', '2026年04月', '2026年05月',
    '2026年06月', '2026年07月', '2026年08月', '2026年09月'];
  /* 看板共享状态提前到基础片段，board 模块不再依赖 view-cockpit.js 先执行 */
  const CS = {
    view: 'overview',          // overview | metrics
    metric: 'costDown',        // 指标总览当前页签
    settleGrain: '日',         // 结算日期粒度
    inGrain: '日',             // 招标开始日期粒度
    matCustom: '水泥',          // 物资小类分析第 4 张自定义主材
    matGrain: '月',             // 采购物资日期粒度
    orgIn: [],                  // 物资进场数据实施单位（组织树多选，三级单位标签）
    orgBoard: [],               // 采购榜单实施单位（组织树多选，三级单位标签）
    regionIn: [],               // 物资进场数据区域选择（D.render 后保留）
    regionSmall: [],            // 物资小类分析区域选择（D.render 后保留）
    matLink: { month: '', org2: '', org3: '', org3Short: '' }, // 物资小类分析三级联动
    boardTab: 'project',
    boardTops: { project: 10, supplier: 10, material: 10 }, // 三个榜单各自 TOP 条数
    /* 每条筛选条各自的「展开更多条件」状态，key = 筛选条上的 data-ck-scope */
    advScopes: {},
    sortKey: '', sortDir: 'asc'
  };
  D.cockpitState = CS;

  function section(title, body, extra) {
    return '<section class="ck-sec">' +
      '<div class="ck-sec__head"><h2 class="ck-sec__title">' + esc(title) + '</h2>' +
      (extra || '') +
      '<button class="ck-sec__collapse" data-ck-collapse title="收起 / 展开">' + CARET + '</button>' +
      '</div>' +
      '<div class="ck-sec__body">' + body + '</div></section>';
  }
  function subHead(title, extra, unit) {
    return '<div class="ck-subhead"><span class="ck-subhead__title">' + esc(title) + '</span>' +
      (unit ? '<span class="ck-subhead__unit">' + esc(unit) + '</span>' : '') +
      (extra ? '<span class="ck-subhead__extra">' + extra + '</span>' : '') + '</div>';
  }
  /* 标准指标卡：数值 + 单位在上、名称在下；采购 / 物资 / 资产看板共用 */
  function metricCard(o) {
    return '<div class="ck-metriccard' + (o.active ? ' ck-metriccard--active' : '') + '" ' +
      o.attr + '="' + esc(o.key) + '">' +
      '<div class="ck-metriccard__value">' + (o.disp || D.fmtNum(o.value, o.dec)) +
      '<span>' + esc(o.unit) + '</span></div>' +
      '<div class="ck-metriccard__label">' + esc(o.name) + '</div></div>';
  }
  /* 指标卡带：list + 数据属性 + 当前选中 key + 列数修饰类 */
  function metricCards(list, attr, activeKey, cls) {
    return '<div class="ck-metrics' + (cls ? ' ' + cls : '') + '">' +
      list.map(function (x) {
        return metricCard({
          attr: attr, key: x.key, active: activeKey === x.key,
          disp: x.disp, value: x.value, dec: x.dec, unit: x.unit, name: x.name
        });
      }).join('') + '</div>';
  }
  /* 前三名奖牌：局驾驶舱采购榜单与项目资源排名共用，HTML 保持完全一致 */
  function medal(i) {
    if (i > 2) return '<span class="ck-medal__no">' + (i + 1) + '</span>';
    const c = ['#F5C518', '#B9C2CC', '#D08B4F'][i];
    return '<span class="ck-medal" style="color:' + c + '"><svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">' +
      '<path d="M5 1.5h6v3.2a3 3 0 0 1-6 0z"/><path d="M5 2.2H3.2v1.4a2 2 0 0 0 1.6 1.9M11 2.2h1.8v1.4a2 2 0 0 1-1.6 1.9"/>' +
      '<path d="M7.2 7.4h1.6v2H7.2z"/><path d="M5 14.5h6v-1.6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2z"/></svg></span>';
  }
  /* 饼图图例：默认输出经营类型的「名称 + 家数（占比）」；
     values:false 时只输出色块与名称，供项目资产来源 / 周转流向复用。 */
  function pieLegend(rows, opt) {
    opt = opt || {};
    const showValues = opt.values !== false;
    const total = opt.total || rows.reduce(function (a, r) { return a + (r.value || 0); }, 0) || 1;
    return '<div class="ck-pielegend' + (opt.cls ? ' ' + opt.cls : ' ck-pielegend--grid') + '">' +
      rows.map(function (r) {
        const name = opt.nameOf ? opt.nameOf(r.name, r) : r.name;
        const title = opt.title ? ' title="' + esc(r.name) + '"' : '';
        const share = r.share == null ? D.round((r.value || 0) / total * 100, 2) : r.share;
        return '<span class="ck-pielegend__item"><i style="background:' + r.color + '"></i>' +
          '<span class="ck-pielegend__name"' + title + '>' + esc(name) + '</span>' +
          (showValues ? '<b>' + D.fmtInt(r.value) + '（' + share.toFixed(2) + '%）</b>' : '') + '</span>';
      }).join('') + '</div>';
  }
  /* 组织下钻路径：只统一 HTML，层级与返回行为仍由调用方维护 */
  function drillPath(parts, opt) {
    opt = opt || {};
    return '<div class="drill-path report-page__drill-path">' +
      '<span>组织下钻：</span>' + parts.map(function (p, i) {
        const last = i === parts.length - 1;
        const cls = 'drill-path__crumb' +
          (last ? (opt.currentClass ? ' ' + opt.currentClass : '')
            : (opt.linkClass ? ' ' + opt.linkClass : ''));
        return (i ? '<span class="drill-path__sep">&gt;</span>' : '') +
          '<span class="' + cls + '"' + (last ? '' : ' ' + p.attr) + '>' + esc(p.text) + '</span>';
      }).join('') + (opt.back || '') + '</div>';
  }
  /* 指标明细表标题 + 单位数 + 设置列齿轮（三看板共用） */
  function detailListHead(o) {
    o = o || {};
    const count = o.count == null ? '' : '共 ' + o.count + ' 个二级单位' + (o.gap ? '　' : '');
    return subHead('指标明细表', count + D.colGear(o.gear,
      o.tip || '设置列：本指标的明细列表字段（基本信息 + 指标信息）'));
  }
  /* 筛选条底栏：展开（左）+ 条件反馈 + 查询/清空/重置（右下角）。
     默认属性为 data-ck-*；资产看板等使用 data-ab-* 时传入自定义属性名即可复用同一套样式。 */
  function filterFoot(o) {
    o = o || {};
    const adv = o.advAttr
      ? '<span class="ck-link ck-link--adv' + (o.advOn ? ' ck-link--on' : '') + '" ' + o.advAttr + '>' +
        (o.advLabel || '展开') + CARET + '</span>'
      : '';
    return '<div class="ck-filter__foot">' + adv +
      '<span class="ck-filter__chips" data-ck-chips hidden></span>' +
      '<span class="ck-filter__hint"' + (o.hint ? '' : ' hidden') + '>' + esc(o.hint || '') + '</span>' +
      '<span class="ck-filter__foot-right">' + (o.extra || '') +
      '<button class="ck-btn ck-btn--primary" ' + (o.queryAttr || 'data-ck-query') + '>查询</button>' +
      '<button class="ck-link" ' + (o.clearAttr || 'data-ck-clear') + '>清空</button>' +
      '<button class="ck-link" ' + (o.resetAttr || 'data-ck-reset') + '>重置</button>' +
      '</span></div>';
  }
  /* 展开 / 收起按钮：DOM 显隐、状态类与文案一起切换，避免各页面各写一套 */
  function setFilterMore(el, open) {
    const more = el.closest('.ck-filter').querySelector('.ck-filter__more');
    if (more) more.hidden = !open;
    el.classList.toggle('ck-link--on', open);
    if (el.firstChild && el.firstChild.nodeType === 3) {
      el.firstChild.nodeValue = open ? '收起' : '展开';
    }
  }

  D.ckUI = {
    CARET: CARET,
    MONTHS: MONTHS,
    late: function (name) {
      return function () { return D.ckUI[name].apply(D.ckUI, arguments); };
    },
    section: section,
    subHead: subHead,
    metricCard: metricCard,
    metricCards: metricCards,
    medal: medal,
    pieLegend: pieLegend,
    drillPath: drillPath,
    detailListHead: detailListHead,
    filterFoot: filterFoot,
    setFilterMore: setFilterMore
  };
})(window.APP);
