/* material-board（由 view-cockpit.js 的共享 helper 拆分） */
(function (D) {
  'use strict';
  const esc = D.esc;
  const CS = D.cockpitState;
  const UI = D.ckUI;
  const late = UI.late;
  const CARET = UI.CARET;
  const section = UI.section, subHead = UI.subHead;
  const metricCards = UI.metricCards, detailListHead = UI.detailListHead;
  const field = late('field'), advActions = late('advActions'), advOpen = late('advOpen');
  const pageHead = late('pageHead'), scopePartialNote = late('scopePartialNote');
  const metricListTable = late('metricListTable'), metricColPicker = late('metricColPicker');
  const scopeTotalName = late('scopeTotalName');
  const bindMetricTips = late('bindMetricTips'), commonAfter = late('commonAfter');
  /* ============================================================
     物资管理 › 物资管理看板
     内容基准：`物资管理看板.png`（页面标题「核心数据 · 物资」）
     版式：沿用「采购管理看板」的 ck-* 语言（指标卡带 → 筛选 → 红色趋势 → 明细 → 区块）
     ============================================================ */
  const MS = D.materialBoardState;

  const MB_METRICS = [
    { key: 'bargain', name: '二次议价采购成本降低率', value: 5.85, unit: '%', dec: 2,
      desc: '二次议价成本降低额 ÷ 不含税采购金额 × 100%', src: '物资系统' },
    { key: 'orderRatio', name: '合同下单比例', value: 73.53, unit: '%', dec: 2,
      desc: '已下单合同金额 ÷ 合同总额 × 100%', src: '物资系统' },
    { key: 'payRatio', name: '按合同履约支付率', value: 45.57, unit: '%', dec: 2,
      desc: '按合同实际支付金额 ÷ 按合同应支付金额 × 100%', src: '物资系统 + 财务' },
    { key: 'monthSettle', name: '月度结算完成率', value: 45.57, unit: '%', dec: 2,
      desc: '本月已完成结算金额 ÷ 本月应结算金额 × 100%', src: '物资系统' },
    { key: 'orderPlan', name: '订单计划使用率', value: 45.57, unit: '%', dec: 2,
      desc: '订单引用计划的金额 ÷ 订单总金额 × 100%', src: '物资系统' },
    { key: 'totalSettle', name: '总结算完成率', value: 45.57, unit: '%', dec: 2,
      desc: '已完成结算金额 ÷ 应结算总额 × 100%', src: '物资系统' }
  ];
  const MB_MONTHS = D.materialBoardMonths;
  /* 截图实测：二次议价采购成本降低率 2025.04—2026.03 月度序列 */
  const MB_TREND_BARGAIN = [3.51, 2.83, 6.35, 4.58, 4.37, 3.86, 3.05, 2.01, 1.98, 1.97, 2.03, 3.24];
  function mbMetricTrend(m) {
    if (m.key === 'bargain') return MB_TREND_BARGAIN.slice();
    /* 截图只给出议价一条曲线，其余 5 项按同一口径生成模拟序列，末点收敛到卡片值 */
    const n = MB_MONTHS.length;
    const out = MB_MONTHS.map(function (_, i) {
      const k = i / (n - 1);
      const wob = (((i * 5 + m.key.length * 3) % 9) - 4) / 55;
      return D.round(m.value * (0.86 + 0.14 * k) * (1 + wob), 2);
    });
    out[n - 1] = m.value;
    return out;
  }
  function mbMetric(key) {
    return MB_METRICS.filter(function (m) { return m.key === key; })[0] || MB_METRICS[0];
  }

  /* 二级单位排行（截图实测 10 行 + 合计）
     第 2/3 列为截图里的二次议价金额（保留作核对基准；明细金额仍由 metric-cols 的计算口径生成），
     第 4 列为二次议价率。
     源图只给出二次议价一张行级表；其余 5 个指标没有行级样例，按卡片值派生（见 mbUnitRate），
     避免切卡后明细仍显示二次议价率。 */
  const MB_RANK = [
    ['一公司', 4780.85, 5789.85, 0.35],
    ['二公司', 4230.85, 4230.85, 0.90],
    ['三公司', 3980.43, 3980.43, 1.90],
    ['四公司', 3889.57, 3889.57, 2.40],
    ['东北公司', 3878.57, 3878.57, 2.60],
    ['总承包公司', 2930.90, 2930.90, 3.10],
    ['南方公司', 2789.79, 2920.45, 3.25],
    ['西南公司', 1685.40, 2874.19, 4.50],
    ['华南公司', 1685.15, 1036.15, 9.80],
    ['华北公司', 1604.32, 2817.54, 10.10],
    ['土木公司', 1498.72, 2023.27, 10.80],
    ['安装公司', 1356.34, 1831.06, 11.85],
    ['华东公司', 1227.49, 1657.11, 12.90],
    ['西北公司', 1110.88, 1499.68, 13.95],
    ['西南建设', 1005.34, 1357.21, 15.00],
    ['八局建投', 909.84, 1228.28, 16.05],
    ['发展建设分公司', 823.40, 1111.59, 17.10],
    ['装饰公司', 745.18, 1005.99, 18.15],
    ['轨道公司', 674.39, 910.42, 19.20],
    ['北京公司', 610.32, 823.93, 20.25],
    ['文旅博览公司', 552.34, 745.66, 21.30]
  ];
  /* 二次议价之外的行级样例：以卡片值为中心，按单位顺序做确定性展布（大单位略低、小单位略高）。
     幅度按指标区分，既不复用二次议价率，也不引入随机数；合计率值仍取卡片（局口径）。 */
  const MB_RATE_SPREAD = {
    orderRatio: [-0.10, 0.10],
    payRatio: [-0.12, 0.12],
    monthSettle: [-0.14, 0.14],
    orderPlan: [-0.16, 0.16],
    totalSettle: [-0.13, 0.13]
  };
  const MB_RANK_INDEX = {};
  MB_RANK.forEach(function (r, i) { MB_RANK_INDEX[r[0]] = { i: i, rate: r[3] }; });
  function mbUnitRate(short, metric) {
    const hit = MB_RANK_INDEX[short];
    if (!hit) return null;
    if (metric === 'bargain') return hit.rate;
    const spread = MB_RATE_SPREAD[metric] || [-0.1, 0.1];
    const t = hit.i / Math.max(1, MB_RANK.length - 1);
    /* ±2% 的确定性微扰，避免 21 个单位呈现完美等差 */
    const wobble = (((hit.i * 7 + metric.length * 3) % 9) - 4) / 200;
    const v = mbMetric(metric).value *
      (1 + spread[0] + (spread[1] - spread[0]) * t + wobble);
    return D.round(Math.max(0, Math.min(100, v)), 2);
  }
  /* 二级单位排行 = 当前指标的明细列表（字段随指标切换，齿轮走 metricColPicker 的同一套 store）
     与采购/资产看板同构：D.metricRows 生成「基本信息 + 指标信息」，metricListTable 渲染 合计 + 分页行 */
  function mbVisibleRank() {
    const org2 = D.scope.secondLevel();
    return MB_RANK.filter(function (r) {
      return D.scope.level === 1 || (!!org2 && r[0] === org2);
    });
  }
  function mbRankTable() {
    const visible = mbVisibleRank();
    const pages = Math.max(1, Math.ceil(visible.length / MS.size));
    if (MS.rankPage > pages) MS.rankPage = pages;
    const metric = MS.metric;
    /* 全量行先算出来：合计必须覆盖全部可见单位，不能只算当前页；
       显示时再按页切片，分页行为不变 */
    const allRows = D.metricRows(visible.map(function (r) { return r[0]; }), metric, function (short) {
      return mbUnitRate(short, metric);   // 当前指标的率值，不是固定的二次议价率
    });
    const from = (MS.rankPage - 1) * MS.size;
    const rows = allRows.slice(from, from + MS.size);
    return metricListTable({ metric: metric, rows: rows, totalRows: allRows,
      /* 局级视角：合计主率值取卡片（局口径）；受限视角下合计只汇总本单位，不覆盖 */
      totalOverride: D.scope.level === 1 ? { rate: mbMetric(metric).value } : null,
      ds: 'material', page: MS.rankPage, size: MS.size,
      totalName: scopeTotalName(visible.length) });
  }

  /* 物资管理看板主体：指标卡带 → 主筛选 → 红色趋势 → 指标明细表 → 六项降本 → 废旧物资处理 */

  function materialBoardView() {
    const m = mbMetric(MS.metric);
    const rankN = mbVisibleRank().length;
    return '<div class="ck-view ck-view--metrics">' +
      /* 核心指标：指标卡 / 趋势 / 指标明细表统一放在一个区块内 */
      section('核心指标',
      /* 6 指标卡（点击切换当前指标） */
      metricCards(MB_METRICS, 'data-mb-metric', MS.metric, 'ck-metrics--6') +

      /* 主筛选条 */
      '<div class="ck-filter ck-filter--panel" data-ck-scope="material-main">' +
      '<div class="ck-filter__row">' +
      field('项目类型', '') + field('项目状态', '') + field('承包模式', '') +
      '</div><div class="ck-filter__row">' +
      '<div class="ck-filter__item"><span class="ck-filter__label">日期选择</span>' +
      '<span class="ck-grain" data-ck-grain="日期选择">' + esc(CS.settleGrain) + CARET + '</span>' +
      '<span class="ck-field ck-field--date">2025-06-01 ~ 2026-05-31</span></div>' +
      field('二级单位', '') + field('三级单位', '') +
      '</div>' +
      '<div class="ck-filter__more" ' + (advOpen('material-main') ? '' : 'hidden') + '>' +
      field('项目业态', '') + field('地区', '') + field('组织', '') +
      field('物料分类', '') + field('项目名称', '') +
      '</div>' +
      advActions('material-main') + '</div>' +

      /* 指标趋势 */
      subHead(m.name + '随时间变化的趋势') +
      '<div class="dsc-chart" id="mbTrend" style="height:280px"></div>' +

      /* 指标明细表：同一「核心指标」区块内的明细列表 */
      detailListHead({ count: rankN, gear: 'data-mb-rank-cols' }) +
      mbRankTable() +
      '<div data-mb-pager="rankPage">' + D.pager({ page: MS.rankPage, size: MS.size, total: rankN }) + '</div>') +

      /* 六项降本（含降本明细清单：卡片 → 统一查询 → 趋势 → 清单） */
      D.materialSaveUI.section() +

      D.materialIdleUI.section() +
      '</div>';
  }


  D.pages['material-board'] = function () {
    return '<div class="dsc-page cockpit-page">' +
      pageHead('物资管理看板', '核心数据 · 物资：降本与结算指标，含六项降本、降本明细与闲废物资') +
      scopePartialNote('二级单位排行已按组织权限过滤；顶部指标卡、六项降本与闲废物资为全局口径。') +
      materialBoardView() + '</div>';
  }

  function materialBoardAfter(root) {
    bindMetricTips(root, MB_METRICS, 'data-mb-metric');
    const m = mbMetric(MS.metric);
    const trend = root.querySelector('#mbTrend');
    if (trend) {
      D.lineChart(trend, {
        categories: MB_MONTHS,
        series: [{ name: m.name, data: mbMetricTrend(m), color: '#D0021B' }]
      }, { height: 280, area: false, lineWidth: 1.8, dotR: 3.5, unit: m.unit, tipDigits: 2,
        dataLabels: true, labelDigits: 2, padL: 56 });
    }

    D.delegate(root, [
      /* 指标卡点击 → 当前指标 / 趋势 / 明细联动 */
      { sel: '[data-mb-metric]', fn: function (el) { MS.metric = el.getAttribute('data-mb-metric'); D.render(); } },
      { sel: '[data-mb-rank-cols]', fn: function () {
        metricColPicker(MS.metric, mbMetric(MS.metric).name + ' · 指标明细列表');
      } }
    ]);

    /* 排行表分页：只绑自己的 rankPage；降本清单的 detailPage 由 save 模块自己绑，
       这样 save 模块被单独复用时不会因看板没绑而失去分页 */
    const rankPager = root.querySelector('[data-mb-pager="rankPage"]');
    if (rankPager) {
      D.bindPager(rankPager, function (o) {
        if (o.size) { MS.size = o.size; MS.rankPage = 1; MS.detailPage = 1; }
        else { MS.rankPage = o.page || 1; }
        D.toast('已切换到第 ' + MS.rankPage + ' 页');
        D.render();
      }, { stop: true });
    }

  }
  D.pages['material-board'].after = function (root) {
    materialBoardAfter(root);
    D.materialSaveUI.after(root);
    D.materialIdleUI.after(root);
    commonAfter(root);
  };
})(window.APP);
