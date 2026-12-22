/* ============================================================
   F2 局驾驶舱 · 物资进场 / 小类分析下钻（图表 / 结算明细 / 三级联动）
   自 view-cockpit-overview.js 拆出；保留原确定性数据生成与交互
   ============================================================ */
window.APP = window.APP || {};

(function (D) {
  'use strict';
  const esc = D.esc;
  /* 物资图表统一配色：金额蓝、数量绿，物资进场 / 小类分析 / 下钻弹窗共用 */
  const MAT_SERIES = { amount: '#2F80ED', qty: '#34A853', qty2: '#7FC8F1' };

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
    const link = (D.cockpitState && D.cockpitState.matLink) || {};
    DRILL.org2 = link.org2 || (sub && sub.parent) || '';
    DRILL.org3 = sub ? sub.name : '';
    DRILL.org3Short = sub ? sub.shortName : '';
    DRILL.project = '';
    DRILL.sortKey = ''; DRILL.sortDir = 1;
    drillModal();
  }

  D.cockpitDrill = {
    MAT_SERIES: MAT_SERIES, DRILL: DRILL, drillHash: drillHash, drillLabels: drillLabels,
    drillChartData: drillChartData, drillTableRows: drillTableRows, drillModal: drillModal,
    openMaterialDrill: openMaterialDrill, openProjectDrill: openProjectDrill
  };
})(window.APP);
