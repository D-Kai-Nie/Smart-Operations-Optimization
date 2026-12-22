/* ============================================================
   F2 局驾驶舱 · 采购金额 / 采购规模核心指标口径
   自 view-cockpit-overview.js 拆出的纯数据计算（无 DOM 依赖，便于 Node/Bun 单测）
   ============================================================ */
window.APP = window.APP || {};

(function (D) {
  'use strict';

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
    { key: 'suppliers', icon: 'supplier', label: D.metricDict.inStockSuppliers.name,
      value: D.fmtInt(D.metricDict.inStockSuppliers.value), unit: D.metricDict.inStockSuppliers.unit,
      last: '55,003 家', jump: 'supplier-board' },
    { key: 'costDown', icon: 'percent', label: '采购成本降低率', value: D.fmtNum(COST_DOWN, 2), unit: '%',
      last: D.fmtNum(D.round(COST_DOWN - 0.60, 2), 2) + '%', yoy: '+0.60%', jump: 'purchase-board' },
    { key: 'save', icon: 'money', label: '采购降本总金额', value: D.fmtNum(SAVE_AMT, 2), unit: '亿元',
      last: D.fmtNum(D.round(SAVE_AMT / 1.092, 2), 2) + ' 亿元', yoy: '+9.20%', jump: 'material-board' },
    { key: 'central', icon: 'central', label: '物资设备集中采购率', value: D.fmtNum(CENTRAL, 2), unit: '%',
      last: D.fmtNum(D.round(CENTRAL - 2.70, 2), 2) + '%', yoy: '+2.70%', jump: 'purchase-board' }
  ];

  D.cockpitMetrics = {
    SETTLE_MIX: SETTLE_MIX, ANNUAL_AMT: ANNUAL_AMT, LAST_ANNUAL_AMT: LAST_ANNUAL_AMT,
    TARGET_AMT: TARGET_AMT, ANNUAL_YOY: ANNUAL_YOY, TARGET_RATE: TARGET_RATE,
    COST_DOWN: COST_DOWN, CENTRAL: CENTRAL, SAVE_AMT: SAVE_AMT,
    THIS_MONTH: THIS_MONTH, LAST_MONTH: LAST_MONTH, LAST_YEAR: LAST_YEAR, BIG_KPI: BIG_KPI
  };
})(window.APP);
