/* ============================================================
   智慧运营数据平台 · 组件库（列设置 / 分页 / 弹窗 / Toast / 指标气泡）
   从 ui.js 拆出的页面级浮层与交互组件；保持 D.* 全局接口不变
   ============================================================ */
window.APP = window.APP || {};

(function (D) {
  'use strict';
  const esc = D.esc;

  /* ============================================================
     动态列（表格右上角的齿轮「设置列」）
     store: key → 当前显示字段数组（持久化到 localStorage，刷新后保持；隐私模式回退为会话内）
     ============================================================ */
  const COL_STORE_KEY = 'dsc.colStore.v1';
  D.colStore = (function () {
    try {
      const raw = localStorage.getItem(COL_STORE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch (e) { return {}; }
  })();
  function saveColStore() {
    try { localStorage.setItem(COL_STORE_KEY, JSON.stringify(D.colStore)); } catch (e) { /* 隐私模式：仅本次会话保持 */ }
  }
  D.colsOf = function (key, all, def) {
    if (!D.colStore[key]) D.colStore[key] = (def || all.map(function (c) { return c.key; })).slice();
    const map = {};
    all.forEach(function (c) { map[c.key] = c; });
    return D.colStore[key].map(function (k) { return map[k]; }).filter(Boolean);
  };
  D.resetCols = function (key) { delete D.colStore[key]; saveColStore(); };
  /* 齿轮按钮：所有明细表统一放在卡片右上角（Axure 各报表右上角同一位置） */
  D.colGear = function (attr, tip) {
    return '<button class="dsc-colgear"' + (attr ? ' ' + attr : '') +
      ' title="' + esc(tip || '设置列：勾选需要显示的字段，并拖拽调整顺序') + '" aria-label="设置列">' +
      '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="8" cy="8" r="2.1"/><path d="M12.9 9.6a1.1 1.1 0 0 0 .22 1.21l.04.04a1.33 1.33 0 1 1-1.88 1.88l-.04-.04a1.1 1.1 0 0 0-1.21-.22 1.1 1.1 0 0 0-.67 1v.11a1.33 1.33 0 1 1-2.66 0v-.06a1.1 1.1 0 0 0-.72-1 1.1 1.1 0 0 0-1.21.22l-.04.04a1.33 1.33 0 1 1-1.88-1.88l.04-.04a1.1 1.1 0 0 0 .22-1.21 1.1 1.1 0 0 0-1-.67h-.11a1.33 1.33 0 1 1 0-2.66h.06a1.1 1.1 0 0 0 1-.72 1.1 1.1 0 0 0-.22-1.21l-.04-.04A1.33 1.33 0 1 1 5.55 2.3l.04.04a1.1 1.1 0 0 0 1.21.22h.05a1.1 1.1 0 0 0 .67-1v-.11a1.33 1.33 0 1 1 2.66 0v.06a1.1 1.1 0 0 0 .67 1 1.1 1.1 0 0 0 1.21-.22l.04-.04a1.33 1.33 0 1 1 1.88 1.88l-.04.04a1.1 1.1 0 0 0-.22 1.21v.05a1.1 1.1 0 0 0 1 .67h.11a1.33 1.33 0 1 1 0 2.66h-.06a1.1 1.1 0 0 0-1 .67z"/></svg></button>';
  };
  /* 打开「设置列」弹窗：勾选 + 拖拽排序 → 立即作用到当前表（o.after 里重绘） */
  /* 分组版「设置列」（对齐 Axure 指标明细列表的设置列：基本信息 / 指标信息 两组 + 勾选网格） */
  D.groupedColumnDialog = function (groups, shown) {
    const total = groups.reduce(function (a, g) { return a + g.items.length; }, 0);
    return '<div class="dsc-column-dialog dsc-column-dialog--grouped">' +
      '<div class="dsc-column-dialog__tools"><input type="search" class="dsc-field cd-search" data-cd-search placeholder="搜索字段" aria-label="搜索字段名称"/>' +
      '<span class="u-tertiary" style="margin-left:auto">勾选显示字段（共 ' + total + ' 项）</span></div>' +
      groups.map(function (g) {
        return '<div class="cd-group"><div class="cd-group__title">' + esc(g.title) + '</div>' +
          '<div class="cd-group__grid">' + g.items.map(function (c) {
            return '<label class="cd-cell"><input type="checkbox" data-key="' + esc(c.key) + '"' +
              (shown.indexOf(c.key) >= 0 ? ' checked' : '') + '/><span>' + esc(c.name) + '</span></label>';
          }).join('') + '</div></div>';
      }).join('') + '</div>';
  };
  D.readGroupedDialog = function (box) {
    return Array.prototype.slice.call(box.querySelectorAll('.cd-cell input[type="checkbox"]'))
      .filter(function (b) { return b.checked; })
      .map(function (b) { return b.getAttribute('data-key'); });
  };

  D.openColPicker = function (o) {
    /* 固定列（序号 / 排名）：不在可选清单里，任何时候都保留在最前 */
    const fixed = (o.def || []).filter(function (k) {
      return !o.all.some(function (c) { return c.key === k; });
    });
    const shownKeys = (D.colStore[o.key] || o.def).filter(function (k) {
      return o.all.some(function (c) { return c.key === k; });
    });
    D.modal({
      title: o.modalTitle || ('设置列 · ' + o.title), width: o.width || (o.groups ? 1080 : 900),
      body: o.groups
        ? D.groupedColumnDialog(o.groups, shownKeys)
        : D.columnDialog(o.all.map(function (c) { return { key: c.key, name: c.name }; }), shownKeys),
      buttons: [{ text: '恢复默认', cls: '', act: 'default' },
        { text: '取消', cls: '', act: 'cancel' },
        { text: o.okText || '确定', cls: 'dsc-btn--primary', act: 'ok' }],
      onAction: function (act, root) {
        if (act === 'default') {
          D.resetCols(o.key);
          D.closeModal();
          if (o.after) o.after();
          D.toast(o.defaultToast || '已恢复默认字段');
          return false;
        }
        const box = root.querySelector('.dsc-column-dialog');
        const keys = o.groups ? D.readGroupedDialog(box) : D.readColumnDialog(box);
        if (!keys.length) { D.toast('请至少选择一个字段', 'warn'); return false; }
        D.colStore[o.key] = fixed.concat(keys);
        saveColStore();
        if (o.beforeRender) o.beforeRender();
        if (o.after) o.after();
        D.toast('已应用 ' + keys.length + ' 个显示字段（已保存，刷新后保持）');
      }
    });
    if (!o.groups) {
      const body = document.getElementById('modalBody');
      /* 弹窗内联「恢复默认」派发 cd-reset；这里补上真正的复位动作。
         modalBody 在多次打开间复用，监听只绑一次，当前 picker 配置每次更新。 */
      body.__colPicker = o;
      if (!body.__cdResetBound) {
        body.__cdResetBound = true;
        body.addEventListener('cd-reset', function () {
          const cur = body.__colPicker;
          if (!cur) return;
          D.resetCols(cur.key);
          D.closeModal();
          if (cur.after) cur.after();
          D.toast(cur.defaultToast || '已恢复默认字段');
        });
      }
      D.bindColumnDialog(body);
    }
  };

  /* ============================================================
     分页
     ============================================================ */
  D.pager = function (opt) {
    const page = opt.page || 1, size = opt.size || 10, total = opt.total || 0;
    const pages = Math.max(1, Math.ceil(total / size));
    let nums = [];
    const from = Math.max(1, Math.min(page - 2, pages - 4)), to = Math.min(pages, from + 4);
    for (let i = from; i <= to; i++) nums.push(i);
    return '<div class="dsc-table-foot"><span>共 ' + total + ' 条</span>' +
      '<div class="dsc-table-foot__right">' +
      '<select class="dsc-field" style="width:auto;height:28px" data-pg-size>' +
      [10, 15, 20, 50, 100].map(function (s) { return '<option value="' + s + '"' + (s === size ? ' selected' : '') + '>' + s + ' 条/页</option>'; }).join('') +
      '</select><div class="dsc-pager">' +
      '<button class="dsc-pager__btn" data-pg="1" ' + (page <= 1 ? 'disabled' : '') + '>«</button>' +
      '<button class="dsc-pager__btn" data-pg="' + (page - 1) + '" ' + (page <= 1 ? 'disabled' : '') + '>‹</button>' +
      nums.map(function (n) { return '<button class="dsc-pager__btn' + (n === page ? ' dsc-pager__btn--active' : '') + '" data-pg="' + n + '">' + n + '</button>'; }).join('') +
      '<button class="dsc-pager__btn" data-pg="' + (page + 1) + '" ' + (page >= pages ? 'disabled' : '') + '>›</button>' +
      '<button class="dsc-pager__btn" data-pg="' + pages + '" ' + (page >= pages ? 'disabled' : '') + '>»</button>' +
      '</div><span class="dsc-pager__jump">跳至<input type="text" data-pg-jump value="' + page + '"/>页</span>' +
      '</div></div>';
  };
  D.bindPager = function (root, cb, opt) {
    const box = typeof root === 'string' ? document.querySelector(root) : root;
    if (!box || box.__pgBound) return;
    box.__pgBound = true;
    /* stop：页面内子表分页用，避免同一事件继续冒泡到 pageContainer 的全局分页回调 */
    const stop = !!(opt && opt.stop);
    const fire = function (o, e) {
      cb(o);
      if (stop) e.stopPropagation();
    };
    box.addEventListener('click', function (e) {
      const b = e.target.closest('[data-pg]');
      if (b && !b.disabled) fire({ page: +b.getAttribute('data-pg') }, e);
      else if (e.target.closest('[data-pg-jump]')) {
        const v = +e.target.value;
        /* 只在 Enter / 显式跳转时翻页；点击输入框本身不能触发重绘，否则输入框会被替换 */
        if (e.target.tagName === 'INPUT') return;
        if (v > 0) fire({ page: v }, e);
      }
    });
    box.addEventListener('change', function (e) {
      if (e.target.matches && e.target.matches('[data-pg-size]')) fire({ size: +e.target.value, page: 1 }, e);
    });
    box.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-pg-jump]')) {
        const v = +e.target.value;
        if (v > 0) fire({ page: v }, e);
      }
    });
  };

  /* 表头排序（toggle 升/降序） */
  D.bindSort = function (root, cb) {
    const box = typeof root === 'string' ? document.querySelector(root) : root;
    if (!box || box.__sortBound) return;
    box.__sortBound = true;
    box.addEventListener('click', function (e) {
      const th = e.target.closest('th[data-sort]');
      if (!th) return;
      cb(th.getAttribute('data-sort'));
    });
  };

  /* ============================================================
     列设置弹窗
     ============================================================ */
  D.columnDialog = function (all, shown) {
    const items = shown.map(function (k, i) {
      const c = all.filter(function (x) { return x.key === k; })[0];
      return c ? cdItem(c, i, true) : '';
    }).join('') + all.filter(function (c) { return shown.indexOf(c.key) < 0; })
      .map(function (c, i) { return cdItem(c, shown.length + i, false); }).join('');
    return '<div class="dsc-column-dialog">' +
      '<div class="dsc-column-dialog__tools"><input type="search" class="dsc-field cd-search" data-cd-search placeholder="搜索字段" aria-label="搜索字段名称"/>' +
      '<a data-cd-all>全选</a><a data-cd-none>清空</a><a data-cd-default>恢复默认</a>' +
      '<span class="u-tertiary" style="margin-left:auto">勾选显示字段，拖拽调整前后顺序（共 ' + all.length + ' 个字段）</span></div>' +
      '<div class="dsc-column-dialog__list dsc-scroll" id="cdList">' + items + '</div></div>';
  };
  function cdItem(c, i, checked) {
    return '<label class="dsc-column-dialog__item" draggable="true" data-key="' + esc(c.key) + '">' +
      '<input type="checkbox"' + (checked ? ' checked' : '') + '/><i>⠿</i><span>' + esc(c.name) + '</span>' +
      '<span class="dsc-column-dialog__order">' + (checked ? i + 1 : '—') + '</span></label>';
  }
  D.bindColumnDialog = function (box) {
    if (!box || box.__cdBound) return;
    box.__cdBound = true;
    let dragEl = null;
    box.addEventListener('click', function (e) {
      const list = box.querySelector('#cdList');
      if (e.target.closest('[data-cd-all]')) list.querySelectorAll('input').forEach(function (i) { i.checked = true; });
      else if (e.target.closest('[data-cd-none]')) list.querySelectorAll('input').forEach(function (i) { i.checked = false; });
      else if (e.target.closest('[data-cd-default]')) { box.dispatchEvent(new CustomEvent('cd-reset', { bubbles: true })); return; }
      cdRenumber(list);
    });
    box.addEventListener('change', function (e) { if (e.target.type === 'checkbox') cdRenumber(box.querySelector('#cdList')); });
    box.addEventListener('dragstart', function (e) {
      const it = e.target.closest('.dsc-column-dialog__item');
      if (!it) return;
      dragEl = it; it.classList.add('dsc-column-dialog__item--drag');
      e.dataTransfer.effectAllowed = 'move';
      try { e.dataTransfer.setData('text/plain', it.dataset.key); } catch (err) { /* noop */ }
    });
    box.addEventListener('dragover', function (e) {
      const it = e.target.closest('.dsc-column-dialog__item');
      if (!it || it === dragEl) return;
      e.preventDefault();
      box.querySelectorAll('.dsc-column-dialog__item--over').forEach(function (x) { x.classList.remove('dsc-column-dialog__item--over'); });
      it.classList.add('dsc-column-dialog__item--over');
    });
    box.addEventListener('drop', function (e) {
      const it = e.target.closest('.dsc-column-dialog__item');
      if (!it || !dragEl || it === dragEl) return;
      e.preventDefault();
      const list = box.querySelector('#cdList');
      const items = Array.prototype.slice.call(list.children);
      if (items.indexOf(dragEl) < items.indexOf(it)) it.after(dragEl); else it.before(dragEl);
      it.classList.remove('dsc-column-dialog__item--over');
      cdRenumber(list);
    });
    box.addEventListener('dragend', function () {
      box.querySelectorAll('.dsc-column-dialog__item--drag,.dsc-column-dialog__item--over').forEach(function (x) {
        x.classList.remove('dsc-column-dialog__item--drag', 'dsc-column-dialog__item--over');
      });
      dragEl = null;
    });
  };
  function cdRenumber(list) {
    if (!list) return;
    let n = 0;
    list.querySelectorAll('.dsc-column-dialog__item').forEach(function (it) {
      it.querySelector('.dsc-column-dialog__order').textContent = it.querySelector('input').checked ? (++n) : '—';
    });
  }
  D.readColumnDialog = function (box) {
    const keys = [];
    box.querySelectorAll('#cdList .dsc-column-dialog__item').forEach(function (it) {
      if (it.querySelector('input').checked) keys.push(it.dataset.key);
    });
    return keys;
  };

  /* ============================================================
     模态框
     ============================================================ */
  D.modal = function (opt) {
    const ov = document.getElementById('modalOverlay');
    if (!ov) return;
    document.getElementById('modalTitle').textContent = opt.title || '';
    document.getElementById('modalBody').innerHTML = opt.body || '';
    const footer = document.getElementById('modalFooter');
    const buttons = opt.buttons || [
      { text: '取消', cls: '', act: 'cancel' }, { text: '确定', cls: 'dsc-btn--primary', act: 'ok' }
    ];
    footer.innerHTML = buttons.map(function (b) {
      return '<button class="dsc-btn ' + (b.cls || '') + '" data-modal-act="' + b.act + '">' + esc(b.text) + '</button>';
    }).join('');
    footer.style.display = buttons.length ? '' : 'none';
    const mEl = ov.querySelector('.dsc-modal');
    mEl.style.width = (opt.width || 720) + 'px';
    /* 只保留本次弹窗的类：上一轮 dsc-drill-dialog 的 max-height 不能泄漏到列设置 / 导出弹窗 */
    mEl.className = 'dsc-modal' + (opt.cls ? ' ' + opt.cls : '');
    const body = document.getElementById('modalBody');
    if (body) body.onclick = null;   // 清除上一次下钻弹窗注册的临时点击处理器
    D.__lastFocus = document.activeElement;
    ov.classList.add('dsc-modal-overlay--visible');
    D.__modalHandler = opt.onAction || null;
    if (mEl && mEl.focus) { try { mEl.focus({ preventScroll: true }); } catch (e) { mEl.focus(); } }
  };
  D.closeModal = function () {
    const ov = document.getElementById('modalOverlay');
    const wasOpen = !!(ov && ov.classList.contains('dsc-modal-overlay--visible'));
    if (ov) {
      ov.classList.remove('dsc-modal-overlay--visible');
      const mEl = ov.querySelector('.dsc-modal');
      if (mEl) mEl.className = 'dsc-modal';
    }
    const body = document.getElementById('modalBody');
    if (body) body.onclick = null;
    D.__modalHandler = null;
    /* 关闭后把焦点还给打开弹窗的触发元素 */
    if (wasOpen && D.__lastFocus && D.__lastFocus.focus) {
      try { D.__lastFocus.focus({ preventScroll: true }); } catch (e) { /* 忽略 */ }
    }
    D.__lastFocus = null;
  };
  D.bindModal = function () {
    const ov = document.getElementById('modalOverlay');
    if (!ov || ov.__bound) return;
    ov.__bound = true;
    /* 列设置弹窗：字段搜索（常规与分组弹窗共用） */
    ov.addEventListener('input', function (e) {
      const inp = e.target.closest && e.target.closest('[data-cd-search]');
      if (!inp) return;
      const box = inp.closest('.dsc-column-dialog, .dsc-column-dialog--grouped');
      if (!box) return;
      const kw = inp.value.trim().toLowerCase();
      box.querySelectorAll('.dsc-column-dialog__item').forEach(function (it) {
        it.style.display = (!kw || it.textContent.toLowerCase().indexOf(kw) >= 0) ? '' : 'none';
      });
      box.querySelectorAll('.cd-group').forEach(function (g) {
        let any = false;
        g.querySelectorAll('.cd-cell').forEach(function (cell) {
          const show = !kw || cell.textContent.toLowerCase().indexOf(kw) >= 0;
          cell.style.display = show ? '' : 'none';
          if (show) any = true;
        });
        g.style.display = any ? '' : 'none';
      });
    });
    ov.addEventListener('click', function (e) {
      const act = e.target.closest('[data-modal-act]');
      if (act) {
        const a = act.getAttribute('data-modal-act');
        if (a !== 'cancel' && D.__modalHandler && D.__modalHandler(a, ov) === false) return;
        D.closeModal();
        return;
      }
      if (e.target.closest('#modalClose') || e.target === ov) D.closeModal();
    });
    /* Esc 关闭 + Tab 焦点陷阱（弹窗内循环） */
    document.addEventListener('keydown', function (e) {
      if (!ov.classList.contains('dsc-modal-overlay--visible')) return;
      const mEl = ov.querySelector('.dsc-modal');
      if (e.key === 'Escape') { e.preventDefault(); D.closeModal(); return; }
      if (e.key !== 'Tab' || !mEl) return;
      const list = Array.prototype.slice.call(mEl.querySelectorAll(
        'button, [href], input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])'
      )).filter(function (el) { return !el.disabled && el.offsetParent !== null; });
      if (!list.length) { e.preventDefault(); mEl.focus(); return; }
      const first = list[0], last = list[list.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === mEl)) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    });
  };

  /* CSV 导出：统一 BOM、字段引号与下载链接，页面只负责组织二维数据 */
  D.downloadCSV = function (fileName, rows) {
    const cell = function (v) {
      return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    };
    const csv = '﻿' + (rows || []).map(function (r) {
      return r.map(cell).join(',');
    }).join('\r\n');
    try {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName || '导出数据.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      return true;
    } catch (e) {
      return false;
    }
  };

  D.toast = function (msg, type) {
    let box = document.getElementById('appToast');
    if (!box) {
      box = document.createElement('div');
      box.id = 'appToast';
      box.style.cssText = 'position:fixed;top:72px;left:50%;transform:translateX(-50%);z-index:3000;display:flex;flex-direction:column;gap:8px;align-items:center;pointer-events:none';
      document.body.appendChild(box);
    }
    box.setAttribute('role', 'status');
    box.setAttribute('aria-live', 'polite');
    box.setAttribute('aria-atomic', 'false');
    const el = document.createElement('div');
    el.className = 'dsc-note dsc-note--' + (type || 'info');
    el.style.cssText = 'box-shadow:0 4px 16px rgba(0,0,0,.14);background:#fff;min-width:220px;justify-content:center';
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(function () { el.remove(); }, 2600);
  };

  /* ============================================================
     空态页（内容待补充的看板）：一个说明 + 一条去往明细报表的入口
     ============================================================ */
  const EMPTY_GLYPH = '<svg viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="currentColor" ' +
    'stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="6.5" width="23" height="19" rx="2"/>' +
    '<path d="M4.5 12.5h23M10 6.5v6M22 6.5v6M9.5 18h6M9.5 21.5h11"/></svg>';

  D.emptyView = function (opt) {
    opt = opt || {};
    const lk = opt.link;
    return '<div class="dsc-page dsc-empty-page"><div class="dsc-empty-state">' +
      '<div class="dsc-empty-state__icon">' + EMPTY_GLYPH + '</div>' +
      '<div class="dsc-empty-state__title">' + esc(opt.title || '') + '</div>' +
      '<div class="dsc-empty-state__desc">' + esc(opt.desc || '内容待补充') + '</div>' +
      (lk ? '<div class="dsc-empty-state__actions"><button class="dsc-btn dsc-btn--sm" data-empty-go="' +
        esc(lk.page) + '" data-empty-params="' + esc(JSON.stringify(lk.params || {})) + '">' +
        esc(lk.label) + '</button></div>' : '') +
      '</div></div>';
  };
  /* 空态页的跳转按钮（各页 after 里调用） */
  D.bindEmptyView = function (root) {
    D.delegate(root, [{ sel: '[data-empty-go]', fn: function (el) {
      D.nav(el.getAttribute('data-empty-go'), JSON.parse(el.getAttribute('data-empty-params') || '{}'));
    } }]);
  };

  /* ============================================================
     指标口径气泡（AC9：定义 / 口径 / 数据来源；切换指标时旧气泡关闭）
     ============================================================ */
  D.metricTip = function (el, def) {
    el.addEventListener('mouseenter', function (e) { showTip(e.currentTarget, def); });
    el.addEventListener('mousemove', function (e) { moveTip(e); });
    el.addEventListener('mouseleave', hideTip);
    /* 不用 stopPropagation：卡片本身的点击（切页签 / 切指标）还要冒泡给 D.delegate */
    el.addEventListener('click', function (e) { showTip(e.currentTarget, def); });
  };
  function tipEl() {
    let t = document.getElementById('metricTip');
    if (!t) { t = document.createElement('div'); t.id = 'metricTip'; t.className = 'dsc-metric-tip'; document.body.appendChild(t); }
    return t;
  }
  function showTip(anchor, def) {
    const t = tipEl();
    t.innerHTML = '<div style="font-weight:700;margin-bottom:4px">' + esc(def.name) + '</div>' +
      '<div><b>指标定义：</b>' + esc(def.desc || '—') + '</div>' +
      '<div><b>统计口径：</b>' + esc(def.unit ? ('单位 ' + def.unit + '，率值保留 2 位小数') : '—') + '</div>' +
      '<div><b>数据来源：</b>' + esc(def.src || '—') + '</div>' +
      (def.ctrl ? '<div><b>阈值：</b>' + def.ctrl[0] + ' ~ ' + def.ctrl[1] + (def.unit || '') + '</div>' : '<div><b>阈值：</b>/-/（未设置）</div>');
    const r = anchor.getBoundingClientRect();
    t.style.display = 'block';
    t.style.left = Math.min(window.innerWidth - 400, Math.max(12, r.left)) + 'px';
    t.style.top = (r.bottom + 8) + 'px';
  }
  function moveTip(e) {
    const t = tipEl();
    if (t.style.display !== 'block') return;
    t.style.left = Math.min(window.innerWidth - 400, Math.max(12, e.clientX)) + 'px';
  }
  function hideTip() { tipEl().style.display = 'none'; }
  D.hideMetricTip = hideTip;

  /* ============================================================
     地区树多选（全国 → 大区 → 省 → 市）
     ============================================================ */
  D.areaTree = function () {
    return D.areas.map(function (a) {
      return { label: a, children: (D.areaCities[a] || []).map(function (c) { return { value: c, label: c }; }) };
    });
  };
})(window.APP);
