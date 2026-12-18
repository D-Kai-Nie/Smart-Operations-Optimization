/* ============================================================
   智慧运营数据平台 · 应用壳层
   模块导航（F1–F8）/ 路由（URL 深链接）/ 组织权限（R1–R3）
   ============================================================ */
(function (D) {
  'use strict';
  const esc = D.esc;

  /* ============================================================
     模块导航（PRD §5 信息架构 F1–F8）
     ============================================================ */
  const MENU = [
    /* 数据大屏：原深色科技风与国企公共展示风并列，原路由 page=screen 不变 */
    { key: 'screen-group', name: '数据大屏', desc: '对外展示 / 原方案与备用方案', children: [
      { key: 'screen', name: '大屏', page: 'screen', desc: '深色科技风 · 现有版本' },
      { key: 'screen-alt', name: '大屏（备用方案）', page: 'screen-alt', desc: '国企公共展示风 · 大厅 / 前台' }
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
     组织权限（PRD §6 R1–R3）
     ============================================================ */
  D.scope = {
    name: '局总部', level: 1,
    /* 当前视角对应的二级单位：level2 = 自身，level3 = 父级，level1 / 非法组织 = 空 */
    org2: '',
    sub: null,
    valid: true,
    /* R1：组织树选项按权限过滤 */
    orgOptions: function () {
      if (D.scope.level === 1) return D.orgs.concat(D.subOrgs);
      if (D.scope.level === 2) return D.subOrgs.filter(function (s) { return s.parent === D.scope.name; });
      return [];
    },
    /* 看板二级单位表的过滤依据；三级单位视角下沉到父级二级单位 */
    secondLevel: function () {
      return D.scope.level === 1 ? '' : (D.scope.org2 || '');
    },
    /* 数据范围：null 表示全局；非法组织返回空数组，避免 fail-open */
    dataOrgs: function () {
      if (D.scope.level === 1) return null;
      if (!D.scope.valid) return [];
      if (D.scope.level === 2) return [D.scope.name];
      return D.scope.org2 ? [D.scope.org2] : [];
    },
    /* R2：明细行是否可见（超权限不返回数据；未知组织一律拒绝） */
    canSeeRow: function (row) {
      if (D.scope.level === 1) return true;
      if (!D.scope.valid) return false;
      if (D.scope.level === 2) return row.org2 === D.scope.name;
      return !!D.scope.org2 && row.org2 === D.scope.org2 && row.org3 === D.scope.name;
    },
    /* R3：驾驶舱排名是否隐藏其他单位具体数值（仅显示名次） */
    maskRank: function () { return D.scope.level !== 1; },
    isSelf: function (name) {
      if (D.scope.level === 1) return false;
      if (!D.scope.valid) return false;
      if (D.scope.level === 2) return name === D.scope.name;
      return name === D.scope.name || name === D.scope.org2;
    },
    shouldMask: function (name) {
      return D.scope.maskRank() && !D.scope.isSelf(name);
    },
    maskValue: function (name, value) {
      return D.scope.shouldMask(name) ? '—' : value;
    }
  };

  function setScope(name) {
    const raw = String(name || '局总部').trim() || '局总部';
    let level = 1;
    let org2 = '';
    let sub = null;
    let valid = true;
    let resolved = raw;

    if (raw !== '局总部') {
      const org = D.orgMap[raw];
      if (org && org.level === 2) {
        level = 2;
        resolved = org.name;
        org2 = org.name;
      } else {
        sub = D.subOrgs.filter(function (s) { return s.name === raw; })[0] || null;
        if (sub) {
          level = 3;
          org2 = sub.parent;
        } else {
          /* 非法 / 越权组织：保持三级视角但不映射任何二级单位，后续数据一律为空 */
          level = 3;
          valid = false;
        }
      }
    }

    D.scope.name = valid ? resolved : raw;
    D.scope.level = level;
    D.scope.org2 = org2;
    D.scope.sub = sub;
    D.scope.valid = valid;

    const el = document.getElementById('orgCurrent');
    if (el) el.textContent = valid ? D.scope.name : '未知组织';
    const u = document.getElementById('userName');
    if (u) {
      u.textContent = !valid ? '未知组织 · 无数据权限'
        : level === 1 ? '李彬 · 局供应链管理部'
          : level === 2 ? '王建国 · ' + D.scope.name + '供应链管理部'
            : '张伟 · ' + D.scope.name + '物资管理部';
    }
    markScopeMenu();
  }
  function markScopeMenu() {
    const menu = document.getElementById('orgMenu');
    if (!menu) return;
    menu.querySelectorAll('[data-org]').forEach(function (el) {
      el.classList.toggle('layout-org-switch__item--active', el.getAttribute('data-org') === D.scope.name);
    });
  }
  function renderScopeMenu() {
    const menu = document.getElementById('orgMenu');
    const list = [{ name: '局总部', level: 1 }].concat(D.orgs, D.subOrgs);
    menu.innerHTML = list.map(function (o) {
      return '<div class="layout-org-switch__item" data-org="' + esc(o.name) + '">' +
        (o.level === 3 ? '　' + o.parent + ' · ' + o.shortName : o.name) +
        (o.level === 1 ? '（全局）' : '') + '</div>';
    }).join('');
    markScopeMenu();
  }

  /* ============================================================
     路由
     ============================================================ */
  D.route = { page: 'cockpit', params: {} };
  function parseQuery() {
    const q = {};
    (location.search || '').replace(/^\?/, '').split('&').forEach(function (kv) {
      if (!kv) return;
      const i = kv.indexOf('=');
      const k = i < 0 ? kv : kv.slice(0, i);
      const v = i < 0 ? '' : decodeURIComponent(kv.slice(i + 1));
      if (k) q[k] = v;
    });
    return q;
  }
  D.navParams = function (page, params) {
    const current = D.route.params || {};
    let currentOrg = current.org || '';
    /* 非法组织视角不向后传递，避免侧栏导航一直停留在「无数据权限」 */
    if (D.scope && !D.scope.valid) currentOrg = '';
    if (!currentOrg && D.scope && D.scope.valid && D.scope.level > 1) currentOrg = D.scope.name;
    return Object.assign({ page: page }, currentOrg ? { org: currentOrg } : {}, params || {});
  };
  D.nav = function (page, params) {
    const merged = D.navParams(page, params);
    const qs = Object.keys(merged).filter(function (k) { return merged[k] != null && merged[k] !== ''; })
      .map(function (k) { return k + '=' + encodeURIComponent(merged[k]); }).join('&');
    location.search = '?' + qs;
  };

  /* ============================================================
     侧边栏渲染
     ============================================================ */
  const CARET = '<svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" ' +
    'stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>';

  let activeKey = '';
  function leafItem(m) {
    return '<li class="layout-sidebar__item' + (m.key === activeKey ? ' layout-sidebar__item--active' : '') +
      '" data-node="' + m.key + '" data-page="' + esc(m.page) + '"' +
      ' data-params="' + esc(JSON.stringify(m.params || {})) + '" title="' + esc(m.desc) + '">' +
      '<span class="layout-sidebar__item__text">' + esc(m.name) + '</span></li>';
  }
  function groupItem(m) {
    /* 父级：点击只做展开/收起，不导航；含当前页时自动展开并高亮文字 */
    const open = m.children.some(function (c) { return c.key === activeKey; });
    return '<li class="layout-sidebar__group' + (open ? ' layout-sidebar__group--open' : '') + '">' +
      '<div class="layout-sidebar__item layout-sidebar__item--group' +
      (open ? ' layout-sidebar__item--active' : '') + '" data-node="' + m.key + '" data-group="1" ' +
      'title="' + esc(m.desc) + '">' +
      '<span class="layout-sidebar__item__text">' + esc(m.name) + '</span>' +
      '<span class="layout-sidebar__item__caret' + (open ? ' layout-sidebar__item__caret--open' : '') + '">' +
      CARET + '</span></div>' +
      '<ul class="layout-sidebar__submenu' + (open ? ' layout-sidebar__submenu--open' : '') + '">' +
      m.children.map(function (c) {
        return '<li class="layout-sidebar__subitem' + (c.key === activeKey ? ' layout-sidebar__subitem--active' : '') +
          '" data-node="' + c.key + '" data-page="' + esc(c.page) + '"' +
          ' data-params="' + esc(JSON.stringify(c.params || {})) + '" title="' + esc(c.desc) + '">' +
          esc(c.name) + '</li>';
      }).join('') + '</ul></li>';
  }
  function renderSidebar() {
    const box = document.getElementById('sidebarMenu');
    box.innerHTML = MENU.map(function (m) {
      return (m.children && m.children.length) ? groupItem(m) : leafItem(m);
    }).join('');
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

  /* ============================================================
     面包屑
     ============================================================ */
  D.crumb = function (parts) {
    const el = document.getElementById('breadcrumb');
    const all = ['首页', '智慧运营'].concat(parts || []);
    /* P2-4：面包屑沿用原系统（不可点击）。不再提示「组织下钻」——资产明细页没有下钻条 */
    el.title = '面包屑为原系统样式（不可点击）；查数/下钻请使用页面内的筛选与明细表';
    el.innerHTML = all.map(function (p, i) {
      return i === all.length - 1 ? '<span>' + esc(p) + '</span>' : esc(p) + ' &gt; ';
    }).join('');
  };

  /* ============================================================
     页面注册与渲染
     ============================================================ */
  D.pages = D.pages || {};

  D.render = function (opt) {
    /* 就地重绘（点卡片 / 换指标 / 换降本类型 / 翻页 / 下钻）保持滚动位置：
       此前每次重绘都 window.scrollTo(0, 0)，在页面中下部的区块上点一下就被弹回顶部。
       真正的换页走 D.nav → location.search 整页刷新，本来就从顶部开始；
       模拟换页（测试里 monkey-patch 的 nav）显式传 { scroll: 'top' }。 */
    const keepY = window.scrollY || window.pageYOffset || 0;
    /* 视图入参 = 查询参数 + 当前页（视图内直接读 q.ds / q.project / q.view） */
    const q = Object.assign({}, D.route.params, { page: D.route.page });
    const fn = D.pages[q.page] || D.pages.cockpit;
    /* 页面级生命周期：离开 / 重绘前清理上一页的定时器等资源 */
    if (D.__activePage && D.__activePage.leave) D.__activePage.leave();
    /* 分页 / 排序回调属于「当前页」，重绘前先清空，避免上一页的回调误处理新页面事件 */
    D.__pagerCb = null;
    D.__sortCb = null;
    const container = document.getElementById('pageContainer');
    if (D.beginRender) D.beginRender(container);
    container.innerHTML = '';
    /* 未知组织：身份无法解析时 fail-closed，不渲染任何业务数据（含全局口径卡片） */
    const denied = !D.scope.valid;
    const isScreen = (q.page === 'screen' || q.page === 'screen-alt') && !denied;
    container.classList.toggle('dsc-content--screen', isScreen);
    container.classList.toggle('dsc-content--screen-alt', q.page === 'screen-alt' && !denied);
    const html = denied
      ? D.emptyView({
        title: '无数据权限',
        desc: '当前身份所属组织「' + D.scope.name + '」不在组织权限范围内，无法查看该页面数据。',
        link: { page: D.route.page, params: Object.assign({}, D.route.params, { org: '' }), label: '切换为局总部视角' }
      })
      : fn(q);
    D.__activePage = fn;
    container.innerHTML = typeof html === 'string' ? html : '';
    /* 通用绑定 */
    D.bindMultiselect(container);
    D.bindPager(container, function (o) { if (D.__pagerCb) D.__pagerCb(o); });
    D.bindSort(container, function (k) { if (D.__sortCb) D.__sortCb(k); });
    if (denied) D.bindEmptyView(container);
    if (!denied && fn.after) fn.after(container, q);
    markKeyFocus(container);          // P2-3：给可点区域补键盘可达性
    /* 内容被清空重填的那一瞬间文档高度会塌陷，滚动位置会被浏览器夹取 —— 这里显式还原 */
    if (opt && opt.scroll === 'top') window.scrollTo(0, 0);
    else if (keepY) window.scrollTo(0, keepY);
  };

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

  /* ============================================================
     启动
     ============================================================ */
  function boot() {
    const q = parseQuery();
    D.route.params = q;
    D.route.page = q.page || 'cockpit';
    setScope(q.org || '局总部');
    renderScopeMenu();
    renderSidebar();
    bindSidebar();
    D.bindModal();

    document.getElementById('orgSwitch').addEventListener('click', function (e) {
      const it = e.target.closest('[data-org]');
      if (it) { setScope(it.getAttribute('data-org')); D.nav(D.route.page, Object.assign({}, D.route.params, { org: D.scope.name === '局总部' ? '' : D.scope.name })); return; }
      this.classList.toggle('layout-org-switch--open');
    });
    document.addEventListener('click', function (e) {
      const sw = document.getElementById('orgSwitch');
      if (sw && !sw.contains(e.target)) sw.classList.remove('layout-org-switch--open');
    });

    /* 顶部菜单搜索 */
    const search = document.getElementById('menuSearch');
    if (search) {
      search.addEventListener('input', function () { filterMenu(search.value); });
      search.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { search.value = ''; filterMenu(''); search.blur(); return; }
        if (e.key !== 'Enter') return;
        const hit = firstMenuHit();
        if (!hit) { D.toast('没有匹配的菜单', 'warn'); return; }
        activeKey = hit.getAttribute('data-node');
        D.nav(hit.getAttribute('data-page'), JSON.parse(hit.getAttribute('data-params') || '{}'));
      });
    }

    /* 大屏模式：隐藏侧栏与面包屑，内容铺满（对外展示/投屏场景） */
    const smBtn = document.getElementById('screenMode');
    function setScreenMode(on) {
      document.body.classList.toggle('is-screen-mode', on);
      if (smBtn) smBtn.classList.toggle('layout-topbar__icon-btn--on', on);
    }
    if (smBtn) smBtn.addEventListener('click', function () {
      const on = !document.body.classList.contains('is-screen-mode');
      setScreenMode(on);
      D.toast(on ? '已进入大屏模式（再次点击或按 Esc 退出）' : '已退出大屏模式');
    });
    /* 回到顶部：滚动超过 1.5 屏才出现 */
    const bt = document.getElementById('backTop');
    if (bt) {
      bt.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
      window.addEventListener('scroll', function () {
        bt.hidden = window.scrollY < window.innerHeight * 1.5;
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && document.body.classList.contains('is-screen-mode')) {
        setScreenMode(false);
        D.toast('已退出大屏模式');
      }
    });

    /* 依据当前页推导高亮菜单 */
    const pk = D.route.page, ds = q.ds;
    activeKey = pk === 'report' ? ('report-' + (ds || 'purchase'))
      : { screen: 'screen', 'screen-alt': 'screen-alt', cockpit: 'cockpit', project: 'project', 'material-board': 'material-board',
        'purchase-board': 'purchase-board', 'supplier-board': 'supplier-board',
        'asset-board': 'asset-board', compliance: 'compliance' }[pk] || 'cockpit';
    renderSidebar();

    const crumbMap = {
      screen: ['数据大屏'], 'screen-alt': ['数据大屏', '大屏（备用方案）'],
      cockpit: ['局级驾驶舱'], project: ['项目驾驶舱'],
      'material-board': ['物资管理', '物资管理看板'],
      'purchase-board': ['采购管理', '采购管理看板'],
      'supplier-board': ['资源管理', '资源管理看板'],
      'asset-board': ['资产管理', '资产管理看板'],
      /* 面包屑父级与侧边栏分组一致（原先统一写「数据报表」，与「资产管理 › 资产数据报表」对不上） */
      report: [{ purchase: '采购管理', material: '物资管理', supplier: '资源管理', asset: '资产管理' }[ds] || '数据报表',
        { purchase: '采购数据报表', material: '物资数据报表', supplier: '资源数据报表', asset: '资产数据报表' }[ds] || '采购数据报表'],
      compliance: ['合规分析看板']
    };
    D.crumb(crumbMap[pk] || ['局级驾驶舱']);
    D.render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window.APP);
