/* 项目驾驶舱 › 物资页签（由 view-project.js 拆分） */
(function (D) {
  'use strict';
  const S = D.projectShared;
  const esc = D.esc;
  const PS = S.PS, PJ_ROWS = S.PJ_ROWS;
  const section = S.section, subHead = S.subHead;
  const pjFilter = S.pjFilter, pjListBlock = S.pjListBlock, pjPager = S.pjPager;
  const pjScopeRows = S.pjScopeRows, pjFilterRows = S.pjFilterRows, pjPageRows = S.pjPageRows;
  const P_COL = S.P_COL, P_NUM = S.P_NUM, P_DOC = S.P_DOC;
  /* 月度需用计划：字段与《月度计划页面.png》逐项对齐；大类 / 中类 / 物料编码仅作为设置列可选字段 */
  const PJ_PLAN_MONTH_COLS = [
    P_COL('idx', '序号', 56, { sticky: true }),
    P_COL('planMonth', '计划月份', 110),
    P_COL('matSmall', '物料小类', 140),
    P_COL('matDesc', '物料描述', 190),
    P_COL('unit', '单位', 90),
    P_NUM('qty', '计划数量', 110),
    P_COL('madeDate', '编制日期', 120),
    P_COL('maker', '编制人', 100),
    P_COL('planCode', '月度需用计划号', 170, { link: true }),
    P_NUM('checkQty', '盘点数量', 110),
    P_COL('part', '计划使用部位', 130),
    P_COL('pickUnit', '领用单位', 130),
    P_COL('remark', '备注', 160),
    /* 以下字段只作为「设置列」的可选项，默认不展示（大类 / 中类补齐但不勾选） */
    P_COL('matBig', '物料大类', 130), P_COL('matMid', '物料中类', 120),
    P_COL('matCode', '物料编码', 140)
  ];
  const PJ_PLAN_MONTH_DEF = ['idx', 'planMonth', 'matSmall', 'matDesc', 'unit', 'qty',
    'madeDate', 'maker', 'planCode', 'checkQty', 'part', 'pickUnit', 'remark'];

  /* 日常需用计划：字段与《日常计划页面.png》对齐，物料编码并入「物料编码与描述」两行展示 */
  const PJ_PLAN_DAY_COLS = [
    P_COL('idx', '序号', 56, { sticky: true }),
    P_COL('matDesc', '物料编码与描述', 260, { render: function (v, r) {
      return '<div class="pj-plan-mat"><span>' + esc(v || '') + '</span>' +
        '<em>' + esc(r.matCode || '') + '</em></div>';
    } }),
    P_COL('matSmall', '物资小类', 120),
    P_COL('unit', '单位', 90),
    P_NUM('qty', '申请数量', 110),
    P_COL('planCode', '需用计划号', 170, { link: true }),
    P_COL('planMonth', '计划月份', 110),
    P_COL('approveDate', '审批通过时间', 160),
    P_COL('maker', '计划编制人', 110),
    P_COL('empNo', '工号', 100),
    /* 大类 / 中类补齐为设置列可选项，默认不展示 */
    P_COL('matBig', '物料大类', 130), P_COL('matMid', '物料中类', 120)
  ];
  const PJ_PLAN_DAY_DEF = ['idx', 'matDesc', 'matSmall', 'unit', 'qty', 'planCode', 'planMonth',
    'approveDate', 'maker', 'empNo'];

  /* 收验货 / 收料 / 领料 / 退货台账 */
  const PJ_ACCEPT_COLS = [
    P_COL('idx', '序号', 56, { sticky: true }),
    P_COL('acceptCode', '验收单号', 150, { sticky2: true, link: true }),
    P_COL('orderCode', '订单编号', 150, { link: true }), P_COL('deliverCode', '发货单号', 150, { link: true }),
    P_COL('receiveCode', '收料单号', 150, { link: true }), P_COL('pickCode', '领料单号', 150, { link: true }),
    P_COL('settleCode', '结算单号', 150, { link: true }),
    P_COL('detailType', '结算类型', 120),
    P_COL('supplier', '分供商名称', 200),
    P_COL('matBig', '物料大类', 130), P_COL('matMid', '物料中类', 120), P_COL('matSmall', '物料小类', 120),
    P_COL('matDesc', '物料描述', 170), P_COL('brand', '品牌', 90),
    P_COL('bizType', '业务类型', 110), P_COL('attr', '其他采购属性', 120),
    P_COL('unit', '计量单位', 90),
    P_NUM('qty', '订单数量', 100), P_NUM('deliverQty', '发货数量', 110),
    P_NUM('acceptQty', '验收数量', 110), P_NUM('pickQty', '领用数量', 110),
    P_COL('part', '使用部位', 120), P_COL('level1', '一级库', 130),
    P_COL('owner', '责任人', 90),
    P_COL('date', '验收日期', 110)
  ];
  const PJ_ACCEPT_DEF = ['idx', 'acceptCode', 'orderCode', 'deliverCode', 'receiveCode', 'pickCode', 'settleCode',
    'detailType', 'supplier', 'matSmall', 'matDesc', 'unit', 'qty', 'deliverQty', 'acceptQty', 'pickQty', 'part', 'date'];

  /* 分供商履约 */

  const PJ_SETTLE_COLS = [
    P_COL('idx', '序号', 56, { sticky: true }),
    P_COL('acceptCode', '验收单号', 150, { sticky2: true, render: P_DOC('accept'), group: '基本信息' }),
    P_COL('settleCode', '单据号', 160, { render: P_DOC('settle'), group: '基本信息' }),
    P_COL('settleCycle', '结算周期', 110, { group: '基本信息' }),
    P_COL('detailType', '结算明细类型', 130, { group: '基本信息' }),
    P_COL('docCode', '单据编号', 140, { group: '基本信息' }),
    P_COL('date', '结算日期', 110, { group: '基本信息' }),
    P_COL('settleStatus', '结算单状态', 110, { group: '基本信息' }),
    P_COL('settleMonth', '结算月份', 110, { group: '基本信息' }),
    P_COL('matBig', '物料大类', 130, { group: '明细信息' }),
    P_COL('matMid', '物料中类', 140, { group: '明细信息' }),
    P_COL('matSmall', '物料小类', 120, { group: '明细信息' }),
    P_COL('matCode', '物料编码', 130, { group: '明细信息' }),
    P_COL('matDesc', '物料描述', 200, { group: '明细信息' }),
    P_NUM('qty', '数量', 100, { group: '明细信息' }),
    P_COL('unit', '计量单位', 90, { group: '明细信息' }),
    P_NUM('priceTax', '含税单价', 110, { group: '明细信息' }),
    P_NUM('amtTax', '含税金额', 120, { group: '明细信息' }),
    P_NUM('taxRate', '税率', 90, { group: '明细信息' }),
    P_NUM('priceNoTax', '不含税单价', 120, { group: '明细信息' }),
    P_NUM('amtNoTax', '不含税金额', 130, { group: '明细信息' }),
    P_NUM('taxAmt', '税额', 110, { group: '明细信息' }),
    P_COL('contractCode', '合同单号', 150, { render: P_DOC('contract'), group: '明细信息' }),
    P_COL('orderCode', '订单编号', 140, { render: P_DOC('order'), group: '明细信息' }),
    P_COL('deliverCode', '发货单号', 140, { render: P_DOC('deliver'), group: '明细信息' }),
    P_COL('pickCode', '领料单号', 140, { render: P_DOC('pick'), group: '明细信息' }),
    P_COL('receiveCode', '收料单号', 140, { render: P_DOC('receive'), group: '明细信息' }),
    P_COL('settleType', '结算单类型', 110, { group: '明细信息' })
  ];
  const PJ_SETTLE_DEF = ['idx', 'acceptCode', 'settleCode', 'date', 'settleMonth', 'settleStatus',
    'matSmall', 'matDesc', 'qty', 'unit', 'priceTax', 'amtTax'];

  /* state2 领料 */
  const PJ_PICK_COLS = [
    P_COL('idx', '序号', 56, { sticky: true }),
    P_COL('pickCode', '单据号', 160, { sticky2: true, render: P_DOC('pick') }),
    P_COL('date', '领料日期', 110),
    P_COL('pickUnit', '领用单位', 190), P_COL('level1', '一级库', 130), P_COL('owner', '责任人', 100),
    P_COL('matBig', '物料大类', 130), P_COL('matMid', '物料中类', 140), P_COL('matSmall', '物料小类', 120),
    P_COL('matDesc', '物料描述', 200), P_COL('brand', '品牌', 100),
    P_COL('bizType', '业务类型', 110), P_COL('unit', '计量单位', 90),
    P_COL('otherAttr', '其他采购属性', 120), P_COL('part', '使用部位', 120),
    P_NUM('qty', '领用数量', 110),
    P_COL('checkCode', '领用对账单号', 210, { render: P_DOC('recon') })
  ];
  const PJ_PICK_DEF = ['idx', 'pickCode', 'date', 'pickUnit', 'level1', 'matSmall', 'matDesc',
    'unit', 'qty', 'checkCode'];

  /* state3 退货：是否结算 —— 已结算直接展示结算单号（可点查看关联结算单），未结算为纯文本 */
  const renderReturnSettle = function (v, r) {
    if (v === '已结算' && r && r.settleCode) return P_DOC('returnSettle')(r.settleCode);
    return esc(v || '未结算');
  };
  const PJ_RETURN_COLS = [
    P_COL('idx', '序号', 56, { sticky: true }),
    P_COL('returnCode', '单据号', 160, { sticky2: true, render: P_DOC('return') }),
    P_COL('date', '退货日期', 110),
    P_COL('supplier', '分供商名称', 220),
    P_COL('matBig', '物料大类', 130), P_COL('matMid', '物料中类', 140), P_COL('matSmall', '物料小类', 120),
    P_COL('matDesc', '物料描述', 200), P_COL('unit', '计量单位', 90),
    P_NUM('qty', '退货数量', 110),
    P_NUM('returnAmt', '退货金额', 120), P_NUM('returnPrice', '退货单价', 110),
    P_COL('receiveCode', '关联收货单号', 150, { render: P_DOC('receive') }), P_NUM('receiveQty', '收货数量', 110),
    P_COL('isSettled', '是否结算', 180, { render: renderReturnSettle }), P_COL('returnType', '退货类型', 130)
  ];
  const PJ_RETURN_DEF = ['idx', 'returnCode', 'date', 'supplier', 'matSmall', 'matDesc', 'unit',
    'qty', 'returnAmt', 'returnPrice', 'receiveCode', 'receiveQty', 'returnType', 'isSettled'];

  /* state4 盘点 */
  const PJ_INV_COLS = [
    P_COL('idx', '序号', 56, { sticky: true }),
    P_COL('invCode', '单据号', 180, { sticky2: true, render: P_DOC('inv') }),
    P_COL('date', '盘点日期', 110),
    P_COL('implOrg', '实施单位', 190), P_COL('invType', '盘点类型', 110), P_COL('scope', '盘点范围', 130),
    P_COL('warehouse', '库房名称', 130), P_COL('supplier', '分供商名称', 200),
    P_COL('matBig', '物料大类', 130), P_COL('matMid', '物料中类', 140), P_COL('matSmall', '物料小类', 120),
    P_COL('matDesc', '物料描述', 200), P_COL('brand', '品牌', 100),
    P_NUM('bookQty', '账面数量', 110), P_NUM('actualQty', '实有数', 110),
    P_COL('leader', '盘点组长', 160), P_COL('otherAttr', '其他采购属性', 120), P_COL('unit', '计量单位', 90)
  ];
  const PJ_INV_DEF = ['idx', 'invCode', 'date', 'implOrg', 'invType', 'scope', 'warehouse',
    'matSmall', 'matDesc', 'unit', 'bookQty', 'actualQty', 'leader'];

  /* state5 调拨 */
  const PJ_TRANSFER_COLS = [
    P_COL('idx', '序号', 56, { sticky: true }),
    P_COL('transferCode', '单据号', 170, { sticky2: true, render: P_DOC('transfer') }),
    P_COL('date', '调拨日期', 110),
    P_COL('transferType', '调拨类型', 110),
    P_COL('outOrg', '调出公司', 190), P_COL('outImpl', '调出项目实施单位', 200),
    P_COL('outProject', '调出项目', 220), P_COL('inOrg', '调入公司', 190),
    P_COL('inImpl', '调入项目实施单位', 200), P_COL('inProject', '调入项目', 220),
    P_COL('matBig', '物料大类', 130), P_COL('matMid', '物料中类', 140), P_COL('matSmall', '物料小类', 120),
    P_COL('matDesc', '物料描述', 200), P_COL('brand', '品牌', 100), P_COL('unit', '计量单位', 90),
    P_NUM('applyQty', '申请数量', 110), P_NUM('outQty', '调出发货数量', 130), P_NUM('inQty', '调入验收数量', 130),
    P_NUM('priceNoTax', '不含税单价', 120), P_NUM('amtNoTax', '不含税金额', 120), P_NUM('taxRate', '税率', 90),
    P_NUM('amtTax', '含税金额', 120), P_COL('fromOrgType', '发起单位类型', 120),
    P_COL('contractCode', '调拨合同号', 160)
  ];
  const PJ_TRANSFER_DEF = ['idx', 'transferCode', 'date', 'transferType', 'outOrg', 'outProject', 'inOrg', 'inProject',
    'matSmall', 'matDesc', 'unit', 'applyQty', 'inQty'];

  /* state6/7 闲置废旧物资处理 */
  const PJ_SCRAP_COLS = [
    P_COL('idx', '序号', 56, { sticky: true }),
    P_COL('applyCode', '单据号', 180, { sticky2: true, render: P_DOC('scrap') }),
    P_COL('assetCode', '资产编号', 150, { render: P_DOC('asset') }), P_COL('batchCode', '批次编码', 160),
    P_COL('scrapType', '废宝类型', 110),
    P_COL('matBig', '物料大类', 130), P_COL('matMid', '物料中类', 140), P_COL('matSmall', '物料小类', 120),
    P_COL('matDesc', '物料描述', 200), P_COL('unit', '计量单位', 90),
    P_NUM('qty', '处理数量', 110), P_NUM('amt', '销售金额', 120),
    P_COL('way', '处理方式', 110), P_NUM('price', '销售单价', 120),
    P_COL('buyer', '收购方', 180), P_COL('date', '处理日期', 120),
    P_NUM('estQty', '暂估数量', 110), P_COL('handler', '处理人', 100)
  ];
  const PJ_SCRAP_DEF = ['idx', 'applyCode', 'scrapType', 'matSmall', 'matDesc', 'unit',
    'qty', 'way', 'amt', 'buyer', 'date', 'handler'];

  /* state8 物资巡检（字段对照《物资巡检列表字段1 / 2.png》：巡检计划 + 整改单 + 是否索赔）
     是否索赔：无索赔为纯文本「无索赔」；有索赔直接展示索赔单号（可点查看索赔单） */
  const renderInspectClaim = function (v) {
    if (v) return P_DOC('claim')(v);
    return esc('无索赔');
  };
  const PJ_INSPECT_COLS = [
    P_COL('idx', '序号', 56, { sticky: true }),
    P_COL('planCode', '巡检计划号', 190, { sticky2: true, render: P_DOC('inspectPlan') }),
    P_COL('planType', '巡检类型', 100),
    P_COL('scope', '巡检范围', 120),
    P_COL('inspectTime', '巡检时间', 210),
    P_COL('applicant', '申请人', 100),
    P_COL('rectifyCode', '整改编号', 180, { render: P_DOC('inspectRect') }),
    P_COL('checkItem', '检查项', 130),
    P_COL('rectifyDesc', '整改项', 260),
    P_COL('rectifyUnit', '整改单位', 200),
    P_COL('rectifyDate', '整改要求完成日期', 150),
    P_COL('claimCode', '是否索赔', 150, { render: renderInspectClaim })
  ];
  const PJ_INSPECT_DEF = ['idx', 'planCode', 'planType', 'scope', 'inspectTime', 'applicant',
    'rectifyCode', 'checkItem', 'rectifyDesc', 'rectifyUnit', 'rectifyDate', 'claimCode'];

  /* 资产调拨（列表字段选择-资源+资产 state1） */

  /* 物资计划：物料小类计划数量分布（原「计划占比」汇总表已并入
     采购页签「物料小类采购详情」，此处只保留柱线图） */
  function pjPlanDist() {
    const rows = D.genPlanRows(PS.planKind);
    const m = {};
    rows.forEach(function (r) {
      if (!r.matSmall) return;
      m[r.matSmall] = (m[r.matSmall] || 0) + (r.qty || 0);
    });
    return Object.keys(m).map(function (k) { return { name: k, value: D.round(m[k], 1) }; })
      .sort(function (a, b) { return b.value - a.value; });
  }
  /* 物资验收：按物料大类统计验收单数量（笔） */
  function pjAcceptDist() {
    const rows = D.genAcceptRows();
    const m = {};
    /* 横坐标按物料小类统计验收单数量 */
    rows.forEach(function (r) { m[r.matSmall] = (m[r.matSmall] || 0) + 1; });
    return Object.keys(m).map(function (k) { return { name: k, value: m[k] }; })
      .sort(function (a, b) { return b.value - a.value; });
  }
  /* 物资使用：领用 / 退货 / 盘点 / 调拨 / 闲置废旧 五张统计图共用的小类汇总。
     金额类统一万元，盘点取数量并逐柱带各自计量单位；源行与下方对应列表同源。 */
  let PJ_USAGE_ROWS = {};
  const PJ_USAGE_METRIC = {
    pick: { key: 'amtTax', scale: 1e4, unit: '万元' },
    /* 退货金额量级只有千元，按元展示，避免万元口径全被四舍五入成 0 */
    ret: { key: 'returnAmt', scale: 1, unit: '元' },
    inv: { key: 'bookQty', scale: 1, unit: '' },
    transfer: { key: 'amtNoTax', scale: 1e4, unit: '万元' },
    scrap: { key: 'amt', scale: 1e4, unit: '万元' },
    /* 项目结算按物料小类统计含税结算金额 */
    settle: { key: 'amtTax', scale: 1e4, unit: '万元' },
    /* 物资巡检：按检查项统计整改事项（整改单条数） */
    inspect: { dim: 'checkItem', count: true, scale: 1, unit: '项' }
  };
  function pjUsageDist(kind) {
    const src = PJ_USAGE_ROWS[kind] || [];
    const cfg = PJ_USAGE_METRIC[kind] || PJ_USAGE_METRIC.pick;
    const m = {}, units = {};
    src.forEach(function (r) {
      /* 领用图按领用单位统计（含「项目部领用」，其余单位与领料列表一致）；
         退货图按退货对象（分供商，与退货列表「分供商名称」同源）；
         巡检图按检查项统计整改事项（横坐标「整改事项」）；其他图仍按物料小类 */
      const k = cfg.dim ? r[cfg.dim] : (kind === 'pick' ? r.pickUnit : kind === 'ret' ? r.supplier : r.matSmall);
      if (!k) return;
      m[k] = (m[k] || 0) + (cfg.count ? 1 : (r[cfg.key] || 0));
      units[k] = cfg.unit || r.unit || D.material.unitOf(k);
    });
    return Object.keys(m).map(function (k) {
      return { name: k, value: D.round(m[k] / cfg.scale, 2), unit: units[k] };
    }).sort(function (a, b) { return b.value - a.value; });
  }

  function materialTab(p) {
    /* 月度 / 日常计划的字段与查询条件不同：分别用独立 key 记住列设置、分页与筛选 */
    const isMonth = PS.planKind === 'month';
    const planKey = isMonth ? 'pj-plan-month' : 'pj-plan-day';
    const planAllCols = isMonth ? PJ_PLAN_MONTH_COLS : PJ_PLAN_DAY_COLS;
    const planDef = isMonth ? PJ_PLAN_MONTH_DEF : PJ_PLAN_DAY_DEF;
    const planFields = isMonth
      ? [[['计划月份'], ['物料分类'], ['物料描述'], ['月度需用计划号']],
        [['编制人'], ['编制日期']]]
      : [[['计划月份'], ['物料分类'], ['需用计划号'], ['物料描述']],
        [['物料主数据编码'], ['计划编制人'], ['审批通过日期'], ['项目名称']]];
    /* 列表数据统一按当前项目收口（组织 / 项目字段改写，见 pjScopeRows） */
    const plansAll = pjScopeRows(D.genPlanRows(PS.planKind), p);
    PJ_ROWS[planKey] = plansAll;
    const plans = pjFilterRows(planKey, plansAll);
    const planView = pjPageRows(planKey, plans);
    const planCols = D.colsOf(planKey, planAllCols, planDef);
    const pickRows = pjScopeRows(D.genPickRows(), p), returnRows = D.genReturnRows(),
      invRows = pjScopeRows(D.genInventoryRows(), p), scrapRows = D.genScrapRows();
    const inspectRows = D.genInspectRows();
    const settleRows = pjScopeRows(D.genSettleRows(30), p);
    /* 调拨台账按方向拆成 调出 / 调入 两个页签：列表只取当前方向，统计图仍看全量 */
    const transferAll = pjScopeRows(D.genTransferRows(), p);
    const transferKind = PS.transferKind === 'in' ? 'in' : 'out';
    const transferKey = 'pj-transfer-' + transferKind;
    const transferRows = transferAll.filter(function (r) {
      return r.transferType === (transferKind === 'out' ? '调出' : '调入');
    });
    const transferTabs = '<span class="dsc-tabs dsc-tabs--pill" style="margin:0 8px 0 0" data-transferkind>' +
      [['out', '调出'], ['in', '调入']].map(function (t) {
        return '<div class="dsc-tabs__item' + (transferKind === t[0] ? ' dsc-tabs__item--active' : '') +
          '" data-tkind="' + t[0] + '">' + t[1] + '</div>';
      }).join('') + '</span>';
    /* 当前方向的单位放在首行，反向单位收进展开条件 */
    const transferFields = transferKind === 'out'
      ? [['调拨日期'], ['单据号'], ['调出公司'], ['物料分类']]
      : [['调拨日期'], ['单据号'], ['调入公司'], ['物料分类']];
    const transferMore = transferKind === 'out'
      ? [['调入公司'], ['调出项目'], ['调入项目'], ['调出项目实施单位'], ['调入项目实施单位'],
        ['物料描述'], ['发起单位类型']]
      : [['调出公司'], ['调出项目'], ['调入项目'], ['调出项目实施单位'], ['调入项目实施单位'],
        ['物料描述'], ['发起单位类型']];
    /* 图表与列表同源，避免图表另取一套未按项目收口的数据 */
    PJ_USAGE_ROWS = { pick: pickRows, ret: returnRows, inv: invRows,
      transfer: transferAll, scrap: scrapRows, inspect: inspectRows, settle: settleRows };
    /* 物资使用情况：六个子区块按 tab 聚合，每个 tab = 上图 / 中查询 / 下表 */
    const usageKinds = ['pick', 'ret', 'inv', 'transfer', 'scrap', 'inspect'];
    const usageKind = usageKinds.indexOf(PS.usageKind) >= 0 ? PS.usageKind : 'pick';
    const usageTabs = '<div class="dsc-tabs pj-usage-tabs" data-usagekind>' +
      [['pick', '物资领料'], ['ret', '物资退货'], ['inv', '物资盘点'],
        ['transfer', '物资调拨'], ['scrap', '闲置废旧处理'], ['inspect', '物资巡检']].map(function (t) {
        return '<div class="dsc-tabs__item' + (usageKind === t[0] ? ' dsc-tabs__item--active' : '') +
          '" data-ukind="' + t[0] + '">' + t[1] + '</div>';
      }).join('') + '</div>';
    const usageChartCard = function (id, title, extra, series) {
      return '<div class="dsc-card u-mb-lg"><div class="dsc-card__header">' +
        '<div class="dsc-card__title">' + esc(title) + '</div>' +
        '<div class="dsc-card__extra">' + esc(extra) + '</div></div>' +
        '<div class="dsc-card__body"><div class="dsc-chart" id="' + id + '" style="height:230px"></div>' +
        '<div class="ck-legend">' +
        '<span><i style="background:#2468F2"></i>' + esc(series) + '</span>' +
        '<span><i class="ck-legend__line ck-legend__line--red"></i>占比（%）</span></div></div></div>';
    };
    const usageBlocks = {
      pick: usageChartCard('pjPickSmall', '物料领用金额分布', '按领用单位 · 金额（万元）', '领用金额（万元）') +
        pjListBlock({ title: '物资领料列表', key: 'pj-pick', rows: pickRows, last: true,
          tip: '点击单号查看领料单 / 领用对账单',
          fields: [['领料日期'], ['单据号'], ['领用单位'], ['物料分类']],
          more: [['使用部位'], ['责任人'], ['领用对账单号']] }),
      ret: usageChartCard('pjReturnDist', '物资退货金额分布', '按退货对象（分供商）', '退货金额（元）') +
        pjListBlock({ title: '物资退货列表', key: 'pj-return', rows: returnRows, last: true,
          tip: '点击退货单号查看退货单；已结算的结算单号可查看关联结算单',
          fields: [['退货日期'], ['单据号'], ['退货类型'], ['物料分类']],
          more: [['收货单号'], ['分供商名称'], ['合同'], ['结算单']] }),
      inv: usageChartCard('pjInvDist', '物资盘点数量分布', '按物料小类', '盘点数量') +
        pjListBlock({ title: '物资盘点列表', key: 'pj-inv', rows: invRows, last: true,
          tip: '点击单据号查看盘点单',
          fields: [['盘点日期'], ['单据号'], ['实施单位'], ['物料分类']],
          more: [['盘点类型'], ['盘点范围'], ['供应商'], ['库房名称'], ['合同'], ['订单编号'], ['发货单号'],
            ['收料单号'], ['领料单号']] }),
      transfer: usageChartCard('pjTransferDist', '物资调拨金额分布', '按物料小类', '调拨金额（万元）') +
        pjListBlock({ title: '物资调拨台账', key: transferKey, rows: transferRows,
          tabs: transferTabs, fields: transferFields, more: transferMore, last: true }),
      scrap: usageChartCard('pjScrapDist', '闲置废旧物资处置金额分布', '按物料小类', '处置金额（万元）') +
        pjListBlock({ title: '闲置废旧物资处理台账', key: 'pj-scrap', rows: scrapRows, last: true,
          tip: '处理方式：销售 / 销毁',
          fields: [['处理日期'], ['单据号'], ['处理方式'], ['废宝类型']],
          more: [['处理记录编号'], ['处理人'], ['供应商'], ['收购方'], ['物料分类']] }),
      inspect: usageChartCard('pjInspectDist', '物资巡检整改事项分布', '按检查项 · 整改事项（项）', '整改事项（项）') +
        pjListBlock({ title: '物资巡检列表', key: 'pj-inspect', rows: inspectRows, last: true,
          tip: '点击巡检计划号 / 整改编号 / 索赔单号查看详情',
          fields: [['巡检时间'], ['巡检计划号'], ['检查项'], ['巡检类型']],
          more: [['巡检范围'], ['申请人'], ['整改编号'], ['整改要求完成日期'], ['是否索赔']] })
    };
    /* 区块名与 Axure《项目驾驶舱 › 物资页签》的区块标题（fs=20）逐字对齐：
       物资计划情况 → 物资验收情况 → 物资使用情况 → 项目结算情况 */
    return section('物资计划情况',
      '<div class="dsc-card u-mb-lg"><div class="dsc-card__header">' +
      '<div class="dsc-card__title">物料小类计划占比情况</div>' +
      '<div class="dsc-card__extra">按物料小类 · 计划数量与占比</div></div>' +
      '<div class="dsc-card__body"><div class="dsc-chart" id="pjPlanMix" style="height:230px"></div>' +
      '<div class="ck-legend">' +
      '<span><i style="background:#2468F2"></i>计划数量</span>' +
      '<span><i class="ck-legend__line ck-legend__line--red"></i>占比（%）</span></div></div></div>' +
      pjFilter(planFields[0], planFields[1], undefined, planKey) +
      '<div class="dsc-card u-mb-lg">' +
      '<div class="dsc-card__header"><div class="dsc-card__title">需用计划列表</div>' +
      '<div class="dsc-card__extra"><span class="dsc-tabs dsc-tabs--pill" style="margin:0" data-plankind>' +
      [['month', '月度计划'], ['day', '日常计划']].map(function (k) {
        return '<div class="dsc-tabs__item' + (PS.planKind === k[0] ? ' dsc-tabs__item--active' : '') +
          '" data-pk="' + k[0] + '">' + k[1] + '</div>';
      }).join('') + '</span>' +
      D.colGear('data-pj-cols="' + planKey + '"',
        '设置列：' + (isMonth ? '月度' : '日常') + '需用计划列表（字段选择）') + '</div></div>' +
      D.table({
        cols: planCols,
        rows: planView.rows.map(function (r, i) { return Object.assign({ idx: planView.start + i + 1 }, r); }),
        maxHeight: 420, foot: pjPager(planKey, planView)
      }) + (plans.length ? '' : '<div class="dsc-table__footnote">没有符合筛选条件的记录，请调整条件后重新查询</div>') +
      '</div>') +
      section('物资验收情况',
        '<div class="dsc-card u-mb-lg"><div class="dsc-card__header">' +
        '<div class="dsc-card__title">物资验收单分布</div>' +
        '<div class="dsc-card__extra">按物料小类 · 验收单数量与占比</div></div>' +
        '<div class="dsc-card__body"><div class="dsc-chart" id="pjAcceptDist" style="height:230px"></div>' +
        '<div class="ck-legend">' +
        '<span><i style="background:#2468F2"></i>验收单数量（笔）</span>' +
        '<span><i class="ck-legend__line ck-legend__line--red"></i>占比（%）</span></div></div></div>' +
        pjListBlock({ title: '物资验收列表', key: 'pj-accept', rows: pjScopeRows(D.genAcceptRows(), p), last: true,
          tip: '收验货 → 收料单据链路',
          fields: [['验收日期'], ['分供商名称'], ['物料分类'], ['使用部位']],
          more: [['验收单号'], ['结算类型'], ['业务类型'], ['责任人']] })) +
      section('物资使用情况', usageTabs + usageBlocks[usageKind]) +
      section('项目结算情况',
        '<div class="dsc-card u-mb-lg"><div class="dsc-card__header">' +
        '<div class="dsc-card__title">项目结算金额分布</div>' +
        '<div class="dsc-card__extra">按物料小类 · 金额（万元）</div></div>' +
        '<div class="dsc-card__body"><div class="dsc-chart" id="pjSettleDist" style="height:230px"></div>' +
        '<div class="ck-legend">' +
        '<span><i style="background:#2468F2"></i>结算金额（万元）</span>' +
        '<span><i class="ck-legend__line ck-legend__line--red"></i>占比（%）</span></div></div></div>' +
        pjListBlock({ title: '项目结算明细列表', key: 'pj-settle', rows: settleRows, last: true,
          fields: [['结算日期'], ['单据号'], ['供应商'], ['物料分类']],
          more: [['合同'], ['合同签订日期'], ['是否办理总结算'], ['结算单状态']],
          height: 420 }));
  }

  /* 分供商页签：KPI / TOP10 / 中标签约转化 / 履约分布 / 资源履约质量表（对齐 Axure） */

  D.projectLists['pj-plan-month'] = { cols: PJ_PLAN_MONTH_COLS, def: PJ_PLAN_MONTH_DEF, title: '月度需用计划列表' };
  D.projectLists['pj-plan-day'] = { cols: PJ_PLAN_DAY_COLS, def: PJ_PLAN_DAY_DEF, title: '日常需用计划列表' };
  D.projectLists['pj-accept'] = { cols: PJ_ACCEPT_COLS, def: PJ_ACCEPT_DEF, title: '物资验收列表' };
  D.projectLists['pj-pick'] = { cols: PJ_PICK_COLS, def: PJ_PICK_DEF, title: '物资领料列表' };
  D.projectLists['pj-return'] = { cols: PJ_RETURN_COLS, def: PJ_RETURN_DEF, title: '物资退货列表' };
  D.projectLists['pj-inv'] = { cols: PJ_INV_COLS, def: PJ_INV_DEF, title: '物资盘点列表' };
  D.projectLists['pj-transfer-out'] = { cols: PJ_TRANSFER_COLS, def: PJ_TRANSFER_DEF, title: '物资调拨台账（调出）' };
  D.projectLists['pj-transfer-in'] = { cols: PJ_TRANSFER_COLS, def: PJ_TRANSFER_DEF, title: '物资调拨台账（调入）' };
  D.projectLists['pj-scrap'] = { cols: PJ_SCRAP_COLS, def: PJ_SCRAP_DEF, title: '闲置废旧物资处理台账' };
  D.projectLists['pj-inspect'] = { cols: PJ_INSPECT_COLS, def: PJ_INSPECT_DEF, title: '物资巡检列表' };
  D.projectLists['pj-settle'] = { cols: PJ_SETTLE_COLS, def: PJ_SETTLE_DEF, title: '项目结算明细列表' };
  D.projectShared.pjPlanDist = pjPlanDist;
  D.projectShared.pjAcceptDist = pjAcceptDist;
  D.projectShared.pjUsageDist = pjUsageDist;
  D.projectTabs.material = materialTab;
})(window.APP);
