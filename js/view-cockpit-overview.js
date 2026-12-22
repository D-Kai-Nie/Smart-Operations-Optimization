/* cockpit-overview：F2 局级驾驶舱（由 view-cockpit.js 拆分）
   采购金额 / 采购物资 / 采购榜单；复用 D.ckUI 的共享区块与筛选 helper。 */
(function (D) {
  'use strict';
  const esc = D.esc;
  const CS = D.cockpitState;
  const UI = D.ckUI;
  const late = UI.late;
  const section = UI.section, subHead = UI.subHead, medal = UI.medal;
  const field = late('field'), actions = late('actions');
  const advActions = late('advActions'), advOpen = late('advOpen');
  const pageHead = late('pageHead'), scopePartialNote = late('scopePartialNote'), commonAfter = late('commonAfter');
  const MONTHS = UI.MONTHS;

  /* 局驾驶舱各图表的图例熄灭状态（key → { 系列下标: true }）：
     in = 物资进场数据，lv0/lv1/lv2 = 全局 / 二级 / 三级单位物资分析 */
  const CS_LEGEND = { in: {}, lv0: {}, lv1: {}, lv2: {} };
  /* 只把「未熄灭」的系列交给图表 */
  function ckLegendOn(key, series) {
    const off = CS_LEGEND[key] || {};
    return series.filter(function (se, i) { return !off[i]; });
  }
  /* 图例项：可点亮 / 熄灭 */
  function ckLegendItem(key, i, swatch, text) {
    return '<span data-ck-legend="' + key + '|' + i + '"' +
      ((CS_LEGEND[key] || {})[i] ? ' class="is-off"' : '') +
      ' title="点击点亮 / 熄灭该系列">' + swatch + esc(text) + '</span>';
  }

  /* ============================================================
     视图一：局级驾驶舱
     ============================================================ */
  /* 采购金额 / 采购规模核心指标口径与计算统一由 cockpit-metrics.js 提供（无 DOM 依赖，便于单测） */
  const CM = D.cockpitMetrics;
  const SETTLE_MIX = CM.SETTLE_MIX, ANNUAL_AMT = CM.ANNUAL_AMT, LAST_ANNUAL_AMT = CM.LAST_ANNUAL_AMT;
  const TARGET_AMT = CM.TARGET_AMT, ANNUAL_YOY = CM.ANNUAL_YOY, TARGET_RATE = CM.TARGET_RATE;
  const COST_DOWN = CM.COST_DOWN, CENTRAL = CM.CENTRAL, SAVE_AMT = CM.SAVE_AMT;
  const THIS_MONTH = CM.THIS_MONTH, LAST_MONTH = CM.LAST_MONTH, LAST_YEAR = CM.LAST_YEAR;
  const BIG_KPI = CM.BIG_KPI;
  /* 主材卡片数据与渲染由 cockpit-material-cards.js 提供（保持原方法名） */
  const CMC = D.cockpitMaterialCards;
  const MAT_CARDS = CMC.MAT_CARDS, MAT_CUSTOM_DATA = CMC.MAT_CUSTOM_DATA;
  const matCardRows = CMC.matCardRows, matCardMarkup = CMC.matCardMarkup, matCustomData = CMC.matCustomData;
  const matCustomCard = CMC.matCustomCard, matCustomIcon = CMC.matCustomIcon, matIcon = CMC.matIcon;
  /* 采购榜单数据 / 列渲染由 cockpit-board.js 提供（保持原方法名） */
  const CB = D.cockpitBoard;
  const BOARD = CB.BOARD, boardNames = CB.boardNames, boardRows = CB.boardRows;
  const boardJump = CB.boardJump, boardTop = CB.boardTop, boardColumns = CB.boardColumns;
  /* 物资下钻（图表 / 结算明细 / 三级联动）由 cockpit-drill.js 提供（保持原方法名） */
  const CD = D.cockpitDrill;
  const MAT_SERIES = CD.MAT_SERIES, DRILL = CD.DRILL;
  const drillHash = CD.drillHash, drillLabels = CD.drillLabels, drillChartData = CD.drillChartData;
  const drillTableRows = CD.drillTableRows, drillModal = CD.drillModal;
  const openMaterialDrill = CD.openMaterialDrill, openProjectDrill = CD.openProjectDrill;

  const KPI_ICON = {
    supplier: '<path d="M2.2 14.6V5.4h5.1v9.2M7.3 14.6V3.2h3.5v11.4M10.8 14.6V7.2h3v7.4"/><path d="M3.7 7.2h1M5.5 7.2h1M3.7 9.6h1M5.5 9.6h1M3.7 12h1M5.5 12h1M8.5 5.6h1M8.5 8h1M8.5 10.4h1"/>',
    percent: '<circle cx="8" cy="8" r="5.5"/><path d="M5.5 10.5l5-5"/><circle cx="6" cy="6" r=".8" fill="currentColor"/><circle cx="10" cy="10" r=".8" fill="currentColor"/>',
    money: '<rect x="2.5" y="4.5" width="11" height="7" rx="1"/><circle cx="8" cy="8" r="1.6"/><path d="M4.8 6.6h.01M11.2 9.4h.01"/>',
    central: '<path d="M2.5 14.5h11"/><path d="M4 14.5V7l4-2.5L12 7v7.5"/><path d="M6.5 14.5v-3h3v3"/>'
  };

  function overviewView() {
    return '<div class="ck-view ck-view--overview">' +
      amountSection() +
      materialSection() +
      boardSection() +
      '</div>';
  }

  /* ---------- 采购金额 ---------- */
  function amountSection() {
    return section('采购金额',
      '<div class="ck-amount">' +
      '  <div class="ck-amount__pie">' + subHead('采购金额构成') +
      '    <div class="dsc-chart" id="ckPie" style="height:260px" role="button" tabindex="0" ' +
      'aria-label="采购金额构成环状图，点击查看采购报表局级总览（本年度）"></div>' +
      '    <div class="ck-amount__legend">' + SETTLE_MIX.map(function (r) {
        return '<span><i style="background:' + r.color + '"></i>' + esc(r.name) + '</span>';
      }).join('') + '</div></div>' +
      '  <div class="ck-amount__right">' +
      '    <div class="ck-amount__kpis">' + BIG_KPI.map(function (k) {
        return '<div class="ck-bigkpi" role="link" data-amt-key="' + esc(k.key) + '" data-amt-jump="' + esc(k.jump) + '"' +
          (k.range ? ' data-amt-range="' + esc(k.range) + '"' : '') +
          ' aria-label="' + esc(k.label + '：' + k.value + k.unit + '，点击查看对应详情') + '">' +
          '<div class="ck-bigkpi__icon">' + bigIcon(k.icon) + '</div>' +
          '<div class="ck-bigkpi__main">' +
          '<div class="ck-bigkpi__label">' + esc(k.label) + '</div>' +
          '<div class="ck-bigkpi__value">' + esc(k.value) + '<span>' + esc(k.unit) + '</span></div>' +
          (k.last ? '<div class="ck-bigkpi__last" role="link" tabindex="0" data-amt-last="' + esc(k.key) +
            '" aria-label="查看' + esc(k.label) + '上年度数据（' + esc(k.last) + '）">上年度：' + esc(k.last) + '</div>' : '') +
          (k.yoy ? '<div class="ck-bigkpi__yoy">同比 ' + esc(k.yoy) + '</div>' : '') +
          '</div></div>';
      }).join('') + '</div>' +
      '    <div class="ck-amount__target">' +
      '      <div class="ck-amount__target-head"><span>本年度采购目标完成率</span><b>' + D.fmtNum(TARGET_RATE, 2) + '%</b></div>' +
      '      <div class="ck-amount__bar" role="progressbar" aria-label="本年度采购目标完成率" ' +
      'aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + TARGET_RATE + '"><i style="width:' +
      TARGET_RATE.toFixed(2) + '%"></i></div>' +
      '      <div class="ck-amount__target-foot">目标采购额：3000亿元</div>' +
      '    </div>' +
      '  </div>' +
      '</div>');
  }
  function amtJump(key, lastYear) {
    if (key === 'annual' || key === 'month') {
      const range = lastYear
        ? (key === 'annual' ? LAST_YEAR : LAST_MONTH)
        : (key === 'annual' ? D.defaultRange : THIS_MONTH);
      D.nav('report', { ds: 'purchase', start: range[0], end: range[1] });
      return;
    }
    const target = {
      suppliers: 'supplier-board',
      costDown: 'purchase-board',
      save: 'material-board',
      central: 'purchase-board'
    }[key];
    if (target) D.nav(target, {});
  }

  function bigIcon(kind) {
    if (kind === '年' || kind === '月') {
      return '<svg viewBox="0 0 16 16" width="30" height="30" fill="none" stroke="currentColor" stroke-width="0.9" ' +
        'stroke-linecap="round" stroke-linejoin="round">' +
        '<rect x="2.2" y="2.7" width="11.6" height="11.3" rx="1.2"/>' +
        '<path d="M5 1.2v3M11 1.2v3M2.2 6h11.6"/>' +
        '<text x="8" y="12.2" text-anchor="middle" font-size="6.2" font-weight="700" ' +
        'fill="currentColor" stroke="none">' + esc(kind) + '</text></svg>';
    }
    if (KPI_ICON[kind]) {
      return '<svg viewBox="0 0 16 16" width="30" height="30" fill="none" stroke="currentColor" stroke-width="0.9" ' +
        'stroke-linecap="round" stroke-linejoin="round">' + KPI_ICON[kind] + '</svg>';
    }
    return '<span class="ck-bigkpi__glyph">' + esc(kind) + '</span>';
  }

  /* ---------- 采购物资 ---------- */
  const MAT_SMALLS = D.material.overviewSmalls;

  function regionField(key) {
    return '<div class="ck-filter__item"><span class="ck-filter__label">区域</span>' +
      D.regionPicker({ field: '区域', key: key, value: CS[key] || [] }) + '</div>';
  }
  /* 实施单位：组织树单选，取代原来的二级 / 三级单位两个下拉 */
  function orgTreeField(key) {
    return '<div class="ck-filter__item"><span class="ck-filter__label">实施单位</span>' +
      D.orgTreePicker({ field: '实施单位', key: key, value: CS[key] || [] }) + '</div>';
  }
  function matDateRange(label) {
    return '<div class="ck-filter__item"><span class="ck-filter__label">' + esc(label) + '</span>' +
      '<select class="ck-field ck-field--select ck-date-grain" data-ck-mat-grain>' +
      ['日', '月', '季', '年'].map(function (g) {
        return '<option value="' + g + '"' + (CS.matGrain === g ? ' selected' : '') + '>' + g + '</option>';
      }).join('') + '</select>' +
      '<span class="ck-field ck-field--date">' + esc(D.defaultRange[0]) + ' ~ ' + esc(D.defaultRange[1]) + '</span></div>';
  }
  function matLinkTags(key) {
    const L = CS.matLink || {};
    const tags = [];
    const tag = function (text, kind) {
      return '<span class="ck-matlink__tag">' + esc(text) +
        '<b data-mat-clear="' + kind + '" title="移除该条件">×</b></span>';
    };
    if (key !== 'all' && L.month) tags.push(tag(L.month, 'month'));
    if (key === 'l3' && L.org2) tags.push(tag(L.org2, 'org2'));
    let cancel = '';
    if (key === 'all' && (L.month || L.org2)) {
      cancel = '<span class="ck-matlink__cancel" data-mat-clear="month">取消下级联动</span>';
    } else if (key === 'l2' && L.org2) {
      cancel = '<span class="ck-matlink__cancel" data-mat-clear="org2">取消下级联动</span>';
    } else if (key === 'l3' && L.org2) {
      cancel = '<span class="ck-matlink__cancel" data-mat-clear="org2">取消下级联动</span>';
    }
    if (!tags.length && !cancel) return '';
    return '<div class="ck-matlink">' + tags.join('') + cancel + '</div>';
  }

  const MAT_MONTHS = ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06',
    '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];

  function materialSection() {
    return section('采购物资',
      '<div class="ck-matblock">' +
      subHead('物资进场数据') +
      '<div class="ck-filter ck-filter--mat" data-ck-scope="overview-mat">' +
      '<div class="ck-filter__row">' +
      matDateRange('结算日期') +
      orgTreeField('orgIn') + field('项目状态', '') +
      '</div><div class="ck-filter__row">' +
      field('项目类型', '') + field('项目业态', '') +
      '</div>' +
      '<div class="ck-filter__more" ' + (advOpen('overview-mat') ? '' : 'hidden') + '>' +
      field('承包模式', '') + regionField('regionIn') +
      '</div>' +
      advActions('overview-mat') +
      '</div>' +
      '<div class="dsc-chart" id="ckInData" style="height:340px"></div>' +
      '<div class="ck-legend">' +
      ckLegendItem('in', 0, '<i style="background:' + MAT_SERIES.amount + '"></i>', '金额') +
      ckLegendItem('in', 1, '<i style="background:' + MAT_SERIES.qty + '"></i>', '数量') +
      ckLegendItem('in', 2, '<i class="ck-legend__line ck-legend__line--red"></i>', '均价') +
      '</div>' +

      subHead('物资小类分析') +
      '<div class="ck-filter ck-filter--mat ck-filter--inline">' +
      '<div class="ck-filter__row">' +
      matDateRange('日期') +
      regionField('regionSmall') +
      '</div>' +
      actions() + '</div>' +
      '<div class="ck-matcards">' +
      MAT_CARDS.map(function (c, i) { return matCardMarkup(c, i); }).join('') +
      matCustomCard() +
      '</div>' +
      LEVELS.map(function (lv, i) {
        return subHead(lv.title) + matLinkTags(lv.key) + '<div class="dsc-chart" id="ckLv' + i + '" style="height:240px"></div>' +
          '<div class="ck-legend">' +
          ckLegendItem('lv' + i, 0, '<i style="background:' + MAT_SERIES.amount + '"></i>', '金额') +
          ckLegendItem('lv' + i, 1, '<i style="background:' + MAT_SERIES.qty + '"></i>', '数量') +
          ckLegendItem('lv' + i, 2, '<i class="ck-legend__line ck-legend__line--red"></i>', '均价') +
          '</div>';
      }).join('') +
      '</div>');
  }

  const LEVELS = [
    { title: '全局物资分析', key: 'all' },
    { title: '二级单位物资分析', key: 'l2' },
    { title: '三级单位物资分析', key: 'l3' }
  ];

  function boardSection() {
    return section('采购榜单',
      '<div class="ck-filter"><div class="ck-filter__row">' +
      '<div class="ck-filter__item"><span class="ck-filter__label">日期</span>' +
      '<span class="ck-field ck-field--date">' + esc(D.defaultRange[0]) + ' ~ ' + esc(D.defaultRange[1]) + '</span></div>' +
      orgTreeField('orgBoard') +
      '</div>' +
      actions(null, '<button class="ck-btn" data-board-export>导出</button>') + '</div>' +
      '<div class="ck-board" data-board-host>' + boardColumns() + '</div>');
  }

  function exportBoards() {
    const rows = [['榜单', '排名', '名称', '采购金额（亿元）']];
    BOARD.forEach(function (b) {
      boardRows(b.key).slice(0, boardTop(b.key)).forEach(function (r, i) {
        rows.push([b.name + ' TOP' + boardTop(b.key), i + 1, r.name, r.value]);
      });
    });
    const ok = D.downloadCSV('局驾驶舱_采购榜单.csv', rows);
    D.toast(ok ? '已导出三张榜单（项目 TOP' + boardTop('project') +
      ' / 供应商 TOP' + boardTop('supplier') + ' / 物料 TOP' + boardTop('material') + '）'
      : '导出任务已提交');
  }

  /* F2 局驾驶舱：局级驾驶舱（采购金额 / 采购物资 / 采购榜单） */
  D.pages.cockpit = function () {
    CS.view = 'overview';
    return '<div class="dsc-page cockpit-page">' +
      pageHead('局级驾驶舱', '局级采购全景：采购金额构成 → 采购物资 → 采购榜单') +
      scopePartialNote('局级驾驶舱当前为全局口径，未按组织权限过滤；受限视角下仍展示全部单位的汇总数据。') +
      overviewView() + '</div>';
  };

  D.pages.cockpit.after = function (root) {
    overviewAfter(root);
    commonAfter(root);
  };

  /* ---------- 局级驾驶舱 ---------- */
  function overviewAfter(root) {
    const pie = root.querySelector('#ckPie');
    if (pie) {
      D.pieChart(pie, SETTLE_MIX, { height: 260, unit: '亿元', digits: 2, hole: 0.55, labelGap: 34, labelValueFirst: true });
      pie.style.cursor = 'pointer';
      pie.title = '点击查看采购报表局级总览（本年度）';
      pie.addEventListener('click', function () { amtJump('annual', false); });
    }
    D.bindRegionPickers(root, D.REGION_TREE);
    D.bindOrgTreePickers(root, D.orgTree());
    if (!root.__regionStateBound) {
      root.__regionStateBound = true;
      root.addEventListener('regionchange', function (e) {
        const rp = e.target.closest && e.target.closest('[data-region]');
        if (!rp) return;
        const key = rp.getAttribute('data-region-key');
        if (key) CS[key] = (e.detail && e.detail.values ? e.detail.values : []).slice();
      });
    }
    if (!root.__orgTreeStateBound) {
      root.__orgTreeStateBound = true;
      root.addEventListener('orgchange', function (e) {
        const op = e.target.closest && e.target.closest('[data-orgtree]');
        if (!op) return;
        const key = op.getAttribute('data-orgtree-key');
        if (key) CS[key] = (e.detail && e.detail.values ? e.detail.values : []).slice();
      });
    }

    /* 物资进场数据：金额/数量柱 + 均价线 */
    const cats = MAT_SMALLS.slice(0, 20);
    const rnd = D.seedRand(20261008);
    const amt = cats.map(function (c, i) { return D.round(i === 0 ? 16.19 : 2 + rnd() * 14, 2); });
    const qty = cats.map(function () { return D.round(200 + rnd() * 1400, 2); });
    const price = cats.map(function () { return D.round(180 + rnd() * 3200, 2); });
    const inData = root.querySelector('#ckInData');
    if (inData) {
      D.comboChart(inData, {
        categories: cats,
        series: [
          { name: '金额', data: amt, type: 'bar', color: MAT_SERIES.amount, color2: MAT_SERIES.amount, unit: '亿元' },
          { name: '数量', data: qty.map(function (v) { return v / 20; }), type: 'bar', axis: 'right',
            color: MAT_SERIES.qty, color2: MAT_SERIES.qty2, unit: '万个' },
          { name: '均价', data: price, type: 'line', color: '#D0021B' }
        ].filter(function (se, i) { return !(CS_LEGEND.in || {})[i]; })
      }, { height: 340, rotateX: 45, yDigits: 0, yUnit: '亿元', y2Unit: '万个',
        yTitle: '金额（元）', y2Title: '数量', clickable: true, lineBandTop: 0.58, lineBandBottom: 0.24, padB: 96 });
      if (!inData.__drillBound) {
        inData.__drillBound = true;
        inData.addEventListener('click', function (e) {
          const hit = e.target.closest('[data-combo-index]');
          if (!hit) return;
          const i = +hit.getAttribute('data-combo-index');
          openMaterialDrill(cats[i] || '普通钢筋');
        });
      }
    }

    /* 物资小类四卡环图：前三张固定主材 + 第 4 张自定义主材 */
    MAT_CARDS.forEach(function (c, i) {
      const el = root.querySelector('#ckRing' + i);
      if (el) D.ringChart(el, c.pct, { size: 100 });
    });
    const customRing = root.querySelector('#ckRing3');
    if (customRing) D.ringChart(customRing, matCustomData(CS.matCustom).pct, { size: 100 });

    /* 第 4 张主材下拉：只替换卡片本身，保留筛选条与页面滚动位置 */
    if (!root.__matCustomBound) {
      root.__matCustomBound = true;
      root.addEventListener('change', function (e) {
        if (!e.target.matches || !e.target.matches('[data-ck-matcustom]')) return;
        CS.matCustom = e.target.value;
        const card = root.querySelector('[data-ck-matcustom-card]');
        if (card) card.outerHTML = matCustomCard();
        const ring = root.querySelector('#ckRing3');
        if (ring) D.ringChart(ring, matCustomData(CS.matCustom).pct, { size: 100 });
        D.toast('自定义主材切换为「' + CS.matCustom + '」');
      });
    }

    /* 三个榜单各自填 TOP 数量 */
    if (!root.__boardTopBound) {
      root.__boardTopBound = true;
      root.addEventListener('change', function (e) {
        const input = e.target.closest && e.target.closest('[data-board-top]');
        if (!input) return;
        const kind = input.getAttribute('data-board-top');
        let n = parseInt(input.value, 10);
        if (!isFinite(n)) n = 10;
        n = Math.max(1, Math.min(100, n));
        CS.boardTops[kind] = n;
        const host = root.querySelector('[data-board-host]');
        if (host) {
          host.innerHTML = boardColumns();
          if (D.markKeyFocus) D.markKeyFocus(host);
        }
        const b = BOARD.filter(function (x) { return x.key === kind; })[0];
        D.toast((b ? b.name : '榜单') + '展示条数设为 TOP' + n);
      });
    }

    if (!root.__matGrainBound) {
      root.__matGrainBound = true;
      root.addEventListener('change', function (e) {
        if (!e.target.matches || !e.target.matches('[data-ck-mat-grain]')) return;
        CS.matGrain = e.target.value;
        root.querySelectorAll('[data-ck-mat-grain]').forEach(function (s) { s.value = CS.matGrain; });
        D.toast('日期粒度切换为「' + CS.matGrain + '」');
      });
    }

    D.delegate(root, [
      { sel: '[data-board-export]', fn: function () { exportBoards(); } },
      { sel: '[data-board-jump]', fn: function (el) {
        boardJump(el.getAttribute('data-board-jump'), el.getAttribute('data-board-name'));
      } },
      /* 卡片上年度小字：优先于卡片点击，按对应时间跳转 */
      { sel: '[data-amt-last]', fn: function (el) {
        amtJump(el.getAttribute('data-amt-last'), true);
      } },
      { sel: '[data-amt-jump]', fn: function (el) {
        amtJump(el.getAttribute('data-amt-key'), false);
      } },
      /* 多坐标柱状图（物资进场数据 + 三级物资分析）：点图例点亮 / 熄灭对应系列 */
      { sel: '[data-ck-legend]', fn: function (el) {
        const pr = el.getAttribute('data-ck-legend').split('|');
        const key = pr[0], i = +pr[1];
        if (!CS_LEGEND[key]) CS_LEGEND[key] = {};
        CS_LEGEND[key][i] = !CS_LEGEND[key][i];
        D.render();
      } }]);

    /* 全局 / 二级 / 三级物资分析 */
    const ML = CS.matLink || (CS.matLink = { month: '', org2: '', org3: '', org3Short: '' });
    if (!root.__matLinkClearBound) {
      root.__matLinkClearBound = true;
      root.addEventListener('click', function (e) {
        const clear = e.target.closest && e.target.closest('[data-mat-clear]');
        if (!clear) return;
        const kind = clear.getAttribute('data-mat-clear');
        if (kind === 'month') {
          ML.month = ''; ML.org2 = ''; ML.org3 = ''; ML.org3Short = '';
        } else if (kind === 'org2') {
          ML.org2 = ''; ML.org3 = ''; ML.org3Short = '';
        }
        D.render();
      });
    }
    LEVELS.forEach(function (lv, i) {
      const el = root.querySelector('#ckLv' + i);
      if (!el) return;
      let subs = null;
      let labels;
      if (lv.key === 'all') {
        labels = MAT_MONTHS;
      } else if (lv.key === 'l2') {
        labels = D.orgs.slice(0, 14).map(function (o) { return o.name; });
      } else {
        subs = ML.org2 ? (D.subOrgsByParent[ML.org2] || []) : D.subOrgs.slice(0, 14);
        labels = subs.map(function (s) { return s.shortName; });
      }
      const salt = lv.key === 'all' ? 3300 : lv.key === 'l2'
        ? 3400 + drillHash(ML.month)
        : 3500 + drillHash(ML.month + '|' + ML.org2);
      const rnd2 = D.seedRand(salt + i * 17);
      const a = labels.map(function (x, k) { return D.round(2 + rnd2() * 26, 2); });
      const q = labels.map(function () { return D.round(400 + rnd2() * 3000, 0); });
      const p = labels.map(function () { return D.round(300 + rnd2() * 2600, 2); });
      let active = -1;
      if (lv.key === 'all') active = MAT_MONTHS.indexOf(ML.month);
      else if (lv.key === 'l2') active = labels.indexOf(ML.org2);
      else active = labels.indexOf(ML.org3Short);
      D.comboChart(el, {
        categories: labels,
        series: ckLegendOn('lv' + i, [
          { name: '金额', data: a, type: 'bar', color: MAT_SERIES.amount, color2: MAT_SERIES.amount, unit: '亿元' },
          { name: '数量', data: q.map(function (v) { return v / 10; }), type: 'bar', axis: 'right',
            color: MAT_SERIES.qty, color2: MAT_SERIES.qty2, unit: '万吨' },
          { name: '均价', data: p, type: 'line', color: '#D0021B' }
        ])
      }, { height: 240, rotateX: 0, yDigits: 0, yUnit: '亿元', y2Unit: '万吨',
        yTitle: '金额（元）', y2Title: '数量', lineBandTop: 0.58, lineBandBottom: 0.24,
        activeIndex: active >= 0 ? active : null, clickable: true,
        padB: 44, padR: 42 });
      if (!el.__matLinkBound) {
        el.__matLinkBound = true;
        el.addEventListener('click', function (e) {
          const hit = e.target.closest('[data-combo-index]');
          if (!hit) return;
          const idx = +hit.getAttribute('data-combo-index');
          if (!labels[idx]) return;
          if (lv.key === 'all') {
            ML.month = labels[idx]; ML.org2 = ''; ML.org3 = ''; ML.org3Short = '';
            D.render();
          } else if (lv.key === 'l2') {
            ML.org2 = D.orgs.slice(0, 14)[idx] ? D.orgs.slice(0, 14)[idx].name : '';
            ML.org3 = ''; ML.org3Short = '';
            D.render();
          } else {
            const sub = subs && subs[idx];
            if (!sub) return;
            ML.org2 = ML.org2 || sub.parent || '';
            ML.org3 = sub.name; ML.org3Short = sub.shortName;
            D.render();
            openProjectDrill(sub);
          }
        });
      }
    });
  }

})(window.APP);
