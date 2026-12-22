/* ============================================================
   智慧运营数据平台 · 键盘可达性辅助（P2-3）
   自 app.js 拆出：可交互元素补 tabindex / role、Enter/Space 激活、图表热区方向键切换
   ============================================================ */
window.APP = window.APP || {};

(function (D) {
  'use strict';

  /* ============================================================
     P2-3 键盘可达性
     页签 / 指标卡 / 齿轮 / 展开 / 分段控件 都是 div/span，键盘用户此前完全操作不了。
     这里统一补 tabindex + role（不改变任何视觉与交互逻辑），Enter / Space 触发点击。
     ============================================================ */
  const KEY_SEL = [
    '.dsc-tabs__item', '.ck-tab', '.ck-link--adv', '.dsc-colgear',
    '[data-ck-metric]', '[data-mb-metric]', '[data-ab-metric]', '[data-pb-metric]',
    '[data-mb-save]', '[data-sb-go]', '[data-pj-metric]', '[data-cstat]',
    '[data-goto-report]', '.dsc-kpi--clickable', '.drill-path__crumb',
    '[data-amt-jump]', '[data-amt-last]', '.ck-board__link', '#ckPie'
  ].join(', ');

  function markKeyFocus(container) {
    container.querySelectorAll(KEY_SEL).forEach(function (el) {
      if (el.hasAttribute('tabindex')) return;
      el.setAttribute('tabindex', '0');
      const isTab = el.classList.contains('dsc-tabs__item') || el.classList.contains('ck-tab');
      /* 已有语义的节点（如榜单里的 role="link"）不被覆盖 */
      if (!el.getAttribute('role')) el.setAttribute('role', isTab ? 'tab' : 'button');
    });
  }
  D.markKeyFocus = markKeyFocus;

  /* Enter / Space 激活聚焦元素（div/span 默认不响应键盘）。
     图表热区采用 roving tabindex：当前列 0、其余 -1，所以 -1 的图表热区也要能触发。 */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
    const el = e.target;
    if (!el || !el.getAttribute) return;
    const ti = el.getAttribute('tabindex');
    const rovingChart = ti === '-1' && el.getAttribute('role') === 'button' &&
      el.hasAttribute && el.hasAttribute('data-combo-index');
    if (ti !== '0' && !rovingChart) return;
    if (/^(INPUT|SELECT|TEXTAREA|BUTTON|A)$/.test(el.tagName)) return;
    e.preventDefault();
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });

  /* 图表热区方向键切换：同一张图内左右 / 上下移动焦点，不改变现有鼠标点击逻辑 */
  document.addEventListener('keydown', function (e) {
    const dir = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1
      : (e.key === 'ArrowLeft' || e.key === 'ArrowUp') ? -1 : 0;
    if (!dir) return;
    const el = e.target;
    if (!el || !el.getAttribute || el.getAttribute('role') !== 'button' ||
      !el.hasAttribute || !el.hasAttribute('data-combo-index')) return;
    const svg = el.closest && el.closest('svg');
    if (!svg) return;
    const list = Array.prototype.slice.call(svg.querySelectorAll('[data-combo-index][role="button"]'));
    const i = list.indexOf(el);
    if (i < 0) return;
    const next = list[i + dir];
    e.preventDefault();
    if (!next) return;
    el.setAttribute('tabindex', '-1');
    next.setAttribute('tabindex', '0');
    next.focus();
  });

})(window.APP);
