/* ============================================================
   智慧运营数据平台 · 侧边栏菜单（PRD §5 F1–F8）
   自 app.js 拆出：菜单定义 / 侧栏渲染 / 搜索过滤 / 点击与分组展开绑定
   ============================================================ */
window.APP = window.APP || {};

(function (D) {
  'use strict';
  const esc = D.esc;

  /* ============================================================
     模块导航（PRD §5 信息架构 F1–F8）
     ============================================================ */
  const MENU = [
    /* 数据大屏：原方案为对外展示主版本；备用方案为同源面板复刻的备用布局 */
    { key: 'screen-group', name: '数据大屏', desc: '对外展示 / 主版本与备用布局', children: [
      { key: 'screen', name: '大屏', page: 'screen', desc: '对外展示主版本 · 深色科技风' },
      { key: 'screen-alt', name: '大屏（备用方案）', page: 'screen-alt', desc: '原方案复刻 · 按草图重排的备用布局（演示）' }
    ] },
    { key: 'cockpit', name: '局驾驶舱', page: 'cockpit', desc: '局级全景分析' },
    { key: 'project', name: '项目驾驶舱', page: 'project', desc: '项目级业务全过程' },
    /* 采购 / 物资 / 资源：一级父级菜单，下挂各自的「管理看板」与原数据报表 */
    { key: 'purchase', name: '采购管理', desc: '采购管理看板 / 采购数据报表', children: [
      { key: 'purchase-board', name: '采购管理看板', page: 'purchase-board', desc: '指标总览-采购 / 二级单位明细' },
      { key: 'report-purchase', name: '采购数据报表', page: 'report', params: { ds: 'purchase' }, desc: '局级总览 + 合同明细 70+ 字段' }
    ] },
    { key: 'material', name: '物资管理', desc: '物资管理看板 / 物资数据报表', children: [
      { key: 'material-board', name: '物资管理看板', page: 'material-board', desc: '物资指标总览 / 六项降本 / 闲置物资' },
      { key: 'report-material', name: '物资数据报表', page: 'report', params: { ds: 'material' }, desc: '物资结算明细 45+ 字段' }
    ] },
    { key: 'supplier', name: '资源管理', desc: '资源管理看板 / 资源数据报表', children: [
      { key: 'supplier-board', name: '资源管理看板', page: 'supplier-board', desc: '资源指标总览 / 在库与使用 / 履约分析' },
      { key: 'report-supplier', name: '资源数据报表', page: 'report', params: { ds: 'supplier' }, desc: '资源明细 / 合作分析' }
    ] },
    { key: 'asset', name: '资产管理', desc: '资产管理看板 / 资产数据报表', children: [
      { key: 'asset-board', name: '资产管理看板', page: 'asset-board', desc: '核心数据·资产 / 周转率与闲置率' },
      { key: 'report-asset', name: '资产数据报表', page: 'report', params: { ds: 'asset' }, desc: '资产统计报表 / 资产明细表' }
    ] },
    { key: 'compliance', name: '合规分析看板', page: 'compliance', desc: '5 页签 + 异常数穿透' }
  ];

  /* ============================================================
     侧边栏渲染
     ============================================================ */
  const CARET = '<svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" ' +
    'stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>';

  let activeKey = '';
  function leafItem(m) {
    return '<li class="layout-sidebar__item' + (m.key === activeKey ? ' layout-sidebar__item--active' : '') +
      '" tabindex="0" role="link"' + (m.key === activeKey ? ' aria-current="page"' : '') +
      ' data-node="' + m.key + '" data-page="' + esc(m.page) + '"' +
      ' data-params="' + esc(JSON.stringify(m.params || {})) + '" title="' + esc(m.desc) + '">' +
      '<span class="layout-sidebar__item__text">' + esc(m.name) + '</span></li>';
  }
  function groupItem(m) {
    /* 父级：点击只做展开/收起，不导航；含当前页时自动展开并高亮文字 */
    const open = m.children.some(function (c) { return c.key === activeKey; });
    return '<li class="layout-sidebar__group' + (open ? ' layout-sidebar__group--open' : '') + '">' +
      '<div class="layout-sidebar__item layout-sidebar__item--group' +
      (open ? ' layout-sidebar__item--active' : '') + '" tabindex="0" role="button" aria-expanded="' + (open ? 'true' : 'false') + '" aria-label="' + esc(m.name) + '菜单分组" data-node="' + m.key + '" data-group="1" ' +
      'title="' + esc(m.desc) + '">' +
      '<span class="layout-sidebar__item__text">' + esc(m.name) + '</span>' +
      '<span class="layout-sidebar__item__caret' + (open ? ' layout-sidebar__item__caret--open' : '') + '">' +
      CARET + '</span></div>' +
      '<ul class="layout-sidebar__submenu' + (open ? ' layout-sidebar__submenu--open' : '') + '">' +
      m.children.map(function (c) {
        return '<li class="layout-sidebar__subitem' + (c.key === activeKey ? ' layout-sidebar__subitem--active' : '') +
          '" tabindex="0" role="link"' + (c.key === activeKey ? ' aria-current="page"' : '') +
          ' data-node="' + c.key + '" data-page="' + esc(c.page) + '"' +
          ' data-params="' + esc(JSON.stringify(c.params || {})) + '" title="' + esc(c.desc) + '">' +
          esc(c.name) + '</li>';
      }).join('') + '</ul></li>';
  }
  function renderSidebar() {
    const box = document.getElementById('sidebarMenu');
    box.innerHTML = MENU.map(function (m) {
      return (m.children && m.children.length) ? groupItem(m) : leafItem(m);
    }).join('') + '<li class="layout-sidebar__empty" hidden>未找到匹配菜单</li>';
  }
  /* 顶部菜单搜索：输入即过滤左侧菜单，回车进入第一个命中项 */
  function filterMenu(kwRaw) {
    const box = document.getElementById('sidebarMenu');
    if (!box) return;
    const kw = String(kwRaw || '').trim().toLowerCase();
    if (kw && !box.__preSearch) {
      /* 记住搜索前的展开状态，清空搜索时原样还原 */
      box.__preSearch = Array.prototype.slice.call(box.querySelectorAll('.layout-sidebar__group'))
        .filter(function (g) { return g.classList.contains('layout-sidebar__group--open'); })
        .map(function (g) { return g.querySelector('[data-group]').getAttribute('data-node'); });
    }
    if (!kw && box.__preSearch) {
      box.querySelectorAll('.layout-sidebar__group').forEach(function (g) {
        const key = g.querySelector('[data-group]').getAttribute('data-node');
        const on = box.__preSearch.indexOf(key) >= 0;
        g.classList.toggle('layout-sidebar__group--open', on);
        g.querySelector('.layout-sidebar__submenu').classList.toggle('layout-sidebar__submenu--open', on);
        g.querySelector('[data-group]').classList.toggle('layout-sidebar__item--open', on);
      });
      box.__preSearch = null;
    }
    MENU.forEach(function (m) {
      const li = box.querySelector('[data-node="' + m.key + '"]');
      if (!li) return;
      if (m.children && m.children.length) {
        const wrap = li.closest('.layout-sidebar__group');
        const selfHit = m.name.toLowerCase().indexOf(kw) >= 0;
        let childHit = 0;
        m.children.forEach(function (c) {
          const ci = box.querySelector('.layout-sidebar__subitem[data-node="' + c.key + '"]');
          if (!ci) return;
          const on = !kw || selfHit || c.name.toLowerCase().indexOf(kw) >= 0;
          ci.hidden = !on;
          if (on) childHit++;
        });
        wrap.hidden = !!kw && !selfHit && !childHit;
        if (kw && !wrap.hidden) {
          wrap.querySelector('.layout-sidebar__submenu').classList.add('layout-sidebar__submenu--open');
          li.classList.add('layout-sidebar__item--open');
        }
      } else {
        li.hidden = !!kw && m.name.toLowerCase().indexOf(kw) < 0;
      }
    });
    const empty = box.querySelector('.layout-sidebar__empty');
    if (empty) {
      const any = Array.prototype.slice.call(box.querySelectorAll('.layout-sidebar__item, .layout-sidebar__subitem'))
        .some(function (el) {
          if (el.hidden) return false;
          const wrap = el.closest && el.closest('.layout-sidebar__group');
          return !(wrap && wrap.hidden);
        });
      empty.hidden = !kw || any;
    }
  }
  function firstMenuHit() {
    const box = document.getElementById('sidebarMenu');
    if (!box) return null;
    const subs = Array.prototype.slice.call(box.querySelectorAll('.layout-sidebar__subitem')).filter(function (x) { return !x.hidden && x.offsetParent; });
    if (subs.length) return subs[0];
    const li = Array.prototype.slice.call(box.querySelectorAll('.layout-sidebar__item:not([data-group])')).filter(function (x) { return !x.hidden && x.offsetParent; });
    return li[0] || null;
  }

  function bindSidebar() {
    document.getElementById('sidebarMenu').addEventListener('click', function (e) {
      const grp = e.target.closest('[data-group]');
      if (grp) {
        const wrap = grp.closest('.layout-sidebar__group');
        const sub = wrap.querySelector('.layout-sidebar__submenu');
        const open = !sub.classList.contains('layout-sidebar__submenu--open');
        sub.classList.toggle('layout-sidebar__submenu--open', open);
        wrap.classList.toggle('layout-sidebar__group--open', open);
        grp.classList.toggle('layout-sidebar__item--open', open);
        grp.setAttribute('aria-expanded', open ? 'true' : 'false');
        const caret = grp.querySelector('.layout-sidebar__item__caret');
        if (caret) caret.classList.toggle('layout-sidebar__item__caret--open', open);
        return;
      }
      const li = e.target.closest('[data-node]');
      if (!li) return;
      activeKey = li.getAttribute('data-node');
      D.nav(li.getAttribute('data-page'), JSON.parse(li.getAttribute('data-params') || '{}'));
    });
  }

  D.sidebar = {
    MENU: MENU,
    render: function (key) { if (typeof key === 'string') activeKey = key; renderSidebar(); },
    filterMenu: filterMenu,
    firstMenuHit: firstMenuHit,
    bind: bindSidebar
  };
})(window.APP);
