/* ============================================================
   F1 数据大屏（PRD F1.1–F1.4）
   版式对齐 Axure 导出稿：
   标题带（左副题 / 中主标 / 右时钟）
   + 左「采购榜单」+ 中「采购规模（核心数字 + 项目分布）」
   + 右「采购规模 / 采购主材 / 实时动态 / 采购时效」
   + 下「资源规模」
   ============================================================ */
(function (D) {
  'use strict';
  const esc = D.esc;

  const SS = {
    period: 'quarter', supTab: 'onStock',
    supTotal: D.metricDict.screenSupplierSample.value, mapFocusIndex: 0
  };

  /* 指标口径提示（来自统一字典 D.metricDict，含来源 / 快照 / 示意标识） */
  function metricMeta(key) {
    const m = D.metricDict && D.metricDict[key];
    if (!m) return '';
    const snap = D.dataSnapshot || {};
    return m.name + '：' + m.def + '（来源：' + m.source + '；数据截至 ' + snap.asOf +
      (m.illustrative ? '；示意 / 样本数据' : '') + '）';
  }

  /* ---------- 顶部核心数字（统一取自指标口径字典，避免与明细页漂移） ---------- */
  function headline() {
    const s = D.summary('purchase', null);
    const M = D.metricDict;
    return {
      bidCount: M.bidCount.value,            // 采购总次数
      contractCount: M.contractCount.value,  // 采购签约份数
      totalAmt: M.purchaseTotalAmt.value,    // 采购总金额（亿元，千亿以内、保留两位小数）
      building: 4887,                        // 在建项目总数（历史口径，当前大屏未展示）
      systemUsers: M.systemUsers.value,      // 平台系统用户总数（非分供商数量）
      yearAmt: D.round(s.amount, 2),         // 本年度总采购额（亿元）
      lastYearAmt: D.round(s.cum, 2),        // 上年度总采购额（亿元）
      quarterAmt: D.round(s.amount * 0.28, 2),
      monthBid: M.monthBid.value,            // 本月发起采购
      monthContract: M.monthContract.value,  // 本月签订合同
      monthOrder: M.monthOrder.value,        // 本月下发订单
      monthActive: M.monthActiveUsers.value, // 本月活跃用户（用户总数 × 62% 演示系数）
      leadTime: 29                           // 平均采购时效（天）
    };
  }

  /* 备用大屏只读复用同一份汇总值，避免两个菜单的数据口径漂移 */
  D.screenHeadline = headline;

  function kv(label, value, unit, digits, tip) {
    const d = digits === undefined ? 2 : digits;
    return '<div class="scr-kv"' + (tip ? ' title="' + esc(tip) + '"' : '') +
      '><div class="scr-kv__label">' + esc(label) + '</div>' +
      '<div class="scr-kv__value">' + (d === 0 ? D.fmtInt(value) : D.fmtNum(value, d)) +
      (unit ? '<span class="scr-kv__unit">' + esc(unit) + '</span>' : '') + '</div></div>';
  }

  /* ---------- 竖向无缝轮播表：表头固定，数据表复制两份循环滚动 ---------- */
  function marqueeTable(o) {
    const cols = o.cols.map(function (c) {
      return '<col' + (c.cls ? ' class="' + c.cls + '"' : '') + '>';
    }).join('');
    const ths = o.cols.map(function (c) {
      return '<th scope="col"' + (c.cls ? ' class="' + c.cls + '"' : '') + '>' + esc(c.name) + '</th>';
    }).join('');
    const head = '<table class="scr-table scr-table--screen scr-marquee__table scr-marquee__table--head">' +
      '<colgroup>' + cols + '</colgroup><thead><tr>' + ths + '</tr></thead></table>';
    function body(hidden) {
      return '<table class="scr-table scr-table--screen scr-marquee__table scr-marquee__table--body"' +
        (hidden ? ' aria-hidden="true"' : '') + '><colgroup>' + cols + '</colgroup><tbody>' +
        o.rows.map(o.rowHtml).join('') + '</tbody></table>';
    }
    return '<div class="scr-marquee' + (o.cls ? ' ' + o.cls : '') + '">' + head +
      '<div class="scr-marquee__viewport"><div class="scr-marquee__track">' +
      body(false) + body(true) + '</div></div></div>';
  }

  /* ---------- 左：采购榜单（全量二级单位） ---------- */
  function rankNo(i) {
    return '<span class="scr-rank__no' + (i < 3 ? ' scr-rank__no--top' : '') + '">' + (i + 1) + '</span>';
  }

  const RANK_ROWS = D.orgs.slice().sort(function (a, b) { return b.amount - a.amount; });

  function rankPanelHtml() {
    return '<section class="screen-panel screen-page__rank-panel">' +
      '<div class="screen-panel__head"><span class="screen-panel__title">采购榜单</span></div>' +
      '<div class="screen-panel__body">' +
      marqueeTable({
        cls: 'scr-marquee--rank',
        cols: [
          { name: '序号', cls: 'scr-col-idx' },
          { name: '二级单位' },
          { name: '本年度采购额', cls: 'is-num scr-col-amt' },
          { name: '上年度采购额', cls: 'is-num scr-col-amt' }
        ],
        rows: RANK_ROWS,
        rowHtml: function (o, i) {
          return '<tr><td>' + rankNo(i) + '</td><td>' + esc(o.name) + '</td>' +
            '<td class="is-num is-gold">' + D.fmtNum(o.amount, 2) + '亿</td>' +
            '<td class="is-num">' + D.fmtNum(o.cum, 2) + '亿</td></tr>';
        }
      }) + '</div></section>';
  }

  /* 地图右下角：全国采购额前三省区（金牌 / 银牌 / 铜牌） */
  function mapTop3() {
    const top = D.provincePurchaseDist().slice().sort(function (a, b) { return b.value - a.value; }).slice(0, 3);
    const medal = D.ckUI && D.ckUI.medal;
    return '<div class="scr-mapbox__top3-head">全国采购额 TOP3</div>' + top.map(function (r, i) {
      return '<div class="scr-mapbox__top3-row">' + (medal ? medal(i) : '<span class="ck-medal__no">' + (i + 1) + '</span>') +
        '<span>' + esc(r.name) + '</span><b>' + D.fmtNum(r.value, 2) + '<i>亿元</i></b></div>';
    }).join('');
  }

  /* ---------- 右下：采购时效（全部二级单位，竖向轮播；序号徽标与采购榜单一致） ---------- */
  const LEAD_ROWS = D.orgs.map(function (o) { return { name: o.name, value: o.leadTime }; })
    .sort(function (a, b) { return a.value - b.value; });
  const LEAD_AVG = D.round(LEAD_ROWS.reduce(function (a, r) { return a + r.value; }, 0) / (LEAD_ROWS.length || 1), 1);

  function leadPanelHtml() {
    return '<section class="screen-panel screen-page__lead-panel">' +
      '<div class="screen-panel__head"><span class="screen-panel__title">采购时效</span>' +
      '<span class="screen-panel__extra scr-leadavg">全局平均：<b class="scr-leadavg__num">' + D.fmtNum(LEAD_AVG, 1) + '</b>天</span></div>' +
      '<div class="screen-panel__body">' +
      marqueeTable({
        cls: 'scr-marquee--lead',
        cols: [
          { name: '序号', cls: 'scr-col-idx' },
          { name: '二级单位' },
          { name: '平均采购时效', cls: 'is-num scr-col-val' }
        ],
        rows: LEAD_ROWS,
        rowHtml: function (r, i) {
          return '<tr><td>' + rankNo(i) + '</td>' +
            '<td>' + esc(r.name) + '</td>' +
            '<td class="is-num">' + D.fmtNum(r.value, 1) + '天</td></tr>';
        }
      }) + '</div></section>';
  }

  /* ---------- 下：分供商规模（左侧类型切换 + 右侧柱状） ---------- */
  const SUP_CATS = ['物资供应类', '专业分包类', '劳务分包类', '设备供应类', '专业服务类',
    '租赁服务类', '设计服务类', '运营服务类', '运输服务类', '投资服务类'];

  const SUP_TABS = [
    { key: 'onStock', name: '在库分供商', data: [2837, 2470, 1201, 712, 459, 384, 239, 135, 92, 33] },
    { key: 'quality', name: '优秀分供商', data: [1204, 862, 461, 312, 189, 84, 39, 35, 22, 3] },
    { key: 'newIn', name: '新进分供商', data: [783, 642, 401, 268, 159, 84, 39, 35, 22, 3] },
    { key: 'perf', name: '履约分供商', data: [2103, 1680, 940, 566, 372, 118, 62, 41, 28, 7] }
  ];

  D.screenSupplierData = { categories: SUP_CATS, tabs: SUP_TABS };

  function supplierPanelHtml() {
    return '<section class="screen-panel screen-page__supplier-panel">' +
      '<div class="screen-panel__head"><span class="screen-panel__title">资源规模</span>' +
      '  <span class="screen-panel__extra" title="' + esc(metricMeta('screenSupplierSample')) +
      '">分供商总数：<b class="is-cyan" id="scrSupTotal">' +
      D.fmtInt(SS.supTotal) + '</b> 家</span></div>' +
      '  <div class="screen-panel__body">' +
      '    <div class="scr-supwrap">' +
      '      <div class="scr-suptabs">' + SUP_TABS.map(function (t) {
        return '<div class="scr-suptab' + (t.key === SS.supTab ? ' scr-suptab--active' : '') +
          '" data-suptab="' + t.key + '">' + esc(t.name) + '</div>';
      }).join('') + '</div>' +
      '      <div class="scr-supchart"><div class="scr-chart" id="scrSupChart" style="height:100%"></div></div>' +
      '    </div>' +
      '  </div>' +
      '</section>';
  }

  const NEWS = [
    '中建八局第二建设有限公司与广东美的暖通设备有限公司签订设备采购合同，合同金额 256.7 万元',
    '五矿钢铁上海有限公司完成 3,200 吨普通钢筋供货结算，结算金额 1,512.4 万元',
    '一公司济南公司新增入库分供商 12 家，其中优质分供商 3 家',
    '滨江商务中心安装工程完成本月度结算，成本降低率 7.39%',
    '二公司山海境小区项目完成总结算办理，结算金额 8,632.4 万元',
    '集团分供商黑名单更新，新增 2 家冻结单位'
  ];
  D.screenNews = NEWS;

  /* 右侧采购动态：项目 × 分供商，签约与订单各一条；金额由现有项目采购额派生 */
  function procurementNews() {
    return D.projects.slice(0, 8).map(function (p, i) {
      const s = D.suppliers[i % D.suppliers.length];
      return {
        project: p.name, supplier: s.name,
        contract: D.round(p.purchase, 2), order: D.round(p.purchase * 0.86, 2)
      };
    });
  }
  D.screenProcurementNews = procurementNews;
  function procurementTrack() {
    const items = procurementNews();
    return items.concat(items).map(function (n, i) {
      return '<div class="scr-news__item"' + (i >= items.length ? ' aria-hidden="true"' : '') + '>' +
        '<span>' + esc(n.project) + '</span>' +
        (i % 2 ? ' 向 ' : ' 与 ') + '<b>' + esc(n.supplier) + '</b>' +
        (i % 2 ? ' 下订单 ' : ' 签约合同额 ') + '<strong>' + D.fmtNum(i % 2 ? n.order : n.contract, 2) + ' 万元</strong>' +
        '<i>·</i></div>';
    }).join('');
  }

  /* ============================================================
     共享面板片段（原方案与备用方案复用同一份内容）
     ============================================================ */
  /* 标题两侧科技翼展（与参考图一致：细线、光点、斜纹、渐亮粗条、三根斜刻度） */
  function bannerWingSvg(side) {
    return '<svg class="screen-page__banner-wing screen-page__banner-wing--' + side +
      '" viewBox="0 0 92 56" aria-hidden="true">' +
      '<path class="scr-wing__line" d="M10 18 L24 11 H72"/>' +
      '<circle class="scr-wing__dot" cx="10" cy="18" r="2"/>' +
      '<path class="scr-wing__ticks" d="M74 14 L80 4 M79 14 L85 4 M84 14 L90 4"/>' +
      '<path class="scr-wing__hatch" d="M20 36 l6 -10 M25 36 l6 -10 M30 36 l6 -10 M35 36 l6 -10 M40 36 l6 -10 M45 36 l6 -10 M50 36 l6 -10"/>' +
      '<path class="scr-wing__bar scr-wing__bar--1" d="M56 36 l6 -10 h5 l-6 10 z"/>' +
      '<path class="scr-wing__bar scr-wing__bar--2" d="M64 36 l6 -10 h5 l-6 10 z"/>' +
      '<path class="scr-wing__bar scr-wing__bar--3" d="M72 36 l6 -10 h5 l-6 10 z"/>' +
      '<path class="scr-wing__bar scr-wing__bar--4" d="M80 36 l6 -10 h5 l-6 10 z"/>' +
      '<path class="scr-wing__line scr-wing__line--low" d="M0 39 L8 37 H74 L86 49"/>' +
      '</svg>';
  }

  function titleBarHtml() {
    return '  <div class="screen-page__titlebar">' +
      '    <div class="screen-page__brand">' +
      '      <span class="screen-page__brand-mark">' +
      '        <svg viewBox="0 0 28 28" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">' +
      '          <path d="M4.5 24.5V9.5l5-3 5 3v15"/><path d="M14.5 24.5V12.5l5-3 5 3v12"/><path d="M2 24.5h24"/><path d="M7 12h1.4M7 15h1.4M7 18h1.4M17 15h1.4M17 18h1.4"/></svg>' +
      '      </span>' +
      '      <span class="screen-page__title-left">中建八局数字供应链</span>' +
      '    </div>' +
      '    <div class="screen-page__banner">' +
      bannerWingSvg('left') +
      '<span class="screen-page__banner-plate"><span class="screen-page__title-main">智慧运营数据大屏</span></span>' +
      bannerWingSvg('right') +
      '</div>' +
      '    <div class="screen-page__title-right">' +
      '<span class="screen-page__date" id="scrDate"></span>' +
      '<span class="screen-page__clock" id="scrClock">12:00:00</span></div>' +
      '  </div>';
  }

  function overviewPanelHtml() {
    const h = headline();
    return '    <section class="screen-panel screen-page__overview-panel">' +
      '      <div class="screen-panel__head" hidden><span class="screen-panel__title">采购分布</span></div>' +
      '      <div class="screen-panel__body">' +
      '        <div class="scr-kvrow scr-kvrow--3">' +
      kv('本月采购额', h.quarterAmt, '亿元', 2, '本月采购额：本年度总采购额 × 28%（演示月度拆分）；来源：采购管理系统；数据截至 ' + D.dataSnapshot.asOf) +
      kv('本年度总采购额', h.yearAmt, '亿元', 2, '本年度总采购额：21 家二级单位年度采购额汇总；来源：采购管理系统；数据截至 ' + D.dataSnapshot.asOf) +
      kv('上年度总采购额', h.lastYearAmt, '亿元', 2, '上年度总采购额：21 家二级单位上年度采购额汇总；来源：采购管理系统；数据截至 ' + D.dataSnapshot.asOf) + '</div>' +
      '        <div class="scr-mapbox"><div class="scr-chart" id="scrMap"></div>' +
      '          <div class="scr-mapbox__corner">' +
      '            <div class="scr-mapbox__badge"><div class="scr-mapbox__tip">' +
      '              <span class="scr-mapbox__tip-title">省市区采购额</span><b id="scrMapAmt"></b>' +
      '              <em class="scr-mapbox__rate" id="scrMapRate"></em>' +
      '            </div></div>' +
      '            <div class="scr-mapbox__top3">' + mapTop3() + '</div>' +
      '          </div>' +
      '</div>' +
      '      </div>' +
      '    </section>';
  }

  function multiPanelHtml() {
    const h = headline();
    return '      <section class="screen-panel screen-page__multi-panel">' +
      '        <div class="screen-panel__head"><span class="screen-panel__title">采购规模</span></div>' +
      '        <div class="screen-panel__body">' +
      '          <div class="scr-kvrow scr-kvrow--2">' +
      kv('采购总次数', h.bidCount, '次', 0, metricMeta('bidCount')) +
      kv('采购签约份数', h.contractCount, '份', 0, metricMeta('contractCount')) +
      kv('采购总金额', h.totalAmt, '亿元', 2, metricMeta('purchaseTotalAmt')) +
      kv('用户总数', h.systemUsers, '人', 0, metricMeta('systemUsers')) + '</div>' +
      '        </div>' +
      '      </section>';
  }

  function materialPanelHtml() {
    return '      <section class="screen-panel screen-page__material-panel">' +
      '        <div class="screen-panel__head"><span class="screen-panel__title">采购主材</span></div>' +
      '        <div class="screen-panel__body"><div class="scr-matflow"><div class="scr-matflow__track">' +
      D.mainMaterialCards.concat(D.mainMaterialCards).map(function (c) {
        return '<div class="scr-matflow__card"><span>' + esc(c.name) + '数量</span><b>' + esc(c.qty) + '<i>' + esc(c.qtyUnit) + '</i></b></div>' +
          '<div class="scr-matflow__card"><span>' + esc(c.name) + '金额</span><b>' + esc(c.amt) + '<i>亿元</i></b></div>';
      }).join('') + '</div></div></div>' +
      '      </section>';
  }

  /* 原「采购动态」→本月概览→实时动态：实时轮播动态 + 本月三项采购指标 */
  function monthPanelHtml() {
    const h = headline();
    return '      <section class="screen-panel screen-page__month-panel">' +
      '        <div class="screen-panel__head"><span class="screen-panel__title">实时动态</span></div>' +
      '        <div class="screen-panel__body">' +
      '          <div class="scr-news" id="scrNews"><div class="scr-news__track">' + procurementTrack() + '</div></div>' +
      '          <div class="scr-kvrow scr-kvrow--3 scr-monthrow">' +
      kv('本月发起采购', h.monthBid, '次', 0, metricMeta('monthBid')) +
      kv('本月签订合同', h.monthContract, '份', 0, metricMeta('monthContract')) +
      kv('本月下发订单', h.monthOrder, '笔', 0, metricMeta('monthOrder')) + '</div>' +
      '        </div>' +
      '      </section>';
  }

  D.screenUI = {
    titleBar: titleBarHtml,
    kv: kv,
    metricMeta: metricMeta,
    rankPanel: rankPanelHtml,
    overviewPanel: overviewPanelHtml,
    multiPanel: multiPanelHtml,
    materialPanel: materialPanelHtml,
    monthPanel: monthPanelHtml,
    leadPanel: leadPanelHtml,
    supplierPanel: supplierPanelHtml
  };

  /* ============================================================
     页面：原方案
     ============================================================ */
  D.pages.screen = function () {
    return '' +
      '<div class="screen-page">' +
      titleBarHtml() +
      /* 主体栅格 */
      '  <div class="screen-page__grid">' +
      rankPanelHtml() +
      overviewPanelHtml() +
      '    <aside class="screen-page__side">' +
      multiPanelHtml() + materialPanelHtml() + monthPanelHtml() + leadPanelHtml() +
      '    </aside>' +
      supplierPanelHtml() +
      '  </div>' +
      '</div>';
  };

  /* ============================================================
     渲染后绑定
     ============================================================ */
  /* 鼠标悬停组件上方时暂停轮播（CSS 动画用 .scr-paused 暂停，JS 定时器跳过本轮） */
  function pauseOnHover(el) {
    if (!el) return;
    el.addEventListener('mouseenter', function () { el.classList.add('scr-paused'); });
    el.addEventListener('mouseleave', function () { el.classList.remove('scr-paused'); });
  }

  D.pages.screen.after = function (root) {
    const mapEl = root.querySelector('#scrMap');
    const mapBox = root.querySelector('.scr-mapbox');
    /* 地图角标与地图实际绘制宽度对齐（按等比 contain 的宽或高受约束结果） */
    function fitMapOverlay() {
      if (!mapBox) return;
      const el = mapEl || mapBox;
      const w = Math.max(240, Math.round(el.clientWidth || 520));
      const h = Math.max(160, Math.round(el.clientHeight || 0));
      const k = Math.min(Math.max(1, w - 8) / 1000, Math.max(1, h - 8) / 760);
      const mw = 1000 * k;
      mapBox.style.setProperty('--map-fit-w', mw.toFixed(1) + 'px');
      mapBox.style.setProperty('--map-fit-left', ((w - mw) / 2).toFixed(1) + 'px');
    }
    fitMapOverlay();
    if (mapBox && typeof ResizeObserver !== 'undefined') {
      const ovRo = new ResizeObserver(function () { fitMapOverlay(); });
      ovRo.observe(mapBox);
      D.onLeave(function () { ovRo.disconnect(); });
    }

    /* 省份焦点：采购额决定省份颜色与轮跳顺序；焦点位置只有微弱光晕 */
    function drawMapFocus() {
      fitMapOverlay();
      if (!mapEl) return;
      const rows = D.provincePurchaseDist();
      if (!rows.length) return;
      const f = rows[SS.mapFocusIndex % rows.length];
      D.mapChart(mapEl, rows, {
        focus: f.name, focusGlow: true, heat: true,
        valueLabel: '采购额', unit: '亿元', digits: 2, labelSize: 9
      });
      /* 右下省市区采购额与占比随焦点省份变化 */
      const amt = root.querySelector('#scrMapAmt');
      if (amt) amt.innerHTML = D.fmtNum(f.value, 2) + ' <i>亿元</i>';
      const rate = root.querySelector('#scrMapRate');
      const total = rows.reduce(function (a, r) { return a + r.value; }, 0) || 1;
      if (rate) rate.innerHTML = '<span class="scr-mapbox__rate-label">占比</span> <b>' +
        D.fmtNum(f.value / total * 100, 2) + '%</b>';
    }
    drawMapFocus();
    if (D.__mapFocusTimer) clearInterval(D.__mapFocusTimer);
    D.__mapFocusTimer = D.setPageInterval(function () {
      if (mapBox && mapBox.classList.contains('scr-paused')) return;
      SS.mapFocusIndex += 1;
      drawMapFocus();
    }, 2000);

    /* 右上角日期与时分秒（仅显示日期 + 时间，不再有暂停按钮 / 快照文案） */
    const clock = root.querySelector('#scrClock');
    const dateEl = root.querySelector('#scrDate');
    if (clock || dateEl) {
      const pad = function (n) { return String(n).padStart(2, '0'); };
      const tick = function () {
        const d = new Date();
        if (dateEl) dateEl.textContent = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
        if (clock) clock.textContent = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
      };
      tick();
      if (D.__clockTimer) clearInterval(D.__clockTimer);
      D.__clockTimer = D.setPageInterval(tick, 1000);
    }

    /* 分供商规模：四类自动轮播，公共大屏不提供手动点击 */
    const supChart = root.querySelector('#scrSupChart');
    const supPanel = root.querySelector('.screen-page__supplier-panel');
    function drawSuppliers() {
      if (!supChart) return;
      const tab = SUP_TABS.filter(function (t) { return t.key === SS.supTab; })[0] || SUP_TABS[0];
      const totalEl = root.querySelector('#scrSupTotal');
      if (totalEl) totalEl.textContent = D.fmtInt(tab.data.reduce(function (a, b) { return a + b; }, 0));
      root.querySelectorAll('[data-suptab]').forEach(function (el) {
        el.classList.toggle('scr-suptab--active', el.getAttribute('data-suptab') === SS.supTab);
      });
      /* 备用方案把分供商区块压缩得更矮：按实际高度收紧留白与刻度，避免柱体被压没 */
      const sh = Math.max(84, Math.round(supChart.clientHeight || 156));
      const compact = sh < 120;
      /* 横坐标水平展示：按图表实际宽度分档降字号，窄图也能完整放下分类名 */
      const cw = supChart.clientWidth || 600;
      const denseX = cw < 640;
      const staggerX = cw < 480;
      D.barChart(supChart, {
        categories: SUP_CATS,
        series: [{ name: tab.name, data: tab.data, color: '#1E7FD0', color2: '#7FD4FF' }]
      }, { height: sh, ariaLabel: '资源规模分类柱状图：' + tab.name + '，按 10 个分供商分类（单位：家），数据截至 ' + D.dataSnapshot.asOf,
        yDigits: 0, yUnit: '家', unit: '家',
        yTicks: compact ? 2 : 3, ySize: compact ? 9 : 10, dataLabelUnit: false,
        yAxisLine: true, yAxisColor: 'rgba(188, 202, 216, 0.45)',
        padT: compact ? 16 : 22, padL: compact ? 48 : 54, padR: compact ? 8 : 10,
        padB: staggerX ? 34 : (compact ? 24 : 28),
        dataLabels: true, barLabelOutsideSize: compact ? 7 : 8, barLabelGap: compact ? 3 : 5,
        barWidthScale: 0.45, xSize: denseX ? 8 : 9, xStagger: staggerX,
        gridColor: 'transparent', labelColor: (D.theme && D.theme.accent) || '#00E5FF', xColor: '#7FA8C4' });
    }
    drawSuppliers();
    if (D.__supplierTimer) clearInterval(D.__supplierTimer);
    D.__supplierTimer = D.setPageInterval(function () {
      if (supPanel && supPanel.classList.contains('scr-paused')) return;
      const i = SUP_TABS.findIndex(function (t) { return t.key === SS.supTab; });
      SS.supTab = SUP_TABS[(i + 1 + SUP_TABS.length) % SUP_TABS.length].key;
      drawSuppliers();
    }, 4800);

    /* 所有轮播组件：鼠标悬于所在面板暂停，移开后继续 */
    root.querySelectorAll('.scr-marquee, .scr-news, .scr-matflow, .scr-vnews, .scr-matstep').forEach(function (c) {
      pauseOnHover((c.closest && c.closest('.screen-panel')) || c);
    });
    pauseOnHover(supPanel);
    pauseOnHover(mapBox);
  };

  /* 离开 / 重绘前清理大屏时钟与动态轮播，避免页面销毁后定时器继续运行 */
  D.pages.screen.leave = function () {
    if (D.__clockTimer) { clearInterval(D.__clockTimer); D.__clockTimer = null; }
    if (D.__mapFocusTimer) { clearInterval(D.__mapFocusTimer); D.__mapFocusTimer = null; }
    if (D.__supplierTimer) { clearInterval(D.__supplierTimer); D.__supplierTimer = null; }
  };
})(window.APP);
