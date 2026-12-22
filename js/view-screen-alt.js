/* ============================================================
   数据大屏（备用方案）
   按《数据大屏-备用方案布局图》草图重排（内容复用原方案）：
   · 左上：采购规模（上，占优）+ 采购主材（下，压缩；名称左上，数量/金额与数值左右拉开）
   · 中上：中央地图区（采购规模）
   · 右上：实时动态（上：竖向动态轮播吃掉富余高度；下：4 张指标卡田字布局，尺寸对齐采购规模卡片）
   · 左下：采购榜单（全量二级单位竖向轮播，高度与左上整体对齐）
   · 中下：分供商规模（居中挤压，四类页签横向置顶）
   · 右下：采购时效（全量二级单位竖向轮播，与采购榜单等宽等高）
   ============================================================ */
(function (D) {
  'use strict';
  const esc = D.esc;

  /* 左上区下半部：采购主材（一次完整展示一种材料：名称 / 数量 / 金额） */
  function altMaterialPanelHtml() {
    const cards = D.mainMaterialAltCards || [];
    const seq = cards.concat(cards.length ? [cards[0]] : []);
    return '<section class="screen-panel screen-page__alt-material-panel">' +
      '<div class="screen-panel__head"><span class="screen-panel__title">采购主材</span></div>' +
      '<div class="screen-panel__body">' +
      '<div class="scr-matstep" id="scrMatStep"><div class="scr-matstep__viewport"><div class="scr-matstep__track">' +
      seq.map(function (c, i) {
        return '<div class="scr-matstep__slide"' + (i >= cards.length ? ' aria-hidden="true"' : '') + '>' +
          '<div class="scr-matstep__card">' +
          '<div class="scr-matstep__name">' + esc(c.name) + '</div>' +
          '<div class="scr-matstep__row scr-matstep__row--qty"><span>数量</span><div class="scr-matstep__val"><b>' + esc(c.qty) + '</b><i>' + esc(c.qtyUnit) + '</i></div></div>' +
          '<div class="scr-matstep__row scr-matstep__row--amt"><span>金额</span><div class="scr-matstep__val"><b>' + esc(c.amt) + '</b><i>亿元</i></div></div>' +
          '</div></div>';
      }).join('') +
      '</div></div><div class="scr-matstep__dots">' +
      cards.map(function (c, i) {
        return '<i' + (i === 0 ? ' class="scr-matstep__dot--on"' : '') + '></i>';
      }).join('') + '</div></div></div></section>';
  }

  /* 右上区上半部：实时动态里的动态条改为竖向轮播（复制一组实现无缝上滚） */
  function altNewsGroup() {
    const items = D.screenProcurementNews();
    return items.map(function (n) {
      return '<div class="scr-vnews__item"><span>' + esc(n.project) + '</span> 与 <b>' + esc(n.supplier) +
        '</b> 签约合同额 <strong>' + D.fmtNum(n.contract, 2) + ' 万元</strong></div>' +
        '<div class="scr-vnews__item"><span>' + esc(n.project) + '</span> 向 <b>' + esc(n.supplier) +
        '</b> 下订单 <strong>' + D.fmtNum(n.order, 2) + ' 万元</strong></div>';
    }).join('');
  }

  function altNewsPanelHtml() {
    const group = altNewsGroup();
    return '<section class="screen-panel screen-page__alt-news-panel">' +
      '<div class="screen-panel__head"><span class="screen-panel__title">实时动态</span></div>' +
      '<div class="screen-panel__body"><div class="scr-vnews" id="scrVNews"><div class="scr-vnews__track">' +
      '<div class="scr-vnews__group">' + group + '</div>' +
      '<div class="scr-vnews__group" aria-hidden="true">' + group + '</div>' +
      '</div></div></div></section>';
  }

  /* 右上区下半部：实时动态 4 卡田字布局（新增「本月活跃用户」） */
  function altMonthGridHtml() {
    const h = D.screenHeadline();
    const U = D.screenUI;
    return '<section class="screen-panel screen-page__alt-monthgrid-panel">' +
      '<div class="screen-panel__body"><div class="scr-kvrow scr-kvrow--2 scr-monthgrid">' +
      U.kv('本月发起采购', h.monthBid, '次', 0, U.metricMeta('monthBid')) +
      U.kv('本月签订合同', h.monthContract, '份', 0, U.metricMeta('monthContract')) +
      U.kv('本月下发订单', h.monthOrder, '笔', 0, U.metricMeta('monthOrder')) +
      U.kv('本月活跃用户', h.monthActive, '人', 0, U.metricMeta('monthActiveUsers')) +
      '</div></div></section>';
  }

  D.pages['screen-alt'] = function () {
    const U = D.screenUI;
    return '<div class="screen-page screen-page--alt">' +
      U.titleBar() +
      '<div class="screen-page__grid">' +
      '<div class="screen-page__alt-col screen-page__alt-col--left">' +
      '<div class="screen-page__alt-stack screen-page__alt-stack--left">' +
      U.multiPanel() + altMaterialPanelHtml() +
      '</div>' +
      U.rankPanel() +
      '</div>' +
      U.overviewPanel() +
      '<div class="screen-page__alt-col screen-page__alt-col--right">' +
      '<div class="screen-page__alt-stack screen-page__alt-stack--right">' +
      altNewsPanelHtml() + altMonthGridHtml() +
      '</div>' +
      U.leadPanel() +
      '</div>' +
      U.supplierPanel() +
      '</div>' +
      '</div>';
  };

  D.pages['screen-alt'].after = function (root) {
    D.pages.screen.after(root);
    /* 主材采购：横向一次切换一种材料（末尾克隆首张实现向前无缝循环） */
    const step = root.querySelector('#scrMatStep');
    if (!step) return;
    const track = step.querySelector('.scr-matstep__track');
    const cards = D.mainMaterialAltCards || [];
    const dots = step.querySelectorAll('.scr-matstep__dots i');
    let idx = 0;
    function paintDots() {
      const cur = cards.length ? idx % cards.length : 0;
      dots.forEach(function (d, i) { d.classList.toggle('scr-matstep__dot--on', i === cur); });
    }
    function go(next) {
      idx = next;
      track.style.transform = 'translateX(' + (-idx * 100) + '%)';
      paintDots();
    }
    if (D.__altMatTimer) clearInterval(D.__altMatTimer);
    if (D.__altMatSnapTimer) clearTimeout(D.__altMatSnapTimer);
    D.__altMatTimer = D.setPageInterval(function () {
      const panel = step.closest ? step.closest('.screen-panel') : null;
      const page = step.closest ? step.closest('.screen-page') : null;
      if ((page && page.classList.contains('scr-motion-paused')) ||
        (panel && panel.classList.contains('scr-paused'))) return;
      if (!cards.length) return;
      go(idx + 1);
      if (idx >= cards.length) {
        D.__altMatSnapTimer = D.setPageTimeout(function () {
          track.style.transition = 'none';
          idx = 0;
          track.style.transform = 'translateX(0)';
          if (track.offsetWidth) { /* 强制回流后再恢复过渡 */ }
          track.style.transition = '';
          paintDots();
        }, 680);
      }
    }, 3600);
  };

  D.pages['screen-alt'].leave = function () {
    D.pages.screen.leave();
    if (D.__altMatTimer) { clearInterval(D.__altMatTimer); D.__altMatTimer = null; }
    if (D.__altMatSnapTimer) { clearTimeout(D.__altMatSnapTimer); D.__altMatSnapTimer = null; }
  };
})(window.APP);
