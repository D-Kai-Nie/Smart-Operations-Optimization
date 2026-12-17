/* 项目驾驶舱 › 资产页签（由 view-project.js 拆分） */
(function (D) {
  'use strict';
  const S = D.projectShared;
  const esc = D.esc;
  const PS = S.PS, PJ_ROWS = S.PJ_ROWS;
  const section = S.section;
  const pjFilter = S.pjFilter, pjListBlock = S.pjListBlock, pjPager = S.pjPager;
  const pjScopeRows = S.pjScopeRows, pjFilterRows = S.pjFilterRows, pjPageRows = S.pjPageRows;
  const P_COL = S.P_COL, P_NUM = S.P_NUM, P_DOC = S.P_DOC;
  const PJ_ATRANS_COLS = [
    P_COL('idx', '序号', 56, { sticky: true }),
    P_COL('transferCode', '资产调拨单号', 160, { sticky2: true, render: P_DOC('assetTransfer') }),
    P_COL('assetCode', '资产编号', 150), P_COL('batchCode', '批次编号', 160),
    P_COL('desc', '资产描述', 220), P_COL('brand', '品牌', 100),
    P_COL('otherAttr', '其他采购属性', 120), P_COL('assetStatus', '资产状态', 110),
    P_COL('attr', '资产属性', 110), P_COL('category', '资产类别', 130),
    P_COL('fromOrgType', '发起单位类型', 120),
    P_COL('outOrg', '调出公司', 180), P_COL('outImpl', '调出项目实施单位', 200), P_COL('outProject', '调出项目', 220),
    P_COL('inOrg', '调入公司', 180), P_COL('inImpl', '调入项目实施单位', 200), P_COL('inProject', '调入项目', 220),
    P_NUM('applyQty', '调出申请数量', 130), P_NUM('outQty', '调出发货数量', 130),
    P_NUM('priceNoTax', '调拨不含税单价', 140), P_NUM('origPriceNoTax', '原值不含税单价', 140),
    P_NUM('amtNoTax', '调拨总额(不含税)', 150), P_NUM('origAmt', '原值总额(不含税)', 150),
    P_NUM('taxRate', '税率', 90), P_COL('location', '存放地点', 150)
  ];
  const PJ_ATRANS_DEF = ['idx', 'transferCode', 'assetCode', 'desc', 'assetStatus', 'outOrg', 'outProject',
    'inOrg', 'inProject', 'applyQty', 'outQty', 'amtNoTax'];

  /* ---------- 筛选控件（与数据报表页同构件：真下拉 / 真日期，不是静态文字） ---------- */

  /* 资产台账「盘点信息」：同一资产可能多次盘点（盘点方案编号 1~4 张），最多显示 2 张，
     其余以省略号收起（悬停看全部编号） */
  function pjAssetInvText(v) {
    const list = Array.isArray(v) ? v : (v ? String(v).split('、') : []);
    if (!list.length) return '—';
    const head = list.slice(0, 2).map(esc).join('、');
    if (list.length <= 2) return head;
    return head + '<span class="dsc-more" title="全部 ' + list.length + ' 张：' + esc(list.join('、')) + '">…</span>';
  }

  const PJ_ASSET_COLS = [
    P_COL('idx', '序号', 56, { sticky: true }),
    P_COL('assetCode', '资产编码', 150, { sticky2: true, link: true }),
    /* 字段更名（9.211）：原「资产类别」（项目固定资产 / 项目非固定资产）→ 资产属性（category）；
       数据字典《项目资产分类》11 类 → 资产分类（assetCat）；原 固定 / 非固定 的 attr 字段移出本表。
       9.212：去掉 操作 / 资产二级类别；是否验收 / 是否盘点 / 是否调拨 / 是否处置 →
       验收信息（acceptCode）/ 盘点信息（invPlanCode）/ 调拨信息（transferCode）/ 处置信息（disposeCode），
       值改为对应单据号；资产总数 → 资产数量、资产总额(万元) → 资产原值、保管单位 → 保管人（keeperUser）；
       新增 原值单价（元 = 资产原值 × 10000 ÷ 资产数量） */
    P_COL('category', '资产属性', 130), P_COL('assetCat', '资产分类', 130),
    P_COL('desc', '资产描述', 170), P_COL('brand', '资产品牌', 100),
    P_COL('sourceOrg', '来源单位', 130), P_COL('sourceType', '来源类型', 100),
    P_COL('location', '存放地点', 130), P_COL('implOrg', '实施单位', 130),
    P_NUM('assetAmt', '资产原值', 140), P_NUM('origUnitPrice', '原值单价(元)', 130),
    P_COL('keeperUser', '保管人', 100), P_COL('user', '使用人', 90),
    P_NUM('assetCount', '资产数量', 110), P_COL('origCode', '原资产编码', 140),
    P_NUM('usingCount', '在用数量', 100), P_NUM('scrapCount', '报废数量', 100),
    P_NUM('idleCount', '闲置数量', 100), P_NUM('repairCount', '维保数量', 100),
    P_COL('acceptCode', '验收信息', 170),
    P_COL('invPlanCode', '盘点信息', 280, { render: pjAssetInvText }),
    P_COL('transferCode', '调拨信息', 170),
    P_COL('disposeCode', '处置信息', 150),
    P_NUM('buyAmt', '资产购置金额(万元)', 160), P_NUM('depAmt', '调拨摊销折旧金额(万元)', 190)
  ];
  const PJ_ASSET_DEF = ['idx', 'assetCode', 'category', 'assetCat', 'desc', 'location', 'keeperUser',
    'assetAmt', 'assetCount', 'origUnitPrice', 'acceptCode', 'invPlanCode'];

  /* ============================================================
     关联单据弹窗（Axure《项目驾驶舱》里的 7 个联动弹窗：
       引用订单 / 领料关联对账单 / 退货关联结算 / 总结算 /
       资产台账-是否验收·是否盘点·是否调拨·是否处置）
     ============================================================ */

  /* 资产柱线图卡片：与物资 / 采购页签同款「蓝柱 + 占比红折线」卡头 + 图例；
     inSplit=true 时用于并排分栏（卡片自身不再带下边距，由外层分栏控制） */
  function assetChartCard(id, title, extra, barName, inSplit) {
    return '<div class="dsc-card' + (inSplit ? '' : ' u-mb-lg') + '"><div class="dsc-card__header">' +
      '<div class="dsc-card__title">' + esc(title) + '</div>' +
      '<div class="dsc-card__extra">' + esc(extra) + '</div></div>' +
      '<div class="dsc-card__body"><div class="dsc-chart" id="' + id + '" style="height:320px"></div>' +
      '<div class="ck-legend">' +
      '<span><i style="background:#2468F2"></i>' + esc(barName) + '</span>' +
      '<span><i class="ck-legend__line ck-legend__line--red"></i>占比（%）</span></div></div></div>';
  }
  /* 项目资产台账 30 条明细：在生成器数据上补齐「其他」来源。
     台账生成器的来源类型只有 采购 / 调拨（资产明细表口径只保留 采购 / 调拨）；
     项目台账按行序把每 7 行的第 5 行（下标 4 / 11 / 18 / 25，均为采购来源）归为「其他」
     （现场自制 / 接受捐赠 / 盘盈等），台账列表的隐藏列「来源类型」与资产来源分布饼图同源 */
  function pjGcd(a, b) {
    while (b) { const t = a % b; a = b; b = t; }
    return a;
  }
  function pjAssetLedgerRows(p) {
    return pjScopeRows(D.genAssetRows(30), p).map(function (r, i) {
      const o = i % 7 === 4 ? Object.assign({}, r, { sourceType: '其他' }) : Object.assign({}, r);
      /* 资产原值 = 资产数量 × 原值单价（9.213）：
         先按 原值 ÷ 数量 算出原值单价（元），取整到 100 ÷ gcd(数量, 100) 元的步长
         （保证 数量 × 单价 恰为 100 元的整数倍 → 原值（万元）正好 2 位小数），
         再由「数量 × 原值单价」反算资产原值，使列表三列数值严格对齐、可直接验算 */
      const cnt = o.assetCount || 0;
      if (cnt) {
        const step = 100 / pjGcd(cnt, 100);
        o.origUnitPrice = Math.round((o.assetAmt || 0) * 10000 / cnt / step) * step;
        o.assetAmt = D.round(cnt * o.origUnitPrice / 10000, 2);
      } else {
        o.origUnitPrice = 0;
      }
      return o;
    });
  }
  /* 资产分类金额分布（资产台账金额分布图 / 资产类别周转率图共用同一口径）：类别取数据字典
     《项目资产分类》11 类（项目资产类别.png，顺序一致），按台账明细的资产分类 assetCat 汇总资产总额（万元） */
  function pjAssetClassDist(p) {
    const m = {};
    pjAssetLedgerRows(p).forEach(function (r) {
      m[r.assetCat] = D.round((m[r.assetCat] || 0) + (r.assetAmt || 0), 1);
    });
    return D.ASSET_CATEGORIES.map(function (c) {
      return { name: c.name, value: m[c.name] || 0 };
    });
  }
  /* 资产来源分布（饼图）：值集 采购 / 调拨 / 其他，金额 = 资产总额（万元） */
  function pjAssetSourceDist(p) {
    const m = { '采购': 0, '调拨': 0, '其他': 0 };
    pjAssetLedgerRows(p).forEach(function (r) {
      const k = m[r.sourceType] != null ? r.sourceType : '其他';
      m[k] = D.round(m[k] + (r.assetAmt || 0), 1);
    });
    return [
      { name: '采购', value: m['采购'], color: '#4285F4' },
      { name: '调拨', value: m['调拨'], color: '#34A853' },
      { name: '其他', value: m['其他'], color: '#FB923C' }
    ];
  }
  /* 资产来源分布图例（与资源页签「分供商经营类型」同一套 ck-pielegend）：只列 色块 + 名称，
     金额与占比直接标注在饼图扇区的引线标签上（9.209） */
  function pjAssetSourceLegend(rows) {
    return '<div class="ck-pielegend pj-srcpie__legend">' + rows.map(function (r) {
      return '<span class="ck-pielegend__item"><i style="background:' + r.color + '"></i>' +
        '<span class="ck-pielegend__name">' + esc(r.name) + '</span></span>';
    }).join('') + '</div>';
  }
  /* 资产调拨行（9.215）：调出项目 / 调入项目 一方必为本项目，另一方为其他项目；
     附加「调拨方向」筛选值 pjDir：调入项目 = 本项目 → 只看调入；调出项目 = 本项目 → 只看调出 */
  function pjAssetTransferRows(p) {
    return pjScopeRows(D.genAssetTransferRows(), p).map(function (r) {
      r.pjDir = r.inProject === p.name ? '只看调入' : (r.outProject === p.name ? '只看调出' : '');
      return r;
    });
  }
  const PJ_TARGET_COLORS = ['#4285F4', '#34A853', '#1F4E79', '#FB923C', '#EA4335', '#9B51E0'];
  /* 资产周转流向分布（左 1/3 环状图）：
     · 调出对象 = 调出项目为本项目的调拨行，按「调入项目」（不含本项目）汇总调拨金额（万元）；
     · 调入对象 = 调入项目为本项目的调拨行，按「调出项目」（不含本项目）汇总调拨金额（万元） */
  function pjAssetTransferTargets(p) {
    const out = {}, inn = {};
    pjAssetTransferRows(p).forEach(function (r) {
      const amt = D.round((r.amtNoTax || 0) / 1e4, 1);
      if (r.outProject === p.name && r.inProject !== p.name) {
        out[r.inProject] = D.round((out[r.inProject] || 0) + amt, 1);
      } else if (r.inProject === p.name && r.outProject !== p.name) {
        inn[r.outProject] = D.round((inn[r.outProject] || 0) + amt, 1);
      }
    });
    const pack = function (m) {
      return Object.keys(m).map(function (k) { return { name: k, value: m[k] }; })
        .sort(function (a, b) { return b.value - a.value; })
        .map(function (x, i) {
          return { name: x.name, value: x.value, color: PJ_TARGET_COLORS[i % PJ_TARGET_COLORS.length] };
        });
    };
    return { out: pack(out), in: pack(inn) };
  }
  /* 对方项目名过长：图上标签与图例统一截断为「前 6 字 + …」（悬停 title / tooltip 看全名） */
  function pjFlowShort(name) {
    const s = String(name || '');
    return s.length > 6 ? s.slice(0, 6) + '…' : s;
  }
  /* 资产周转流向图例：与资产来源分布同一套 ck-pielegend（单行居中，只列 色块 + 名称，
     金额与占比直接标在环状图画上；长项目名截断显示，title 保留全名） */
  function pjAssetFlowLegend(rows) {
    return '<div class="ck-pielegend pj-srcpie__legend">' + rows.map(function (r) {
      return '<span class="ck-pielegend__item"><i style="background:' + r.color + '"></i>' +
        '<span class="ck-pielegend__name" title="' + esc(r.name) + '">' + esc(pjFlowShort(r.name)) + '</span></span>';
    }).join('') + '</div>';
  }
  /* 资产周转流向卡（资产周转情况 · 左 1/3）：调出对象 / 调入对象 两个方向用胶囊页签切换（PS.assetFlow） */
  function assetFlowCard(p) {
    const dir = PS.assetFlow === 'in' ? 'in' : 'out';
    const tg = pjAssetTransferTargets(p);
    const rows = dir === 'in' ? tg.in : tg.out;
    return '<div class="dsc-card"><div class="dsc-card__header pj-flow__head">' +
      '<div class="dsc-card__title">资产周转流向</div>' +
      '<div class="dsc-card__extra"><span class="dsc-tabs dsc-tabs--pill pj-flow__tabs" data-atflow>' +
      [['out', '调出对象'], ['in', '调入对象']].map(function (x) {
        return '<div class="dsc-tabs__item' + (dir === x[0] ? ' dsc-tabs__item--active' : '') +
          '" data-af="' + x[0] + '">' + x[1] + '</div>';
      }).join('') + '</span></div></div>' +
      '<div class="dsc-card__body pj-srcpie pj-flow">' +
      '<div class="pj-flow__note">' + (dir === 'in' ? '按调出项目（不含本项目）' : '按调入项目（不含本项目）') +
      ' · 调拨金额（万元）与占比</div>' +
      '<div class="dsc-chart" id="pjAssetFlow" style="height:230px"></div>' +
      pjAssetFlowLegend(rows) + '</div></div>';
  }

  function assetTab(p) {
    const rowsAll = pjAssetLedgerRows(p);
    PJ_ROWS['pj-asset'] = rowsAll;
    const rows = pjFilterRows('pj-asset', rowsAll);
    const view = pjPageRows('pj-asset', rows);
    const cols = D.colsOf('pj-asset', PJ_ASSET_COLS, PJ_ASSET_DEF);
    const atRows = pjAssetTransferRows(p);
    /* 区块结构（9.206 / 9.207 / 9.215 / 9.216）：两个区块，均为「上图 → 中查 → 下表」（资产处置区块已整体去除）
       资产台账全数据 = 【左 1/3 资产来源分布环状图｜右 2/3 资产台账金额分布柱线图（11 类资产分类）】→ 查询 → 资产台账
       资产周转情况   = 【左 1/3 资产周转流向环状图（调出对象 / 调入对象页签切换）｜右 2/3 资产类别周转率柱线图】→ 查询 → 资产调拨台账 */
    return section('资产台账全数据',
        '<div class="dsc-split dsc-split--1-2 u-mb-lg">' +
        '<div class="dsc-card"><div class="dsc-card__header">' +
        '<div class="dsc-card__title">资产来源分布</div>' +
        '<div class="dsc-card__extra">按资产来源 · 采购 / 调拨 / 其他</div></div>' +
        '<div class="dsc-card__body pj-srcpie"><div class="dsc-chart" id="pjAssetSrcPie" style="height:230px"></div>' +
        pjAssetSourceLegend(pjAssetSourceDist(p)) + '</div></div>' +
        assetChartCard('pjAssetLedgerDist', '资产台账金额分布',
          '按资产分类（项目资产分类 11 类）· 资产总额（万元）与占比', '资产总额（万元）', true) +
        '</div>' +
        /* 查询条件与台账字段对齐（9.212）：更多条件里的 保管单位 → 保管人；是否验收 / 是否盘点 /
           是否调拨 / 是否处置 → 验收信息 / 盘点信息 / 调拨信息 / 处置信息（按单据号文本包含查询）；
           9.213：主条件新增「资产编码」（文本输入，按资产编码包含匹配） */
        pjFilter([['资产编码'], ['资产状态'], ['资产属性', D.DICT.assetLedgerCategories],
            ['资产分类', D.ASSET_CAT_NAMES], ['存放地点', D.DICT.assetLocations]],
          [['保管人', D.DICT.people.extended], ['使用人'],
            ['验收信息'], ['盘点信息'], ['调拨信息'], ['处置信息']],
          undefined, 'pj-asset') +
        '<div class="dsc-card"><div class="dsc-card__header">' +
        '<div class="dsc-card__title">资产台账</div>' +
        '<div class="dsc-card__extra">在用 / 闲置 / 报废 / 维保 四状态可穿透' +
        D.colGear('data-pj-cols="pj-asset"', '设置列：资产台账全数据（Axure 列表字段选择-资源+资产）') + '</div></div>' +
        D.table({
          cols: cols, rows: view.rows.map(function (r, i) { return Object.assign({ idx: view.start + i + 1 }, r); }),
          maxHeight: 460, foot: pjPager('pj-asset', view)
        }) + (rows.length ? '' : '<div class="dsc-table__footnote">没有符合筛选条件的记录，请调整条件后重新查询</div>') +
        '</div>') +
      section('资产周转情况',
        '<div class="dsc-split dsc-split--1-2 u-mb-lg">' +
        assetFlowCard(p) +
        assetChartCard('pjAssetTurnDist', '资产类别周转率',
          '按资产类别（11 类）· 周转率口径见 PRD Q-08（待确认）',
          '占用原值（万元）', true) +
        '</div>' +
        pjListBlock({ title: '资产调拨台账', key: 'pj-atrans', rows: atRows, last: true,
          tip: '调拨总额 / 原值总额 双口径',
          fields: [['资产调拨单'], ['调拨方向', ['只看调入', '只看调出']], ['资产编号'], ['调出公司'], ['调入公司']],
          more: [['调出项目'], ['调出项目实施单位'], ['调入项目'], ['调入项目实施单位'],
            ['资产属性', D.DICT.assetTransferAttrs], ['资产类别', D.DICT.assetTransferCategories],
            ['资产状态'], ['调拨申请时间'], ['调拨完成时间']] }));
  }


  D.projectLists['pj-asset'] = { cols: PJ_ASSET_COLS, def: PJ_ASSET_DEF, title: '资产台账全数据' };
  D.projectLists['pj-atrans'] = { cols: PJ_ATRANS_COLS, def: PJ_ATRANS_DEF, title: '资产调拨台账' };
  D.projectShared.pjAssetTurnDist = pjAssetClassDist;
  D.projectShared.pjAssetLedgerDist = pjAssetClassDist;
  D.projectShared.pjAssetSourceDist = pjAssetSourceDist;
  D.projectShared.pjAssetTransferTargets = pjAssetTransferTargets;
  D.projectTabs.asset = assetTab;
})(window.APP);
