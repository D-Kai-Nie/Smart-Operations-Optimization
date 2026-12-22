/* ============================================================
   F5~F7 数据报表 · 表格片段 / 排序分页纯函数
   自 view-report.js 拆出：筛选回填 / 资产详情 / 可排序列 / 行排序 / 行号 / 表卡外壳
   ============================================================ */
window.APP = window.APP || {};

(function (D) {
  'use strict';
  const esc = D.esc;

  function withConds(fields, conds) {
    return fields.map(function (f) {
      const v = (conds || {})[f.name];
      if (v === undefined || v === '') return f;
      if (f.type === 'daterange' && !(Array.isArray(v) && v.length === 2)) return f;
      if ((f.type === 'multi' || f.type === 'tree') && !Array.isArray(v)) return f;
      return Object.assign({}, f, { value: v });
    });
  }
  /* 资产编码链接的详情：直接用当前行数据，不再套用通用「单据详情」模板 */
  function assetDetailHTML(r) {
    const kv = [
      ['资产编码', r.assetCode], ['资产名称', r.desc],
      ['数量', r.qty == null ? '—' : D.fmtInt(r.qty) + (r.unit || '')],
      ['项目', r.project], ['二级单位', r.org2], ['三级单位', r.org3 || '—'],
      ['资产类别', r.assetCat || r.category], ['资产属性', r.attr],
      ['资产品牌', r.brand],
      ['资产总额', D.fmtNum(r.assetAmt, 2) + ' 万元'], ['资产总数', D.fmtInt(r.assetCount)],
      ['在用 / 闲置', D.fmtInt(r.usingCount) + ' / ' + D.fmtInt(r.idleCount)],
      ['维保 / 报废', D.fmtInt(r.repairCount) + ' / ' + D.fmtInt(r.scrapCount)],
      ['资产购置金额', D.fmtNum(r.buyAmt, 2) + ' 万元'], ['处置金额', D.fmtNum(r.disposeAmt, 2) + ' 万元'],
      ['调拨摊销折旧', D.fmtNum(r.depAmt, 2) + ' 万元'],
      ['存放地点', r.location],
      ['保管单位', r.keeper],
      ['保管人', r.keeperUser || '—'],
      ['使用人', r.user],
      ['验收单', r.acceptCode],
      ['资产盘点', Array.isArray(r.invPlanCode) ? r.invPlanCode.join('、') : r.invPlanCode],
      ['调拨单号', r.transferCode || '—']
    ];
    return '<div class="dsc-asset-kv">' + kv.map(function (p) {
      return '<div class="dsc-asset-kv__k">' + esc(p[0]) + '</div><div class="dsc-asset-kv__v">' + esc(p[1]) + '</div>';
    }).join('') + '</div>';
  }

  /* A5：表头排序——数值 / 文本列可点表头升序降序 */
  function sortableCols(cols) {
    return cols.map(function (c) { return (c.num || c.sortable) ? Object.assign({}, c, { sortable: true }) : c; });
  }
  function sortRows(rows, cols, sortKey, sortDir) {
    const c = cols.filter(function (x) { return x.key === sortKey; })[0];
    if (!c || !rows.length) return rows;
    const dir = sortDir === 'asc' ? 1 : -1;
    return rows.slice().sort(function (a, b) {
      const x = a[c.key], y = b[c.key];
      if (x == null) return 1;
      if (y == null) return -1;
      if (typeof x === 'number' && typeof y === 'number') return (x - y) * dir;
      return String(x).localeCompare(String(y), 'zh') * dir;
    });
  }
  function numberedRows(rows, start) {
    return rows.map(function (r, i) { return Object.assign({ idx: start + i + 1 }, r); });
  }
  /* 报表表卡：标题 / 字段状态 / 齿轮 / 表体共用同一套外壳 */
  function reportTableCard(o) {
    return '<div class="dsc-card' + (o.wrap === false ? '' : ' report-page__table-wrap') + '">' +
      '<div class="dsc-card__header">' +
      '<div class="dsc-card__title">' + esc(o.title) + '</div>' +
      '<div class="dsc-card__extra">' + (o.extra || '') +
      D.colGear(o.gear, o.gearTip) + '</div></div>' +
      D.table(o.table) + '</div>';
  }

  D.reportTable = {
    withConds: withConds, assetDetailHTML: assetDetailHTML, sortableCols: sortableCols,
    sortRows: sortRows, numberedRows: numberedRows, reportTableCard: reportTableCard
  };
})(window.APP);
