/* ============================================================
   F5~F7 数据报表 · 查询条件过滤（纯函数）
   自 view-report.js 拆出：字段别名 / 数值区间 / 值域兼容匹配
   ============================================================ */
window.APP = window.APP || {};

(function (D) {
  'use strict';

  /* 筛选名与行字段的显式映射：配置使用业务名，不要求行对象字段同名 */
  const COND_ALIAS = {
    contract: { contract: 'name', contractType: 'type', contractStatus: 'status' }
  };
  /* 金额区间条件按数值比较；此前文本包含匹配无法表达 >= / <= */
  const NUMERIC_FILTERS = { amtMin: ['amtTax', 'gte'], amtMax: ['amtTax', 'lte'] };
  /* 筛选项值与行值域的口径兼容：报表把租赁合同归为「租赁类合同」，
     行上的类型仍是物资租赁 / 机械设备租赁两种，不能只靠字符串包含 */
  const VALUE_ALIAS = {
    contractType: { '租赁类合同': /租赁合同$/ }
  };

  function applyConds(rows, conds, alias) {
    const pairs = Object.keys(conds || {}).filter(function (k) {
      const v = conds[k];
      if (v == null || v === '') return false;
      return !(Array.isArray(v) && !v.filter(Boolean).length);
    });
    if (!pairs.length) return rows;
    return rows.filter(function (r) {
      return pairs.every(function (k) {
        const num = NUMERIC_FILTERS[k];
        if (num) {
          const n = parseFloat(r[num[0]]);
          const v = parseFloat(conds[k]);
          if (isNaN(n) || isNaN(v)) return true;
          return num[1] === 'gte' ? n >= v : n <= v;
        }
        const key = (alias && alias[k]) || k;
        const rv = r[key];
        if (rv === undefined) return true;
        const v = conds[k];
        if (Array.isArray(v) && v.length === 2 && v[0] && v[1]) {
          const s0 = String(rv);
          return s0 >= String(v[0]).slice(0, 10) && s0 <= String(v[1]).slice(0, 10) + '~';
        }
        if (Array.isArray(v)) {
          const list = v.filter(Boolean);
          return list.some(function (x) {
            const va = VALUE_ALIAS[k] && VALUE_ALIAS[k][x];
            return va ? va.test(String(rv)) : String(rv).indexOf(String(x)) >= 0;
          });
        }
        const scalarAlias = VALUE_ALIAS[k] && VALUE_ALIAS[k][v];
        if (scalarAlias) return scalarAlias.test(String(rv));
        return rv != null && String(rv).indexOf(String(v)) >= 0;
      });
    });
  }

  D.reportFilter = { COND_ALIAS: COND_ALIAS, NUMERIC_FILTERS: NUMERIC_FILTERS, VALUE_ALIAS: VALUE_ALIAS, applyConds: applyConds };
})(window.APP);
