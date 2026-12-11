/* 项目驾驶舱 › 采购页签（由 view-project.js 拆分） */
(function (D) {
  'use strict';
  const S = D.projectShared;
  const esc = D.esc;
  const PS = S.PS;
  const section = S.section, subHead = S.subHead, stat = S.stat;
  const sel = S.sel, dateInputs = S.dateInputs, GRAIN_CARET = S.GRAIN_CARET, projMetrics = S.projMetrics;
  /* 项目采购计划状态仅保留四种；颜色取上方「采购金额构成」环图的蓝 / 橙 / 绿 / 红，
     原 17 条按新状态归并：编制中 2、审批中 2、审批完成 12、变更中 1 */
  const STATUS_DIST = [
    ['编制中', 2, '#4285F4'],
    ['审批中', 2, '#FB923C'],
    ['审批完成', 12, '#34A853'],
    ['变更中', 1, '#EA4335']
  ];

  function procSection(p) {
    return section('招采分析',
      '<div class="dsc-card u-mb-lg"><div class="dsc-card__body">' +
      '  <div class="ck-filter pj-proc-filter"><div class="ck-filter__row">' +
      '    <div class="ck-filter__item"><span class="ck-filter__label">招标开始日期</span>' +
      '      <span class="ck-grain" data-pj-grain>日' + GRAIN_CARET + '</span>' +
      '      <span class="ck-field ck-field--date">' + esc(D.defaultRange[0]) + ' ~ 结束时间</span></div>' +
      '    ' + D.ckField('采购类别', '') +
      '    ' + D.ckField('采购方式', '') +
      '    ' + D.ckField('采购模式', '') +
      '  </div>' +
      '  <div class="ck-filter__foot"><span class="ck-filter__hint" hidden></span>' +
      '  <span class="ck-filter__foot-right">' +
      '    <button class="ck-btn ck-btn--primary" data-pj-query>查询</button>' +
      '    <button class="ck-link" data-pj-clear>清空</button>' +
      '    <button class="ck-link" data-pj-reset>重置</button>' +
      '  </span></div>' +
      '  </div>' +
      '  <div class="dsc-split dsc-split--2">' +
      '    <div>' + subHead('项目采购计划状态分布') +
      '      <div class="dsc-chart" id="pjPlanStatus" style="height:200px"></div></div>' +
      '    <div>' + subHead('项目采购计划物料分类分布') +
      '      <div class="dsc-chart" id="pjPlanMat" style="height:200px"></div></div>' +
      '  </div>' +
      '  <div class="dsc-subhead u-mt-xl"><span class="dsc-subhead__title">采购过程</span>' +
      '    <span class="dsc-subhead__extra">本项目全过程</span></div>' +
      '  <div class="ck-stages ck-stages--4 pj-proc-stages">' + [
        ['采购发起', '招标笔数', 46, '笔', '概算金额', 1382.6, '万元'],
        ['采购响应', '投标单位数', 132, '家', '响应率', 92.4, '%'],
        ['采购评审', '在线评标率', 96.8, '%', '平均评标时长', 6.2, '天'],
        ['采购成交', '成交笔数', 41, '笔', '平均招采时效', 25.1, '天']
      ].map(function (s) {
        const fmt = function (v) { return D.fmtNum(v, v % 1 === 0 ? 0 : 1); };
        return '<div class="ck-stage pj-proc-stage">' +
          '<div class="ck-stage__head">' + esc(s[0]) + '</div>' +
          '<div class="ck-stage__value"><span>' + fmt(s[2]) + '<i>' + esc(s[3]) + '</i></span></div>' +
          '<div class="pj-proc-stage__caption">' + esc(s[1]) + '</div>' +
          '<div class="ck-stage__sub"><span>' + esc(s[4]) + '</span><b>' + fmt(s[5]) +
          '</b><i>' + esc(s[6]) + '</i></div></div>';
      }).join('') + '</div>' +
      '</div></div>');
  }

  /* ---------- 合同分析 ---------- */
  /* 合同明细列表：字段与「采购数据报表 › 明细」同源（D.reportConfig.COLS.contract），
     项目驾驶舱只去掉 二级单位 / 三级单位 / 项目名称 / 项目编号（数据本来就是单项目） */
  const PJ_CONTRACT_DROP = ['org2', 'org3', 'project', 'projectCode'];
  function pjContractCols() {
    const all = (D.reportConfig && D.reportConfig.COLS && D.reportConfig.COLS.contract) || [];
    return all.filter(function (c) { return PJ_CONTRACT_DROP.indexOf(c.key) < 0; });
  }
  function pjContractDef() {
    const keys = pjContractCols().map(function (c) { return c.key; });
    const def = (D.reportConfig && D.reportConfig.DEFAULT_SHOWN && D.reportConfig.DEFAULT_SHOWN.contract) || [];
    return def.filter(function (k) { return keys.indexOf(k) >= 0; });
  }
  /* 设置列分组（沿用 Axure：合同信息 / 合同明细信息） */
  function pjContractGroups() {
    const cols = pjContractCols();
    const basicKeys = ['code', 'name', 'category', 'type', 'tpl', 'status', 'source', 'sourceCode', 'owner',
      'dept', 'partyA', 'partyB', 'belong', 'area', 'addr', 'signDate', 'reconDate', 'trade', 'transport',
      'settleCycle', 'creator', 'agent', 'isStandard'];
    const infoKeys = cols.map(function (c) { return c.key; })
      .filter(function (k) { return k !== 'idx' && basicKeys.indexOf(k) < 0; });
    const pick = function (ks) {
      return ks.map(function (k) { return cols.filter(function (c) { return c.key === k; })[0]; }).filter(Boolean);
    };
    return [{ title: '合同信息', items: pick(basicKeys) }, { title: '合同明细信息', items: pick(infoKeys) }];
  }

  let PJ_PURCHASE_ROWS = [];
  /* 合同金额按项目规模缩放（合同总额 ≈ 项目总采购金额 × 1.15）：
     生成器里的单价是全局样本量级，不缩放会得到比项目采购额大一个数量级的「项目合同总额」 */
  function pjScaleContracts(rows, purchase) {
    const sum = rows.reduce(function (a, r) { return a + (r.amtTax || 0); }, 0) || 1;
    /* amtTax 单位为元，purchase 单位为万元：目标合同总额 = 项目采购额 × 1.15（万元） */
    const k = (purchase || 4000) * 1e4 * 1.15 / sum;
    const money = ['amtTax', 'amtNoTax', 'taxAmt', 'inAmtTax', 'inAmtNoTax', 'costAmtTax',
      'costAmtNoTax', 'orderAmt', 'acceptAmt', 'settleAmt', 'shouldPay', 'paidAmt', 'unpaidAmt'];
    return rows.map(function (r) {
      const o = Object.assign({}, r);
      o.qty = D.round(r.qty * k, 2);
      money.forEach(function (key) { if (typeof o[key] === 'number') o[key] = D.round(o[key] * k, 2); });
      return o;
    });
  }
  function contractSection(p) {
    /* 只取当前项目的合同：生成器直接注入项目上下文，不再用「按二级单位过滤」的近似口径 */
    const rows = pjScaleContracts(D.genContractRows(40, null, p), p.purchase);
    PJ_PURCHASE_ROWS = rows;
    const allCols = pjContractCols();
    const cols = D.colsOf('pj-contract', allCols, pjContractDef());
    const size = 10;
    const pages = Math.max(1, Math.ceil(rows.length / size));
    if (PS.contractPage > pages) PS.contractPage = pages;
    const paged = rows.slice((PS.contractPage - 1) * size, (PS.contractPage - 1) * size + size);
    const sumOf = function (k) {
      return D.round(rows.reduce(function (a, r) { return a + (r[k] || 0); }, 0) / 1e4, 2);
    };
    return section('合同分析',
      '<div class="dsc-card u-mb-lg"><div class="dsc-card__body">' +
      '  <div class="project-cockpit-page__kpis">' +
      stat('项目合同数量', rows.length, '个', 0) + stat('项目合同总额', sumOf('amtTax'), '万元') +
      stat('合同已下单金额', sumOf('orderAmt'), '万元') + stat('合同已结算金额', sumOf('settleAmt'), '万元') +
      '  </div>' +
      '  <div class="dsc-filter-inline u-mt-lg">' +
      '    <div class="dsc-filter-inline__item"><span class="dsc-filter-inline__label">合同签订日期</span>' +
      '      ' + dateInputs('日期范围') + '</div>' +
      '    <div class="dsc-filter-inline__item"><span class="dsc-filter-inline__label">合同类型</span>' +
      '      <select class="dsc-field" data-pj-field="合同类型"><option value="">请选择合同类型</option>' +
      D.DICT.contractRowTypes
        .map(function (t) { return '<option value="' + esc(t) + '">' + esc(t) + '</option>'; }).join('') +
      '</select></div>' +
      '    <div class="dsc-filter-inline__item"><span class="dsc-filter-inline__label">乙方</span>' +
      '      <input class="dsc-field" type="text" data-pj-field="乙方" placeholder="请输入乙方名称"/></div>' +
      '  </div>' +
      '</div></div>' +
      '<div class="dsc-card">' +
      '<div class="dsc-card__header"><div class="dsc-card__title">合同明细分析</div>' +
      '<div class="dsc-card__extra">共 ' + rows.length + ' 条　·　' +
      allCols.length + ' 个可选字段' +
      D.colGear('data-pj-columns', '设置列：合同明细分析（合同信息 / 合同明细信息，共 ' +
        allCols.length + ' 个字段）') + '</div></div>' +
      D.table({
        cols: cols, rows: paged.map(function (r, i) { return Object.assign({ idx: i + 1 }, r); }),
        maxHeight: 460, foot: D.pager({ page: PS.contractPage, size: size, total: rows.length })
      }) + '</div>');
  }

  /* ---------- 履约分析 ---------- */
  /* 集采情况按当前项目的合同物料分类汇总（类目为物料大类 / 中类 / 小类，
     项目页不应出现其它单位的数据） */
  function pjFulfillMix(level) {
    const key = level === 1 ? 'matBig' : level === 2 ? 'matMid' : 'matSmall';
    const m = {};
    PJ_PURCHASE_ROWS.forEach(function (r) {
      const k = r[key];
      if (k) m[k] = (m[k] || 0) + (r.amtTax || 0) / 1e4;
    });
    return Object.keys(m).map(function (k) { return { name: k, amt: D.round(m[k], 2) }; })
      .sort(function (a, b) { return b.amt - a.amt; }).slice(0, 8);
  }
  function fulfillSection(p) {
    const rows = D.genSettlePriceRows();
    const rateM = projMetrics(p).filter(function (m) { return m.name === '集中采购率'; })[0] || { value: 0 };
    const rate = rateM.value;
    const central = D.round(p.purchase * rate / 100, 2);
    const contractAmt = D.round(PJ_PURCHASE_ROWS.reduce(function (a, r) {
      return a + (r.amtTax || 0);
    }, 0) / 1e4, 2);
    return section('履约分析',
      '<div class="dsc-card u-mb-lg"><div class="dsc-card__body">' +
      '  <div class="dsc-filter-inline u-mb-lg">' +
      '    <div class="dsc-filter-inline__item"><span class="dsc-filter-inline__label">结算创建日期</span>' +
      '      ' + dateInputs('日期范围') + '</div>' +
      '    <div class="dsc-filter-inline__item"><span class="dsc-filter-inline__label">物料大分类</span>' +
      sel('物料大分类', D.material.big) + '</div>' +
      '    <div class="dsc-filter-inline__item"><span class="dsc-filter-inline__label">物料中分类</span>' +
      sel('物料中分类', D.material.mid) + '</div>' +
      '    <div class="dsc-filter-inline__item"><span class="dsc-filter-inline__label">物料小分类</span>' +
      sel('物料小分类', D.material.small) + '</div>' +
      '  </div>' +
      '  <div class="project-cockpit-page__kpis">' +
      stat('总采购金额', p.purchase, '万元') + stat('集中采购金额', central, '万元') +
      stat('采购签约金额', contractAmt, '万元') + stat('集中采购率', rate, '%') +
      '  </div>' +
      '</div></div>' +
      '<div class="cockpit-rank3">' +
      '</div>' +
      '<div class="dsc-split dsc-split--2 u-mb-lg">' +
      '  <div class="dsc-card"><div class="dsc-card__header">' +
      '    <div class="dsc-card__title">物料大分类履约集采情况</div></div>' +
      '    <div class="dsc-card__body"><div class="dsc-chart" id="pjBig" style="height:200px"></div></div></div>' +
      '  <div class="dsc-card"><div class="dsc-card__header">' +
      '    <div class="dsc-card__title">物料中分类履约集采情况</div></div>' +
      '    <div class="dsc-card__body"><div class="dsc-chart" id="pjMid" style="height:200px"></div></div></div>' +
      '</div>' +
      '<div class="dsc-split dsc-split--2">' +
      '  <div class="dsc-card"><div class="dsc-card__header">' +
      '    <div class="dsc-card__title">物料小分类履约集采情况</div>' +
      '    <div class="dsc-card__extra">TOP 10</div></div>' +
      '    <div class="dsc-card__body"><div class="dsc-chart" id="pjSmall" style="height:200px"></div></div></div>' +
      '  <div class="dsc-card"><div class="dsc-card__header">' +
      '    <div class="dsc-card__title">项目核心物料结算平均价格</div></div>' +
      '    <div class="dsc-card__body">' +
      D.table({
        cols: [
          { key: 'idx', name: '序号', width: 56, sticky: true },
          { key: 'name', name: '物料名称', width: 150 },
          { key: 'unit', name: '计量单位', width: 100 },
          { key: 'value', name: '结算平均价格', width: 130, num: true }
        ], rows: rows.map(function (r, i) { return Object.assign({ idx: i + 1 }, r); }), maxHeight: 200
      }) + '</div></div>' +
      '</div>');
  }

  /* ---------- 物资 / 分供商 / 资产（页签切换时替换招采分析块） ----------
     列表筛选：每个列表按自身字段真过滤（此前复用看板逻辑，只记录条件、表格不变） */

  D.projectShared.STATUS_DIST = STATUS_DIST;
  D.projectShared.PJ_CONTRACT_GROUPS = pjContractGroups;
  D.projectShared.PJ_CONTRACT_DEF = pjContractDef;
  D.projectShared.pjFulfillMix = pjFulfillMix;
  D.projectTabs.purchase = function (p) {
    return procSection(p) + contractSection(p) + fulfillSection(p);
  };
})(window.APP);
