/* ============================================================
   F5~F7 数据报表 · 总览指标口径与纯计算
   自 view-report.js 拆出：金额格式化 / 指标拆分合并 / 加权平均 / 比率拆分
   ============================================================ */
window.APP = window.APP || {};

(function (D) {
  'use strict';

  /* ---------- F5 总览：采购指标口径 ---------- */
  /* 序：[法定全称, 物资(亿), 劳务分包(亿), 专业分包(亿), 成本降低率-物资%, 成本降低率-分包%,
          物资设备采购效益率%, 物资设备集中采购率%, 分包集中采购率%, 厂家直采总占比%,
          采购计划执行率%, 采购时效(天), 降本金额占比%]（数值对齐《采购报表总览》样例） */
  const YI = 1e8;
  /* 金额展示：按亿 / 万自适应（对齐样例「456.61亿 / 7,922.29万」） */
  function fmtAmt(v) {
    if (v == null || v === '' || isNaN(v)) return '—';
    const a = Math.abs(v);
    if (a >= YI) return D.fmtNum(v / YI, 2) + '亿';
    if (a >= 1e4) return D.fmtNum(v / 1e4, 2) + '万';
    return D.fmtNum(v, 2);
  }
  function fmtPct(v) { return v == null || v === '' ? '—' : D.fmtNum(v, 2) + '%'; }
  /* 下级汇总：按权重拆分上级金额，保证「下级合计 = 上级」 */
  function splitMetrics(base, weights, names) {
    const tot = weights.reduce(function (a, b) { return a + b; }, 0) || 1;
    let acc = { mat: 0, lab: 0, spec: 0, sum: 0 };
    const rows = names.map(function (n, i) {
      const k = weights[i] / tot;
      const m = {
        name: n, mat: base.mat * k, lab: base.lab * k, spec: base.spec * k, sum: base.sum * k,
        cdMat: D.round(base.cdMat + ((i * 17 % 9) - 4) * 0.11, 2),
        cdSpec: D.round(base.cdSpec + ((i * 13 % 7) - 3) * 0.14, 2),
        benefit: D.round(base.benefit + ((i * 11 % 9) - 4) * 0.26, 2),
        central: D.round(base.central + ((i * 7 % 11) - 5) * 0.42, 2),
        subCentral: D.round(base.subCentral + ((i * 5 % 13) - 6) * 0.55, 2),
        direct: D.round(base.direct + ((i * 3 % 15) - 7) * 0.48, 2),
        plan: D.round(base.plan + ((i * 19 % 9) - 4) * 0.31, 2),
        lead: D.round(base.lead + ((i * 23 % 7) - 3) * 0.3, 1),
        downPct: D.round(base.downPct + ((i * 29 % 7) - 3) * 0.19, 2)
      };
      m.cdSum = D.round((m.mat * m.cdMat + (m.lab + m.spec) * m.cdSpec) / (m.sum || 1), 2);
      acc.mat += m.mat; acc.lab += m.lab; acc.spec += m.spec; acc.sum += m.sum;
      return m;
    });
    return { rows: rows, acc: acc };
  }

  /* ---------- 总览（二级 → 三级 → 项目）：采购 / 物资共用 ---------- */
  /* 物资总览指标（列序对齐 Axure《物资数据报表 › 局级总览》） */
  const MAT_KEYS = [
    ['bargain', '二次议价采购成本降低率', 200],
    ['orderRatio', '合同下单比例', 160],
    ['payRatio', '按合同履约支付率', 160],
    ['orderPlan', '订单计划使用率', 160],
    ['monthSettle', '月度结算完成率', 160],
    ['totalSettle', '总结算完成率', 160]
  ];
  const MAT_BASE = { bargain: 5.85, orderRatio: 73.5, payRatio: 68.2, orderPlan: 82.4, monthSettle: 78.6, totalSettle: 74.1 };
  function matMetrics(name) {
    const o = D.orgMap[name];
    if (!o || !o.kpiMat) return null;
    const k = o.kpiMat;
    return { full: (D.REPORT_UNITS[name] || [])[0] || '', bargain: k.secondBargain, orderRatio: k.orderRatio,
      payRatio: k.payRatio, orderPlan: k.orderPlan, monthSettle: k.monthSettle, totalSettle: k.totalSettle };
  }
  /* 物资总览 2025 样例：率值小幅回退，供 2025 / 跨年总览使用 */
  function matMetrics2025(name) {
    const b = matMetrics(name);
    if (!b) return null;
    return Object.assign({}, b, {
      bargain: D.round(b.bargain - 0.30, 2),
      orderRatio: D.round(b.orderRatio - 0.50, 2),
      payRatio: D.round(b.payRatio - 0.40, 2),
      orderPlan: D.round(b.orderPlan - 0.30, 2),
      monthSettle: D.round(b.monthSettle - 0.60, 2),
      totalSettle: D.round(b.totalSettle - 0.50, 2)
    });
  }
  /* 跨年总览：物资率值等权平均；采购金额相加、率值按对应金额加权 */
  function mergeMatMetrics(a, b) {
    if (!a) return b;
    if (!b) return a;
    const out = { full: a.full || b.full };
    MAT_KEYS.forEach(function (k) {
      out[k[0]] = D.round(((a[k[0]] || 0) + (b[k[0]] || 0)) / 2, 2);
    });
    return out;
  }
  function wrPair(v1, w1, v2, w2) {
    const w = (w1 || 0) + (w2 || 0);
    if (!w) return null;
    return D.round(((v1 || 0) * (w1 || 0) + (v2 || 0) * (w2 || 0)) / w, 2);
  }
  function mergePurMetrics(a, b) {
    if (!a) return b;
    if (!b) return a;
    const mat = (a.mat || 0) + (b.mat || 0);
    const lab = (a.lab || 0) + (b.lab || 0);
    const spec = (a.spec || 0) + (b.spec || 0);
    const sum = mat + lab + spec;
    return {
      full: a.full || b.full, mat: mat, lab: lab, spec: spec, sum: sum,
      cdMat: wrPair(a.cdMat, a.mat, b.cdMat, b.mat),
      cdSpec: wrPair(a.cdSpec, (a.lab || 0) + (a.spec || 0), b.cdSpec, (b.lab || 0) + (b.spec || 0)),
      cdSum: wrPair(a.cdSum, a.sum, b.cdSum, b.sum),
      benefit: wrPair(a.benefit, a.sum, b.benefit, b.sum),
      central: wrPair(a.central, a.mat, b.central, b.mat),
      subCentral: wrPair(a.subCentral, (a.lab || 0) + (a.spec || 0), b.subCentral, (b.lab || 0) + (b.spec || 0)),
      direct: wrPair(a.direct, a.sum, b.direct, b.sum),
      plan: wrPair(a.plan, a.sum, b.plan, b.sum),
      lead: D.round(((a.lead || 0) + (b.lead || 0)) / 2, 1),
      downPct: wrPair(a.downPct, a.sum, b.downPct, b.sum)
    };
  }
  function meanMetrics(rows, keys) {
    const acc = {};
    keys.forEach(function (k) {
      const v = rows.map(function (r) { return r[k[0]]; }).filter(function (x) { return x != null; });
      acc[k[0]] = v.length ? D.round(v.reduce(function (a, b) { return a + b; }, 0) / v.length, 2) : null;
    });
    return acc;
  }
  /* 比率类指标的逐级拆分：无金额可拆，按上级口径做确定性扰动（下级均值 ≈ 上级） */
  function splitRatios(base, weights, names, keys) {
    const tot = weights.reduce(function (a, b) { return a + b; }, 0) || 1;
    const rows = names.map(function (n, i) {
      const r = { name: n, full: (D.REPORT_UNITS[n] || [])[0] || '' };
      keys.forEach(function (k) {
        const w = weights[i] / tot;
        const bias = ((i * 17 + k[0].length * 5) % 11 - 5) / 8;
        r[k[0]] = Math.max(0, D.round(base[k[0]] * (0.72 + 0.52 * w + bias * 0.06), 2));
      });
      return r;
    });
    /* 整体平移使下级均值 = 上级（比率类只要求均值闭合） */
    keys.forEach(function (k) {
      const cur = meanMetrics(rows, keys)[k[0]];
      if (cur == null || !rows.length) return;
      const d = base[k[0]] - cur;
      rows.forEach(function (r) { r[k[0]] = Math.max(0, D.round(r[k[0]] + d, 2)); });
    });
    const acc = meanMetrics(rows, keys);
    acc.mat = acc.lab = acc.spec = acc.sum = null;
    return { rows: rows, acc: acc };
  }

  D.reportMetrics = {
    YI: YI, fmtAmt: fmtAmt, fmtPct: fmtPct, splitMetrics: splitMetrics,
    MAT_KEYS: MAT_KEYS, MAT_BASE: MAT_BASE, matMetrics: matMetrics, matMetrics2025: matMetrics2025,
    mergeMatMetrics: mergeMatMetrics, wrPair: wrPair, mergePurMetrics: mergePurMetrics,
    meanMetrics: meanMetrics, splitRatios: splitRatios
  };
})(window.APP);
