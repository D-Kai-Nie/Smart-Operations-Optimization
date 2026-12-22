/* ============================================================
   F3 项目驾驶舱 · 项目金额构成 / 核心指标 / 物料小类聚合（纯计算）
   自 view-project.js 拆出，保留原确定性生成规则
   ============================================================ */
window.APP = window.APP || {};

(function (D) {
  'use strict';

  /* ---------- 项目信息：采购金额构成 + 信息栅格 ----------
     原定位地图占位改为「总采购金额 + 五类构成 + 占比」，五类口径与配色沿用局驾驶舱的采购金额构成；
     金额按项目总采购额派生，五类之和严格等于总额 */
  const PJ_BUY_MIX = [
    { name: '专业分包结算', share: 43.02, color: '#4285F4' },
    { name: '物资结算', share: 27.37, color: '#1F4E79' },
    { name: '劳务分包结算', share: 25.17, color: '#34A853' },
    { name: '设备结算', share: 3.12, color: '#FB923C' },
    { name: '专业服务结算', share: 1.32, color: '#EA4335' }
  ];
  /* 项目对象在 data.js 初始化后保持不变；视图只读这些确定性结果，可按项目缓存 */
  const PJ_VIEW_CACHE = new WeakMap();
  function pjViewMemo(p, key, build) {
    let cache = PJ_VIEW_CACHE.get(p);
    if (!cache) { cache = {}; PJ_VIEW_CACHE.set(p, cache); }
    if (!Object.prototype.hasOwnProperty.call(cache, key)) cache[key] = build();
    return cache[key];
  }
  function pjBuyMix(p) {
    return pjViewMemo(p, 'buyMix', function () {
      const total = D.round(p.purchase, 2);
      let used = 0;
      return PJ_BUY_MIX.map(function (m, i) {
        const v = i === PJ_BUY_MIX.length - 1
          ? D.round(total - used, 2)
          : D.round(total * m.share / 100, 2);
        used = D.round(used + v, 2);
        return { name: m.name, value: v, pct: m.share, color: m.color };
      });
    });
  }

  function projMetrics(p) {
    return pjViewMemo(p, 'metrics', function () {
      const i = Math.max(0, D.projects.indexOf(p));
      const rnd = D.seedRand(4200 + i * 17);
      const r = function (a, b) { return D.round(a + rnd() * (b - a), 2); };
      /* desc/src 供口径气泡使用（AC9）；未明确的口径标注"待确认"，不臆造。
         总采购金额已上移到页头「采购金额构成」面板，指标带剩 6 项 */
      return [
        { name: '集中采购率', value: r(0, 12), unit: '%', company: r(60, 88), global: r(55, 80),
          desc: '项目集中采购金额 ÷ 项目采购总金额 × 100%', src: '物资系统' },
        { name: '履约支付率', value: r(0, 4), unit: '%', company: r(58, 80), global: r(50, 70),
          desc: '按合同实际支付金额 ÷ 按合同应支付金额 × 100%', src: '物资系统 + 财务' },
        { name: '厂家直采率', value: r(55, 92), unit: '%', company: r(62, 86), global: r(48, 68),
          desc: '厂家直采金额 ÷ 采购总金额 × 100%', src: '物资系统' },
        { name: '资产周转率', value: r(0, 6), unit: '%', company: r(48, 68), global: r(44, 62),
          desc: '项目周转材料周转次数折算，口径待确认（Q-08）', src: '物管系统资产模块' },
        { name: '物资设备采购效益率', value: D.round(-520 + rnd() * 80, 2), unit: '%', company: r(9, 16), global: r(11, 19),
          desc: '物资设备采购效益额 ÷ 物资设备采购金额 × 100%（效益额口径待确认 Q-07）', src: '物资系统' },
        { name: '采购成本降低率', value: r(0, 5), unit: '%', company: r(5, 11), global: r(14, 24),
          desc: '采购成本降低额 ÷ 不含税标准成本金额 × 100%', src: '招采系统 + 物资系统' }
      ];
    });
  }

  /* 物料小类计划口径（Axure 示例）：供采购页签「物料小类采购详情」合并金额使用 */
  const PJ_PLAN_MIX = [
    ['普通钢筋', 211.97, 78.5], ['普通混凝土', 285.00, 65.2], ['角钢', 68.74, 72.4],
    ['圆钢', 62.25, 69.8], ['三角钢', 151.97, 58.6], ['铝板材', 18.76, 81.2], ['铜线材', 78.32, 76.9]
  ];
  function pjAggTop(rows, valKey, n, nameKey) {
    const m = {};
    const nk = nameKey || 'name';
    rows.forEach(function (r) {
      const name = r[nk];
      if (!name) return;
      if (!m[name]) m[name] = { name: name, value: 0 };
      m[name].value += (r[valKey] || 0);
    });
    return Object.keys(m).map(function (k) { return m[k]; })
      .sort(function (a, b) { return b.value - a.value; }).slice(0, n || 10);
  }

  D.projectMetrics = {
    PJ_BUY_MIX: PJ_BUY_MIX, pjBuyMix: pjBuyMix, projMetrics: projMetrics,
    PJ_PLAN_MIX: PJ_PLAN_MIX, pjAggTop: pjAggTop
  };
})(window.APP);
