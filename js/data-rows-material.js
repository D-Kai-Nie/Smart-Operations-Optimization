/* ============================================================
   数据层 · 项目驾驶舱物资生命周期 / 调拨 / 结算价明细生成器
   自 data-rows.js 拆出；复用 D.__dataKit 工具与 D.* 基础字典数据
   ============================================================ */
window.APP = window.APP || {};

(function (D) {
  'use strict';
  const K = D.__dataKit;
  const pick = K.pick, between = K.between, round = K.round, settleDocNo = K.settleDocNo, genRows = K.genRows;

  /* --- 项目驾驶舱 · 物资全生命周期 --- */
  D.genPlanRows = function (kind) {
    return genRows(12, function (i, rnd) {
      const sm = D.material.small[i * 4 % D.material.small.length];
      /* 计划月份以 2026-12 为主（参考图口径），少量 2026-11 便于验证月份筛选；
         编制 / 审批日期与计划月份保持一致 */
      const planMonth = i % 6 === 5 ? '2026-11' : '2026-12';
      return {
        /* 单号格式对齐「月度 / 日常需用计划」参考图：YD- / RC- 前缀 */
        planCode: kind === 'month'
          ? 'YD-20261207' + String(102257 + i)
          : 'RC-20261209' + String(100000 + i * 13),
        project: '',
        matBig: D.material.big[i % D.material.big.length],
        matMid: D.material.mid[i % D.material.mid.length],
        matSmall: sm,
        qty: +(60 + i * 18.6).toFixed(2), unit: D.material.unitOf(sm),
        needDate: planMonth + '-' + String(1 + i % 27).padStart(2, '0'),
        part: ['主体结构', '基础工程', '装饰装修', '机电安装', '室外工程'][i % 5],
        status: i % 4 === 0 ? '已完成' : (i % 4 === 1 ? '编制中' : (i % 4 === 2 ? '已下达' : '已关闭')),
        quoted: i % 3 === 0 ? '否' : '是',
        /* Axure「物资页签 › 需用计划列表」的其余字段 */
        planMonth: planMonth,
        matCode: 'WL' + (100000 + i * 137), matDesc: sm + '（' + ['国标', '行标', '企标'][i % 3] + '）',
        checkQty: +(58 + i * 17.4).toFixed(2),
        autoPlan: i % 3 === 0 ? '是' : '否',
        pickUnit: ['一分公司', '二分公司', '安装分公司', '装饰分公司'][i % 4],
        madeDate: planMonth + '-' + String(2 + i % 25).padStart(2, '0'),
        maker: D.DICT.people.docs[i % 4],
        /* 日常计划参考图的审批 / 编制人信息，月度计划不展示但保留为可选字段 */
        approveDate: planMonth + '-' + String(5 + i % 20).padStart(2, '0') + ' 10:' +
          String(20 + i % 40).padStart(2, '0'),
        empNo: '500A08' + String(5 + i).padStart(2, '0'),
        remark: ''
      };
    });
  };

  D.genAcceptRows = function () {
    const types = ['物资', '混凝土', '租赁', '资产'];
    return genRows(12, function (i, rnd) {
      /* 验收单按 7 个物料小类轮转，保证小类分布图有真实的 2/1 笔差异，而不是 12 个单例 */
      const sm = D.material.small[(i % 7) * 8];
      const detailType = types[i % 4];
      return {
        acceptCode: 'QC-20261215-' + String(8528 + i * 13).padStart(5, '0'),
        orderCode: 'PO-20261215-' + String(489453 + i * 137),
        deliverCode: 'DL-20261215-' + String(733052 + i * 113),
        receiveCode: 'GR-20261214-' + String(58856 + i * 17),
        supplier: D.suppliers[i % D.suppliers.length].name,
        matSmall: sm, unit: D.material.unitOf(sm),
        qty: +(120 + i * 37.5).toFixed(2),
        /* 发货数量介于订单数量与验收数量之间（少量装车损耗） */
        deliverQty: +((120 + i * 37.5) * 0.995).toFixed(2),
        acceptQty: +(118 + i * 36.2).toFixed(2),
        status: D.DICT.assetAcceptStatuses[i % 3],
        date: '2026-0' + (1 + i % 9) + '-' + String(1 + i % 27).padStart(2, '0'),
        /* Axure「物资页签 › 领料 / 结算明细」的其余字段 */
        pickCode: 'SR-20261215-' + String(97118 + i * 13),
        matBig: D.material.big[i % D.material.big.length], matMid: D.material.mid[i % D.material.mid.length],
        matDesc: sm + '（' + ['国标', '行标', '企标'][i % 3] + '）',
        brand: ['宝武', '沙钢', '海螺', '鞍钢', '马钢'][i % 5],
        bizType: ['采购入库', '调拨入库', '退料入库'][i % 3],
        attr: ['甲供', '甲控', '乙供'][i % 3],
        part: ['主体结构', '基础工程', '装饰装修', '机电安装', '室外工程'][i % 5],
        pickQty: +(110 + i * 33.8).toFixed(2),
        level1: ['一公司本级库', '局本级库', '二公司本级库'][i % 3],
        owner: D.DICT.people.core[i % 4],
        isRecon: i % 2 === 0 ? '已对账' : '未对账',
        settleCode: settleDocNo(detailType, Math.floor(i / 4)),
        settleMonth: '2026-0' + (1 + i % 9),
        settleCycle: ['月结30天', '月结60天', '季度结算'][i % 3],
        detailType: detailType
      };
    });
  };

  D.genPickRows = function () {
    return genRows(12, function (i, rnd) {
      const sm = D.material.small[i * 5 % D.material.small.length];
      const qty = +(86 + i * 22.4).toFixed(2);
      const price = +(28 + i * 12.6).toFixed(2);
      return {
        pickCode: 'SR-20261215-' + String(97118 + i * 13),
        receiveCode: 'GR-20261214-' + String(58856 + i * 17),
        /* Axure「物资页签 › 领料」字段 */
        pickUnit: ['一分公司', '二分公司', '安装分公司', '装饰分公司'][i % 4],
        level1: ['局本级库', '一公司本级库', '二公司本级库'][i % 3],
        owner: D.DICT.people.pickOwners[i % 4],
        bizType: ['采购入库', '调拨入库', '退料入库'][i % 3],
        otherAttr: ['甲供', '甲控', '乙供'][i % 3],
        acceptQty: +(qty * 0.99).toFixed(2), isRecon: i % 2 === 0 ? '已对账' : '未对账',
        matBig: D.material.big[i % D.material.big.length],
        matMid: D.material.mid[i % D.material.mid.length],
        deliverCode: 'DL-20261215-' + String(733052 + i * 113),
        orderCode: 'PO-20261215-' + String(489453 + i * 137),
        contractCode: 'HT-' + (20250000 + i * 13),
        matDesc: sm + '（国标）', matSmall: sm, qty: qty, unit: D.material.unitOf(sm),
        part: ['主体结构', '基础工程', '装饰装修', '机电安装', '室外工程'][i % 5],
        priceTax: price, amtTax: round(qty * price), taxRate: 13,
        priceNoTax: round(price / 1.13), amtNoTax: round(qty * price / 1.13),
        costPrice: round(price * 0.92), inPrice: round(price * 1.08),
        costDown: between(rnd, 3.2, 12.8), bargainDown: between(rnd, 1.8, 9.4), benefit: between(rnd, 18.5, 52.4),
        brand: ['宝武', '沙钢', '海螺', '鞍钢', '马钢'][i % 5],
        /* 领用对账单号（分包领用对账单）：样例 ZJBJ-FBDZ-20261215-03193 */
        checkCode: 'ZJBJ-FBDZ-20261215-' + String(3193 + i * 7).padStart(5, '0'),
        date: '2026-0' + (1 + i % 9) + '-' + String(1 + i % 27).padStart(2, '0')
      };
    });
  };

  D.genReturnRows = function () {
    return genRows(10, function (i, rnd) {
      const sm = D.material.small[i * 7 % D.material.small.length];
      /* 退货单号样例 TH-20261215-08104；未结算行不生成结算单号 */
      const settled = i % 3 !== 2;
      const settleCode = settleDocNo(['物资', '混凝土', '租赁', '资产'][i % 4], Math.floor(i / 4));
      return {
        returnCode: 'TH-20261215-' + String(8104 + i * 13).padStart(5, '0'),
        receiveCode: 'GR-20261214-' + String(58856 + i * 17),
        supplier: D.suppliers[i % D.suppliers.length].name,
        matSmall: sm, qty: +(12 + i * 6.4).toFixed(2), unit: D.material.unitOf(sm),
        settleCode: settled ? settleCode : '',
        /* Axure「物资页签 › 退货」字段 */
        matBig: D.material.big[i % D.material.big.length],
        matMid: D.material.mid[i % D.material.mid.length],
        matDesc: sm + '（行标）',
        receiveQty: +(20 + i * 9.6).toFixed(2),
        returnPrice: +(26 + i * 11.2).toFixed(2),
        returnAmt: +(12 * 26 + i * 168.4).toFixed(2),
        isSettled: settled ? '已结算' : '未结算',
        returnType: ['协商退货', '不合格退货'][i % 2],
        reason: ['规格不符', '质量不合格'][i % 2],
        date: '2026-0' + (1 + i % 9) + '-' + String(1 + i % 27).padStart(2, '0')
      };
    });
  };

  D.genInventoryRows = function () {
    return genRows(10, function (i, rnd) {
      const sm = D.material.small[i * 6 % D.material.small.length];
      const bookQty = +(1200 + i * 186).toFixed(2);
      /* 盘点单号样例 WKFPD-20261214-31685；实有数为账面数 ± 盘点差异；盘点组长带员工号（样例 101A0110） */
      const leaderName = D.DICT.people.managers5[i % 5];
      return {
        invCode: 'WKFPD-20261214-' + String(31685 + i * 13).padStart(5, '0'),
        invType: ['全盘', '半明盘', '暗盘'][i % 3],
        scope: ['全部库房', '现场料场', '周转材料库'][i % 3],
        warehouse: ['一号库', '二号库', '现场料场'][i % 3],
        bookQty: bookQty, actualQty: +(bookQty + (i % 2 ? 12.6 : -8.4)).toFixed(2),
        leader: leaderName + '（101A' + String(110 + i).padStart(4, '0') + '）',
        unit: D.material.unitOf(sm),
        /* Axure「物资页签 › 盘点」字段 */
        matBig: D.material.big[i % D.material.big.length],
        matMid: D.material.mid[i % D.material.mid.length],
        matSmall: sm, matDesc: sm + '（国标）',
        implOrg: D.orgs[i % D.orgs.length].name,
        supplier: D.suppliers[i % D.suppliers.length].name,
        otherAttr: ['甲供', '甲控', '乙供'][i % 3], brand: ['宝武', '沙钢', '海螺'][i % 3],
        status: i < 7 ? '已完成' : '进行中',
        date: '2026-0' + (1 + i % 9) + '-' + String(1 + i % 27).padStart(2, '0')
      };
    });
  };

  D.genTransferRows = function () {
    return genRows(10, function (i, rnd) {
      const sm = D.material.small[i * 9 % D.material.small.length];
      const qty = +(60 + i * 24.6).toFixed(2);
      const price = +(1800 + i * 260).toFixed(2);
      return {
        contractCode: 'DBCG-' + (20260000 + i * 7),
        fromOrgType: ['二级单位', '三级单位', '项目部'][i % 3],
        transferType: i % 2 ? '调入' : '调出',
        outOrg: D.orgs[i % D.orgs.length].name, outImpl: D.orgs[i % D.orgs.length].name + '物资部',
        outProject: D.projects[i % D.projects.length].name,
        inOrg: D.orgs[(i + 3) % D.orgs.length].name, inImpl: D.orgs[(i + 3) % D.orgs.length].name + '物资部',
        inProject: D.projects[(i + 4) % D.projects.length].name,
        matBig: D.material.big[i % D.material.big.length], matMid: D.material.mid[i % D.material.mid.length],
        matSmall: sm, matDesc: sm + '（行标）',
        applyQty: qty, outQty: +(qty * 0.98).toFixed(2), inQty: +(qty * 0.96).toFixed(2),
        priceNoTax: price, amtNoTax: round(qty * price), taxRate: 13,
        amtTax: round(qty * price * 1.13),
        brand: ['宝武', '沙钢', '海螺'][i % 3], unit: D.material.unitOf(sm),
        /* 调拨单号样例 SY-20261214-00001 */
        transferCode: 'SY-20261214-' + String(1 + i * 7).padStart(5, '0'),
        /* 调拨单据时间：查询区间与默认列使用 */
        date: '2026-0' + (1 + i % 9) + '-' + String(1 + i % 27).padStart(2, '0')
      };
    });
  };

  D.genScrapRows = function () {
    return genRows(10, function (i, rnd) {
      const qty = +(12 + i * 8.4).toFixed(2);
      const price = +(1200 + i * 180).toFixed(2);
      return {
        assetCode: 'ZC' + (202600000 + i * 37), batchCode: 'PC' + (202600 + i * 7),
        estQty: +(qty * 1.05).toFixed(2), qty: qty, unit: ['吨', 'm³', '个'][i % 3],
        scrapType: ['废钢筋', '废木材', '其他废料'][i % 3],
        matBig: D.material.big[i % D.material.big.length],
        matMid: D.material.mid[i % D.material.mid.length],
        matSmall: D.material.small[(i * 4) % D.material.small.length],
        matDesc: D.material.small[(i * 4) % D.material.small.length] + '（废旧）',
        /* 废旧处理单据号样例 FJSQ-20261214-00005 */
        applyCode: 'FJSQ-20261214-' + String(5 + i * 7).padStart(5, '0'),
        way: ['销售', '销毁'][i % 2],
        price: price, amt: round(qty * price),
        buyer: ['废宝回收有限公司', '循环资源利用中心', '再生资源公司'][i % 3],
        date: '2026-0' + (1 + i % 9) + '-' + String(1 + i % 27).padStart(2, '0'),
        handler: D.DICT.people.three[i % 3]
      };
    });
  };

  /* 物资巡检：字段与取值对照《物资巡检列表字段1 / 2.png》（巡检计划 + 整改单）。
     以巡检计划为第一粒度：14 条计划中 10 条有整改、4 条无整改；10 条整改中 4 条已发起索赔、
     6 条未索赔（无整改的计划同样按「无索赔」展示）；索赔单号样例 SP20261109-667 */
  D.genInspectRows = function () {
    const rows = [
      ['XJJH-20261215-50319', '定期', '全部', '2026-12-21~2026-12-27', '赵云钟',
        'ZGTZ20261215-898', '材料堆场', '翻板滤池外架拆除后未及时清理', '2026-12-15', 'SP20261109-667'],
      ['XJJH-20261215-50318', '不定期', '指定分包商', '2026-12-15~2026-12-16', '库逸龙',
        'ZGTZ20261215-897', '在规划区内堆放', '整改', '2026-12-15', ''],
      ['XJJH-20261215-50317', '定期', '全部', '2026-12-15~2026-12-16', '蒋鹏',
        '', '', '', '', '', ''],
      ['XJJH-20261215-50316', '不定期', '指定分包商', '2026-12-15~2026-12-20', '李逸云',
        'ZGTZ20261215-896', '施工作业面', '材料使用随意，粗放，增大损耗', '2026-12-17', 'SP20261110-681'],
      ['XJJH-20261215-50315', '不定期', '指定分包商', '2026-12-15~2026-12-20', '王太锋',
        'ZGTZ20261215-895', '材料堆场', '下雪钢筋材料未覆盖保护', '2026-12-16', ''],
      ['XJJH-20261215-50314', '定期', '全部', '2026-12-15~2026-12-20', '张毅',
        '', '', '', '', '', ''],
      ['XJJH-20261215-50313', '不定期', '指定分包商', '2026-12-15~2026-12-20', '高玉瑞',
        'ZGTZ20261215-894', '在规划区内堆放', '钢管放置在规定区域内', '2026-12-20', 'SP20261112-695'],
      ['XJJH-20261215-50312', '定期', '指定分包商', '2026-12-15~2026-12-15', '许仁江',
        'ZGTZ20261215-893', '施工作业面', '材料闲置，乱堆乱放', '2026-12-15', ''],
      ['XJJH-20261215-50311', '定期', '指定分包商', '2026-12-15~2026-12-28', '蔺志宇',
        '', '', '', '', '', ''],
      ['XJJH-20261215-50310', '定期', '指定分包商', '2026-12-15~2026-12-21', '蔺志宇',
        'ZGTZ20261215-892', '材料堆场', '使用完的材料码放标准未达标', '2026-12-15', ''],
      ['XJJH-20261215-50309', '定期', '指定分包商', '2026-12-25~2026-12-25', '王士坤',
        'ZGTZ20261215-891', '其他', '钢筋未及时回收', '2026-12-15', 'SP20261115-709'],
      ['XJJH-20261215-50308', '定期', '指定分包商', '2026-12-24~2026-12-24', '王士坤',
        '', '', '', '', '', ''],
      ['XJJH-20261215-50307', '定期', '指定分包商', '2026-12-24~2026-12-24', '王士坤',
        'ZGTZ20261215-890', '其他', '破损保护膜及时更换或者清理', '2026-12-15', ''],
      ['XJJH-20261215-50306', '定期', '指定分包商', '2026-12-23~2026-12-23', '王士坤',
        'ZGTZ20261215-888', '材料堆场', '管材未妥善放置', '2026-12-15', '']
    ];
    let rectIdx = 0;
    return rows.map(function (r) {
      /* 整改单位（分包商）：只有存在整改单的行才有值，无整改行为空 */
      const rectifyUnit = r[5] ? D.suppliers[rectIdx++ % D.suppliers.length].name : '';
      return {
        planCode: r[0], planType: r[1], scope: r[2], inspectTime: r[3], applicant: r[4],
        rectifyCode: r[5], checkItem: r[6], rectifyDesc: r[7], rectifyUnit: rectifyUnit, rectifyDate: r[8],
        claimCode: r[9]
      };
    });
  };

  /* --- 资产调拨（Axure《项目驾驶舱 › 资产页签 › 资产调拨》列表字段选择-资源+资产 state1） --- */
  D.genAssetTransferRows = function (n) {
    return genRows(n || 12, function (i, rnd) {
      const p = pick(rnd, D.projects);
      const q = pick(rnd, [32, 58, 96, 140, 220]);
      const price = between(rnd, 800, 9800, 2);
      const taxRate = pick(rnd, [13, 9, 6]);
      const amt = round(q * price);
      return {
        transferCode: 'ZCDB-' + (202600000 + i * 53),
        assetCode: 'PC-' + (20240807 + i * 3) + '-' + String(204475 + i * 7).padStart(9, '0'),
        fromOrgType: pick(rnd, ['调出方', '调入方']),
        outOrg: D.orgs[Math.floor(rnd() * D.orgs.length)].name,
        outImpl: D.orgs[Math.floor(rnd() * D.orgs.length)].name + '分公司',
        outProject: p.name,
        inOrg: D.orgs[Math.floor(rnd() * D.orgs.length)].name,
        inImpl: D.orgs[Math.floor(rnd() * D.orgs.length)].name + '分公司',
        inProject: pick(rnd, D.projects).name,
        desc: pick(rnd, ['彩钢板房 双层彩钢活动板房（内走廊）', '塔式起重机 QTZ80', '施工升降机 SC200/200',
          '配电箱 XL-21', '全站仪 徕卡 TS16', '挖掘机 履带式 1.2m³']),
        brand: pick(rnd, ['三一', '中联', '徐工', '柳工', '卡特', '—']),
        otherAttr: pick(rnd, ['甲供', '甲控', '乙供']),
        assetStatus: pick(rnd, D.DICT.assetStatuses),
        attr: pick(rnd, D.DICT.assetTransferAttrs),
        category: pick(rnd, D.DICT.assetTransferCategories),
        location: p.city + '·' + pick(rnd, D.DICT.assetLocations),
        applyQty: q, outQty: Math.max(0, q - Math.floor(rnd() * 3)),
        priceNoTax: round(price), amtNoTax: amt, taxRate: taxRate, amtTax: round(amt * (1 + taxRate / 100)),
        origPriceNoTax: round(price * between(rnd, 1.0, 1.18)), origAmt: round(amt * between(rnd, 1.02, 1.25)),
        transferDate: '2026-0' + (1 + Math.floor(rnd() * 9)) + '-' + String(1 + Math.floor(rnd() * 27)).padStart(2, '0'),
        applyDate: '2026-0' + (1 + Math.floor(rnd() * 9)) + '-' + String(1 + Math.floor(rnd() * 27)).padStart(2, '0'),
        status: pick(rnd, ['待调出', '调拨中', '已完成'])
      };
    });
  };

  /* --- 结算平均价格 --- */
  D.genSettlePriceRows = function () {
    return [
      { name: '普通钢筋', unit: '元/吨', value: 4722.89 }, { name: '普通混凝土', unit: '元/m³', value: 365.28 },
      { name: '水泥', unit: '元/吨', value: 428.60 }, { name: '防火门', unit: '元/㎡', value: 862.50 },
      { name: '电力电缆', unit: '元/米', value: 42.60 }, { name: '汽车起重机', unit: '元/台', value: 12800 },
      { name: '彩钢板房运输费', unit: '元/吨', value: 186.20 }, { name: '建筑电梯', unit: '元/台', value: 186000 }
    ];
  };

})(window.APP);
