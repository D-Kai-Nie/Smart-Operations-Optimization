/* ============================================================
   F3 项目驾驶舱（PRD F3.1–F3.7）
   版式对齐 Axure 导出稿（长滚动看板）：
   项目选择器 → 采购 / 物资 / 分供商 / 资产 页签 → 项目核心指标
   → 招采分析（计划状态分布 / 物料分类分布 / 发起-响应-评审-成交）
   → 合同分析（合同数量与总额 + 合同明细分析）
   → 履约分析（大/中/小分类集采情况 + 核心物料结算平均价格）
   ============================================================ */
(function (D) {
  'use strict';
  const esc = D.esc;

  const PS = {
    tab: 'purchase',                 // 采购 / 物资 / 资源 / 资产
    planKind: 'day',                 // 需用计划默认打开日常计划
    transferKind: 'out',             // 物资调拨默认展示调出
    usageKind: 'pick',               // 物资使用情况默认展示领料
    assetFlow: 'out',                // 资产周转流向：调出对象 / 调入对象（页签切换）
    contractPage: 1                  // 合同明细分析当前页
  };
  D.projectState = PS;

  const TABS = [['purchase', '采购'], ['material', '物资'], ['supplier', '资源'], ['asset', '资产']];

  /* ============================================================
     各列表的动态字段（Axure《项目驾驶舱》三个「列表字段选择」面板逐项抄录）
       · 列表字段选择-合同明细（77 项，与采购报表明细同一套）
       · 列表字段选择-物资页签（需用计划 / 结算明细 / 领料 / 退货 / 盘点 / 调拨 / 闲废）
       · 列表字段选择-资源+资产（分供商履约 / 资产调拨 / 资产处置 / 全资产明细）
     ============================================================ */
  const P_COL = function (k, n, w, o) { return Object.assign({ key: k, name: n, width: w || 130 }, o || {}); };
  const P_NUM = function (k, n, w, o) { return P_COL(k, n, w, Object.assign({ num: true }, o || {})); };
  /* 关联单据链接单元格（点击打开 Axure 的各类关联单据弹窗） */
  const P_DOC = function (kind) {
    return function (v) {
      if (v == null || v === '' || v === '—') return '—';
      return '<span class="dsc-table__link" data-pj-doc="' + esc(kind) + '|' + esc(v) + '">' + esc(v) + '</span>';
    };
  };

  function dateInputs(label) {
    return '<input class="dsc-field" type="date" data-pj-field="' + esc(label) + '" value="' +
      esc(D.defaultRange[0]) + '"/><span class="dsc-daterange__sep">~</span>' +
      '<input class="dsc-field" type="date" data-pj-field="' + esc(label) + '结束" value="' +
      esc(D.defaultRange[1]) + '"/>';
  }

  const GRAIN_CARET = '<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" ' +
    'stroke-width="1.6" stroke-linecap="round"><path d="M4 6.5l4 4 4-4"/></svg>';

  /* ---------- 项目（R1：按权限过滤） ---------- */
  function scopedProjects() {
    if (D.scope.level === 1) return D.projects;
    const subs = D.subOrgsByParent[D.scope.name] || [];
    const names = subs.map(function (s) { return s.name; });
    return D.projects.filter(function (x) {
      return x.org === D.scope.name || names.indexOf(x.subOrg) >= 0;
    });
  }

  function curProject(q) {
    const pool = scopedProjects();
    let p = null;
    if (q.project) p = pool.filter(function (x) { return x.name === q.project; })[0];
    if (!p && q.pcode) p = pool.filter(function (x) { return x.code === q.pcode; })[0];
    return p || pool[0] || D.projects[0];
  }

  function section(title, body) {
    return '<section class="project-cockpit-section">' +
      '<div class="dsc-section-head"><h2 class="dsc-section-head__title">' + esc(title) + '</h2></div>' +
      body + '</section>';
  }

  function subHead(title, extra) {
    return '<div class="dsc-subhead"><span class="dsc-subhead__title">' + esc(title) + '</span>' +
      (extra ? '<span class="dsc-subhead__extra">' + extra + '</span>' : '') + '</div>';
  }

  /* 项目页通用图卡：只统一 HTML 外壳，各图表的数据与坐标配置仍由页签自己维护 */
  function pjChartCard(id, title, extra, series, height, withMargin) {
    return '<div class="dsc-card' + (withMargin === false ? '' : ' u-mb-lg') + '"><div class="dsc-card__header">' +
      '<div class="dsc-card__title">' + esc(title) + '</div>' +
      '<div class="dsc-card__extra">' + esc(extra) + '</div></div>' +
      '<div class="dsc-card__body"><div class="dsc-chart" id="' + esc(id) + '" style="height:' +
      (height || 230) + 'px"></div>' +
      '<div class="ck-legend">' +
      '<span><i style="background:#2468F2"></i>' + esc(series) + '</span>' +
      '<span><i class="ck-legend__line ck-legend__line--red"></i>占比（%）</span></div></div></div>';
  }

  /* 简单表卡：卡片头 + 设置列 + 表体 + 空结果说明；调用方仍自行负责筛选、分页与表格配置 */
  function pjSimpleListCard(o) {
    return '<div class="dsc-card' + (o.last ? '' : ' u-mb-lg') + '">' +
      '<div class="dsc-card__header"><div class="dsc-card__title">' + esc(o.title) + '</div>' +
      '<div class="dsc-card__extra">' + (o.extra || '') +
      D.colGear(o.gear, o.gearTip) + '</div></div>' +
      (o.body != null ? o.body : D.table(o.table)) +
      (o.empty ? '<div class="dsc-table__footnote">没有符合筛选条件的记录，请调整条件后重新查询</div>' : '') +
      '</div>';
  }

  function stat(label, value, unit, digits) {
    return '<div class="dsc-stat"><div class="dsc-stat__label">' + esc(label) + '</div>' +
      '<div class="dsc-stat__value">' + (digits === 0 ? D.fmtInt(value) : D.fmtNum(value, digits == null ? 2 : digits)) +
      '<span class="dsc-stat__unit">' + esc(unit) + '</span></div></div>';
  }

  /* ---------- 项目选择条（右上「项目 [选择器]」，切换即锁定项目） ---------- */
  function projectBar(p) {
    const pool = scopedProjects();
    return '<div class="pj-bar">' +
      '<span class="pj-bar__label">项目</span>' +
      '<select class="pj-select" data-pj-picker>' + pool.map(function (x) {
        return '<option value="' + esc(x.name) + '"' + (x.name === p.name ? ' selected' : '') + '>' +
          esc(x.name) + '</option>';
      }).join('') + '</select>' +
      '</div>';
  }

  /* ---------- 项目信息：采购金额构成 + 信息栅格 ----------
     原定位地图占位改为「总采购金额 + 五类构成 + 占比」，五类口径与配色沿用局驾驶舱的采购金额构成；
     金额按项目总采购额派生，五类之和严格等于总额 */
  const PJ_BUY_MIX = [
    { name: '专业分包结算', share: 43.02, color: '#4285F4' },
    { name: '物资结算', share: 27.37, color: '#1F4E79' },
    { name: '劳务分包结算', share: 25.17, color: '#34A853' },
    { name: '设备结算', share: 3.12, color: '#FB923C' },
    { name: '专业服务结算', share: 1.32, color: '#EA4335' }
  ];
  /* 项目对象在 data.js 初始化后保持不变；视图只读这些确定性结果，可按项目缓存 */
  const PJ_VIEW_CACHE = new WeakMap();
  function pjViewMemo(p, key, build) {
    let cache = PJ_VIEW_CACHE.get(p);
    if (!cache) { cache = {}; PJ_VIEW_CACHE.set(p, cache); }
    if (!Object.prototype.hasOwnProperty.call(cache, key)) cache[key] = build();
    return cache[key];
  }
  function pjBuyMix(p) {
    return pjViewMemo(p, 'buyMix', function () {
      const total = D.round(p.purchase, 2);
      let used = 0;
      return PJ_BUY_MIX.map(function (m, i) {
        const v = i === PJ_BUY_MIX.length - 1
          ? D.round(total - used, 2)
          : D.round(total * m.share / 100, 2);
        used = D.round(used + v, 2);
        return { name: m.name, value: v, pct: m.share, color: m.color };
      });
    });
  }
  function projectInfo(p) {
    const info = [
      ['项目类型', p.type], ['承包模式', p.mode],
      ['所属区域', '中国 / ' + p.area + ' / ' + p.city], ['实施单位', (p.subOrg || p.org) + ''],
      ['物资人员配置', '2 人'], ['总包合同金额', D.fmtNum(p.amount, 2) + ' 万元'],
      ['合同开竣工日期', '2026-03-01 ~ 2026-12-31'], ['项目状态', p.status]
    ];
    return '<div class="pj-info">' +
      '<div class="pj-info__buy">' +
      '  <div class="pj-buy__head"><span class="pj-buy__title">采购金额构成</span>' +
      '    <span class="pj-buy__total">总采购金额 <b>' + D.fmtNum(p.purchase, 2) + '</b> 万元</span></div>' +
      '  <div class="pj-buy__body">' +
      '    <div class="pj-buy__ring"><div class="dsc-chart" id="pjBuyPie" style="height:170px"></div></div>' +
      '    <div class="pj-buy__legend">' + pjBuyMix(p).map(function (m) {
        return '<div class="pj-buy__item"><i style="background:' + m.color + '"></i>' +
          '<span class="pj-buy__name">' + esc(m.name) + '</span>' +
          '<b class="pj-buy__amt">' + D.fmtNum(m.value, 2) + '</b>' +
          '<span class="pj-buy__pct">' + D.fmtNum(m.pct, 2) + '%</span></div>';
      }).join('') + '</div>' +
      '  </div>' +
      '  <div class="pj-buy__note">总采购金额增加云筑产值单数据纳入计算</div>' +
      '</div>' +
      '<div class="pj-info__grid">' + info.map(function (kv) {
        return '<div class="pj-info__item"><span class="pj-info__label">' + esc(kv[0]) + '：</span>' +
          '<span class="pj-info__value">' + esc(kv[1]) + '</span></div>';
      }).join('') + '</div>' +
      '</div>';
  }

  /* ---------- 项目核心指标带（截图：7 项 + 公司/全局均值对比） ---------- */
  const KPI_GLYPH = '<svg viewBox="0 0 16 16" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.4" ' +
    'stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12.5V8M6.2 12.5V3.5M9.8 12.5V9.5M13.5 12.5V5.5"/></svg>';

  function projMetrics(p) {
    return pjViewMemo(p, 'metrics', function () {
      const i = Math.max(0, D.projects.indexOf(p));
      const rnd = D.seedRand(4200 + i * 17);
      const r = function (a, b) { return D.round(a + rnd() * (b - a), 2); };
      /* desc/src 供口径气泡使用（AC9）；未明确的口径标注"待确认"，不臆造。
         总采购金额已上移到页头「采购金额构成」面板，指标带剩 6 项 */
      return [
        { name: '集中采购率', value: r(0, 12), unit: '%', company: r(60, 88), global: r(55, 80),
          desc: '项目集中采购金额 ÷ 项目采购总金额 × 100%', src: '物资系统' },
        { name: '履约支付率', value: r(0, 4), unit: '%', company: r(58, 80), global: r(50, 70),
          desc: '按合同实际支付金额 ÷ 按合同应支付金额 × 100%', src: '物资系统 + 财务' },
        { name: '厂家直采率', value: r(55, 92), unit: '%', company: r(62, 86), global: r(48, 68),
          desc: '厂家直采金额 ÷ 采购总金额 × 100%', src: '物资系统' },
        { name: '资产周转率', value: r(0, 6), unit: '%', company: r(48, 68), global: r(44, 62),
          desc: '项目周转材料周转次数折算，口径待确认（Q-08）', src: '物管系统资产模块' },
        { name: '物资设备采购效益率', value: D.round(-520 + rnd() * 80, 2), unit: '%', company: r(9, 16), global: r(11, 19),
          desc: '物资设备采购效益额 ÷ 物资设备采购金额 × 100%（效益额口径待确认 Q-07）', src: '物资系统' },
        { name: '采购成本降低率', value: r(0, 5), unit: '%', company: r(5, 11), global: r(14, 24),
          desc: '采购成本降低额 ÷ 不含税标准成本金额 × 100%', src: '招采系统 + 物资系统' }
      ];
    });
  }

  function metricStrip(p) {
    return '<div class="pj-metrics">' + projMetrics(p).map(function (m) {
      const avg = function (label, v) {
        return '<div class="pj-metric__avg"><span>' + esc(label) + '：</span>' +
          '<b>' + D.fmtNum(v, 2) + '</b> %</div>';
      };
      return '<div class="pj-metric" data-pj-metric="' + esc(m.name) + '">' +
        '<div class="pj-metric__head"><span class="pj-metric__icon">' + KPI_GLYPH + '</span>' +
        '<span class="pj-metric__name">' + esc(m.name) + '</span></div>' +
        '<div class="pj-metric__value">' + D.fmtNum(m.value, 2) + '<span>' + esc(m.unit) + '</span></div>' +
        (m.note ? '<div class="pj-metric__note">' + esc(m.note) + '</div>' : '') +
        (m.company != null ? avg('2026年公司均值', m.company) + avg('2026年全局均值', m.global) : '') +
        '</div>';
    }).join('') + '</div>';
  }

  /* ---------- 页签条（位于指标带下方，对齐截图） ---------- */
  function tabBar() {
    return '<div class="dsc-tabs project-cockpit-page__tab-bar" data-pj-tab>' + TABS.map(function (t) {
      return '<div class="dsc-tabs__item' + (PS.tab === t[0] ? ' dsc-tabs__item--active' : '') +
        '" data-tab="' + t[0] + '">' + esc(t[1]) + '</div>';
    }).join('') + '</div>';
  }

  /* ---------- 招采分析 ---------- */
  const PJ_FILTERS = {};   // listKey → { 字段名: 值 }
  const PJ_HINTS = {};     // listKey → 就地反馈
  const PJ_ROWS = {};      // listKey → 未过滤行（查询时算命中数）
  /* 筛选标签 → 行字段：列名对上时直接用列 key，对不上的在这里补别名 */
  const PJ_FIELD_ALIAS = {
    '月度需用计划号': 'planCode', '盘点单号': 'invCode', '处理方案编号': 'applyCode',
    '处理记录编号': 'applyCode', '分供商': 'name', '分供商名称': 'supplier', '供应商': 'supplier',
    '合同': 'contractCode', '合同单号': 'contractCode', '收货单号': 'receiveCode',
    '关联收货单号': 'receiveCode', '领料单号': 'pickCode', '对账单号': 'checkCode',
    '领用对账单号': 'checkCode',
    '处理日期': 'date', '退货日期': 'date', '结算日期': 'date', '合同签订日期': 'date',
    '调拨申请时间': 'applyDate', '调拨完成时间': 'transferDate', '处置日期': 'disposeDate',
    '是否办理总结算': 'isFinalSettle', '其他采购属性': 'otherAttr', '达处置条件': 'condition',
    '局评价等级': 'grade', '局评价结果': 'grade', '反向评价结果': 'reverseEval',
    '保管人': 'keeperUser', '是否处置': 'disposed', '调拨方向': 'pjDir',
    /* 月度 / 日常需用计划的查询条件 → 行字段 */
    '物料分类': 'matSmall', '月度需用计划号': 'planCode', '需用计划号': 'planCode',
    '物料主数据编码': 'matCode', '物料描述': 'matDesc', '项目名称': 'project',
    '编制人': 'maker', '计划编制人': 'maker', '编制日期': 'madeDate', '审批通过日期': 'approveDate'
  };
  function pjRowKey(listKey, label) {
    const def = PJ_LISTS[listKey];
    const cols = def ? def.cols : [];
    const exact = cols.filter(function (c) { return c.name === label; })[0];
    if (exact) return exact.key;
    const near = cols.filter(function (c) {
      return c.name.indexOf(label) === 0 || label.indexOf(c.name) === 0;
    })[0];
    return near ? near.key : (PJ_FIELD_ALIAS[label] || '');
  }
  function pjMatchRow(row, conds, listKey) {
    return Object.keys(conds).every(function (label) {
      const want = String(conds[label]);
      /* 物料分类：树多选，值可能是大类 / 中类 / 小类任意层级（逗号分隔），逐项命中任一物料字段 */
      if (label === '物料分类') {
        const vals = want.split(',').filter(Boolean);
        const tree = D.material.tree || [];
        return !vals.length || vals.some(function (v) {
          /* 勾选父级时连同其下所有中 / 小类一起命中，符合树形筛选直觉 */
          if (v.slice(0, 2) === 'b:') {
            const name = v.slice(2);
            if (String(row.matBig || '') === name) return true;
            const big = tree.filter(function (n) { return n.label === name; })[0];
            return !!big && (big.children || []).some(function (mid) {
              return String(row.matMid || '') === mid.label ||
                (mid.children || []).some(function (s) { return String(row.matSmall || '') === s.label; });
            });
          }
          if (v.slice(0, 2) === 'm:') {
            const parts = v.slice(2).split('/');
            const midName = parts.pop(), bigName = parts.join('/');
            if (String(row.matMid || '') === midName) return true;
            const big = tree.filter(function (n) { return n.label === bigName; })[0];
            const mid = big && (big.children || []).filter(function (m) { return m.label === midName; })[0];
            return !!mid && (mid.children || []).some(function (s) {
              return String(row.matSmall || '') === s.label;
            });
          }
          if (v.slice(0, 2) === 's:') return String(row.matSmall || '') === v.slice(2);
          return [row.matBig, row.matMid, row.matSmall].some(function (x) {
            return String(x || '').indexOf(v) >= 0;
          });
        });
      }
      const key = pjRowKey(listKey, label);
      /* 日期起止区间（2026-03-01 ~ 2026-04-30 或 2026-03 ~ 2026-04）：
         优先按条件对应字段比较；字段缺失时才退化为任一行内日期字段 */
      const m = want.match(/^(\d{4}-\d{2}(?:-\d{2})?)\s*~\s*(\d{4}-\d{2}(?:-\d{2})?)$/);
      if (m) {
        const n = Math.min(m[1].length, m[2].length);
        const vals = key && row[key] != null ? [row[key]] : Object.keys(row).map(function (rk) { return row[rk]; });
        return vals.some(function (rv) {
          return typeof rv === 'string' && /^\d{4}-\d{2}/.test(rv) &&
            rv.slice(0, n) >= m[1].slice(0, n) && rv.slice(0, n) <= m[2].slice(0, n);
        });
      }
      if (key && row[key] != null) return String(row[key]).indexOf(want) >= 0;
      /* 未映射字段：退化为「任一字段包含」，不让条件被静默忽略 */
      return Object.keys(row).some(function (rk) {
        return row[rk] != null && String(row[rk]).indexOf(want) >= 0;
      });
    });
  }
  function pjFilterRows(listKey, rows) {
    const conds = PJ_FILTERS[listKey];
    if (!conds || !Object.keys(conds).length) return rows;
    return rows.filter(function (r) { return pjMatchRow(r, conds, listKey); });
  }
  /* 列表分页：每个列表独立页码 / 每页条数（Axure 各列表 10 条/页） */
  const PJ_PAGES = {};
  function pjPageOf(listKey) {
    if (!PJ_PAGES[listKey]) PJ_PAGES[listKey] = { page: 1, size: 10 };
    return PJ_PAGES[listKey];
  }
  function pjPageRows(listKey, rows) {
    const pg = pjPageOf(listKey);
    const pages = Math.max(1, Math.ceil(rows.length / pg.size));
    if (pg.page > pages) pg.page = pages;
    if (pg.page < 1) pg.page = 1;
    const start = (pg.page - 1) * pg.size;
    return { rows: rows.slice(start, start + pg.size), page: pg.page, size: pg.size,
      total: rows.length, start: start };
  }
  function pjPager(key, view) {
    return '<div data-pjf-pager="' + esc(key) + '">' +
      D.pager({ page: view.page, size: view.size, total: view.total }) + '</div>';
  }
  function pjFilterActions(listKey, adv, moreOpen) {
    const hint = PJ_HINTS[listKey] || '';
    return '<div class="ck-filter__foot">' +
      (adv ? '<span class="ck-link ck-link--adv' + (moreOpen ? ' ck-link--on' : '') + '" data-ck-adv>' +
        (moreOpen ? '收起' : '展开') + GRAIN_CARET + '</span>' : '') +
      '<span class="ck-filter__hint"' + (hint ? '' : ' hidden') + '>' + esc(hint) + '</span>' +
      '<span class="ck-filter__foot-right">' +
      '<button class="ck-btn ck-btn--primary" data-pjf-query="' + esc(listKey) + '">查询</button>' +
      '<button class="ck-link" data-pjf-clear="' + esc(listKey) + '">清空</button>' +
      '<button class="ck-link" data-pjf-reset="' + esc(listKey) + '">重置</button>' +
      '</span></div>';
  }
  /* 区块通用查询条件（Axure《项目驾驶舱》各列表上方的查询条件；展开后按钮统一在右下角） */
  function pjFilter(fields, more, adv, listKey) {
    /* 默认收起：与 Axure《项目驾驶舱》查询条件的「展开 / 收起」一致。
       adv === false 时不渲染更多条件与展开入口。已生效的条件若来自「更多」，
       重绘后保持展开，避免条件被藏起来。 */
    const cur = PJ_FILTERS[listKey] || {};
    const moreFields = more || [];
    const moreOpen = moreFields.some(function (f) { return !!cur[f[0]]; });
    return '<div class="ck-filter ck-filter--panel"' +
      (listKey ? ' data-pj-filter="' + esc(listKey) + '"' : '') + '>' +
      '<div class="ck-filter__row">' + fields.map(function (f) {
        return pjCkField(f[0], cur[f[0]] || '', f[1]);
      }).join('') + '</div>' +
      '<div class="ck-filter__more"' + (moreOpen ? '' : ' hidden') + '>' +
      moreFields.map(function (f) { return pjCkField(f[0], cur[f[0]] || '', f[1]); }).join('') + '</div>' +
      pjFilterActions(listKey, adv !== false, moreOpen) + '</div>';
  }

  /* 项目驾驶舱的数据边界：生成器是「全公司样本」，项目页只保留当前项目的数据。
     项目 / 二三级单位 / 库房 / 保管单位等组织字段统一改写为当前项目及其上级单位，
     其它二三级单位与其它项目不再出现在列表、排名或图表里。 */
  function pjScopeRows(rows, p) {
    const unit = p.subOrg || p.org;
    const city = p.city || '';
    const wh = function (v) { return String(v || '').split('·').pop() || '一号库'; };
    return (rows || []).map(function (r, i) {
      const o = Object.assign({}, r);
      if ('project' in o) o.project = p.name;
      if ('projectCode' in o) o.projectCode = p.code;
      if ('org2' in o) o.org2 = p.org;
      if ('org3' in o) o.org3 = unit;
      if ('org' in o && typeof o.org === 'string' && o.org.indexOf('|') >= 0) o.org = p.org + '|' + unit;
      if ('implOrg' in o) o.implOrg = unit;
      /* 领料单的领用单位在「项目部领用」与五个施工队之间轮转（各 2 条），
         与领用金额图、领用单位筛选保持同一值域；需用计划的领用单位不参与该拆分 */
      if ('pickUnit' in o) {
        if (o.pickCode) {
          o.pickUnit = ['项目部领用', '主体结构施工队', '基础工程施工队',
            '装饰装修施工队', '机电安装施工队', '室外工程施工队'][i % 6];
        } else {
          o.pickUnit = o.part ? o.part + '施工队' : unit;
        }
      }
      if ('level1' in o) o.level1 = p.org + '本级库';
      if ('sourceOrg' in o) o.sourceOrg = p.org;
      if ('keeper' in o) o.keeper = unit + '物资部';
      if ('owner' in o) o.owner = unit + '项目部';
      if ('belong' in o) o.belong = p.org;
      if ('location' in o) o.location = city + '·' + wh(o.location);
      /* 调拨：调出 / 调入方向跟随单据类型。
         资产调拨单（ZCDB-）：一方必须是本项目（页面右上角所选项目），另一方为其他项目
         （取项目列表里除本项目外的前 4 个，按行序轮转；调拨对象环图统计「不含本项目」的一侧）；
         物资调拨单保持原口径（另一方记为 公司本部），避免物资页签出现其它项目 */
      const isIn = o.transferType === '调入' || o.fromOrgType === '调入方';
      if ('outOrg' in o) o.outOrg = isIn ? p.org : unit;
      if ('inOrg' in o) o.inOrg = isIn ? unit : p.org;
      if ('outImpl' in o) o.outImpl = (isIn ? p.org : unit) + '物资部';
      if ('inImpl' in o) o.inImpl = (isIn ? unit : p.org) + '物资部';
      const isAssetTr = typeof o.transferCode === 'string' && o.transferCode.indexOf('ZCDB-') === 0;
      if (isAssetTr) {
        const allNames = D.projects.map(function (x) { return x.name; });
        const others = allNames.filter(function (n) { return n !== p.name; });
        const pi = Math.max(0, allNames.indexOf(p.name));
        const other = others.length ? others[(i + pi) % Math.min(4, others.length)] : p.name;
        if ('outProject' in o) o.outProject = isIn ? other : p.name;
        if ('inProject' in o) o.inProject = isIn ? p.name : other;
      } else {
        if ('outProject' in o) o.outProject = isIn ? '公司本部' : p.name;
        if ('inProject' in o) o.inProject = isIn ? p.name : '公司本部';
      }
      return o;
    });
  }

  /* 筛选下拉同样按项目收口：单位 / 项目类条件只列当前项目及其所属单位，
     不再让用户选到其它单位 / 项目（即使选了也必然 0 条） */
  let PJ_SCOPE_PROJECT = null;
  function pjCkField(label, value, options) {
    /* 物料分类：大类 → 中类 → 小类树状多选（项目驾驶舱统一条件） */
    if (label === '物料分类') {
      const vals = typeof value === 'string' ? value.split(',').filter(Boolean) : (value || []);
      return '<div class="ck-filter__item ck-filter__item--tree" data-ck-field="物料分类" data-ck-multi="1">' +
        '<span class="ck-filter__label">物料分类</span>' +
        D.multiselect({ name: '物料分类', tree: true, options: D.material.tree, value: vals,
          ph: '请选择物料分类' }) + '</div>';
    }
    const p = PJ_SCOPE_PROJECT;
    if (!p) return D.ckField(label, value, options);
    const unit = p.subOrg || p.org;
    let list = options || null;
    if (!list) {
      if (label === '实施单位' || label === '调出项目实施单位' || label === '调入项目实施单位') {
        list = [unit];
      } else if (label === '领用单位') {
        list = ['项目部领用', '主体结构施工队', '基础工程施工队', '装饰装修施工队', '机电安装施工队', '室外工程施工队'];
      } else if (label === '一级库') {
        list = [p.org + '本级库'];
      } else if (label === '保管单位') {
        list = [unit + '物资部'];
      } else if (label === '调出公司' || label === '调入公司') {
        list = [p.org, unit];
      } else if (label === '调出项目' || label === '调入项目' || label === '项目名称') {
        list = [p.name];
      }
    }
    /* 日期类查询条件统一用「开始 ~ 结束」区间控件（各列表单据时间；「巡检时间」同样是时间区间） */
    if (!list && (/日期$/.test(label) || label === '巡检时间')) {
      const parts = String(value || '').split('~');
      const start = (parts[0] || '').trim();
      const end = (parts[1] || '').trim();
      return '<div class="ck-filter__item ck-filter__item--daterange">' +
        '<span class="ck-filter__label">' + esc(label) + '</span>' +
        '<input class="ck-field" type="date" data-ck-field="' + esc(label) +
        '" data-ck-range="start" value="' + esc(start) + '"/>' +
        '<span class="dsc-daterange__sep">~</span>' +
        '<input class="ck-field" type="date" data-ck-field="' + esc(label) +
        '" data-ck-range="end" value="' + esc(end) + '"/>' +
        '</div>';
    }
    if (!list) return D.ckField(label, value, options);
    return '<div class="ck-filter__item"><span class="ck-filter__label">' + esc(label) + '</span>' +
      '<select class="ck-field ck-field--select" data-ck-field="' + esc(label) + '">' +
      '<option value="">请选择</option>' + list.map(function (o) {
        return '<option value="' + esc(o) + '"' + (o === value ? ' selected' : '') + '>' + esc(o) + '</option>';
      }).join('') + '</select></div>';
  }

  /* 列表区块通用构件：查询条件（Axure 同一套「展开/收起」）→ 卡片头（标题 + 条数 + 设置列齿轮）→ 表格
     pjListBlock：只要区块本体（供一个 section 下挂多个列表）；pjList：区块 + 外层 section */
  function pjListBlock(o) {
    PJ_ROWS[o.key] = o.rows;
    const rows = pjFilterRows(o.key, o.rows);
    const view = pjPageRows(o.key, rows);
    const tableRows = o.mapRows ? o.mapRows(view.rows, view)
      : view.rows.map(function (r, i) { return Object.assign({ idx: view.start + i + 1 }, r); });
    const tableBody = D.table(Object.assign({
      cols: D.colsOf(o.key, PJ_LISTS[o.key].cols, PJ_LISTS[o.key].def),
      rows: tableRows,
      maxHeight: o.height || 360,
      foot: pjPager(o.key, view)
    }, o.tableOpt || {}));
    return pjFilter(o.fields, o.more, undefined, o.key) + pjSimpleListCard({
      title: o.title, last: o.last, body: tableBody, empty: !rows.length,
      extra: (o.tabs || '') + (o.tip ? esc(o.tip) : ''),
      gear: 'data-pj-cols="' + o.key + '"',
      gearTip: '设置列：' + o.title + '（Axure 列表字段选择）'
    });
  }

  /* 物料小类计划口径（Axure 示例）：供采购页签「物料小类采购详情」合并金额使用 */
  const PJ_PLAN_MIX = [
    ['普通钢筋', 211.97, 78.5], ['普通混凝土', 285.00, 65.2], ['角钢', 68.74, 72.4],
    ['圆钢', 62.25, 69.8], ['三角钢', 151.97, 58.6], ['铝板材', 18.76, 81.2], ['铜线材', 78.32, 76.9]
  ];
  function pjAggTop(rows, valKey, n, nameKey) {
    const m = {};
    const nk = nameKey || 'name';
    rows.forEach(function (r) {
      const name = r[nk];
      if (!name) return;
      if (!m[name]) m[name] = { name: name, value: 0 };
      m[name].value += (r[valKey] || 0);
    });
    return Object.keys(m).map(function (k) { return m[k]; })
      .sort(function (a, b) { return b.value - a.value; }).slice(0, n || 10);
  }
  const PJ_DOC_KINDS = {
    recon: { title: '领用对账单', hint: '由领料单发起的对账记录，对账后方可进入结算流程。',
      rows: function (c) { return [['领用对账单号', c], ['对账单类型', '分包领用对账单'], ['对账状态', '已对账'],
        ['对账日期', '2026-12-15'], ['对账人', '李彬 （800120）'], ['差异数量', '0']]; } },
    'return': { title: '退货单', hint: '退货单由项目物资员发起，冲减原收料与结算数量。',
      rows: function (c) { return [['退货单号', c], ['退货类型', '协商退货'], ['关联收货单号', 'GR-20261214-58856'],
        ['退货日期', '2026-12-15'], ['退货数量', '12.00'], ['退货单价', '26.00'], ['退货金额', '312.00']]; } },
    returnSettle: { title: '退货关联结算单', hint: '退货单冲减原结算单金额，退货数量与结算数量需一致。',
      rows: function (c) {
        const tp = c.indexOf('HNTJS') > 0 ? '混凝土' : c.indexOf('ZLJS') > 0 ? '租赁' :
          c.indexOf('ZCJS') > 0 ? '资产' : '物资';
        return [['结算单号', c], ['结算类型', tp], ['关联退货单号', 'TH-20261215-08104'], ['结算单状态', '已生效'],
          ['结算月份', '2026-12'], ['结算人', '孙倩 （800236）']];
      } },
    pick: { title: '领料单', hint: '领料单由项目物资员在移动端发起，出库后自动回写库存。',
      rows: function (c) { return [['领料单号', c], ['领用单位', '一分公司'], ['一级库', '局本级库'],
        ['责任人', '李彬'], ['领用数量', '86.00'], ['领用对账单号', 'ZJBJ-FBDZ-20261215-03193']]; } },
    receive: { title: '收料单', hint: '收货过磅后生成收料单，作为结算的数量依据。',
      rows: function (c) { return [['收料单号', c], ['业务类型', '采购入库'], ['收料日期', '2026-03-06'],
        ['收料人', '张伟'], ['收料数量', '20 + 已入库'], ['质检结论', '合格']]; } },
    deliver: { title: '发货单', hint: '分供商发货后同步至平台，与收料单按订单编号关联。',
      rows: function (c) { return [['发货单号', c], ['订单编号', 'PO-20261215-489453'], ['分供商', '渝丰科技股份有限公司'],
        ['发货日期', '2026-03-04'], ['车牌号', '皖A·8F216']]; } },
    accept: { title: '验收单', hint: '验收单记录进场验收的数量、质量与随行资料。',
      rows: function (c) { return [['验收单号', c], ['验收状态', '已验收'], ['验收日期', '2026-03-06'],
        ['验收结论', '合格'], ['验收人', '李彬'], ['资料附件', '材质证明 ×1、合格证 ×1']]; } },
    inv: { title: '盘点单', hint: '盘点方案下的盘点记录，盘盈盘亏写入库存调整单。',
      rows: function (c) { return [['盘点单号', c], ['盘点类型', '全盘'], ['盘点范围', '全部库房'],
        ['账面数量', '1,200.00'], ['实有数', '1,191.60'], ['盘点组长', '李彬（101A0110）'], ['盘点状态', '已完成']]; } },
    inspectPlan: { title: '物资巡检计划', hint: '巡检计划按「定期 / 不定期」发起，覆盖全部或指定分包商范围。',
      rows: function (c) { return [['巡检计划号', c], ['巡检类型', '定期'], ['巡检范围', '全部'],
        ['巡检时间', '2026-12-21~2026-12-27'], ['申请人', '赵云钟'], ['巡检状态', '已完成']]; } },
    inspectRect: { title: '整改通知单', hint: '巡检发现的整改事项按检查项归类，需在要求完成日期前闭环。',
      rows: function (c) { return [['整改编号', c], ['检查项', '材料堆场'], ['整改项', '翻板滤池外架拆除后未及时清理'],
        ['整改要求完成日期', '2026-12-15'], ['整改状态', '待整改']]; } },
    claim: { title: '索赔单', hint: '巡检整改未按期闭环或造成损失的，按合同约定发起索赔。',
      rows: function (c) { return [['索赔单号', c], ['索赔类型', '质量索赔'], ['关联整改编号', 'ZGTZ20261215-898'],
        ['索赔金额（元）', '12,600.00'], ['索赔状态', '审批中'], ['申请人', '赵云钟']]; } },
    transfer: { title: '调拨单', hint: '调出方发起 → 调入方验收，双方合计口径保持一致。',
      rows: function (c) { return [['调拨单号', c], ['调拨类型', '调出'], ['申请数量', '60.00'],
        ['调出发货数量', '58.80'], ['调入验收数量', '57.60'], ['发起单位类型', '三级单位'], ['调拨状态', '已完成']]; } },
    scrap: { title: '闲废物资处理单', hint: '经审批后的废旧物资方可销售或销毁。',
      rows: function (c) { return [['处理单号', c], ['废宝类型', '废钢筋'], ['处理方式', '销售'],
        ['处理数量', '12.00'], ['销售单价', '1,200.00'], ['收购方', '废宝回收有限公司'], ['处理人', '李彬']]; } },
    assetTransfer: { title: '资产调拨单', hint: '资产调拨同时结转原值、已摊折旧与净值。',
      rows: function (c) { return [['资产调拨单号', c], ['资产状态', '在用'], ['调出公司', '中国建筑第八工程局有限公司'],
        ['调入公司', '第四建设有限公司'], ['调拨总额（不含税）', '—'], ['调拨状态', '已完成']]; } },
    settle: { title: '结算单', hint: '结算单按结算周期汇总验收数量与金额，生效后进入付款流程。',
      rows: function (c) { return [['结算单号', c], ['结算单状态', '已生效'], ['结算月份', '2026-12'],
        ['结算周期', '2026-11-16~2026-12-15'], ['结算类型', '物资'], ['含税金额', '—'], ['结算人', '孙倩 （800236）']]; } },
    order: { title: '采购订单', hint: '订单由采购计划或需用计划生成，是下单比例指标的取数来源。',
      rows: function (c) { return [['订单编号', c], ['合同编号', 'HT-2025000013'], ['下单日期', '2026-03-02'],
        ['供应商', '渝丰科技股份有限公司'], ['订单金额（万元）', '—'], ['订单状态', '已生效']]; } },
    contract: { title: '采购合同', hint: '合同明细可在「采购页签 › 合同分析」查看全量字段。',
      rows: function (c) { return [['合同编号', c], ['合同状态', '已生效'], ['合同签订日期', '2026-02-26'],
        ['乙方', '渝丰科技股份有限公司'], ['合同金额（万元）', '—'], ['合同承办部门', '物资管理部']]; } },
    asset: { title: '资产单据', hint: '在用 / 闲置 / 报废 / 维保 四状态明细，只读。',
      rows: function (c) { return [['资产编码', c], ['当前状态', '在用'], ['验收状态', '已验收'],
        ['盘点状态', '已盘点'], ['是否调拨', '否'], ['是否处置', '否']]; } }
  };
  function pjDocModal(kind, code) {
    const d = PJ_DOC_KINDS[kind] || PJ_DOC_KINDS.asset;
    D.modal({
      cls: 'dsc-drill-dialog', title: d.title + ' · ' + code, width: 720,
      body: '<div class="dsc-note dsc-note--info u-mb-md">' + esc(d.hint) + '</div>' +
        '<table class="dsc-table"><tbody>' + d.rows(code).map(function (kv) {
          return '<tr><td class="u-muted" style="width:170px">' + esc(kv[0]) + '</td><td>' + esc(kv[1]) + '</td></tr>';
        }).join('') + '</tbody></table>',
      buttons: [{ text: '关闭', cls: '', act: 'cancel' }]
    });
  }

  /* 「列表字段选择」注册表：齿轮 → 该表的字段全集与默认列（Axure 面板逐状态对应） */
  /* 各页签模块把自己的列表字段注册进来（view-project-*.js） */
  D.projectLists = D.projectLists || {};
  const PJ_LISTS = D.projectLists;

  /* ---------- 跨页签共享：页签模块从这里取渲染原语 ---------- */
  D.projectTabs = {};
  D.projectShared = {
    PS: PS,
    P_COL: P_COL, P_NUM: P_NUM, P_DOC: P_DOC,
    section: section, subHead: subHead, stat: stat, pjChartCard: pjChartCard,
    pjSimpleListCard: pjSimpleListCard,
    dateInputs: dateInputs, GRAIN_CARET: GRAIN_CARET, projMetrics: projMetrics,
    pjFilter: pjFilter, pjListBlock: pjListBlock, pjPager: pjPager,
    pjScopeRows: pjScopeRows, pjFilterRows: pjFilterRows, pjPageRows: pjPageRows,
    pjAggTop: pjAggTop,
    PJ_FILTERS: PJ_FILTERS, PJ_HINTS: PJ_HINTS, PJ_ROWS: PJ_ROWS,
    PJ_PLAN_MIX: PJ_PLAN_MIX
  };

  /* ============================================================
     页面
     ============================================================ */
  D.pages.project = function (q) {
    const p = curProject(q);
    PJ_SCOPE_PROJECT = p;
    const body = PS.tab === 'material' ? D.projectTabs.material(p)
      : PS.tab === 'supplier' ? D.projectTabs.supplier(p)
        : PS.tab === 'asset' ? D.projectTabs.asset(p) : D.projectTabs.purchase(p);
    return '<div class="dsc-page project-cockpit-page">' +
      projectBar(p) +
      (D.scope.level === 1 ? '' : '<div class="dsc-note dsc-note--warn u-mb-lg">已按组织权限过滤（R1/R2）：' +
        '项目选择器仅列出权限内项目；项目级汇总与明细同样受权限约束。</div>') +
      projectInfo(p) +
      metricStrip(p) +
      tabBar() +
      '<div class="pj-tabbody">' +
      (body || D.projectTabs.purchase(p)) +
      '</div>' +
      '</div>';
  };

  /* ============================================================
     渲染后绑定
     ============================================================ */
  D.pages.project.after = function (root, q) {
    const p = curProject(q || {});
    const page = root.querySelector('.project-cockpit-page');
    if (!page) return;

    const sel = root.querySelector('[data-pj-picker]');
    if (sel) sel.addEventListener('change', function () { PS.contractPage = 1; D.nav('project', { project: sel.value }); });

    /* 各区块查询条件：复用看板同一套交互（查询 / 清空 / 重置 / 展开 + 就地条件反馈） */
    if (D.ckCommonAfter) D.ckCommonAfter(root);

    /* 合同明细分析分页（D.bindPager 统一走全局 __pagerCb） */
    D.__pagerCb = function (o) {
      const next = o.page || PS.contractPage;
      if (next === PS.contractPage) return;
      PS.contractPage = next;
      D.toast('合同明细已切换到第 ' + next + ' 页');
      D.render();
    };

    /* 采购金额构成：五类占比环图（替代原项目定位地图） */
    const buyPie = root.querySelector('#pjBuyPie');
    if (buyPie) {
      D.pieChart(buyPie, pjBuyMix(p), {
        height: 170, hole: 0.55, labels: false, cx: 0.5, digits: 2, unit: '万元'
      });
    }
    /* 总采购金额口径气泡：保留原指标卡上的定义 / 来源说明 */
    const buyTotal = root.querySelector('.pj-buy__total');
    if (buyTotal) {
      D.metricTip(buyTotal, {
        name: '总采购金额', unit: '万元',
        desc: '项目全周期采购金额合计（含云筑产值单纳入部分）',
        src: '物资系统 + 招采系统'
      });
    }

    /* 指标卡口径气泡（AC9）：hover 或点击指标卡显示定义 / 口径 / 来源 */
    const defs = {};
    projMetrics(p).forEach(function (m) { defs[m.name] = m; });
    root.querySelectorAll('[data-pj-metric]').forEach(function (el) {
      const m = defs[el.getAttribute('data-pj-metric')];
      if (m && m.desc) D.metricTip(el, m);
    });

    /* 指标卡点击 → 下钻提示（PRD F3：项目级指标只读展示） */
    D.delegate(root, [
      { sel: '[data-pj-metric]', fn: function (el) {
        D.toast(el.getAttribute('data-pj-metric') + '：项目级指标由后台计算，本平台只读展示');
      } },
      { sel: '[data-pj-grain]', fn: function (el) {
        const next = { '日': '月', '月': '季', '季': '年', '年': '日' };
        const nv = next[el.textContent.trim()] || '日';
        el.innerHTML = nv + GRAIN_CARET;
        D.toast('招标开始日期粒度切换为「' + nv + '」');
      } },
      { sel: '[data-pj-query]', fn: function () {
        D.toast('查询完成：' + D.defaultRange[0] + ' 至 ' + D.defaultRange[1]);
      } },
      { sel: '[data-pj-clear]', fn: function () {
        root.querySelectorAll('.ck-filter .ck-field--date').forEach(function (el) { el.textContent = '　~　'; });
        D.toast('已清空查询条件');
      } },
      { sel: '[data-pj-reset]', fn: function () { D.toast('已重置查询条件'); D.render(); } }
    ]);

    if (PS.tab === 'purchase') {
    ['pjPlanStatus', 'pjPlanMat'].forEach(function (id, idx) {
      const el = root.querySelector('#' + id);
      if (!el) return;
      if (idx === 0) {
        const statusRows = D.projectShared.STATUS_DIST.filter(function (s) { return s[1] > 0; });
        D.donutChart(el, statusRows.map(function (s) {
          return { key: s[0], name: s[0], value: s[1], color: s[2] };
        }), {
          height: 200, hole: 0.6, centerText: '计划条目',
          centerValue: String(statusRows.reduce(function (a, s) { return a + s[1]; }, 0)),
          legend: true
        });
      } else {
        const rows = D.material.mid.map(function (m, i) { return { name: m, value: D.round(45.16 - i * 5.2, 2) }; });
        D.barChart(el, {
          categories: rows.map(function (r) { return r.name; }),
          series: [{ name: '采购计划金额(万元)', data: rows.map(function (r) { return r.value; }), color: '#008EE0' }]
        }, { height: 200, unit: ' 万元', yDigits: 0 });
      }
    });

    const fulfillRateM = projMetrics(p).filter(function (m) { return m.name === '集中采购率'; })[0] || { value: 0 };
    [['pjBig', 1], ['pjMid', 2], ['pjSmall', 3]].forEach(function (pair) {
      const el = root.querySelector('#' + pair[0]);
      if (!el) return;
      const rows = D.projectShared.pjFulfillMix(pair[1], fulfillRateM.value);
      const maxAmt = Math.max.apply(null, rows.map(function (r) { return r.amt; }).concat([1]));
      const maxRate = Math.max.apply(null, rows.map(function (r) { return r.rate; }).concat([1]));
      /* 大类横轴只用于图内识别，省略与图例重复的「结算」后缀；数据仍按完整分类名汇总 */
      const catName = function (r) {
        return pair[1] === 1 ? r.name.replace(/结算$/, '') : r.name;
      };
      D.barChart(el, {
        categories: rows.map(catName),
        series: [
          { name: '集采金额', data: rows.map(function (r) { return r.amt; }),
            color: '#2468F2', unit: '万元' },
          { name: '集采率', data: rows.map(function (r) { return r.rate; }),
            color: '#D0021B', type: 'line', axis: 'right', unit: '%' }
        ]
      }, {
        height: 230, yDigits: 0, yUnit: '', yMax: Math.ceil(maxAmt * 1.8),
        y2Max: maxRate, dataLabels: true, dataLabelUnit: false,
        barLabelSize: 9, barLabelInside: true, labelColor: '#4A5568',
        rDigits: 1, y2Unit: '%', y2Color: '#999',
        lineLabels: true, lineLabelDigits: 1, lineLabelUnit: '%',
        lineLabelColor: '#C0504D', lineLabelSize: 9, lineLabelOffset: -20,
        rotateX: 28, padB: 86, padL: 62, padR: 54, padT: 46
      });
    });
    }

    /* 物资计划 / 验收：数量柱 + 占比折线，样式与采购页签履约集采图一致
       （蓝柱在内层，折线走右轴并压在柱顶上方） */
    const pjShareChart = function (el, rows, barName, barUnit, opts) {
      if (!el) return;
      opts = opts || {};
      const total = opts.total || rows.reduce(function (a, r) { return a + r.value; }, 0) || 1;
      const maxV = Math.max.apply(null, rows.map(function (r) { return r.value; }).concat([1]));
      const maxPct = Math.max.apply(null, rows.map(function (r) {
        return r.value / total * 100;
      }).concat([1]));
      D.barChart(el, {
        categories: rows.map(function (r) { return r.name; }),
        series: [
          { name: barName, data: rows.map(function (r) { return r.value; }), color: '#2468F2',
            unit: barUnit, units: opts.units },
          { name: '占比', data: rows.map(function (r) { return D.round(r.value / total * 100, 1); }),
            color: '#D0021B', type: 'line', axis: 'right', unit: '%' }
        ]
      }, {
        height: opts.height || 230, yDigits: 0, yUnit: '', yMax: opts.yMax != null ? opts.yMax : Math.ceil(maxV * 1.8),
        y2Max: maxPct, dataLabels: true, dataLabelUnit: !!opts.units,
        barLabelSize: 9, barLabelInside: true, barLabelGap: opts.barLabelGap,
        barLabelInsideMin: opts.units ? 10 : (opts.labelInsideMin || 18),
        barLabelInsideOffset: opts.units ? 9 : (opts.labelInsideOffset || 15),
        labelColor: '#4A5568',
        rDigits: 1, y2Unit: '%', y2Color: '#999',
        lineLabels: true, lineLabelDigits: 1, lineLabelUnit: '%',
        lineLabelColor: '#C0504D', lineLabelSize: 9, lineLabelOffset: -20,
        rotateX: 28, padB: 86, padL: 62, padR: 54, padT: 46
      });
    };
    if (PS.tab === 'material') {
    /* 计划图展示项目全部物料小类；各小类计量单位不同，柱值逐个带单位 */
    const planAll = D.projectShared.pjPlanDist();
    const planTotal = planAll.reduce(function (a, r) { return a + r.value; }, 0) || 1;
    pjShareChart(root.querySelector('#pjPlanMix'), planAll, '计划数量', '', {
      total: planTotal,
      units: planAll.map(function (r) { return D.material.unitOf(r.name); })
    });
    pjShareChart(root.querySelector('#pjAcceptDist'), D.projectShared.pjAcceptDist(), '验收单数量', '笔');
    /* 物资使用：领用（全宽）+ 退货 / 盘点 / 调拨 / 闲置废旧（2×2），
       统一数量柱 + 占比折线；占比按该口径全部小类计算，不按 TOP N 重新归一 */
    const pjUsageTotal = function (rows) {
      return rows.reduce(function (a, r) { return a + r.value; }, 0) || 1;
    };
    const pickAll = D.projectShared.pjUsageDist('pick');
    pjShareChart(root.querySelector('#pjPickSmall'), pickAll.slice(0, 8), '领用金额', '万元',
      { total: pjUsageTotal(pickAll), labelInsideMin: 14, labelInsideOffset: 12 });
    [['pjReturnDist', 'ret', '退货金额', '元'],
      ['pjInvDist', 'inv', '盘点数量', ''],
      ['pjTransferDist', 'transfer', '调拨金额', '万元'],
      ['pjScrapDist', 'scrap', '处置金额', '万元']].forEach(function (x) {
      const el = root.querySelector('#' + x[0]);
      if (!el) return;
      const all = D.projectShared.pjUsageDist(x[1]);
      const rows = all.slice(0, 6);
      pjShareChart(el, rows, x[2], x[3], {
        total: pjUsageTotal(all),
        units: x[3] ? null : rows.map(function (r) { return r.unit; })
      });
    });
    /* 物资巡检：按检查项统计整改事项（整改单条数），量级小、取整刻度（步长 2） */
    const inspectAll = D.projectShared.pjUsageDist('inspect');
    const inspectMaxV = inspectAll.reduce(function (a, r) { return Math.max(a, r.value); }, 0);
    const inspectYMax = inspectMaxV <= 4 ? 8 : (inspectMaxV <= 6 ? 10 : Math.ceil(inspectMaxV * 1.8 / 5) * 5);
    pjShareChart(root.querySelector('#pjInspectDist'), inspectAll, '整改事项', '项',
      { total: pjUsageTotal(inspectAll), yMax: inspectYMax });
    /* 项目结算：按物料小类汇总含税结算金额 + 占比 */
    const settleAll = D.projectShared.pjUsageDist('settle');
    pjShareChart(root.querySelector('#pjSettleDist'), settleAll.slice(0, 8), '结算金额', '万元',
      { total: pjUsageTotal(settleAll) });
    }
    /* 资产页签：资产台账全数据（左 1/3 资产来源分布环状图 + 右 2/3 资产类别金额柱线图）、
       资产周转情况（左 1/3 资产周转流向环状图 + 右 2/3 资产类别周转率柱线图）。
       两张 11 类柱线图占比悬殊，画布加高到 320；资产类别图再把左轴上限抬到最大值的 5 倍并取整，
       让占比折线始终落在柱顶数值之上不压字 */
    if (PS.tab === 'asset') {
    pjShareChart(root.querySelector('#pjAssetLedgerDist'), D.projectShared.pjAssetLedgerDist(p), '资产总额', '万元',
      { height: 320 });
    /* 资产来源分布 / 资产周转流向：同一套环状图样式（hole 0.55，三行引线标签：名称 / 金额 / 占比；
       下方 ck-pielegend 只保留色块 + 名称）。周转流向按 PS.assetFlow 在 调出对象 / 调入对象 间切换 */
    const pjRingOpt = { height: 230, cx: 0.5, margin: 80, hole: 0.55, labelSize: 10, labelGap: 40,
      labelStack: true, digits: 1, pctDigits: 1, unit: '万元' };
    const assetSrcPie = root.querySelector('#pjAssetSrcPie');
    if (assetSrcPie) D.pieChart(assetSrcPie, D.projectShared.pjAssetSourceDist(p), pjRingOpt);
    const assetFlowEl = root.querySelector('#pjAssetFlow');
    if (assetFlowEl) {
      const assetTg = D.projectShared.pjAssetTransferTargets(p);
      const flowRows = PS.assetFlow === 'in' ? assetTg.in : assetTg.out;
      /* 对方项目名较长：标签与图例截断为前 6 字 + …（tooltip / title 仍为全名） */
      D.pieChart(assetFlowEl, flowRows, Object.assign({}, pjRingOpt, { labelMax: 6 }));
    }
    const assetTurnRows = D.projectShared.pjAssetTurnDist(p);
    const assetTurnMax = assetTurnRows.reduce(function (m, r) { return Math.max(m, r.value); }, 0);
    pjShareChart(root.querySelector('#pjAssetTurnDist'), assetTurnRows, '占用原值', '万元',
      { height: 320, yMax: Math.ceil(assetTurnMax * 5 / 1000) * 1000, barLabelGap: 2 });
    }

    /* 资源页签：分供商经营类型（环形图 + 图例）+ 分供商分类（数量柱 + 项目占比折线），数据仅当前项目 */
    if (PS.tab === 'supplier') {
    const supTypeEl = root.querySelector('#pjSupType');
    if (supTypeEl) {
      D.pieChart(supTypeEl, PS.supTypes || [], { height: 210, labels: false, digits: 0, unit: '家', cx: 0.5 });
    }
    const supClassEl = root.querySelector('#pjSupClass');
    if (supClassEl) {
      const cls = PS.supClasses || [];
      const maxC = Math.max.apply(null, cls.map(function (x) { return x.count; }).concat([1]));
      const maxS = Math.max.apply(null, cls.map(function (x) { return x.share; }).concat([1]));
      D.comboChart(supClassEl, {
        categories: cls.map(function (x) { return x.name; }),
        series: [
          { name: '分供商数量', data: cls.map(function (x) { return x.count; }), type: 'bar',
            color: '#2468F2', color2: '#7FC4F5', unit: '家' },
          { name: '项目占比', data: cls.map(function (x) { return x.share; }), type: 'line',
            axis: 'right', color: '#D98C8C' }
        ]
      }, {
        height: 280, padT: 34, yDigits: 0, y2Unit: '%', rDigits: 1,
        yMax: Math.ceil(maxC * 1.8 / 5) * 5, y2Max: maxS,
        dataLabels: true, barLabelRaw: true, lineLabels: true,
        lineLabelDigits: 1, lineLabelSize: 9, lineLabelColor: '#C0504D', lineLabelOffset: -12, lineLabelUnit: '%',
        rotateX: 25, padB: 82, padL: 54, padR: 50
      });
    }
    }

    /* 各列表分页：独立页码 / 每页条数 */
    root.querySelectorAll('[data-pjf-pager]').forEach(function (box) {
      const key = box.getAttribute('data-pjf-pager');
      D.bindPager(box, function (o) {
        const pg = pjPageOf(key);
        if (o.size) { pg.size = o.size; pg.page = 1; } else { pg.page = o.page; }
        D.render();
      }, { stop: true });
    });

    page.addEventListener('click', function (e) {
      const t = e.target;
      const tabEl = t.closest('[data-tab]');
      if (tabEl) {
        PS.tab = tabEl.getAttribute('data-tab'); PS.contractPage = 1;
        D.render();
        /* P1-3：页签条吸顶后，切换时把内容顶到页签条正下方 ——
           页头（地图 + 信息栅格 + 7 指标带）很高，否则切完还要手动滚一屏才看得到内容 */
        const body = document.querySelector('.pj-tabbody');
        const bar = document.querySelector('.project-cockpit-page__tab-bar');
        if (body && bar) {
          const stickyTop = parseFloat(getComputedStyle(bar).top) || 96;
          const top = body.getBoundingClientRect().top + window.scrollY -
            (stickyTop + bar.getBoundingClientRect().height + 8);
          window.scrollTo(0, Math.max(0, Math.round(top)));
        }
        return;
      }
      const pk = t.closest('[data-pk]');
      if (pk) {
        PS.planKind = pk.getAttribute('data-pk');
        pjPageOf('pj-plan-month').page = 1; pjPageOf('pj-plan-day').page = 1;
        D.render(); return;
      }
      const tk = t.closest('[data-transferkind] [data-tkind]');
      if (tk) {
        PS.transferKind = tk.getAttribute('data-tkind');
        pjPageOf('pj-transfer-out').page = 1; pjPageOf('pj-transfer-in').page = 1;
        D.render(); return;
      }
      const uk = t.closest('[data-usagekind] [data-ukind]');
      if (uk) {
        PS.usageKind = uk.getAttribute('data-ukind');
        D.render(); return;
      }
      /* 资产周转情况 · 资产周转流向：调出对象 / 调入对象 页签切换（只重绘本区块的环状图与图例） */
      const af = t.closest('[data-atflow] [data-af]');
      if (af) {
        PS.assetFlow = af.getAttribute('data-af');
        D.render(); return;
      }
      /* 各列表的查询：只过滤本列表，命中数写回卡片与就地反馈（P0-2） */
      const fq = t.closest('[data-pjf-query]');
      if (fq) {
        const key = fq.getAttribute('data-pjf-query');
        const box = fq.closest('.ck-filter');
        if (box && key) {
          const conds = {}, ranges = {};
          box.querySelectorAll('[data-ck-field]').forEach(function (f) {
            const label = f.getAttribute('data-ck-field');
            /* 起止日期：两个输入合并成一个「start ~ end」条件 */
            if (f.hasAttribute('data-ck-range')) {
              const g = ranges[label] || (ranges[label] = { start: '', end: '' });
              g[f.getAttribute('data-ck-range')] = (f.value || '').trim();
              return;
            }
            let v = (f.value || '').trim();
            /* 树多选没有原生 value，读取勾选项（值为 b:/m:/s: 编码） */
            if (!v && f.hasAttribute('data-ck-multi')) {
              v = Array.prototype.filter.call(f.querySelectorAll('input[type=checkbox]'),
                function (c) { return c.checked; }).map(function (c) { return c.value; }).join(',');
            }
            if (v) conds[label] = v;
          });
          Object.keys(ranges).forEach(function (label) {
            const g = ranges[label];
            if (g.start && g.end) conds[label] = g.start + ' ~ ' + g.end;
            else if (g.start) conds[label] = g.start;
            else if (g.end) conds[label] = g.end;
          });
          PJ_FILTERS[key] = conds;
          pjPageOf(key).page = 1;
          const n = Object.keys(conds).length;
          const total = (PJ_ROWS[key] || []).length;
          const hits = pjFilterRows(key, PJ_ROWS[key] || []).length;
          PJ_HINTS[key] = n ? '已按 ' + n + ' 个条件筛选 · 命中 ' + hits + ' 条' : '';
          D.render();
          D.toast(n ? '已按 ' + n + ' 个条件筛选，命中 ' + hits + ' 条' : '未设置筛选条件，显示全部 ' + total + ' 条');
        }
        return;
      }
      const fcl = t.closest('[data-pjf-clear]');
      if (fcl) {
        const key = fcl.getAttribute('data-pjf-clear');
        PJ_FILTERS[key] = {}; PJ_HINTS[key] = ''; pjPageOf(key).page = 1;
        D.render(); D.toast('已清空筛选条件');
        return;
      }
      const frs = t.closest('[data-pjf-reset]');
      if (frs) {
        const key = frs.getAttribute('data-pjf-reset');
        PJ_FILTERS[key] = {}; PJ_HINTS[key] = ''; pjPageOf(key).page = 1;
        D.render(); D.toast('已重置为默认条件');
        return;
      }
      if (t.closest('[data-pj-query]')) { D.toast('查询完成（' + D.defaultRange[0] + ' 至 ' + D.defaultRange[1] + '）'); return; }
      if (t.closest('[data-pj-reset]')) { PS.planKind = 'day'; D.toast('已重置查询条件'); D.render(); return; }
      if (t.closest('[data-pj-export]')) { D.toast('导出任务已提交'); return; }
      const cfg = t.closest('[data-pj-columns]');
      if (cfg) {
        /* 设置列：真正改变表格字段（原先只弹提示不改表） */
        const groups = D.projectShared.PJ_CONTRACT_GROUPS();
        D.openColPicker({ key: 'pj-contract', title: '合同明细分析',
          all: groups[0].items.concat(groups[1].items), def: D.projectShared.PJ_CONTRACT_DEF(), groups: groups, after: D.render });
        return;
      }
      /* 各列表右上角齿轮：按 Axure 的「列表字段选择」面板给出该表字段 */
      const pjCols = t.closest('[data-pj-cols]');
      if (pjCols) {
        const key = pjCols.getAttribute('data-pj-cols');
        const m = PJ_LISTS[key];
        if (!m) return;
        D.openColPicker({ key: key, title: m.title,
          all: m.cols.filter(function (c) { return c.key !== 'idx'; }), def: m.def, after: D.render });
        return;
      }
      /* 关联单据弹窗（领料↔对账单 / 退货↔结算 / 验收 / 盘点 / 调拨 / 处置 / 结算 / 订单 / 合同） */
      const doc = t.closest('[data-pj-doc]');
      if (doc) {
        const pr = doc.getAttribute('data-pj-doc').split('|');
        pjDocModal(pr[0], pr[1]);
        return;
      }
      const link = t.closest('.dsc-table__link');
      if (link) {
        if (link.hasAttribute('data-plan-ref')) { D.toast('关联订单：本计划单已引用采购订单'); return; }
        if (link.hasAttribute('data-asset-doc')) {
          const code = link.getAttribute('data-asset-doc');
          D.modal({
            cls: 'dsc-drill-dialog', title: '资产单据 · ' + code, width: 720,
            body: '<div class="dsc-note dsc-note--info u-mb-md">资产四状态（在用 / 闲置 / 报废 / 维保）明细，只读。</div>' +
              '<table class="dsc-table"><tbody>' +
              [['资产编号', code], ['当前状态', '在用'], ['保管单位', p.subOrg || p.org],
                ['验收状态', '已验收'], ['盘点状态', '已盘点']].map(function (kv) {
                return '<tr><td class="u-muted" style="width:130px">' + kv[0] + '</td><td>' + esc(kv[1]) + '</td></tr>';
              }).join('') + '</tbody></table>',
            buttons: [{ text: '关闭', cls: '', act: 'cancel' }]
          });
          return;
        }
        D.toast('打开单据详情：' + (link.getAttribute('data-link') || link.textContent));
      }
    });
  };
})(window.APP);
