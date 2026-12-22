/* ============================================================
   数据层 · 明细行生成器
   自 data.js 拆出；复用 D.__dataKit 随机/格式化工具与 D.* 基础字典数据
   ============================================================ */
window.APP = window.APP || {};

(function (D) {
  'use strict';
  const K = D.__dataKit;
  const pick = K.pick, between = K.between, round = K.round, seedRand = K.seedRand;
  const settleDocNo = K.settleDocNo, ASSET_NAMES = K.ASSET_NAMES, assetQty = K.assetQty;

  /* ============================================================
     明细行生成
     ============================================================ */
  function genRows(n, build, seed) {
    const rnd = seedRand(seed);
    const out = [];
    for (let i = 0; i < n; i++) out.push(build(i, rnd));
    return out;
  }
  D.__dataKit.genRows = genRows;

  /* --- 合同明细（附录 B） --- */
  const CONTRACT_NAME_SEED = ['塔吊租赁（二标段）', '钢筋采购', '商品混凝土采购', '模板及方木采购',
    '电线电缆采购', '幕墙工程专业分包', '消防工程', '临建精装修工程', '机电安装工程', '土方开挖工程',
    '桩基工程', '钢结构加工制作', '市政道路工程', '园区景观绿化', '智能化系统工程', '二次结构及粗装修'];
  D.genContractRows = function (n, filter, project, year) {
    const y = year || 2026;
    /* 单号年份随数据年份回退：2026 行保持原编号，2025 历史行改用上一年前缀，
       跨年区间合并时不会出现两套完全相同的合同编号 */
    const codeBase = 20250000 - (2026 - y) * 10000;
    const treasuryBase = 202600000 - (2026 - y) * 100000;
    const sourceBase = 20260000 - (2026 - y) * 10000;
    return genRows(n || 60, function (i, rnd) {
      /* project：项目驾驶舱传入当前项目，所有合同行都落在该项目上；
         不传时保持原行为（报表页跨项目样本） */
      const p = project || pick(rnd, D.projects);
      const sm = pick(rnd, D.material.small);
      const qty = between(rnd, 12, 8600, 2);
      const price = between(rnd, 6.5, 4800, 2);
      const amt = round(qty * price);
      const taxRate = pick(rnd, [13, 9, 6, 3]);
      const amtNoTax = round(amt / (1 + taxRate / 100));
      const accepted = round(amt * between(rnd, 0.05, 0.98));
      const settled = round(accepted * between(rnd, 0.1, 0.95));
      const shouldPay = round(settled * between(rnd, 0.5, 1));
      const paid = round(shouldPay * between(rnd, 0.12, 1));
      return {
        name: pick(rnd, CONTRACT_NAME_SEED) + '合同',
        code: 'HT-' + (codeBase + i * 13),
        suppCode: rnd() > 0.7 ? 'BC-' + (1000 + i) : '—',
        treasuryCode: 'SK' + (treasuryBase + i * 31),
        status: rnd() > 0.12 ? '已生效' : pick(rnd, ['草稿', '审批中', '已终止']),
        type: pick(rnd, D.DICT.contractRowTypes),
        category: pick(rnd, D.DICT.contractCategories),
        source: pick(rnd, ['招标', '询比价', '单一来源', '框架协议']),
        sourceCode: 'ZB-' + (sourceBase + i * 29),
        tpl: pick(rnd, ['物资采购标准模板A', '分包合同标准模板', '设备采购模板B', '租赁合同模板']),
        owner: (p.subOrg || p.org) + '项目部',
        priceType: pick(rnd, ['固定价', '浮动价', '暂估价']),
        isStandard: rnd() > 0.4 ? '是' : '否',
        partyA: '中国建筑第八工程局有限公司',
        partyB: pick(rnd, D.suppliers).name,
        belong: p.org,
        org2: p.org, org3: p.subOrg, project: p.name, projectCode: p.code,
        pType: p.type, pStatus: p.status,
        area: p.area, addr: p.city + '·' + p.name.slice(0, 10),
        dept: pick(rnd, ['物资管理部', '采购管理部', '商务管理部', '工程管理部']),
        signDate: y + '-0' + (1 + Math.floor(rnd() * 9)) + '-' + String(1 + Math.floor(rnd() * 27)).padStart(2, '0'),
        createDate: y + '-0' + (1 + Math.floor(rnd() * 9)) + '-' + String(1 + Math.floor(rnd() * 27)).padStart(2, '0'),
        reconDate: y + '-0' + (2 + Math.floor(rnd() * 8)) + '-' + String(1 + Math.floor(rnd() * 27)).padStart(2, '0'),
        settleCycle: pick(rnd, ['月结30天', '月结60天', '季度结算', '节点结算']),
        trade: pick(rnd, ['FOB', 'CIF', 'EXW', '—']),
        transport: pick(rnd, ['供方送货', '需方自提', '第三方物流']),
        fundFlow: pick(rnd, ['支出', '收入']),
        creator: pick(rnd, D.DICT.people.docs),
        agent: pick(rnd, D.DICT.people.extended),
        rowType: pick(rnd, ['主材', '辅材', '设备', '周转材料']),
        brand: pick(rnd, ['宝武', '沙钢', '海螺', '鞍钢', '马钢', '—']),
        otherAttr: pick(rnd, ['—', '甲供', '甲控', '乙供']),
        floatType: pick(rnd, ['—', '随市场价', '随指数', '随汇率']),
        floatLink: pick(rnd, ['—', '到货月', '结算月', '下单月']),
        floatSys: pick(rnd, ['—', '我的钢铁网', '卓创资讯', 'wind']),
        floatArea: pick(rnd, ['—', p.city]),
        floatTime: pick(rnd, ['—', '当月均价', '上月均价', '当日价']),
        floatPct: between(rnd, -3, 3, 3), floatVal: between(rnd, -60, 60, 2), estPrice: round(price),
        matBig: D.material.big[Math.floor(rnd() * D.material.big.length)],
        matMid: D.material.mid[Math.floor(rnd() * D.material.mid.length)],
        matSmall: sm, matCode: 'WL' + (100000 + Math.floor(rnd() * 899999)),
        matDesc: sm + '（' + pick(rnd, ['国标', '行标', '企标']) + '）',
        qty: qty, unit: D.material.unitOf(sm),
        priceTax: round(price), amtTax: amt, taxRate: taxRate,
        priceNoTax: round(price / (1 + taxRate / 100)), amtNoTax: amtNoTax, taxAmt: round(amt - amtNoTax),
        inPriceTax: round(price * between(rnd, 1.02, 1.18)), inAmtTax: round(amt * between(rnd, 1.02, 1.18)), inTaxRate: taxRate,
        inPriceNoTax: round(price * between(rnd, 1.0, 1.15)), inAmtNoTax: round(amtNoTax * between(rnd, 1.0, 1.15)),
        costPriceTax: round(price * between(rnd, 0.88, 1.0)), costAmtTax: round(amt * between(rnd, 0.88, 1.0)), costTaxRate: taxRate,
        costPriceNoTax: round(price * between(rnd, 0.86, 0.99)), costAmtNoTax: round(amtNoTax * between(rnd, 0.86, 0.99)),
        costDown: between(rnd, 3.2, 12.8), bargainDown: between(rnd, 1.8, 9.4), benefit: between(rnd, 18.5, 52.4),
        hostPriceTax: round(price * between(rnd, 1.0, 1.06)),
        orderAmt: round(amt * between(rnd, 0.3, 1)), orderPct: between(rnd, 30, 100),
        acceptAmt: accepted, acceptPct: between(rnd, 20, 98),
        settleAmt: settled, settlePct: between(rnd, 10, 92), payPct: between(rnd, 12, 100),
        shouldPay: shouldPay, paidAmt: paid, unpaidAmt: round(shouldPay - paid)
      };
    }).filter(function (r) { return filter ? filter(r) : true; });
  };

  /* --- 物资结算明细（附录 D） --- */
  /* 结算周期区间：以结算月份为结束月，取上月 16 日 ~ 当月 15 日（样例 2026-11-16~2026-12-15） */
  function settleCycleOf(ym) {
    const yy = +ym.slice(0, 4), mm = +ym.slice(5, 7);
    const py = mm === 1 ? yy - 1 : yy, pm = mm === 1 ? 12 : mm - 1;
    return py + '-' + String(pm).padStart(2, '0') + '-16~' + yy + '-' + String(mm).padStart(2, '0') + '-15';
  }
  D.genSettleRows = function (n, filter, year) {
    const y = year || 2026;
    const docBase = 202600000 - (2026 - y) * 100000;
    const orderBase = 20260000 - (2026 - y) * 10000;
    return genRows(n || 60, function (i, rnd) {
      const p = pick(rnd, D.projects);
      const sm = pick(rnd, D.material.small);
      const qty = between(rnd, 5, 5600, 2);
      const price = between(rnd, 8, 4200, 2);
      const amt = round(qty * price);
      const taxRate = pick(rnd, [13, 9, 6, 3]);
      const amtNoTax = round(amt / (1 + taxRate / 100));
      const contractAmt = round(amt * between(rnd, 2, 12));
      const ordered = round(contractAmt * between(rnd, 0.2, 0.95));
      const settled = round(ordered * between(rnd, 0.2, 0.95) + amt);
      const settleKind = ['物资', '混凝土', '租赁', '资产'][i % 4];
      /* 关联信息：退货单（每 3 行 1 条，样例 TH-20261215-08104）、索赔单（每 4 行 1 条，样例 SP20261109-667）、
         费用调整原因取四类（资金费用 / 补充协议价差 / 结算议价 / 其他费用），每 6 行循环，无调整为「—」 */
      const returnCode = i % 3 === 1
        ? 'TH-20261215-' + String(8104 + ((i - 1) / 3) * 21).padStart(5, '0') : '';
      const claimCode = i % 4 === 2
        ? 'SP20261109-' + String(667 + ((i - 2) / 4) * 14).padStart(3, '0') : '';
      const feeAdj = [
        { reason: '资金费用', amt: -3200 },
        { reason: '', amt: '' },
        { reason: '补充协议价差', amt: -5600 },
        { reason: '结算议价', amt: 1800 },
        { reason: '其他费用', amt: -2400 },
        { reason: '', amt: '' }
      ][i % 6];
      /* 结算类型 / 结算周期按新口径取值；仍按原顺序消耗 4 次 RNG（分供商 + 被替换的三个随机字段），
         保证后续金额、物料等随机数据序列不变 */
      const supplierName = pick(rnd, D.suppliers).name;
      pick(rnd, ['月度结算', '总结算', '临时结算', '退料结算']);
      const settleStatusVal = pick(rnd, ['待提交', '审批中', '已生效', '已作废']);
      const settleMonthRaw = pick(rnd, D.months12);
      pick(rnd, ['月结30天', '月结60天', '季度结算']);
      /* 首行结算月份固定为 12 月，使结算周期首行保持样例 2026-11-16~2026-12-15 */
      const settleMonthVal = i === 0 ? y + '-12'
        : (y === 2025 ? '2025-' + settleMonthRaw.slice(5) : settleMonthRaw);
      const settleCycleVal = settleCycleOf(settleMonthVal);
      return {
        settleCode: settleDocNo(settleKind, Math.floor(i / 4)),
        org2: p.org, org3: p.subOrg, project: p.name, supplier: supplierName,
        /* 领料单位：与资源管理同步的劳务 / 专业分包分供商，按行序稳定轮转，不额外消耗 RNG */
        pickUnit: D.subcontractSuppliers.length
          ? D.subcontractSuppliers[i % D.subcontractSuppliers.length].name : '—',
        /* 报表筛选用的项目字段：此前查询条件里有 org / 项目属性 / 日期，
           行上却没有对应字段，applyConds 会把条件当作「不参与过滤」放行 */
        org: p.org + '|' + (p.subOrg || ''),
        pType: p.type, pFormat: p.format, pStatus: p.status, pMode: p.mode,
        area: p.area + '|' + p.city,
        finishDate: y + '-' + String(1 + i % 9).padStart(2, '0') + '-' +
          String(1 + (i * 3) % 27).padStart(2, '0'),
        signDate: (y - 1) + '-' + String(1 + i % 9).padStart(2, '0') + '-' +
          String(1 + (i * 5) % 27).padStart(2, '0'),
        /* 结算类型取值与结算单号前缀一致：物资 / 混凝土 / 租赁 / 资产 */
        settleType: settleKind,
        agent: D.DICT.people.managers5[i % 5],
        settleStatus: settleStatusVal,
        settleMonth: settleMonthVal,
        settleCycle: settleCycleVal,
        detailType: pick(rnd, ['正常结算', '退货结算', '领料结算', '调拨结算']),
        docCode: 'DJ' + (orderBase + i * 23),
        acceptCode: 'QC-20261215-' + String(8528 + i * 13).padStart(5, '0'),
        deliverCode: 'DL-20261215-' + String(733052 + i * 113),
        date: y + '-0' + (1 + Math.floor(rnd() * 9)) + '-' + String(1 + Math.floor(rnd() * 27)).padStart(2, '0'),
        /* 合同号样例 中建八局10000002026195006003（20 位数字，后续行末位递增） */
        contractCode: '中建八局100000020261950' + String(6003 + i).padStart(5, '0'),
        returnCode: returnCode,
        claimCode: claimCode,
        feeAdjReason: feeAdj.reason,
        feeAdjAmt: feeAdj.amt,
        orderCode: 'PO-20261215-' + String(489453 + i * 137),
        receiveCode: 'GR-20261214-' + String(58856 + i * 17),
        pickCode: 'SR-20261215-' + String(97118 + i * 13),
        matBig: D.material.big[Math.floor(rnd() * D.material.big.length)],
        matMid: D.material.mid[Math.floor(rnd() * D.material.mid.length)],
        matSmall: sm, matCode: 'WL' + (100000 + Math.floor(rnd() * 899999)),
        matDesc: sm + '（' + pick(rnd, ['国标', '行标', '企标']) + '）',
        brand: pick(rnd, ['宝武', '沙钢', '海螺', '鞍钢', '马钢', '—']),
        unit: D.material.unitOf(sm), qty: qty,
        priceTax: round(price), amtTax: amt, taxRate: taxRate,
        priceNoTax: round(price / (1 + taxRate / 100)), amtNoTax: amtNoTax, taxAmt: round(amt - amtNoTax),
        contractAmt: contractAmt, orderedAmt: ordered,
        settledAmt: settled, unsettledAmt: round(contractAmt - settled),
        inPriceTax: round(price * between(rnd, 1.02, 1.18)), inAmtTax: round(amt * between(rnd, 1.02, 1.18)),
        inTaxRate: taxRate, inPriceNoTax: round(price * between(rnd, 1.0, 1.15)), inAmtNoTax: round(amtNoTax * between(rnd, 1.0, 1.15)),
        costPriceTax: round(price * between(rnd, 0.88, 1.0)), costAmtTax: round(amt * between(rnd, 0.88, 1.0)),
        costTaxRate: taxRate, costPriceNoTax: round(price * between(rnd, 0.86, 0.99)), costAmtNoTax: round(amtNoTax * between(rnd, 0.86, 0.99)),
        costDown: between(rnd, 3.2, 12.8), bargainDown: between(rnd, 1.8, 9.4), benefit: between(rnd, 18.5, 52.4)
      };
    }).filter(function (r) { return filter ? filter(r) : true; });
  };

  /* --- 资产明细（附录 E） --- */
  D.genAssetRows = function (n, filter, year) {
    const y = year || 2026;
    return genRows(n || 40, function (i, rnd) {
      const p = pick(rnd, D.projects);
      const ac = D.ASSET_CATEGORIES[i % D.ASSET_CATEGORIES.length];
      const total = Math.floor(between(rnd, 20, 860, 0));
      const using = Math.floor(total * between(rnd, 0.4, 0.9));
      const idle = Math.floor((total - using) * between(rnd, 0.2, 0.8));
      const repair = Math.floor((total - using - idle) * between(rnd, 0.2, 0.9));
      const scrap = Math.max(0, total - using - idle - repair);
      const sub = ac.subs[(i * 3 + 1) % ac.subs.length];
      /* 资产属性 = 固定 / 非固定；来源类型 = 采购 / 调拨（仅调拨有调拨单） */
      const attr = pick(rnd, [D.DICT.assetAttrs[0], D.DICT.assetAttrs[0], D.DICT.assetAttrs[1]]);
      const sourceType = pick(rnd, [D.DICT.assetSourceTypes[0], D.DICT.assetSourceTypes[0],
        D.DICT.assetSourceTypes[0], D.DICT.assetSourceTypes[1]]);
      const transferType = sourceType === '调拨' ? pick(rnd, D.DICT.assetTransferDirections) : '—';
      const transferDate = sourceType === '调拨'
        ? y + '-0' + (1 + Math.floor(rnd() * 9)) + '-' + String(1 + Math.floor(rnd() * 27)).padStart(2, '0')
        : '—';
      const acceptPrefix = attr === '固定' ? 'GZYS-' + y + '-' : 'FGZYS-' + y + '-';
      const qu = assetQty(i, sub);
      const row = {
        org2: p.org, org3: p.subOrg, implOrg: p.org, project: p.name,
        /* 资产编码规则：PC-YYYYMMDD-########（中段日期，后段 8 位流水）；编码年份 = 购置年 */
        assetCode: 'PC-' + (y - 1) + String(1 + i % 9).padStart(2, '0') + String(1 + (i * 7) % 28).padStart(2, '0') +
          '-' + String(235573 + i * 37).padStart(8, '0'),
        batchCode: 'PC' + ((y === 2025 ? 202500 : 202600) + i * 7),
        origCode: rnd() > 0.6 ? 'ZC' + (202500000 + i * 41) : '—',
        category: pick(rnd, D.DICT.assetLedgerCategories),
        subCategory: pick(rnd, ['临建设施', '办公设备', '生活设施', '施工机械', '测量仪器']),
        brand: pick(rnd, ['三一', '中联', '徐工', '柳工', '卡特', '—']),
        attr: attr,
        desc: ASSET_NAMES[sub] || sub,
        qty: qu.qty, unit: qu.unit,
        sourceType: sourceType,
        sourceOrg: pick(rnd, D.orgs).name,
        location: p.city + '·' + pick(rnd, D.DICT.assetLocations),
        keeper: p.org + '物资部',
        keeperUser: pick(rnd, D.DICT.people.extended),
        user: pick(rnd, D.DICT.people.core),
        buyAmt: between(rnd, 120, 3800, 1), assetAmt: between(rnd, 60, 4200, 1),
        depAmt: between(rnd, 30, 960, 1), disposeAmt: between(rnd, 6, 320, 1),
        assetCount: total, usingCount: using, idleCount: idle, repairCount: repair, scrapCount: scrap,
        acceptStatus: pick(rnd, D.DICT.assetAcceptStatuses),
        /* 验收单编号：固定资产 GZYS-YYYY-#######，非固定资产 FGZYS-YYYY-####### */
        acceptCode: acceptPrefix + String(676 + i * 31).padStart(7, '0'),
        acceptDate: y + '-0' + (1 + Math.floor(rnd() * 9)) + '-' + String(1 + Math.floor(rnd() * 27)).padStart(2, '0'),
        invStatus: pick(rnd, D.DICT.assetInvStatuses),
        /* 资产盘点：同一资产可多次盘点，方案编号 1~4 个；ZCPD-YYYYMMDD-########。
           多值在报表里按「物料小类」样式展示（最多 3 项 + 省略号气泡） */
        invPlanCode: Array.from({ length: 1 + i % 4 }, function (_, k) {
          return 'ZCPD-' + y +
            String(1 + (i * 3 + k * 2) % 9).padStart(2, '0') +
            String(1 + (i * 7 + k * 5) % 28).padStart(2, '0') +
            '-' + String(3300 + i * 170 + k * 13).padStart(8, '0');
        }),
        invDate: y + '-0' + (1 + Math.floor(rnd() * 9)) + '-' + String(1 + Math.floor(rnd() * 27)).padStart(2, '0'),
        /* 调拨单：仅来源类型为「调拨」时有值；编号 ZCDB-YYYY-####### */
        transferCode: sourceType === '调拨' ? 'ZCDB-' + y + '-' + String(8747 + i * 13).padStart(7, '0') : '—',
        transferType: transferType,
        transferDate: transferDate,
        /* 报表筛选用的行字段：实施单位（二级|三级）、项目属性、统计日期。
           此前这些条件只在筛选条里，行上没有对应字段，查询被 applyConds 当作"不参与过滤"放行 */
        org: p.org + '|' + (p.subOrg || ''),
        pType: p.type, pFormat: p.format, pStatus: p.status, pMode: p.mode,
        pArea: p.area + '|' + p.city,
        date: y + '-0' + (1 + Math.floor(rnd() * 9)) + '-' + String(1 + Math.floor(rnd() * 15)).padStart(2, '0'),
        /* 资产台账筛选用的状态字段（原先只有是否验收/盘点/调拨，没有「资产状态」「是否处置」） */
        assetStatus: pick(rnd, [D.DICT.assetStatuses[0], D.DICT.assetStatuses[0], D.DICT.assetStatuses[0],
          D.DICT.assetStatuses[1], D.DICT.assetStatuses[1], D.DICT.assetStatuses[3], D.DICT.assetStatuses[2]]),
        disposed: pick(rnd, ['是', '否', '否']),
        /* 资产数据报表 / 看板共用的 11 类口径；category / subCategory 保留给项目驾驶舱资产台账 */
        assetCat: ac.name,
        assetSubCat: sub
      };
      /* 处置信息 = 处置单号：已处置（disposed = 是）的资产才有，编号规则同资产处置台账 CZ-2026#####；
         在对象构造之后派生，不改变随机序列（否则会影响后续行数据） */
      row.disposeCode = row.disposed === '是' ? 'CZ-' + (202600000 + i * 47) : '—';
      return row;
    }, year === 2025 ? 7201 : 0).filter(function (r) { return filter ? filter(r) : true; });
  };

  /* --- 分供商资源明细 / 合作分析（附录 F） --- */
  /* 分供商分类 / 经营类型按行序轮转的加权样本：避免 30 行在 10 个分类上完全等量，
     也避免按 seedRand 首个输出全部落到同一分类（项目资源页单项目图表需要真实分布） */
  const SUP_CAT_PATTERN = ['物资供应类', '专业分包类', '物资供应类', '劳务分包类', '物资供应类',
    '设备供应类', '专业分包类', '物资供应类', '专业服务类', '租赁服务类'];
  const SUP_OPERATE_PATTERN = ['生产商', '代理商', '生产商', '经销商', '生产商',
    '其他', '生产商', '代理商', '生产商', '经销商'];
  D.genSupplierRows = function (n, filter, year) {
    const y = year || 2026;
    /* 2025 年样例用独立种子：避免与 2026 行完全同值，历史快照才有区分度 */
    return genRows(n || 60, function (i, rnd) {
      const p = pick(rnd, D.projects);
      const s = pick(rnd, D.suppliers);
      const winAmt = between(rnd, 120, 26000, 1);
      const winCount = Math.floor(between(rnd, 1, 28, 0));
      const contractCount = Math.floor(between(rnd, 1, 42, 0));
      /* 签约份数拆成框架协议 + 执行合同，两者之和 = 合计份数 */
      const frameCount = Math.floor(contractCount * (0.25 + (i % 4) * 0.1));
      const execCount = contractCount - frameCount;
      /* 反向评价结果（值集 + 对应分数，按行序确定，不消耗 RNG）与提述次数 */
      const revPat = ['非常满意', '较满意', '非常满意', '基本满意', '非常满意',
        '较满意', '不满意', '非常满意', '较满意', '基本满意'];
      const revBase = { '非常满意': 90, '较满意': 80, '基本满意': 70, '不满意': 60 };
      const revName = revPat[i % revPat.length];
      const revScore = D.round(revBase[revName] + ((i * 7) % 10) * 0.9, 1);
      return {
        org2: p.org, org3: p.subOrg, project: p.name,
        /* 日期落在对应统计期内（2026 默认 / 2025 历史样例），供资源报表时间筛选 */
        date: y + '-' + String(1 + (i * 3) % 8).padStart(2, '0') + '-' +
          String(1 + (i * 7) % 27).padStart(2, '0'),
        name: s.name, code: s.code,
        cat: SUP_CAT_PATTERN[i % SUP_CAT_PATTERN.length],
        operateType: SUP_OPERATE_PATTERN[i % SUP_OPERATE_PATTERN.length],
        grade: s.grade,
        score: s.credit != null ? s.credit : 80,
        reverseEval: revName,
        reverseScore: revScore,
        mentionCount: (i * 3) % 5,
        bidCount: winCount + 2 + ((i * 5) % 13), winCount: winCount, winAmt: winAmt,
        signCount: contractCount,
        frameCount: frameCount, execCount: execCount,
        contractAmt: between(rnd, 120, 26000, 1),
        perfProjCount: 1,
        banCount: Math.floor(between(rnd, 0, 2, 0)), badCount: Math.floor(between(rnd, 0, 5, 0)),
        perfAmt: round(winAmt * between(rnd, 0.3, 1.05), 1),
        matMid: D.material.mid[i % D.material.mid.length],
        /* Axure「资源+资产 › 分供商履约」的其余字段 */
        matBig: D.material.big[i % D.material.big.length],
        matSmall: D.material.small[(i * 3) % D.material.small.length],
        matCode: 'WL' + (100000 + i * 211),
        matDesc: s.cat + '供应（' + ['国标', '行标', '企标'][i % 3] + '）',
        claimCount: Math.floor(between(rnd, 0, 5, 0)),
        badReturnCount: Math.floor(between(rnd, 0, 4, 0))
      };
    }, year === 2025 ? 6201 : 0).filter(function (r) { return filter ? filter(r) : true; }).map(function (r) {
      /* 资源履约质量表用：支付金额 / 履约率 / 评价得分（原先列定义有这三列，行上没有字段） */
      r.payAmt = round(r.perfAmt * (0.78 + (r.winCount % 5) * 0.04), 1);
      r.perfRate = r.contractAmt ? D.round(Math.min(100, r.perfAmt / r.contractAmt * 100), 2) : 0;
      r.payRate = r.perfAmt ? D.round(Math.min(100, r.payAmt / r.perfAmt * 100), 2) : 0;
      return r;
    });
  };

  /* --- 资源数据报表 · 资源数据明细（按项目汇总，列集对齐 Axure「资源数据明细」） --- */
  D.genResourceRows = function (n, year) {
    const list = D.projects.slice(0, n || 80);
    const y = year || 2026;
    /* 2025 历史样例整体略低于 2026：数量按 0.9、履约额按 0.86 缩放，避免两年数据一模一样 */
    const hist = year === 2025 ? { cnt: 0.9, amt: 0.86 } : { cnt: 1, amt: 1 };
    return list.map(function (p, i) {
      const o = D.orgMap[p.org];
      const res = (o && o.res) || D.orgs[i % D.orgs.length].res;
      const k = 0.35 + (i * 7 % 45) / 100;         // 项目占本单位资源量的比例
      const q = function (v) { return Math.max(0, Math.round(v * k * hist.cnt)); };
      /* 金额列：res.perf / perfQuality 以亿元计（与资源管理看板的履约额口径一致）→ 换算为万元 */
      const perfCnt = q(res.perfCnt);
      const perf = round(res.perf * k * hist.amt * 1e4, 1);
      return {
        org2: p.org, org3: p.subOrg, project: p.name,
        date: y + '-' + String(1 + (i * 3) % 8).padStart(2, '0') + '-' +
          String(1 + (i * 7) % 27).padStart(2, '0'),
        onStock: q(res.onStock), quality: q(res.quality), quit: q(res.quit),
        bad: q(res.bad), newIn: q(res.newIn), active: q(res.active),
        win: q(res.win), sign: q(res.sign), perfCnt: perfCnt, alt: q(res.alt),
        perf: perf, perfQuality: round(res.perfQuality * k * hist.amt * 1e4, 1),
        avgPerf: round(perf / (perfCnt || 1), 1)
      };
    });
  };
})(window.APP);
