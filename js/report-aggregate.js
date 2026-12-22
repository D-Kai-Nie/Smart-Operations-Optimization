/* ============================================================
   F5~F7 数据报表 · 聚合口径纯函数
   自 view-report.js 拆出：加权均值 / 平均 / 资源明细 / 分供商合作 / 资产统计汇总
   ============================================================ */
window.APP = window.APP || {};

(function (D) {
  'use strict';

  function wr(rows, key, wKey) {
    let w = 0, s = 0;
    rows.forEach(function (r) {
      const ww = typeof wKey === 'function' ? wKey(r) : r[wKey];
      if (r[key] == null || !ww) return;
      w += ww; s += r[key] * ww;
    });
    return w ? D.round(s / w, 2) : null;
  }
  function avg(rows, key) {
    const v = rows.filter(function (r) { return r[key] != null; });
    return v.length ? D.round(v.reduce(function (a, r) { return a + r[key]; }, 0) / v.length, 1) : null;
  }

  /* 项目行 → 三级单位行：数量、金额求和；平均履约额按「履约额 ÷ 履约分供商数」重算 */
  const RES_SUM_KEYS = ['onStock', 'quality', 'quit', 'bad', 'newIn', 'active', 'win', 'sign',
    'perfCnt', 'alt', 'perf', 'perfQuality'];
  function aggregateResourceRows(rows) {
    const map = {};
    rows.forEach(function (r) {
      const key = r.org2 + '|' + r.org3;
      const t = map[key] || (map[key] = { org2: r.org2, org3: r.org3 });
      RES_SUM_KEYS.forEach(function (k) { t[k] = (t[k] || 0) + (r[k] || 0); });
    });
    return Object.keys(map).map(function (k) {
      const r = map[k];
      RES_SUM_KEYS.forEach(function (key) { r[key] = D.round(r[key], 1); });
      r.avgPerf = r.perfCnt ? D.round(r.perf / r.perfCnt, 1) : 0;
      return r;
    });
  }

  /* 供应商-项目行 → 分供商 + 三级单位汇总：次数 / 金额求和，履约合作项目数按去重项目数 */
  const COOP_SUM_KEYS = ['bidCount', 'winCount', 'winAmt', 'frameCount', 'execCount',
    'signCount', 'contractAmt', 'perfAmt', 'badCount', 'banCount'];
  function aggregateSupplierRows(rows, supMatSmall) {
    const matList = supMatSmall || [];
    const map = {};
    rows.forEach(function (r) {
      /* 按分供商名称汇总：组织列取该分供商首条合作记录所属单位 */
      const key = r.name;
      const t = map[key] || (map[key] = {
        name: r.name, org2: r.org2, org3: r.org3, code: r.code, cat: r.cat,
        grade: r.grade, __projects: {}, __matSmall: {}
      });
      t.__projects[r.project] = 1;
      (Array.isArray(r.matSmall) ? r.matSmall : [r.matSmall]).forEach(function (x) {
        if (x) t.__matSmall[x] = 1;
      });
      COOP_SUM_KEYS.forEach(function (k) { t[k] = (t[k] || 0) + (r[k] || 0); });
    });
    return Object.keys(map).map(function (k) {
      const r = map[k];
      r.perfProjCount = Object.keys(r.__projects).length;
      r.matSmall = matList.filter(function (x) { return r.__matSmall[x]; });
      delete r.__projects; delete r.__matSmall;
      COOP_SUM_KEYS.forEach(function (key) { r[key] = D.round(r[key], 1); });
      return r;
    });
  }

  /* 资产统计报表：把资产级行按「二级单位 + 三级单位 + 项目」汇总，最小颗粒度 = 项目。
     汇总字段从统计列定义派生，新增统计列时不再需要同步维护第二份 key 清单 */
  function aggregateAssetRows(rows, statCols) {
    const ASSET_SUM_KEYS = (statCols || []).filter(function (c) { return c.num; })
      .map(function (c) { return c.key; });
    const map = {}, order = [];
    rows.forEach(function (r) {
      const key = (r.org2 || '') + '|' + (r.org3 || '') + '|' + (r.project || '');
      let t = map[key];
      if (!t) {
        t = map[key] = { org2: r.org2, org3: r.org3, project: r.project };
        order.push(key);
      }
      ASSET_SUM_KEYS.forEach(function (k) {
        if (typeof r[k] === 'number') t[k] = (t[k] || 0) + r[k];
      });
    });
    return order.map(function (k) {
      const r = map[k];
      ASSET_SUM_KEYS.forEach(function (key) { r[key] = D.round(r[key] || 0, 2); });
      return r;
    });
  }

  D.reportAggregate = {
    wr: wr, avg: avg, aggregateResourceRows: aggregateResourceRows,
    aggregateSupplierRows: aggregateSupplierRows, aggregateAssetRows: aggregateAssetRows
  };
})(window.APP);
