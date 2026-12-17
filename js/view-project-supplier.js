/* 项目驾驶舱 › 分供商页签（由 view-project.js 拆分） */
(function (D) {
  'use strict';
  const S = D.projectShared;
  const esc = D.esc;
  const PS = S.PS, PJ_ROWS = S.PJ_ROWS;
  const section = S.section;
  const pjFilter = S.pjFilter, pjPager = S.pjPager;
  const pjScopeRows = S.pjScopeRows, pjFilterRows = S.pjFilterRows, pjPageRows = S.pjPageRows, pjAggTop = S.pjAggTop;
  const P_COL = S.P_COL, P_NUM = S.P_NUM, P_DOC = S.P_DOC;
  /* 局评价结果 = 局评价等级 + 评价得分；反向评价结果 = 评价结论 + 分数 */
  const pjSupScoreText = function (v, r) {
    return esc((v || '') + '（' + D.fmtNum(r && r.score != null ? r.score : 0, 1) + '）');
  };
  const pjSupRevText = function (v, r) {
    return esc((v || '') + '（' + D.fmtNum(r && r.reverseScore != null ? r.reverseScore : 0, 1) + '）');
  };
  const PJ_SUP_COLS = [
    P_COL('idx', '序号', 56, { sticky: true }),
    /* P0：分供商名称在行数据里的字段是 name（此前列 key 写成 supplier，整列渲染成「—」） */
    P_COL('name', '分供商', 210, { sticky2: true, link: true }),
    P_COL('cat', '分供商分类', 130),
    P_COL('grade', '局评价结果', 140, { render: pjSupScoreText }),
    P_COL('reverseEval', '反向评价结果', 150, { render: pjSupRevText }),
    P_COL('matBig', '物料大类', 130), P_COL('matMid', '物料中类', 120), P_COL('matSmall', '物料小类', 120),
    P_NUM('signCount', '合同签订份数', 120),
    P_NUM('contractAmt', '合同金额', 130), P_NUM('perfAmt', '履约金额', 130),
    P_NUM('perfRate', '履约率', 100, { pct: true }),
    P_NUM('payAmt', '支付金额', 130), P_NUM('payRate', '支付率', 100, { pct: true }),
    P_NUM('claimCount', '索赔次数', 110), P_NUM('badReturnCount', '退货次数', 110),
    P_NUM('mentionCount', '提述次数', 110)
  ];
  /* 默认列：分供商 → 分类 → 局评价结果 → 反向评价结果 → 物料小类 → 合同 / 履约 / 支付 / 次数类；
     物料大类、物料中类仅作为设置列中的隐藏字段（物料编码 / 物料描述字段已移除，见 9.210） */
  const PJ_SUP_DEF = ['idx', 'name', 'cat', 'grade', 'reverseEval', 'matSmall',
    'signCount', 'contractAmt', 'perfAmt', 'perfRate', 'payAmt', 'payRate',
    'claimCount', 'badReturnCount', 'mentionCount'];

  /* ============================================================
     物资页签其余列表 / 资产页签调拨·处置
     字段逐项抄自 Axure《项目驾驶舱》的「列表字段选择-物资页签」（8 状态）与
     「列表字段选择-资源+资产」（state1 资产调拨 / state2 资产处置）
     ============================================================ */
  /* state1 结算明细（两级表头：基本信息 / 明细信息） */

  const pjRankCard = S.pjRankCard;
  /* 排名表（参照局驾驶舱「采购榜单」：浅蓝标题条 + ck-table 表头 + 前三名奖牌 + 右对齐数值） */
  function pjSupMedal(i) {
    if (i > 2) return '<span class="ck-medal__no">' + (i + 1) + '</span>';
    const c = ['#F5C518', '#B9C2CC', '#D08B4F'][i];
    return '<span class="ck-medal" style="color:' + c + '"><svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">' +
      '<path d="M5 1.5h6v3.2a3 3 0 0 1-6 0z"/><path d="M5 2.2H3.2v1.4a2 2 0 0 0 1.6 1.9M11 2.2h1.8v1.4a2 2 0 0 1-1.6 1.9"/>' +
      '<path d="M7.2 7.4h1.6v2H7.2z"/><path d="M5 14.5h6v-1.6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2z"/></svg></span>';
  }
  function pjSupRankTable(title, colName, rows, unit, digits) {
    return '<div class="ck-board__col pj-sup-rank">' +
      '<div class="ck-board__title"><span>' + esc(title) + '</span></div>' +
      /* 排名区固定 10 家高度，内部竖向滚动展示全量 */
      '<div class="pj-sup-rank__scroll"><table class="ck-table ck-table--board"><thead><tr><th style="width:56px">排序</th>' +
      '<th>分供商名称</th><th class="is-num">' + esc(colName) + '（' + esc(unit) + '）</th></tr></thead><tbody>' +
      rows.map(function (r, i) {
        return '<tr><td class="is-center">' + pjSupMedal(i) + '</td>' +
          '<td class="ck-table__name" title="' + esc(r.name) + '">' + esc(r.name) + '</td>' +
          '<td class="is-num">' + D.fmtNum(r.value, digits == null ? 0 : digits) + '</td></tr>';
      }).join('') + '</tbody></table></div></div>';
  }
  function pjSupKpis(rows) {
    const sum = function (k) { return rows.reduce(function (a, r) { return a + (r[k] || 0); }, 0); };
    const perf = sum('perfAmt');
    const good = rows.filter(function (r) { return r.grade === '优秀'; })
      .reduce(function (a, r) { return a + r.perfAmt; }, 0);
    const avg = rows.length ? perf / rows.length : 0;
    const rate = perf ? good / perf * 100 : 0;
    /* 卡片顺序：分供商履约额 → 平均履约额 → 优质分供商履约额 → 优质占比；
       样式对齐四大看板的核心指标卡（ck-metriccard：数值 + 单位在上、名称在下） */
    const cards = [
      ['分供商履约额', perf, '万元'],
      ['平均履约额', avg, '万元'],
      ['优质分供商履约额', good, '万元'],
      ['优质分供商履约额占比', rate, '%']
    ];
    return '<div class="ck-metrics ck-metrics--4 u-mb-lg pj-supkpis">' + cards.map(function (c) {
      return '<div class="ck-metriccard"><div class="ck-metriccard__value">' + D.fmtNum(c[1], 2) +
        '<span>' + esc(c[2]) + '</span></div>' +
        '<div class="ck-metriccard__label">' + esc(c[0]) + '</div></div>';
    }).join('') + '</div>';
  }
  /* 资源看板同款两图（数据仅当前项目）：
     分供商经营类型（环形图 + 图例，单位：家 / 占比）、分供商分类（数量柱 + 项目占比折线） */
  const PJ_SUP_TYPES = ['生产商', '代理商', '经销商', '其他'];
  const PJ_SUP_TYPE_COLORS = ['#2468F2', '#13C2C2', '#F59A23', '#D94A4A'];
  function pjSupTypeDist(rows) {
    const m = {};
    (rows || []).forEach(function (r) { if (r.operateType) m[r.operateType] = (m[r.operateType] || 0) + 1; });
    return PJ_SUP_TYPES.map(function (n, i) {
      return { name: n, value: m[n] || 0, color: PJ_SUP_TYPE_COLORS[i] };
    }).filter(function (x) { return x.value > 0; });
  }
  function pjSupClassDist(rows) {
    const total = rows.length || 1;
    const m = {};
    (rows || []).forEach(function (r) { if (r.cat) m[r.cat] = (m[r.cat] || 0) + 1; });
    return D.supplierCats.filter(function (c) { return m[c]; }).map(function (c) {
      return { name: c, count: m[c], share: D.round(m[c] / total * 100, 1) };
    });
  }
  function pjSupTypeLegend(types, total) {
    return '<div class="ck-pielegend ck-pielegend--grid">' + types.map(function (t) {
      return '<span class="ck-pielegend__item"><i style="background:' + t.color + '"></i>' +
        '<span class="ck-pielegend__name">' + esc(t.name) + '</span>' +
        '<b>' + D.fmtInt(t.value) + '（' + D.round(t.value / (total || 1) * 100, 2).toFixed(2) + '%）</b></span>';
    }).join('') + '</div>';
  }
  /* 分供商数据原本是「单位级」量级（履约额几十亿），落到单个项目必须压到项目采购规模：
     履约额合计 = 项目总采购金额 × 0.9，四类金额同比例缩放，履约率/得分不受影响 */
  function pjScaleSupplier(rows, purchase) {
    const sum = rows.reduce(function (a, r) { return a + (r.perfAmt || 0); }, 0) || 1;
    const k = (purchase || 4000) * 0.9 / sum;
    return rows.map(function (r) {
      return Object.assign({}, r, {
        contractAmt: D.round(r.contractAmt * k, 2), perfAmt: D.round(r.perfAmt * k, 2),
        payAmt: D.round(r.payAmt * k, 2), winAmt: D.round(r.winAmt * k, 2)
      });
    });
  }
  function supplierTab(p) {
    const rowsAll = pjScaleSupplier(pjScopeRows(D.genSupplierRows(30), p), p.purchase);
    const supTypes = pjSupTypeDist(rowsAll);
    const supClasses = pjSupClassDist(rowsAll);
    PS.supTypes = supTypes;
    PS.supClasses = supClasses;
    PJ_ROWS['pj-supplier'] = rowsAll;
    const rows = pjFilterRows('pj-supplier', rowsAll);
    const view = pjPageRows('pj-supplier', rows);
    const cols = D.colsOf('pj-supplier', PJ_SUP_COLS, PJ_SUP_DEF);
    /* 合计行：金额列求和；履约率 / 评价得分等均值列由列上的 total 策略处理 */
    const tot = D.totalOf(cols, rows);
    return section('分供商履约',
      pjSupKpis(rowsAll) +
      '<div class="ck-board pj-ranks u-mb-lg">' +
      pjSupRankTable('分供商供货次数排名', '供货次数', pjAggTop(rowsAll, 'winCount', rowsAll.length), '次', 0) +
      pjSupRankTable('分供商结算金额排名', '结算金额', pjAggTop(rowsAll, 'perfAmt', rowsAll.length), '万元', 0) +
      pjSupRankTable('分供商支付金额排名', '支付金额', pjAggTop(rowsAll, 'payAmt', rowsAll.length), '万元', 0) +
      '</div>' +
      '<div class="dsc-split dsc-split--2 u-mb-lg">' +
      '<div class="dsc-card"><div class="dsc-card__header">' +
      '<div class="dsc-card__title">分供商经营类型</div>' +
      '<div class="dsc-card__extra">按经营类型 · 单位：家 / 占比</div></div>' +
      '<div class="dsc-card__body"><div class="dsc-chart" id="pjSupType" style="height:210px"></div>' +
      pjSupTypeLegend(supTypes, rowsAll.length) + '</div></div>' +
      '<div class="dsc-card"><div class="dsc-card__header">' +
      '<div class="dsc-card__title">分供商分类</div>' +
      '<div class="dsc-card__extra">按分供商分类 · 单位：家 / 占比</div></div>' +
      '<div class="dsc-card__body"><div class="dsc-chart" id="pjSupClass" style="height:280px"></div></div></div>' +
      '</div>' +
      /* 查询条件（9.210）：去掉 物料编码 / 项目名称（列表已无对应字段），新增 反向评价结果；
         无「更多」条件 → 不再渲染展开入口 */
      pjFilter([['分供商'], ['分供商分类'], ['局评价结果'], ['反向评价结果'], ['物料分类']],
        [], false, 'pj-supplier') +
      '<div class="dsc-card"><div class="dsc-card__header">' +
      '<div class="dsc-card__title">资源履约质量表</div>' +
      '<div class="dsc-card__extra">' +
      D.colGear('data-pj-cols="pj-supplier"', '设置列：资源履约质量表（Axure 列表字段选择-资源+资产）') + '</div></div>' +
      D.table({
        cols: cols, rows: view.rows.map(function (r, i) { return Object.assign({ idx: view.start + i + 1 }, r); }),
        maxHeight: 460, totalRow: tot, foot: pjPager('pj-supplier', view)
      }) + (rows.length ? '' : '<div class="dsc-table__footnote">没有符合筛选条件的记录，请调整条件后重新查询</div>') +
      '</div>');
  }

  /* 资产台账全数据（Axure 列表字段选择-资源+资产 · 全资产明细数据） */

  D.projectLists['pj-supplier'] = { cols: PJ_SUP_COLS, def: PJ_SUP_DEF, title: '分供商履约台账' };
  D.projectTabs.supplier = supplierTab;
})(window.APP);
