/* ============================================================
   智慧运营数据平台 · 数据层
   组织 / 项目 / 物料 / 分供商 / 指标 / 明细行（确定性 mock）
   ============================================================ */
window.APP = window.APP || {};

(function (D) {
  'use strict';

  D.pages = D.pages || {};

  /* ---------- 确定性伪随机 ---------- */
  function seedRand(seed) {
    let s = seed >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  function pick(rnd, arr) { return arr[Math.floor(rnd() * arr.length)]; }
  function between(rnd, a, b, fix) { return +(a + rnd() * (b - a)).toFixed(fix === undefined ? 2 : fix); }
  function round(v, f) { return +(+v).toFixed(f === undefined ? 2 : f); }
  D.round = round;
  D.seedRand = seedRand;

  /* 物资单据编号规则（与业务单据样例一致）：
     验收 QC- / 订单 PO- / 发货 DL- / 收料 GR- / 结算单按物资 / 混凝土 / 租赁 / 资产四类前缀 */
  const SETTLE_DOC_RULE = {
    '物资': ['ZJBJ-ZGJS-20261215-', 97899],
    '混凝土': ['ZJBJ-HNTJS-20261215-', 79383],
    '租赁': ['ZJBJ-ZLJS-20261215-', 30766],
    '资产': ['ZJBJ-ZCJS-20261119-', 2180]
  };
  function settleDocNo(type, n) {
    const r = SETTLE_DOC_RULE[type] || SETTLE_DOC_RULE['物资'];
    return r[0] + String(r[1] + (n || 0) * 11).padStart(5, '0');
  }

  /* ============================================================
     组织（BR-1：局 → 二级单位 → 三级单位 → 项目）
     ============================================================ */
  const ORG_SEED = [
    ['一公司', 14.78, 115.06, 29.1], ['二公司', 15.21, 135.16, 28.6],
    ['三公司', 6.49, 61.65, 28.8], ['四公司', 2.44, 26.37, 23.6],
    ['土木公司', 3.79, 41.31, 31.6], ['安装公司', 2.05, 18.42, 26.8],
    ['西南公司', 4.66, 50.23, 25.3], ['华南公司', 2.59, 37.90, 26.5],
    ['总承包公司', 3.31, 46.75, 27.2], ['南方公司', 4.19, 41.59, 24.2],
    ['东北公司', 3.86, 35.10, 27.9], ['华北公司', 2.41, 20.05, 42.7],
    ['华东公司', 3.67, 23.35, 24.0], ['西北公司', 2.82, 19.51, 29.8],
    ['西南建设', 1.90, 42.52, 27.3], ['八局建投', 1.59, 22.06, 42.7],
    ['发展建设分公司', 3.41, 25.47, 27.9], ['装饰公司', 0.85, 22.95, 26.5],
    ['轨道公司', 3.16, 25.47, 24.0], ['北京公司', 1.06, 4.79, 27.3],
    ['文旅博览公司', 0.21, 7.25, 27.2]
  ];

  D.orgs = ORG_SEED.map(function (o, i) {
    const rnd = seedRand(1000 + i);
    return {
      code: 'ORG' + String(i + 1).padStart(2, '0'),
      name: o[0], level: 2,
      amount: o[1], cum: o[2], leadTime: o[3],
      kpi: {
        costDown: between(rnd, 3.2, 12.8), central: between(rnd, 55.2, 92.6),
        direct: between(rnd, 20.1, 66.3), benefit: between(rnd, 18.5, 52.4),
        plan: between(rnd, 62.4, 98.2), subCentral: between(rnd, 12.4, 48.9),
        selfProc: between(rnd, 5.6, 32.4), leadTime: o[3],
        supplyChainDown: between(rnd, 1.2, 6.8)
      },
      kpiMat: {
        secondBargain: between(rnd, 1.8, 9.4), orderRatio: between(rnd, 68.2, 97.5),
        payRatio: between(rnd, 72.4, 99.1), monthSettle: between(rnd, 48.2, 96.4),
        orderPlan: between(rnd, 55.3, 94.6), totalSettle: between(rnd, 35.6, 88.2)
      },
      kpiAsset: {
        turnover: between(rnd, 0.42, 2.86), idle: between(rnd, 2.1, 18.6),
        doneTurnover: between(rnd, 0.18, 1.42), doneIdle: between(rnd, 4.6, 32.4),
        depRate: between(rnd, 8.4, 26.7)
      },
      res: {
        onStock: between(rnd, 620, 3200, 0), newIn: between(rnd, 30, 420, 0),
        quality: between(rnd, 90, 640, 0), quit: between(rnd, 8, 160, 0),
        active: between(rnd, 180, 1400, 0), bad: between(rnd, 0, 42, 0),
        /* 中标 / 签约 / 履约 / 备选分供商数量：资源数据明细表所需（Axure 局级明细 14 个数量列） */
        win: between(rnd, 60, 520, 0), sign: between(rnd, 40, 460, 0),
        perfCnt: between(rnd, 30, 420, 0), alt: between(rnd, 10, 180, 0),
        perf: between(rnd, 8, 96, 1), perfQuality: between(rnd, 2, 34, 1),
        avgPerf: between(rnd, 120, 860, 1)
      }
    };
  });
  D.orgMap = {};
  D.orgs.forEach(function (o) { D.orgMap[o.name] = o; D.orgMap[o.code] = o; });

  const SUB_POOL = ['济南公司', '青岛公司', '上海分公司', '华中公司', '大连分公司', '第一分公司',
    '第二分公司', '第三分公司', '广西分公司', '四川分公司', '中原公司', '华东分公司', '华南分公司',
    '华北分公司', '北京分公司', '福建分公司', '苏南分公司', '安徽分公司', '安装分公司', '装饰分公司'];
  D.subOrgs = [];
  D.orgs.forEach(function (o, i) {
    const rnd = seedRand(2000 + i);
    const n = 2 + Math.floor(rnd() * 4);
    const used = {};
    for (let k = 0; k < n; k++) {
      let nm = pick(rnd, SUB_POOL);
      while (used[nm]) nm = pick(rnd, SUB_POOL);
      used[nm] = 1;
      D.subOrgs.push({ code: o.code + '-' + (k + 1), name: o.name + nm, shortName: nm, level: 3, parent: o.name });
    }
  });
  D.subOrgsByParent = {};
  D.subOrgs.forEach(function (s) { (D.subOrgsByParent[s.parent] = D.subOrgsByParent[s.parent] || []).push(s); });
  /* 实施单位组织树：局总部 → 二级单位 → 三级单位；供局驾驶舱筛选条的树选择使用 */
  D.orgTree = function () {
    return [{
      label: '局总部', full: '中国建筑第八工程局有限公司',
      children: D.orgs.map(function (o) {
        return {
          label: o.name,
          children: (D.subOrgsByParent[o.name] || []).map(function (s) { return { label: s.name }; })
        };
      })
    }];
  };

  /* ============================================================
     报表口径：二级单位采购指标（数值对齐《采购报表总览》样例）
     ============================================================ */
  const REPORT_UNITS = {
    '一公司': ['中建八局第一建设有限公司', 76.63, 144.08, 121.87, 9.18, 6.33, 13.33, 91.15, 21.18, 61.65, 96.42, 25.5, 11.01],
    '二公司': ['中建八局第二建设有限公司', 88.61, 78.45, 113.41, 15.93, 7.75, 18.22, 91.29, 53.84, 59.01, 93.29, 26, 12.11],
    '三公司': ['中建八局第三建设有限公司', 39.87, 27.52, 103.37, 7.23, 8.53, 14.20, 79.91, 10.61, 51.15, 96.23, 25.3, 15.25],
    '四公司': ['中建八局第四建设有限公司', 17.08, 8.77, 26.58, 7.37, 4.93, 13.89, 75.18, 18.34, 43.69, 97.03, 23.7, 7.64],
    '土木公司': ['中国建筑土木建设有限公司', 17.22, 16.37, 13.46, 13.01, 2.07, 14.10, 66.27, 8.51, 37.08, 95.91, 24.2, 4.98],
    '安装公司': ['中建八局安装工程有限公司', 16.51, 8.42, 34.82, 8.23, 7.52, 15.36, 94.10, 58.60, 61.31, 96.27, 20.6, 9.82],
    '西南公司': ['中建八局西南分公司', 30.78, 12.75, 18.18, 6.74, 5.13, 13.55, 73.35, 20.18, 43.64, 97.00, 23.1, 3.84],
    '华南公司': ['中建八局华南分公司', 11.63, 14.36, 43.41, 10.72, 9.99, 20.14, 96.23, 28.48, 55.15, 97.70, 22, 11.45],
    '总承包公司': ['中建八局总承包公司', 15.76, 14.81, 59.15, 10.42, 8.29, 13.99, 83.07, 18.98, 55.88, 95.74, 22.1, 8.99],
    '南方公司': ['中建八局南方分公司', 25.16, 10.33, 27.88, 11.25, 14.21, 25.17, 91.47, 45.87, 48.80, 100.00, 24.1, 12.39],
    '东北公司': ['中建八局东北分公司', 14.28, 11.04, 30.35, 11.55, 8.48, 14.56, 94.95, 28.88, 82.80, 95.96, 21.5, 9.09],
    '华北公司': ['中建八局华北分公司', 9.67, 10.25, 25.82, 6.48, 8.58, 14.62, 83.35, 18.25, 47.31, 83.72, 29.4, 7.17],
    '华东公司': ['中建八局华东分公司', 13.78, 7.83, 60.46, 12.94, 6.89, 15.76, 80.14, 16.63, 50.89, 87.79, 26.7, 8.24],
    '西北公司': ['中建八局西北分公司', 9.30, 8.27, 18.50, 11.74, 7.12, 22.28, 81.86, 18.51, 70.86, 96.94, 25.7, 7.49],
    '西南建设': ['中建八局西南建设有限公司', 10.94, 3.31, 19.86, 11.26, 5.19, 14.44, 80.78, 10.45, 54.56, 94.65, 23.5, 13.83],
    '八局建投': ['中建八局（北京）建设投资有限公司', 6.95, 5.38, 9.03, 3.22, 7.88, 7.32, 84.13, 30.51, 54.28, 99.53, 20.7, 7.93],
    '发展建设分公司': ['中建八局发展建设分公司', 20.29, 15.07, 53.00, 6.40, 8.60, 11.77, 76.34, 29.30, 45.22, 87.30, 26.2, 6.40],
    '装饰公司': ['中建八局装饰工程有限公司', 3.53, 9.17, 4.70, 9.66, 5.21, 22.05, 65.98, 37.80, 53.63, 84.28, 19.4, 8.30],
    '轨道公司': ['中建八局轨道交通建设有限公司', 17.42, 8.22, 11.64, 5.54, 6.33, 12.26, 64.74, 16.45, 58.98, 94.29, 29.6, 7.41],
    '北京公司': ['中建八局北京分公司', 10.39, 2.68, 0.792229, 4.44, 5.66, 11.89, 72.76, 72.84, 94.25, 94.77, 24.2, 3.75],
    '文旅博览公司': ['中建八局文旅博览投资发展有限公司', 0.776217, 1.29, 18.68, 7.36, 7.71, 13.80, 64.11, 18.60, 46.75, 86.31, 25.8, 10.12]
  };
  /* 局口径比率（《采购报表总览》样例首行；金额列由各单位加总，比率列取局口径） */
  const BUREAU_KPI = { cdMat: 10.41, cdSpec: 7.54, cdSum: 8.20, benefit: 15.61, central: 84.46,
    subCentral: 27.44, direct: 56.68, plan: 93.18, lead: 24.8, downPct: 9.25 };
  const YI = 1e8;
  function reportUnitMetrics(name) {
    const a = REPORT_UNITS[name];
    if (!a) return null;
    const mat = a[1] * YI, lab = a[2] * YI, spec = a[3] * YI;
    return {
      full: a[0], mat: mat, lab: lab, spec: spec, sum: mat + lab + spec,
      cdMat: a[4], cdSpec: a[5], cdSum: D.round((mat * a[4] + (lab + spec) * a[5]) / (mat + lab + spec || 1), 2),
      benefit: a[6], central: a[7], subCentral: a[8], direct: a[9], plan: a[10], lead: a[11], downPct: a[12]
    };
  }
  /* 采购 / 物资报表的二级单位口径：看板与报表共用同一份，避免同名指标两处不一致 */
  D.REPORT_UNITS = REPORT_UNITS;
  D.REPORT_BUREAU = BUREAU_KPI;
  D.reportUnitMetrics = reportUnitMetrics;
  /* 2025 年上年度样例快照：仅供「采购金额卡 → 上年度」深链接落点展示，
     金额按单位稳定系数缩放、率值小幅回退；不是正式历史数据源。 */
  D.reportUnitMetrics2025 = function (name) {
    const base = reportUnitMetrics(name);
    if (!base) return null;
    const idx = Math.max(0, D.orgs.map(function (o) { return o.name; }).indexOf(name));
    const k = 0.72 + (idx % 7) * 0.012;
    const mat = D.round(base.mat * k, 2);
    const lab = D.round(base.lab * k, 2);
    const spec = D.round(base.spec * k, 2);
    return Object.assign({}, base, {
      mat: mat, lab: lab, spec: spec, sum: D.round(mat + lab + spec, 2),
      cdMat: D.round(base.cdMat - 0.45, 2),
      cdSpec: D.round(base.cdSpec - 0.35, 2),
      cdSum: D.round(base.cdSum - 0.40, 2),
      benefit: D.round(base.benefit - 1.20, 2),
      central: D.round(base.central - 1.10, 2),
      subCentral: D.round(base.subCentral - 0.80, 2),
      direct: D.round(base.direct - 0.90, 2),
      plan: D.round(base.plan - 0.60, 2),
      lead: D.round(base.lead + 0.80, 1),
      downPct: D.round(base.downPct - 0.30, 2)
    });
  };
  /* 法定全称 → 短名 反查（看板按全称列出单位）。
     样例里另有 4 家单位（上海分公司 / 浙江建设 / 华中建设 / 新型建造）不在本原型 21 家口径里，
     其指标数值在报表口径中借给了对应的 4 家单位，这里登记别名以便两页能对上 */
  D.reportAlias = {
    '中建八局上海分公司': '华东公司',
    '中建八局浙江建设有限公司': '安装公司',
    '中建八局华中建设有限公司': '西南建设',
    '中建八局新型建造工程公司': '北京公司'
  };
  D.reportShortOf = function (full) {
    if (REPORT_UNITS[full]) return full;                    // 传进来就是短名
    const hit = Object.keys(REPORT_UNITS).filter(function (k) { return REPORT_UNITS[k][0] === full; })[0];
    return hit || D.reportAlias[full] || full;
  };

  /* ============================================================
     项目（BR-1；含五个项目维度）
     ============================================================ */
  const PROJECT_NAMES = [
    '山海境小区项目施工总承包', '中央商务区文博西市政道路项目', '智想城工业厂房更新改造项目',
    '双子星耀建设项目EPC工程总承包', '中德合作产业园二期项目', '汶上县高级职业技术学校扩建项目',
    '淄博柳泉中学崇德校区建设项目', '王舍人片区奥体中路项目', '济南起步区科技馆项目',
    '德州市德城区综合行政执法局项目', '山东省第二康复医院康复综合楼项目',
    '高性能光电科技产业园项目', '临港数据中心B楼土建装修工程', '滨江商务中心安装工程',
    '流芳体育中心工程总承包EPC', '榆林水上运动中心项目', '福州鲁能花园项目施工总承包',
    '南宁市轨道交通6号线一期工程', '洪钧顶净水厂工程安装工程', '日照科技文化中心安装工程',
    '安徽弃渣场土地复垦项目', '重庆生物城装饰装修项目', '莱西光伏项目',
    '内江棚户区改造还迁房项目', '三门峡改造项目', '福田中医院项目', '漳州公共交通枢纽项目',
    '三亚藤桥安置区一期项目', '青海藏区卫生应急物资储备库项目', '济南遥墙机场项目',
    '甘肃西宁大学项目', '哈密水厂项目', '合肥轨道地下空间项目', '得知运河博物馆项目',
    '生态智谷总部基地安装工程', '京东2023项目', '拾光屿项目', '平谷中医医院项目',
    '同济大学宿舍修缮工程项目', '人福医药项目', '华中科技大学同济医学院项目',
    '湖南大学无锡研究院机电安装工程', '惠山古镇文旅综合开发项目', '高比能项目', '榆林水上运动中心工程'
  ];
  const TYPES = ['房屋建筑工程', '基础设施', '工业厂房', '市政公用工程'];
  const FORMATS = ['住宅', '商业', '教育', '医疗卫生', '厂房', '场馆', '生态环保', '市政'];
  const STATUS = ['在建', '竣工', '停工'];
  const MODES = ['施工总承包', '工程总承包', 'EPC工程总承包', 'PPP'];
  const AREAS = ['华东地区', '华北地区', '华南地区', '华中地区', '西南地区', '东北地区', '西北地区'];
  /* 供筛选下拉使用 */
  D.TYPES = TYPES; D.FORMATS = FORMATS; D.STATUS = STATUS; D.MODES = MODES; D.AREAS = AREAS;
  D.settleTypes = ['月度结算', '总结算', '临时结算', '退料结算'];
  D.settleStatuses = ['待提交', '审批中', '已生效', '已作废'];
  D.detailTypes = ['正常结算', '退货结算', '领料结算', '调拨结算'];
  /* 跨页面共用的值集：筛选选项与生成数据从同一份定义读取，避免两处各写一份后漂移。
     contractRowTypes 是台账真实值域；contractFilterTypes 是报表上的归并筛选口径。 */
  D.DICT = {
    contractCategories: ['物资类', '分包类', '服务类', '租赁类'],
    contractRowTypes: ['物资采购合同', '设备采购合同', '劳务分包合同', '专业分包合同', '专业服务合同',
      '物资租赁合同', '机械设备租赁合同', '运输类合同', '调拨采购合同', '废旧物资销售合同'],
    contractFilterTypes: ['物资采购合同', '设备采购合同', '劳务分包合同', '专业分包合同', '专业服务合同', '租赁类合同'],
    assetLedgerCategories: ['项目固定资产', '项目非固定资产'],
    assetAttrs: ['固定', '非固定'],
    /* 调拨 / 处置台账沿用的历史值域，与资产台账的「固定 / 非固定」分开 */
    assetTransferAttrs: ['自有', '租赁', '调拨'],
    assetTransferCategories: ['固定资产', '非固定资产'],
    assetSourceTypes: ['采购', '调拨'],
    assetStatuses: ['在用', '闲置', '报废', '维保'],
    assetAcceptStatuses: ['已验收', '待验收', '验收不通过'],
    assetInvStatuses: ['已盘点', '未盘点', '盘盈', '盘亏'],
    assetTransferDirections: ['调入', '调出'],
    assetLocations: ['一号库', '二号库', '现场料场', '设备堆场'],
    people: {
      core: ['李彬', '王建国', '张伟', '陈晓'],
      extended: ['李彬', '王建国', '张伟', '陈晓', '刘洋', '赵敏'],
      three: ['李彬', '王建国', '张伟'],
      docs: ['李彬', '孙倩', '周磊', '吴迪'],
      operators5: ['李彬', '孙倩', '周磊', '吴迪', '王建国'],
      managers5: ['李彬', '王建国', '张伟', '陈晓', '刘洋'],
      pickOwners: ['李彬', '孙建国', '张伟', '陈晓']
    }
  };
  /* 项目资产分类：看板 / 资产数据报表共用同一份 11 类字典。
     share 仅用于看板分类金额的示意拆分；subs 是报表「资产二级类别」的候选值。 */
  D.ASSET_CATEGORIES = [
    { key: 'large', name: '大型设备', share: 18.5, subs: ['电梯', '塔式起重机', '施工升降机'] },
    { key: 'machine', name: '机械设备', share: 16, subs: ['挖掘机', '装载机', '压路机'] },
    { key: 'office', name: '办公设施', share: 6.5, subs: ['打印机', '空调', '办公家具'] },
    { key: 'life', name: '生活设施', share: 6, subs: ['宿舍设施', '食堂设备'] },
    { key: 'safety', name: '安全文明施工设施', share: 9.5, subs: ['消火栓', '投光灯', '临时配电箱'] },
    { key: 'temp', name: '临建设施', share: 15, subs: ['箱式房', '活动板房'] },
    { key: 'tool', name: '工具用具', share: 5, subs: ['电锤', '手工具'] },
    { key: 'turnover', name: '周转料具', share: 12, subs: ['钢管', '扣件', '模板支撑'] },
    { key: 'nonTurnover', name: '非可周转', share: 4, subs: ['安装拆除费', '消耗性材料'] },
    { key: 'wood', name: '木方模板', share: 5.5, subs: ['木方', '木模板'] },
    { key: 'other', name: '其他资产', share: 2, subs: ['变压器', '其他'] }
  ];
  D.ASSET_CAT_NAMES = D.ASSET_CATEGORIES.map(function (c) { return c.name; });
  /* 资产名称：按资产类别下的二级类别编造（用于资产明细表的「资产名称」列） */
  const ASSET_NAMES = {
    '电梯': '乘客电梯 1000kg', '塔式起重机': '塔式起重机 QTZ80', '施工升降机': '施工升降机 SC200/200',
    '挖掘机': '履带式挖掘机 1.2m³', '装载机': '轮式装载机 ZL50', '压路机': '振动压路机 22t',
    '打印机': 'A3 激光打印机', '空调': '柜式空调 3匹', '办公家具': '办公工位套装',
    '宿舍设施': '宿舍双层床', '食堂设备': '食堂蒸饭柜',
    '消火栓': '室内消火栓 DN65', '投光灯': 'LED 投光灯 200W', '临时配电箱': '临时配电箱 XL-21',
    '箱式房': '箱式房 标准箱', '活动板房': '活动板房 K式',
    '电锤': '电锤 26mm', '手工具': '手工具套装',
    '钢管': '脚手架钢管 Φ48', '扣件': '直角扣件', '模板支撑': '盘扣式模板支撑',
    '安装拆除费': '安装拆除服务', '消耗性材料': '消耗性材料包',
    '木方': '木方 40×90', '木模板': '木模板 1830×915',
    '变压器': '箱式变压器 630kVA', '其他': '其他资产'
  };
  /* 数量单位：同一「数量」字段在不同资产下单位不统一，报表里数字后直接带单位 */
  const ASSET_UNITS = {
    '电梯': '台', '塔式起重机': '台', '施工升降机': '台',
    '挖掘机': '台', '装载机': '台', '压路机': '台',
    '打印机': '台', '空调': '台', '办公家具': '套',
    '宿舍设施': '套', '食堂设备': '台',
    '消火栓': '个', '投光灯': '个', '临时配电箱': '台',
    '箱式房': '间', '活动板房': '平方米',
    '电锤': '台', '手工具': '套',
    '钢管': '米', '扣件': '个', '模板支撑': '套',
    '安装拆除费': '项', '消耗性材料': '批',
    '木方': '立方米', '木模板': '张',
    '变压器': '台', '其他': '个'
  };
  /* 按资产二级类别生成数量：固定设备 1~6 台，周转料具按米 / 平方米 / 立方米计 */
  function assetQty(i, sub) {
    const unit = ASSET_UNITS[sub] || '个';
    let n;
    if (unit === '米') n = 60 + (i * 37) % 540;
    else if (unit === '平方米') n = 40 + (i * 53) % 760;
    else if (unit === '立方米') n = 2 + (i * 11) % 58;
    else if (unit === '张') n = 10 + (i * 13) % 110;
    else if (unit === '批') n = 2 + (i * 3) % 18;
    else if (unit === '项') n = 1 + (i * 2) % 4;
    else if (unit === '套') n = 2 + (i * 7) % 24;
    else if (unit === '个') n = 5 + (i * 11) % 60;
    else n = 1 + (i * 3) % 6;
    return { qty: n, unit: unit };
  }
  const CITY_BY_AREA = {
    '华东地区': ['杭州市', '宁波市', '温州市', '南京市', '苏州市', '无锡市', '济南市', '青岛市',
      '淄博市', '德州市', '日照市', '济宁市', '合肥市', '福州市', '漳州市', '上海市'],
    '华北地区': ['北京市', '天津市', '石家庄市', '太原市', '呼和浩特市'],
    '华南地区': ['广州市', '深圳市', '南宁市', '海口市', '三亚市', '厦门市'],
    '华中地区': ['武汉市', '长沙市', '郑州市', '南昌市', '三门峡市'],
    '西南地区': ['成都市', '重庆市', '昆明市', '贵阳市', '内江市'],
    '东北地区': ['沈阳市', '大连市', '长春市', '哈尔滨市'],
    '西北地区': ['西安市', '兰州市', '西宁市', '银川市', '乌鲁木齐市', '榆林市', '哈密市']
  };
  D.areas = AREAS;
  D.areaCities = CITY_BY_AREA;

  /* 城市 → 省级简称（项目驾驶舱定位图用；与 js/china-map.js 的 short 对齐） */
  D.CITY_PROVINCE = {
    '杭州市': '浙江', '宁波市': '浙江', '温州市': '浙江', '南京市': '江苏', '苏州市': '江苏',
    '无锡市': '江苏', '济南市': '山东', '青岛市': '山东', '淄博市': '山东', '德州市': '山东',
    '日照市': '山东', '济宁市': '山东', '合肥市': '安徽', '上海市': '上海',
    '北京市': '北京', '天津市': '天津', '石家庄市': '河北', '太原市': '山西', '呼和浩特市': '内蒙古',
    '广州市': '广东', '深圳市': '广东', '南宁市': '广西', '海口市': '海南', '三亚市': '海南',
    '厦门市': '福建', '福州市': '福建', '漳州市': '福建',
    '武汉市': '湖北', '长沙市': '湖南', '郑州市': '河南', '三门峡市': '河南', '南昌市': '江西',
    '成都市': '四川', '重庆市': '重庆', '昆明市': '云南', '贵阳市': '贵州', '内江市': '四川',
    '沈阳市': '辽宁', '大连市': '辽宁', '长春市': '吉林', '哈尔滨市': '黑龙江',
    '西安市': '陕西', '榆林市': '陕西', '兰州市': '甘肃', '西宁市': '青海', '银川市': '宁夏',
    '乌鲁木齐市': '新疆', '哈密市': '新疆'
  };
  /* 省级简称 → 七大区域：项目名称带地域线索时，区域必须跟着城市走，不能继续按索引分配 */
  const PROVINCE_AREA = {
    '上海': '华东地区', '江苏': '华东地区', '浙江': '华东地区', '安徽': '华东地区',
    '福建': '华东地区', '江西': '华东地区', '山东': '华东地区',
    '北京': '华北地区', '天津': '华北地区', '河北': '华北地区', '山西': '华北地区',
    '内蒙古': '华北地区',
    '广东': '华南地区', '广西': '华南地区', '海南': '华南地区',
    '河南': '华中地区', '湖北': '华中地区', '湖南': '华中地区',
    '重庆': '西南地区', '四川': '西南地区', '贵州': '西南地区', '云南': '西南地区',
    '辽宁': '东北地区', '吉林': '东北地区', '黑龙江': '东北地区',
    '陕西': '西北地区', '甘肃': '西北地区', '青海': '西北地区', '宁夏': '西北地区',
    '新疆': '西北地区'
  };
  /* 项目名称里的地域线索：命中后城市 / 区域按线索取，未命中的仍按索引均匀分布。
     线索从具体到宽泛排列（如「华中科技」要先于「同济」），避免被更宽的词抢先命中。 */
  const PROJECT_CITY_HINTS = [
    ['济南', '济南市'], ['淄博', '淄博市'], ['德州', '德州市'], ['日照', '日照市'],
    ['汶上', '济宁市'], ['莱西', '青岛市'], ['王舍人', '济南市'],
    ['华中科技', '武汉市'], ['流芳', '武汉市'], ['人福医药', '武汉市'], ['同济', '上海市'],
    ['临港', '上海市'], ['滨江', '杭州市'],
    ['榆林', '榆林市'], ['福州', '福州市'], ['漳州', '漳州市'], ['厦门', '厦门市'],
    ['南宁', '南宁市'], ['重庆', '重庆市'], ['内江', '内江市'], ['三门峡', '三门峡市'],
    ['福田', '深圳市'], ['三亚', '三亚市'], ['青海', '西宁市'], ['西宁', '西宁市'],
    ['哈密', '哈密市'], ['合肥', '合肥市'], ['安徽', '合肥市'], ['平谷', '北京市'],
    ['无锡', '无锡市'], ['惠山', '无锡市'], ['山东省第二康复', '济南市']
  ];
  function cityHintOf(name) {
    for (let k = 0; k < PROJECT_CITY_HINTS.length; k++) {
      if (name.indexOf(PROJECT_CITY_HINTS[k][0]) >= 0) return PROJECT_CITY_HINTS[k][1];
    }
    return '';
  }

  D.projects = PROJECT_NAMES.map(function (nm, i) {
    const rnd = seedRand(3000 + i);
    /* 均匀落到各二级单位：LCG 连续种子的「首个随机数」高位几乎不变，
       若用 rnd() 取组织会让全部项目落到同一家单位，权限演示与下钻会失真 */
    const org = D.orgs[(i * 8 + 3) % D.orgs.length];
    const subs = D.subOrgsByParent[org.name] || [];
    /* 区域 / 城市优先按名称中的地域线索取值（如「济南遥墙机场」必须落在济南），
       没有线索的项目再按索引均匀分布：LCG 连续种子的首个输出几乎不变，
       若用 rnd() 取区域会让 45 个项目全落到华南，地图热力为空、区域筛选失真。
       仍保留一次随机抽取，保持后续金额 / 类型等字段的既有序列不变。 */
    pick(rnd, AREAS);
    const hintCity = cityHintOf(nm);
    const area = hintCity
      ? (PROVINCE_AREA[D.CITY_PROVINCE[hintCity]] || AREAS[i % AREAS.length])
      : AREAS[i % AREAS.length];
    const areaCities = CITY_BY_AREA[area] || [];
    const city = hintCity || (areaCities.length
      ? areaCities[Math.floor(i / AREAS.length) % areaCities.length] : '');
    /* 在原来的 city 抽取位置消费一次随机数，保持后续金额 / 状态等序列不变 */
    const cityPick = function () {
      if (areaCities.length) pick(rnd, areaCities);
      return city;
    };
    const amt = between(rnd, 860, 18600, 1);
    /* 业态 / 状态按稳定索引分布，避免首个随机数让项目业态只剩 3 类、状态几乎全是在建。
       仍保留原位置的随机抽取，维持金额 / 承包模式等后续字段序列。 */
    const format = FORMATS[(i * 3 + 1) % FORMATS.length];
    const status = i % 13 === 0 ? '竣工' : (i % 19 === 0 ? '停工' : '在建');
    const formatPick = function () { pick(rnd, FORMATS); return format; };
    const statusPick = function () { rnd(); return status; };
    return {
      code: 'XM' + String(20260000 + i * 137), name: nm,
      org: org.name, orgCode: org.code,
      subOrg: subs.length ? pick(rnd, subs).name : '',
      type: pick(rnd, TYPES), format: formatPick(),
      status: statusPick(),
      mode: pick(rnd, MODES), area: area, city: cityPick(),
      amount: amt, purchase: +(amt * between(rnd, 0.32, 0.68)).toFixed(1),
      doneRatio: between(rnd, 12, 100, 1)
    };
  });
  D.projectsByOrg = {};
  D.projects.forEach(function (p) { (D.projectsByOrg[p.org] = D.projectsByOrg[p.org] || []).push(p); });

  /* ============================================================
     行政区域树：省 → 市 → 区县（区县为最小可选粒度）
     仅保留原型覆盖城市的部分区县，便于树选择演示；名称可按实际行政区划继续补全。
     ============================================================ */
  const PROVINCE_FULL = {
    北京: '北京市', 天津: '天津市', 上海: '上海市', 重庆: '重庆市',
    河北: '河北省', 山西: '山西省', 内蒙古: '内蒙古自治区',
    辽宁: '辽宁省', 吉林: '吉林省', 黑龙江: '黑龙江省',
    江苏: '江苏省', 浙江: '浙江省', 安徽: '安徽省', 福建: '福建省', 江西: '江西省',
    山东: '山东省', 河南: '河南省', 湖北: '湖北省', 湖南: '湖南省',
    广东: '广东省', 广西: '广西壮族自治区', 海南: '海南省',
    四川: '四川省', 贵州: '贵州省', 云南: '云南省',
    陕西: '陕西省', 甘肃: '甘肃省', 青海: '青海省',
    宁夏: '宁夏回族自治区', 新疆: '新疆维吾尔自治区'
  };
  const REGION_DISTRICTS = {
    '北京市': ['东城区', '西城区', '朝阳区', '海淀区', '丰台区', '通州区', '顺义区', '大兴区'],
    '天津市': ['和平区', '河东区', '河西区', '南开区', '河北区', '滨海新区', '西青区', '武清区'],
    '上海市': ['黄浦区', '徐汇区', '长宁区', '静安区', '浦东新区', '闵行区', '宝山区', '嘉定区'],
    '重庆市': ['渝中区', '江北区', '南岸区', '九龙坡区', '沙坪坝区', '渝北区', '巴南区', '合川区'],
    '杭州市': ['上城区', '拱墅区', '西湖区', '滨江区', '萧山区', '余杭区', '临平区', '钱塘区'],
    '宁波市': ['海曙区', '江北区', '北仑区', '镇海区', '鄞州区', '奉化区', '余姚市', '慈溪市'],
    '温州市': ['鹿城区', '龙湾区', '瓯海区', '洞头区', '瑞安市', '乐清市', '永嘉县', '平阳县'],
    '南京市': ['玄武区', '秦淮区', '建邺区', '鼓楼区', '浦口区', '栖霞区', '江宁区', '六合区'],
    '苏州市': ['姑苏区', '虎丘区', '吴中区', '相城区', '吴江区', '昆山市', '常熟市', '张家港市'],
    '无锡市': ['梁溪区', '锡山区', '惠山区', '滨湖区', '新吴区', '江阴市', '宜兴市'],
    '济南市': ['历下区', '市中区', '槐荫区', '天桥区', '历城区', '长清区', '章丘区', '济阳区'],
    '青岛市': ['市南区', '市北区', '黄岛区', '崂山区', '李沧区', '城阳区', '即墨区', '胶州市'],
    '淄博市': ['张店区', '淄川区', '博山区', '临淄区', '周村区', '桓台县', '高青县', '沂源县'],
    '德州市': ['德城区', '陵城区', '乐陵市', '禹城市', '宁津县', '庆云县', '临邑县', '齐河县'],
    '日照市': ['东港区', '岚山区', '五莲县', '莒县'],
    '济宁市': ['任城区', '兖州区', '曲阜市', '邹城市', '微山县', '汶上县', '泗水县', '梁山县'],
    '合肥市': ['瑶海区', '庐阳区', '蜀山区', '包河区', '长丰县', '肥东县', '肥西县', '巢湖市'],
    '石家庄市': ['长安区', '桥西区', '新华区', '裕华区', '藁城区', '鹿泉区', '栾城区', '正定县'],
    '太原市': ['小店区', '迎泽区', '杏花岭区', '尖草坪区', '万柏林区', '晋源区', '清徐县', '古交市'],
    '呼和浩特市': ['新城区', '回民区', '玉泉区', '赛罕区', '土默特左旗', '托克托县', '和林格尔县', '武川县'],
    '广州市': ['荔湾区', '越秀区', '海珠区', '天河区', '白云区', '黄埔区', '番禺区', '南沙区'],
    '深圳市': ['罗湖区', '福田区', '南山区', '宝安区', '龙岗区', '盐田区', '龙华区', '坪山区'],
    '南宁市': ['兴宁区', '青秀区', '江南区', '西乡塘区', '良庆区', '邕宁区', '武鸣区', '宾阳县'],
    '海口市': ['秀英区', '龙华区', '琼山区', '美兰区'],
    '三亚市': ['海棠区', '吉阳区', '天涯区', '崖州区'],
    '厦门市': ['思明区', '海沧区', '湖里区', '集美区', '同安区', '翔安区'],
    '福州市': ['鼓楼区', '台江区', '仓山区', '马尾区', '晋安区', '长乐区', '闽侯县', '福清市'],
    '漳州市': ['芗城区', '龙文区', '龙海区', '长泰区', '漳浦县', '云霄县', '诏安县', '东山县'],
    '武汉市': ['江岸区', '江汉区', '硚口区', '汉阳区', '武昌区', '青山区', '洪山区', '东西湖区'],
    '长沙市': ['芙蓉区', '天心区', '岳麓区', '开福区', '雨花区', '望城区', '长沙县', '浏阳市'],
    '郑州市': ['中原区', '二七区', '管城回族区', '金水区', '上街区', '惠济区', '中牟县', '新郑市'],
    '三门峡市': ['湖滨区', '陕州区', '义马市', '灵宝市', '渑池县', '卢氏县'],
    '南昌市': ['东湖区', '西湖区', '青云谱区', '青山湖区', '新建区', '红谷滩区', '南昌县', '进贤县'],
    '成都市': ['锦江区', '青羊区', '金牛区', '武侯区', '成华区', '龙泉驿区', '新都区', '温江区'],
    '内江市': ['市中区', '东兴区', '威远县', '资中县', '隆昌市'],
    '昆明市': ['五华区', '盘龙区', '官渡区', '西山区', '呈贡区', '晋宁区', '安宁市', '富民县'],
    '贵阳市': ['南明区', '云岩区', '花溪区', '乌当区', '白云区', '观山湖区', '开阳县', '清镇市'],
    '沈阳市': ['和平区', '沈河区', '大东区', '皇姑区', '铁西区', '浑南区', '沈北新区', '于洪区'],
    '大连市': ['中山区', '西岗区', '沙河口区', '甘井子区', '旅顺口区', '金州区', '普兰店区', '瓦房店市'],
    '长春市': ['南关区', '宽城区', '朝阳区', '二道区', '绿园区', '双阳区', '九台区', '榆树市'],
    '哈尔滨市': ['道里区', '南岗区', '道外区', '平房区', '松北区', '香坊区', '呼兰区', '尚志市'],
    '西安市': ['新城区', '碑林区', '莲湖区', '灞桥区', '未央区', '雁塔区', '长安区', '高陵区'],
    '榆林市': ['榆阳区', '横山区', '神木市', '府谷县', '靖边县', '定边县', '绥德县', '米脂县'],
    '兰州市': ['城关区', '七里河区', '西固区', '安宁区', '红古区', '永登县', '皋兰县', '榆中县'],
    '西宁市': ['城东区', '城中区', '城西区', '城北区', '湟中区', '大通回族土族自治县', '湟源县'],
    '银川市': ['兴庆区', '西夏区', '金凤区', '永宁县', '贺兰县', '灵武市'],
    '乌鲁木齐市': ['天山区', '沙依巴克区', '新市区', '水磨沟区', '头屯河区', '达坂城区', '米东区', '乌鲁木齐县'],
    '哈密市': ['伊州区', '巴里坤哈萨克自治县', '伊吾县']
  };
  const REGION_PROVINCES = {};
  Object.keys(D.CITY_PROVINCE).forEach(function (city) {
    const short = D.CITY_PROVINCE[city];
    const province = PROVINCE_FULL[short] || (short + '省');
    if (!REGION_PROVINCES[province]) REGION_PROVINCES[province] = { label: province, children: [] };
    const cityLabel = /^(北京市|天津市|上海市|重庆市)$/.test(province) ? '市辖区' : city;
    REGION_PROVINCES[province].children.push({
      label: cityLabel,
      children: (REGION_DISTRICTS[city] || ['市辖区']).map(function (d) { return { label: d }; })
    });
  });
  D.REGION_DISTRICTS = REGION_DISTRICTS;
  D.REGION_TREE = Object.keys(REGION_PROVINCES).map(function (p) { return REGION_PROVINCES[p]; });
  /* ============================================================
     物料（大类 → 中类 → 小类）
     ============================================================ */
  const SMALL_STEEL = ['普通钢筋', '预应力钢筋', '圆钢', '角钢', '三角钢', '方钢', '扁钢', '普通钢板',
    '花纹钢板', '耐候钢板', '镀锌钢板', '压型钢板', '不锈钢板', '硅钢片', '钢绞线', '钢丝', '带钢',
    '钢丝绳', '钢丝束', '方矩管', '精制钢', '六角钢', '八角钢', '工字钢'];
  const SMALL_CONCRETE = ['普通混凝土', '透水混凝土', '泡沫混凝土', '水泥砂浆', '水泥', '预制构件', 'PC构件'];
  const SMALL_OTHER = ['防火门', '电力电缆', '电线电缆', '安装拆除费', '汽车起重机', '打桩机', '箱式房',
    '彩钢板房运输费', '建筑电梯', '消防器材', '连接器', '贝雷销', '原木', '瓷片', '实木地板', '纤维板',
    '拉条', '铜带材', '镀锌钢管', '拉手', '零星材料', '玻璃及玻璃制品', '成型构件', '电梯'];

  D.material = {
    big: ['黑色及有色金属', '非金属矿物制品', '机械设备', '电气材料', '装饰装修材料', '周转材料', '其他材料'],
    mid: ['钢材', '混凝土及制品', '木材及制品', '电缆电线', '五金制品', '化工材料'],
    small: SMALL_STEEL.concat(SMALL_CONCRETE, SMALL_OTHER),
    /* 局驾驶舱「物资进场 / 物资小类分析」固定展示的 18 个小类。
       放在数据字典里，避免图表模块再维护一份同名数组。 */
    overviewSmalls: ['普通钢筋', '预应力钢筋', '圆钢', '角钢', '方钢', '扁钢',
      '普通钢板', '花纹钢板', '镀锌钢板', '压型钢板', '不锈钢板', '钢绞线',
      '普通混凝土', '透水混凝土', '泡沫混凝土', '水泥砂浆', '水泥', '预制构件'],
    /* 主材分析三类（F2.8：钢材 / 混凝土 / 水泥） */
    main: [
      { name: '钢材', smalls: SMALL_STEEL, unit: '吨' },
      { name: '混凝土', smalls: SMALL_CONCRETE, unit: 'm³' },
      { name: '水泥', smalls: ['水泥', '水泥砂浆'], unit: '吨' }
    ],
    unitOf: function (sm) {
      /* 先处理不能靠正则可靠判定的特殊物料；否则「电梯」会被「板」类规则误判成㎡，
         「运输费」会变成面积，「铜带材」会变成个。 */
      const special = {
        '电梯': '台', '建筑电梯': '台',
        '安装拆除费': '项', '彩钢板房运输费': '项',
        '铜带材': '吨', '镀锌钢管': '米', '原木': 'm³'
      };
      if (special[sm]) return special[sm];
      if (SMALL_STEEL.indexOf(sm) >= 0 || sm === '水泥') return '吨';
      if (SMALL_CONCRETE.indexOf(sm) >= 0) return 'm³';
      if (/电缆|电线/.test(sm)) return '米';
      if (/门|板|瓷片|地板|玻璃/.test(sm)) return '㎡';
      if (/起重机|打桩机|连接器/.test(sm)) return '台';
      return '个';
    }
  };

  /* 物料分类树（大类 → 中类 → 小类）：项目驾驶舱统一的「物料分类」多选条件。
     值与展示名分开：大类 b: / 中类 m:大类/中类 / 小类 s:，同名中类挂在不同大类下也能独立勾选 */
  (function () {
    const leaf = function (n) { return { label: n, value: 's:' + n }; };
    const mid = function (big, name, smalls) {
      return { label: name, value: 'm:' + big + '/' + name, children: smalls.map(leaf) };
    };
    const big = function (name, mids) {
      return { label: name, value: 'b:' + name, children: mids };
    };
    D.material.tree = [
      big('黑色及有色金属', [mid('黑色及有色金属', '钢材', SMALL_STEEL)]),
      big('非金属矿物制品', [
        mid('非金属矿物制品', '混凝土及制品',
          ['普通混凝土', '透水混凝土', '泡沫混凝土', '水泥砂浆', '水泥', '预制构件', 'PC构件']),
        mid('非金属矿物制品', '木材及制品', ['原木', '实木地板', '纤维板'])
      ]),
      big('机械设备', [
        mid('机械设备', '五金制品',
          ['汽车起重机', '打桩机', '建筑电梯', '电梯', '连接器', '贝雷销', '消防器材'])
      ]),
      big('电气材料', [
        mid('电气材料', '电缆电线', ['电力电缆', '电线电缆', '铜带材']),
        mid('电气材料', '五金制品', ['镀锌钢管', '拉条'])
      ]),
      big('装饰装修材料', [
        mid('装饰装修材料', '化工材料', ['防火门', '瓷片', '玻璃及玻璃制品'])
      ]),
      big('周转材料', [
        mid('周转材料', '五金制品', ['箱式房', '彩钢板房运输费', '安装拆除费', '成型构件'])
      ]),
      big('其他材料', [
        mid('其他材料', '五金制品', ['拉手', '零星材料'])
      ])
    ];
  })();

  /* ============================================================
     分供商
     ============================================================ */
  const SUPPLIER_NAMES = [
    '中建八局（山东）供应链科技有限公司', '上海住总住博建筑科技有限公司', '上海豫天铄供应链有限公司',
    '上海奕钢物资有限公司', '五矿钢铁上海有限公司', '横店集团东磁股份有限公司',
    '中建八局新型建造工程有限公司', '重庆四方新材股份有限公司', '广西昌辰贸易有限公司',
    '北京德祥永信商贸有限公司', '广东美的暖通设备有限公司', '江苏沙钢集团贸易有限公司',
    '山东莱钢永锋钢铁有限公司', '安徽海螺水泥股份有限公司', '浙江中天新材料有限公司',
    '河北津西钢铁集团股份有限公司', '湖南华菱湘潭钢铁有限公司', '福建三钢闽光股份有限公司',
    '宝武集团鄂城钢铁有限公司', '中铁物资集团华东有限公司'
  ];
  D.supplierCats = ['物资供应类', '专业分包类', '劳务分包类', '设备供应类', '专业服务类',
    '租赁服务类', '运营服务类', '设计服务类', '运输服务类', '其他类'];
  D.supplierGrades = ['优秀', '良好', '合格', '不合格'];
  D.suppliers = SUPPLIER_NAMES.map(function (nm, i) {
    const rnd = seedRand(4000 + i);
    /* 保留原来的 cat 随机抽取，保证 grade / credit 等后续字段序列不变 */
    pick(rnd, D.supplierCats);
    return {
      code: 'GF' + String(10001 + i * 7), name: nm,
      creditNo: '9131' + String(10000000 + i * 137).slice(0, 8) + 'X' + (i % 10) + 'Y',
      cat: D.supplierCats[i % D.supplierCats.length], grade: pick(rnd, D.supplierGrades),
      region: pick(rnd, ['华东', '华北', '华南', '华中', '西南', '东北', '西北']),
      credit: between(rnd, 62, 99, 1),
      supplyCount: Math.floor(between(rnd, 6, 320, 0)),
      dealAmt: between(rnd, 1200, 86000, 1),
      settleAmt: between(rnd, 800, 62000, 1),
      payAmt: between(rnd, 600, 54000, 1),
      badCount: Math.floor(rnd() * 4), banCount: Math.floor(rnd() * 2),
      frozen: rnd() < 0.28
    };
  });
  D.supplierMap = {};
  D.suppliers.forEach(function (s) { D.supplierMap[s.name] = s; });
  /* 物资结算明细「领料单位」候选值：从分供商资源库同步劳务分包类 / 专业分包类。
     只读取资源模块已有分类，不在报表模块另造一份单位字典。 */
  D.subcontractSuppliers = D.suppliers.filter(function (s) {
    return s.cat === '劳务分包类' || s.cat === '专业分包类';
  });

  /* ============================================================
     指标定义（附录 A）+ 合规阈值（BR-4）
     ============================================================ */
  D.metrics = {
    purchase: [
      { key: 'costDown', name: '采购成本降低率', unit: '%', ctrl: [0, 50], desc: '（标准成本 - 总采购金额）/ 标准成本', src: '结算单 / 合同' },
      { key: 'central', name: '物资设备集中采购率', unit: '%', ctrl: [60, 100], desc: '集中采购金额 / 采购总金额', src: '采购管理系统' },
      { key: 'direct', name: '厂家直采总占比', unit: '%', ctrl: [20, 100], desc: '厂家直采金额 / 采购总金额', src: '采购管理系统' },
      { key: 'benefit', name: '物资设备采购效益率', unit: '%', ctrl: [20, 60], desc: '物资设备采购效益额 / 采购总额', src: '物资管理系统' },
      { key: 'plan', name: '采购计划执行率', unit: '%', ctrl: [70, 100], desc: '已执行计划金额 / 计划总金额', src: '采购管理系统' },
      { key: 'subCentral', name: '分包集中采购率', unit: '%', ctrl: [15, 100], desc: '分包集中采购金额 / 分包采购总金额', src: '采购管理系统' },
      { key: 'selfProc', name: '专业领域自主采购占比', unit: '%', ctrl: [0, 40], desc: '专业领域自主采购金额 / 专业领域采购总额', src: '采购管理系统' },
      { key: 'leadTime', name: '采购时效', unit: '天', ctrl: [0, 35], lowerBetter: true, desc: '招标开始到成交的平均天数', src: '招采系统' },
      { key: 'supplyChainDown', name: '供应链降本金额占比产值', unit: '%', ctrl: [1, 8], desc: '供应链降本金额 / 项目总包确权产值', src: '六项降本 + 成本降低额' }
    ],
    material: [
      { key: 'secondBargain', name: '二次议价采购成本降低率', unit: '%', ctrl: [0, 15], desc: '二次议价降低额 / 首次报价总额', src: '结算单 / 合同' },
      { key: 'orderRatio', name: '合同下单比例', unit: '%', ctrl: [70, 100], desc: '已下单金额 / 合同总额', src: '采购管理系统' },
      { key: 'payRatio', name: '按合同履约支付率', unit: '%', ctrl: [75, 100], desc: '已支付金额 / 应支付金额', src: '物资管理系统' },
      { key: 'monthSettle', name: '月度结算完成率', unit: '%', ctrl: [55, 100], desc: '本月完成月度结算数量 / 上月验收完成单据数量', src: '结算单' },
      { key: 'orderPlan', name: '订单计划使用率', unit: '%', ctrl: [60, 100], desc: '引用物资需用计划生成的订单数 / 订单总数', src: '数字建造物资需用计划' },
      { key: 'totalSettle', name: '总结算完成率', unit: '%', ctrl: [40, 100], desc: '项目总结算完成数量 / 项目物资分供商总数量（不含分包合同）', src: '结算单' }
    ],
    resource: [],
    asset: [
      { key: 'turnover', name: '资产周转率', unit: '次', ctrl: [0.5, 3], desc: '统计期资产周转额 / 平均资产余额', src: '物管系统资产模块' },
      { key: 'idle', name: '资产闲置率', unit: '%', ctrl: [0, 20], lowerBetter: true, desc: '闲置资产金额 / 资产总额', src: '物管系统资产模块' },
      { key: 'doneTurnover', name: '竣工项目资产周转率', unit: '次', ctrl: [0.2, 1.5], desc: '竣工项目资产周转额 / 平均资产余额', src: '物管系统资产模块' },
      { key: 'doneIdle', name: '竣工项目资产闲置率', unit: '%', ctrl: [0, 10], lowerBetter: true, desc: '竣工项目闲置资产 / 竣工项目资产总额', src: '物管系统资产模块' },
      { key: 'depRate', name: '资产折旧率', unit: '%', ctrl: [5, 30], desc: '当期折旧额 / 资产原值', src: '物管系统资产模块' }
    ]
  };

  /* ============================================================
     日期
     ============================================================ */
  D.today = '2026-09-15';
  D.defaultRange = ['2026-01-01', '2026-09-15'];
  D.months12 = ['2025-10', '2025-11', '2025-12', '2026-01', '2026-02', '2026-03',
    '2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09'];

  /* ============================================================
     看板聚合
     ============================================================ */
  D.scopeOrgs = function (orgNames) {
    if (!orgNames || !orgNames.length) return D.orgs.slice();
    return D.orgs.filter(function (o) { return orgNames.indexOf(o.name) >= 0; });
  };

  const BUCKET = { purchase: 'kpi', material: 'kpiMat', asset: 'kpiAsset', resource: 'res' };

  D.summary = function (tab, orgNames) {
    const list = D.scopeOrgs(orgNames);
    const src = list.length ? list : D.orgs;
    const bucket = BUCKET[tab] || 'kpi';
    const out = {};
    (D.metrics[tab] || []).forEach(function (m) {
      const vals = src.map(function (o) { return (o[bucket] || {})[m.key] || 0; });
      out[m.key] = round(vals.reduce(function (a, b) { return a + b; }, 0) / (vals.length || 1));
    });
    if (tab === 'purchase' || !tab) {
      out.amount = round(src.reduce(function (a, o) { return a + o.amount; }, 0));
      out.cum = round(src.reduce(function (a, o) { return a + o.cum; }, 0));
    }
    if (tab === 'resource') {
      const keys = ['onStock', 'newIn', 'quality', 'quit', 'active', 'bad'];
      keys.forEach(function (k) {
        out[k] = Math.round(src.reduce(function (a, o) { return a + o.res[k]; }, 0));
      });
      out.perf = round(src.reduce(function (a, o) { return a + o.res.perf; }, 0), 1);
      out.perfQuality = round(src.reduce(function (a, o) { return a + o.res.perfQuality; }, 0), 1);
      out.avgPerf = round(src.reduce(function (a, o) { return a + o.res.avgPerf; }, 0) / (src.length || 1), 1);
      out.qualityRate = round(out.quality / (out.onStock || 1) * 100);
    }
    return out;
  };

  /* 地图分布（项目按省计数） */
  D.provinceDist = function () {
    const m = {};
    D.projects.forEach(function (p) {
      /* 项目上的 city 是地级市名，地图的 province.short 是省级简称；
         必须走完整的 CITY_PROVINCE 映射，否则「广州市」「厦门市」永远不会命中「广东」「福建」。 */
      const prov = D.CITY_PROVINCE[p.city] || String(p.city || '').replace(/市$/, '');
      if (prov) m[prov] = (m[prov] || 0) + 1;
    });
    return Object.keys(m).map(function (k) { return { name: k, value: m[k] }; });
  };

  /* ============================================================
     明细行生成
     ============================================================ */
  function genRows(n, build, seed) {
    const rnd = seedRand(seed);
    const out = [];
    for (let i = 0; i < n; i++) out.push(build(i, rnd));
    return out;
  }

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
        brand: ['宝武', '沙钢', '海螺', '鞍钢'][i % 4],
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

  /* --- 资产处置（Axure《项目驾驶舱 › 资产页签 › 资产处置》列表字段选择-资源+资产 state2） --- */
  D.genAssetDisposeRows = function (n) {
    return genRows(n || 12, function (i, rnd) {
      const p = pick(rnd, D.projects);
      const cnt = pick(rnd, [6, 12, 24, 48, 96]);
      const years = between(rnd, 1.5, 12.6, 1);
      const orig = between(rnd, 12, 480, 1);
      return {
        disposeCode: 'CZ-' + (202600000 + i * 47),
        assetCode: 'ZC' + (202600000 + i * 37),
        batchCode: 'PC-' + (20240807 + i * 3) + '-' + String(204475 + i * 7).padStart(9, '0'),
        brand: pick(rnd, ['三一', '中联', '徐工', '柳工', '—']),
        otherAttr: pick(rnd, ['甲供', '甲控', '乙供']),
        assetStatus: pick(rnd, D.DICT.assetStatuses),
        attr: pick(rnd, D.DICT.assetTransferAttrs),
        category: pick(rnd, D.DICT.assetTransferCategories),
        desc: pick(rnd, ['彩钢板房', '塔式起重机', '施工升降机', '活动板房', '全站仪', '挖掘机']),
        countType: pick(rnd, ['数量', '面积', '重量']),
        actualQty: cnt, disposeQty: Math.max(1, Math.round(cnt * between(rnd, 0.3, 1))), turnedTimes: Math.floor(between(rnd, 0, 9, 0)),
        condition: pick(rnd, ['已达到', '未达到']),
        origAmt: orig, usedYears: years, residual: round(orig * between(rnd, 0.02, 0.2)),
        netAmt: round(orig * Math.max(0, 1 - years / 15) * between(rnd, 0.85, 1.0)),
        keeper: p.org + '物资部', keeperUser: pick(rnd, D.DICT.people.core),
        disposeDate: '2026-0' + (1 + Math.floor(rnd() * 9)) + '-' + String(1 + Math.floor(rnd() * 27)).padStart(2, '0'),
        status: pick(rnd, ['待审批', '已审批', '已处置'])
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
