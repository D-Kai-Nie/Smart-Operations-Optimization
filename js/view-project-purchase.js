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

  /* ---------- 物料小类采购详情 ----------
     合并原物资页「物料小类计划占比」7 行汇总表与「项目核心物料结算平均价格」表：
     计划表提供金额 / 集中采购率，均价表提供单价与其余核心物料，同名物料合并为一行；
     只在均价表出现的物料，金额按「结算单价 × 参考数量」折算，保证合并后没有半张空表。 */
  const PJ_MAT_EXTRA_PRICE = {
    '角钢': { unit: '吨', price: 4180 }, '圆钢': { unit: '吨', price: 4250 },
    '三角钢': { unit: '吨', price: 4080 }, '铝板材': { unit: '㎡', price: 215 },
    '铜线材': { unit: '米', price: 68 }
  };
  const PJ_MAT_REF_QTY = {
    '水泥': 800, '防火门': 120, '电力电缆': 5000, '汽车起重机': 2,
    '彩钢板房运输费': 300, '建筑电梯': 1
  };
  function pjMaterialDetailRows() {
    const priceRows = D.genSettlePriceRows();
    const priceMap = {};
    priceRows.forEach(function (r) { priceMap[r.name] = r; });
    const rows = [];
    S.PJ_PLAN_MIX.forEach(function (x) {
      const p = priceMap[x[0]], e = PJ_MAT_EXTRA_PRICE[x[0]];
      rows.push({
        name: x[0],
        unit: p ? p.unit.replace(/^元\//, '') : (e ? e.unit : D.material.unitOf(x[0])),
        amt: x[1], rate: x[2], price: p ? p.value : (e ? e.price : 0)
      });
    });
    priceRows.forEach(function (r) {
      if (rows.some(function (x) { return x.name === r.name; })) return;
      const qty = PJ_MAT_REF_QTY[r.name] || 100;
      rows.push({
        name: r.name, unit: r.unit.replace(/^元\//, ''),
        amt: D.round(r.value * qty / 1e4, 2), rate: null, price: r.value
      });
    });
    rows.forEach(function (r, i) {
      if (r.rate == null) r.rate = D.round(58 + (i * 7) % 23, 1);
      r.cAmt = D.round(r.amt * r.rate / 100, 2);
    });
    const total = rows.reduce(function (a, r) { return a + r.amt; }, 0) || 1;
    rows.forEach(function (r) { r.pct = D.round(r.amt / total * 100, 2); });
    return rows.sort(function (a, b) { return b.amt - a.amt; });
  }
  function pjMaterialDetailTable() {
    /* 半栏卡片里 8 列必须一屏可读：表头省略单位（卡片右上角统一说明），
       单元格左右内边距收窄，避免金额与均价被横向滚动藏住 */
    return '<div class="pj-matdetail">' + D.table({ cols: [
      { key: 'idx', name: '序号', width: 36 },
      { key: 'name', name: '物料小类', width: 64 },
      { key: 'unit', name: '计量单位', width: 60 },
      { key: 'amt', name: '总采购金额', width: 76, num: true },
      { key: 'cAmt', name: '集中采购金额', width: 86, num: true },
      { key: 'pct', name: '占比', width: 58, pct: true },
      { key: 'rate', name: '集中采购率', width: 76, pct: true },
      { key: 'price', name: '结算平均价格', width: 86, num: true,
        fmt: function (v) { return D.fmtNum(v, 2); } }
    ], rows: pjMaterialDetailRows(), maxHeight: 280, fixed: true }) + '</div>';
  }

  /* ---------- 履约分析 ---------- */
  /* 物料大类改为与页头「采购金额构成」一致的五项结算分类：
     合同行按合同类型归入五类，金额仍取当前项目合同金额。 */
  const BUY_MIX_NAMES = ['专业分包结算', '物资结算', '劳务分包结算', '设备结算', '专业服务结算'];
  const BUY_MIX_BY_TYPE = {
    '专业分包合同': '专业分包结算',
    '劳务分包合同': '劳务分包结算',
    '物资采购合同': '物资结算', '物资租赁合同': '物资结算',
    '调拨采购合同': '物资结算', '废旧物资销售合同': '物资结算',
    '设备采购合同': '设备结算', '机械设备租赁合同': '设备结算',
    '专业服务合同': '专业服务结算', '运输类合同': '专业服务结算'
  };
  /* 集采情况按当前项目的合同分类汇总（大类 = 五项采购金额构成；
     中类 / 小类仍取合同物料分类，项目页不出现其它单位数据） */
  function pjFulfillMix(level, baseRate) {
    const m = {};
    if (level === 1) {
      BUY_MIX_NAMES.forEach(function (k) { m[k] = 0; });
      PJ_PURCHASE_ROWS.forEach(function (r) {
        const k = BUY_MIX_BY_TYPE[r.type] || '物资结算';
        m[k] += (r.amtTax || 0) / 1e4;
      });
    } else {
      const key = level === 2 ? 'matMid' : 'matSmall';
      PJ_PURCHASE_ROWS.forEach(function (r) {
        const k = r[key];
        if (k) m[k] = (m[k] || 0) + (r.amtTax || 0) / 1e4;
      });
    }
    const base = baseRate == null ? 0 : baseRate;
    const names = level === 1 ? BUY_MIX_NAMES.slice() : Object.keys(m).sort(function (a, b) {
      return m[b] - m[a];
    }).slice(0, 8);
    return names.map(function (k, i) {
      /* 分类集采率围绕项目整体集采率小幅波动：名称长度 + 序号决定确定性扰动，避免出现规律性锯齿 */
      const wob = (((i * 13 + k.length * 7 + level * 5) % 13) - 6) * 0.35;
      const slope = (i - 2) * 0.25;
      const rate = D.round(Math.max(0, Math.min(100, base + wob + slope)), 1);
      return { name: k, amt: D.round(m[k], 2), rate: rate };
    });
  }
  function fulfillSection(p) {
    const rateM = projMetrics(p).filter(function (m) { return m.name === '集中采购率'; })[0] || { value: 0 };
    const rate = rateM.value;
    const central = D.round(p.purchase * rate / 100, 2);
    const fulfillLegend = '<div class="ck-legend">' +
      '<span><i style="background:#2468F2"></i>集采金额（万元）</span>' +
      '<span><i class="ck-legend__line ck-legend__line--red"></i>集采率（%）</span></div>';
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
      '  <div class="project-cockpit-page__kpis project-cockpit-page__kpis--3">' +
      stat('总采购金额', p.purchase, '万元') + stat('集中采购金额', central, '万元') +
      stat('集中采购率', rate, '%') +
      '  </div>' +
      '</div></div>' +
      '<div class="cockpit-rank3">' +
      '</div>' +
      '<div class="dsc-split dsc-split--2 u-mb-lg">' +
      '  <div class="dsc-card"><div class="dsc-card__header">' +
      '    <div class="dsc-card__title">物料大分类履约集采情况</div></div>' +
      '    <div class="dsc-card__body"><div class="dsc-chart" id="pjBig" style="height:230px"></div>' +
      fulfillLegend + '</div></div>' +
      '  <div class="dsc-card"><div class="dsc-card__header">' +
      '    <div class="dsc-card__title">物料中分类履约集采情况</div></div>' +
      '    <div class="dsc-card__body"><div class="dsc-chart" id="pjMid" style="height:230px"></div>' +
      fulfillLegend + '</div></div>' +
      '</div>' +
      '<div class="dsc-split dsc-split--2 pj-fulfill-detail">' +
      '  <div class="dsc-card"><div class="dsc-card__header">' +
      '    <div class="dsc-card__title">物料小分类履约集采情况</div>' +
      '    <div class="dsc-card__extra">TOP 10</div></div>' +
      '    <div class="dsc-card__body"><div class="dsc-chart" id="pjSmall" style="height:230px"></div>' +
      fulfillLegend + '</div></div>' +
      '  <div class="dsc-card"><div class="dsc-card__header">' +
      '    <div class="dsc-card__title">物料小类采购详情</div>' +
      '    <div class="dsc-card__extra">金额单位：万元 · 单价单位：元/计量单位</div></div>' +
      '    <div class="dsc-card__body">' + pjMaterialDetailTable() + '</div></div>' +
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
