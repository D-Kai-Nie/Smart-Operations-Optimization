/* ============================================================
   智慧运营数据平台 · 组件库
   表格 / 筛选条 / 多选 / 组织联想 / 列设置 / 时间滑块 / 轮播 / 弹窗 / 指标气泡
   ============================================================ */
window.APP = window.APP || {};

(function (D) {
  'use strict';
  const esc = D.esc;

  /* ============================================================
     通用事件委托（绑定在每次渲染重建的根节点上，避免监听器累积）
     ============================================================ */
  D.delegate = function (root, handlers) {
    const box = typeof root === 'string' ? document.querySelector(root) : root;
    if (!box) return;
    /* 每次渲染由 D.beginRender() 重置 __dh，多次调用 delegate 只做追加；
       监听器只绑一次，避免反复 render 时同一节点上堆积历史监听器 */
    box.__dh = (box.__dh || []).concat(handlers);
    if (box.__dhBound) return;
    box.__dhBound = true;
    box.addEventListener('click', function (e) {
      const list = box.__dh || [];
      for (let i = 0; i < list.length; i++) {
        const h = list[i];
        const el = e.target.closest ? e.target.closest(h.sel) : null;
        if (el) { h.fn(el, e); return; }
      }
    });
  };
  /* 渲染开始前调用：清空上一轮的委托处理器（监听器本体复用） */
  D.beginRender = function (box) {
    if (!box) return;
    box.__dh = [];
  };

  /* ============================================================
     多选下拉
     ============================================================ */
  let msSeq = 0;
  D.multiselect = function (opt) {
    const id = 'ms' + (++msSeq);
    const opts = opt.options || [];
    const value = opt.value || [];
    let list = '';
    if (opt.tree) {
      /* 支持任意层级：大类（可勾选）→ 中类（可勾选）→ 小类；分组标题无 value 时只作分隔 */
      const walk = function (nodes, depth) {
        nodes.forEach(function (g) {
          if (g.value) {
            const extra = depth === 0 ? 'dsc-multiselect__opt--group'
              : (depth >= 2 ? 'dsc-multiselect__opt--lv2' : '');
            list += msOpt(g.value, g.label, value.indexOf(g.value) >= 0, depth > 0, extra);
          } else {
            list += '<div class="dsc-multiselect__group">' + esc(g.label) + '</div>';
          }
          if (g.children && g.children.length) walk(g.children, depth + 1);
        });
      };
      walk(opts, 0);
    } else {
      opts.forEach(function (o) {
        const v = typeof o === 'string' ? o : o.value;
        const l = typeof o === 'string' ? o : o.label;
        list += msOpt(v, l, value.indexOf(v) >= 0, false);
      });
    }
    return '<div class="dsc-multiselect" data-ms="' + id + '" data-name="' + esc(opt.name || '') +
      '" data-ms-total="' + (opt.total || '') + '" data-ms-alltext="' + esc(opt.allText || '') + '">' +
      '<div class="dsc-multiselect__box">' + msChips(value, opts, opt.ph || '请选择', opt.total, opt.allText) + '</div>' +
      '<div class="dsc-multiselect__panel dsc-scroll">' +
      '<div class="dsc-multiselect__tools"><span data-ms-all>全选</span><span data-ms-none>清空</span>' +
      '<span data-ms-close style="margin-left:auto;color:#999">收起</span></div>' + list + '</div></div>';
  };
  function msOpt(v, l, checked, child, extraCls) {
    return '<label class="dsc-multiselect__opt' + (child ? ' dsc-multiselect__opt--child' : '') +
      (extraCls ? ' ' + extraCls : '') + '">' +
      '<input type="checkbox" value="' + esc(v) + '"' + (checked ? ' checked' : '') + '/><span>' + esc(l) + '</span></label>';
  }
  /* 展平任意层级选项（含可勾选的父级），供 chip 文案与全选判断使用 */
  function msFlat(opts) {
    const out = [];
    const walk = function (arr) {
      (arr || []).forEach(function (o) {
        if (typeof o === 'string') { out.push(o); return; }
        out.push(o);
        if (o.children && o.children.length) walk(o.children);
      });
    };
    walk(opts);
    return out;
  }
  function msChips(value, opts, ph, total, allText) {
    if (!value.length) return '<span class="dsc-multiselect__ph">' + esc(ph) + '</span>';
    const flat = msFlat(opts);
    const leafVals = flat.filter(function (o) { return typeof o === 'string' || !o.children; })
      .map(function (o) { return o.value || o; });
    /* 全部叶子勾选时用一句话代替一长串 chip（长枚举的默认态） */
    if (allText && total && value.filter(function (v) { return leafVals.indexOf(v) >= 0; }).length >= total) {
      return '<span class="dsc-multiselect__ph">' + esc(allText) + '</span>';
    }
    const shown = value.slice(0, 2).map(function (v) {
      const f = flat.filter(function (o) { return (o.value || o) === v; })[0];
      return '<span class="dsc-multiselect__chip">' + esc(f ? (f.label || f) : v) +
        '<b data-ms-del="' + esc(v) + '">✕</b></span>';
    }).join('');
    return shown + (value.length > 2 ? '<span class="dsc-multiselect__chip">+' + (value.length - 2) + '</span>' : '');
  }
  D.bindMultiselect = function (root) {
    const box = typeof root === 'string' ? document.querySelector(root) : root;
    if (!box || box.__msBound) return;
    box.__msBound = true;
    box.addEventListener('click', function (e) {
      const ms = e.target.closest('[data-ms]');
      if (!ms) { box.querySelectorAll('.dsc-multiselect--open').forEach(function (x) { x.classList.remove('dsc-multiselect--open'); }); return; }
      if (e.target.closest('[data-ms-del]')) {
        const cb = ms.querySelector('input[value="' + e.target.getAttribute('data-ms-del').replace(/"/g, '\\"') + '"]');
        if (cb) { cb.checked = false; ms.dataset.dirty = '1'; msRefresh(ms); }
        e.stopPropagation(); return;
      }
      if (e.target.closest('.dsc-multiselect__box')) { ms.classList.toggle('dsc-multiselect--open'); e.stopPropagation(); return; }
      if (e.target.closest('[data-ms-close]')) { ms.classList.remove('dsc-multiselect--open'); e.stopPropagation(); return; }
      if (e.target.closest('[data-ms-all]')) {
        ms.querySelectorAll('input[type=checkbox]').forEach(function (c) { c.checked = true; });
        ms.dataset.dirty = '1'; msRefresh(ms); e.stopPropagation(); return;
      }
      if (e.target.closest('[data-ms-none]')) {
        ms.querySelectorAll('input[type=checkbox]').forEach(function (c) { c.checked = false; });
        ms.dataset.dirty = '1'; msRefresh(ms); e.stopPropagation(); return;
      }
      if (e.target.closest('.dsc-multiselect__panel')) e.stopPropagation();
    });
    box.addEventListener('change', function (e) {
      if (e.target.type !== 'checkbox') return;
      const ms = e.target.closest('[data-ms]');
      if (!ms) return;
      ms.dataset.dirty = '1'; msRefresh(ms);
    });
  };
  function msRefresh(ms) {
    const vals = [], opts = [];
    ms.querySelectorAll('.dsc-multiselect__opt').forEach(function (opt) {
      const cb = opt.querySelector('input[type=checkbox]');
      if (!cb) return;
      const span = opt.querySelector('span');
      opts.push({ value: cb.value, label: span ? span.textContent : cb.value });
      if (cb.checked) vals.push(cb.value);
    });
    ms.dataset.value = vals.join(',');
    ms.querySelector('.dsc-multiselect__box').innerHTML =
      msChips(vals, opts, '请选择', +ms.dataset.msTotal || 0, ms.dataset.msAlltext || '');
  }
  D.readMultiselect = function (root) {
    const out = {};
    const box = typeof root === 'string' ? document.querySelector(root) : root;
    if (!box) return out;
    box.querySelectorAll('[data-ms]').forEach(function (ms) {
      out[ms.getAttribute('data-name')] = (ms.dataset.value || '').split(',').filter(Boolean);
    });
    return out;
  };

  /* ============================================================
     行政区域树多选（省 → 市 → 区县；支持模糊搜索、多选、全选）
     组件的 selected 只保存区县叶子路径；父节点用全选 / 半选状态回显，
     这样查询条件与导出不会被省 / 市 / 区县三套值重复计数。
     ============================================================ */
  const REGION_CARET = '<span class="dsc-region__chev"></span>';

  D.regionPicker = function (opt) {
    opt = opt || {};
    const ph = opt.ph || '请选择区域';
    return '<div class="dsc-region" data-region data-region-ph="' + esc(ph) +
      '" data-region-key="' + esc(opt.key || '') + '" data-region-value="' + esc(JSON.stringify(opt.value || [])) + '">' +
      '<div class="dsc-region__box" data-region-box><span class="dsc-region__ph">' + esc(ph) + '</span></div>' +
      '<div class="dsc-region__panel">' +
      '<div class="dsc-region__search">' +
      '<input type="text" data-region-search placeholder="搜索省 / 市 / 区县" autocomplete="off"/></div>' +
      '<div class="dsc-region__tools"><span data-region-all>全选</span><span data-region-none>清空</span>' +
      '<span class="dsc-region__count" data-region-count>已选 0 个区县</span>' +
      '<span class="dsc-region__close" data-region-close>收起</span></div>' +
      '<div class="dsc-region__tree dsc-scroll" data-region-tree></div>' +
      '</div>' +
      '<input type="hidden" data-ck-field="' + esc(opt.field || '区域') + '" value=""/>' +
      '</div>';
  };

  function regionInit(el, tree) {
    const leaves = [];
    const nodePaths = {};
    (tree || []).forEach(function (p) {
      const pp = p.label;
      const pPaths = [];
      (p.children || []).forEach(function (c) {
        const cp = pp + '/' + c.label;
        const cPaths = [];
        (c.children || []).forEach(function (d) {
          const dp = cp + '/' + d.label;
          leaves.push({ path: dp, label: d.label, city: c.label, province: p.label });
          cPaths.push(dp);
        });
        nodePaths[cp] = cPaths;
        pPaths.push.apply(pPaths, cPaths);
      });
      nodePaths[pp] = pPaths;
    });
    let initial = [];
    try { initial = JSON.parse(el.getAttribute('data-region-value') || '[]'); } catch (e) { initial = []; }
    const leafSet = {};
    leaves.forEach(function (leaf) { leafSet[leaf.path] = 1; });
    el.__rp = {
      tree: tree || [], leaves: leaves, nodePaths: nodePaths,
      selected: new Set((initial || []).filter(function (p) { return leafSet[p]; })),
      expanded: new Set()
    };
    regionRender(el);
  }

  function regionPaths(el, path) {
    return (el.__rp.nodePaths || {})[path] || [];
  }
  function regionState(el, paths) {
    let n = 0;
    paths.forEach(function (p) { if (el.__rp.selected.has(p)) n++; });
    return n === 0 ? 'none' : (n === paths.length ? 'all' : 'some');
  }
  function regionParentRow(kind, path, label, count, state, open, children) {
    return '<div class="dsc-region__node dsc-region__node--' + kind + '">' +
      '<div class="dsc-region__row">' +
      '<button type="button" class="dsc-region__caret' + (open ? ' is-open' : '') +
      '" data-region-toggle="' + esc(path) + '" aria-label="展开 / 收起">' + REGION_CARET + '</button>' +
      '<label class="dsc-region__check"><input type="checkbox" value="' + esc(path) +
      '" data-region-parent="' + esc(path) + '" data-state="' + state + '"' +
      (state === 'all' ? ' checked' : '') + '/>' +
      '<span>' + esc(label) + '</span><em>' + count + '</em></label></div>' +
      '<div class="dsc-region__children' + (open ? ' is-open' : '') + '">' + children + '</div></div>';
  }
  function regionLeafRow(path, label, checked) {
    return '<label class="dsc-region__leaf"><input type="checkbox" value="' + esc(path) +
      '" data-region-leaf="' + esc(path) + '"' + (checked ? ' checked' : '') +
      '/><span>' + esc(label) + '</span></label>';
  }

  function regionRenderTree(el) {
    const rp = el.__rp;
    const treeHost = el.querySelector('[data-region-tree]');
    if (!treeHost) return;
    const kw = (el.querySelector('[data-region-search]').value || '').trim();
    const hit = function (s) { return !kw || s.indexOf(kw) >= 0; };
    let html = '';
    rp.tree.forEach(function (p) {
      const pMatch = hit(p.label);
      const cityHtml = (p.children || []).map(function (c) {
        const cp = p.label + '/' + c.label;
        const cMatch = pMatch || hit(c.label);
        const leafHtml = (c.children || []).map(function (d) {
          const dp = cp + '/' + d.label;
          if (!(cMatch || hit(d.label))) return '';
          return regionLeafRow(dp, d.label, rp.selected.has(dp));
        }).join('');
        if (!leafHtml) return '';
        const paths = regionPaths(el, cp);
        const open = !!kw || rp.expanded.has(cp);
        return regionParentRow('city', cp, c.label, paths.length, regionState(el, paths), open, leafHtml);
      }).join('');
      if (!cityHtml) return;
      const paths = regionPaths(el, p.label);
      const open = !!kw || rp.expanded.has(p.label);
      html += regionParentRow('province', p.label, p.label, paths.length,
        regionState(el, paths), open, cityHtml);
    });
    treeHost.innerHTML = html || '<div class="dsc-region__empty">未找到匹配区域</div>';
    treeHost.querySelectorAll('[data-region-parent][data-state="some"]').forEach(function (x) {
      x.indeterminate = true;
    });
  }

  function regionRenderBox(el) {
    const rp = el.__rp;
    const vals = Array.from(rp.selected);
    const total = rp.leaves.length;
    const box = el.querySelector('[data-region-box]');
    const count = el.querySelector('[data-region-count]');
    const hidden = el.querySelector('input[data-ck-field]');
    if (count) count.textContent = '已选 ' + vals.length + ' 个区县';
    if (hidden) hidden.value = !vals.length ? '' : (vals.length >= total ? '全部区域' : '已选区县 ' + vals.length + ' 个');
    if (!box) return;
    if (!vals.length) {
      box.innerHTML = '<span class="dsc-region__ph">' + esc(el.getAttribute('data-region-ph') || '请选择区域') + '</span>';
      return;
    }
    if (vals.length >= total) {
      box.innerHTML = '<span class="dsc-region__chip dsc-region__chip--all" title="全部区县">全部区域（' +
        total + '个区县）</span>';
      return;
    }
    let html = vals.slice(0, 2).map(function (p) {
      const label = p.split('/').pop();
      return '<span class="dsc-region__chip" title="' + esc(p) + '">' + esc(label) + '</span>';
    }).join('');
    if (vals.length > 2) html += '<span class="dsc-region__chip">+' + (vals.length - 2) + '</span>';
    box.innerHTML = html;
  }

  function regionRender(el) {
    regionRenderTree(el);
    regionRenderBox(el);
  }
  function regionEmit(el) {
    if (!el || !el.__rp || typeof CustomEvent !== 'function') return;
    el.dispatchEvent(new CustomEvent('regionchange', {
      bubbles: true,
      detail: { values: Array.from(el.__rp.selected) }
    }));
  }
  function regionCloseAll(root) {
    root.querySelectorAll('.dsc-region--open').forEach(function (x) { x.classList.remove('dsc-region--open'); });
  }
  D.regionClear = function (el) {
    if (!el || !el.__rp) return;
    el.__rp.selected.clear();
    el.__rp.expanded.clear();
    const search = el.querySelector('[data-region-search]');
    if (search) search.value = '';
    regionRender(el);
    regionEmit(el);
  };
  D.regionValues = function (el) {
    return el && el.__rp ? Array.from(el.__rp.selected) : [];
  };
  D.bindRegionPickers = function (root, tree) {
    const box = typeof root === 'string' ? document.querySelector(root) : root;
    if (!box) return;
    box.querySelectorAll('[data-region]').forEach(function (el) {
      if (!el.__rp) regionInit(el, tree || D.REGION_TREE || []);
    });
    if (box.__regionBound) return;
    box.__regionBound = true;
    box.addEventListener('click', function (e) {
      const el = e.target.closest('[data-region]');
      /* 组织树与区域树共用同一套面板样式；点击组织树内部时不能被区域树的「点外部关闭」误伤 */
      if (!el) {
        if (e.target.closest && e.target.closest('[data-orgtree]')) return;
        regionCloseAll(box);
        return;
      }
      const toggle = e.target.closest('[data-region-toggle]');
      if (toggle) {
        const p = toggle.getAttribute('data-region-toggle');
        if (el.__rp.expanded.has(p)) el.__rp.expanded.delete(p); else el.__rp.expanded.add(p);
        regionRenderTree(el);
        e.preventDefault(); e.stopPropagation(); return;
      }
      if (e.target.closest('[data-region-box]')) {
        const open = !el.classList.contains('dsc-region--open');
        regionCloseAll(box);
        if (open) el.classList.add('dsc-region--open');
        e.stopPropagation(); return;
      }
      if (e.target.closest('[data-region-all]')) {
        el.__rp.leaves.forEach(function (leaf) { el.__rp.selected.add(leaf.path); });
        regionRender(el); regionEmit(el); e.stopPropagation(); return;
      }
      if (e.target.closest('[data-region-none]')) {
        el.__rp.selected.clear(); regionRender(el); regionEmit(el); e.stopPropagation(); return;
      }
      if (e.target.closest('[data-region-close]')) {
        el.classList.remove('dsc-region--open'); e.stopPropagation(); return;
      }
      if (e.target.closest('.dsc-region__panel')) e.stopPropagation();
    });
    box.addEventListener('change', function (e) {
      const el = e.target.closest('[data-region]');
      if (!el || !el.__rp) return;
      const parent = e.target.closest('[data-region-parent]');
      if (parent) {
        const paths = regionPaths(el, parent.getAttribute('data-region-parent'));
        paths.forEach(function (p) {
          if (parent.checked) el.__rp.selected.add(p); else el.__rp.selected.delete(p);
        });
        regionRender(el); regionEmit(el); return;
      }
      const leaf = e.target.closest('[data-region-leaf]');
      if (leaf) {
        const p = leaf.getAttribute('data-region-leaf');
        if (leaf.checked) el.__rp.selected.add(p); else el.__rp.selected.delete(p);
        regionRender(el); regionEmit(el);
      }
    });
    box.addEventListener('input', function (e) {
      const input = e.target.closest('[data-region-search]');
      if (input) regionRenderTree(input.closest('[data-region]'));
    });
    if (!D.__regionDocBound) {
      D.__regionDocBound = true;
      document.addEventListener('click', function (e) {
        if (e.target.closest && e.target.closest('[data-region]')) return;
        document.querySelectorAll('.dsc-region--open').forEach(function (x) {
          x.classList.remove('dsc-region--open');
        });
      });
    }
  };

  /* ============================================================
     组织联想选择（BR-1：文本长度为 0 显示全部，≠0 过滤联想）
     ============================================================ */
  D.orgSelect = function (opt) {
    opt = opt || {};
    return '<div class="org-select" data-orgselect data-name="' + esc(opt.name || 'org') + '">' +
      '<input class="dsc-field org-select__input" type="text" placeholder="' + esc(opt.ph || '输入单位名称联想选择') +
      '" value="' + esc(opt.value || '') + '" autocomplete="off"/>' +
      '<div class="org-select__panel dsc-scroll"></div></div>';
  };
  D.bindOrgSelect = function (root, options, onPick) {
    const box = typeof root === 'string' ? document.querySelector(root) : root;
    if (!box) return;
    const wrap = box.querySelector('[data-orgselect]');
    if (!wrap) return;
    const input = wrap.querySelector('input');
    const panel = wrap.querySelector('.org-select__panel');
    function render(kw) {
      const list = options.filter(function (o) { return !kw || o.name.indexOf(kw) >= 0 || (o.shortName || '').indexOf(kw) >= 0; });
      panel.innerHTML = list.length
        ? list.slice(0, 60).map(function (o) {
          return '<div class="org-select__opt" data-org="' + esc(o.name) + '">' + esc(o.name) +
            (o.level === 3 ? ' <small>三级单位</small>' : ' <small>二级单位</small>') + '</div>';
        }).join('')
        : '<div class="org-select__opt"><small>无匹配单位</small></div>';
    }
    render('');
    input.addEventListener('focus', function () { render(input.value); wrap.classList.add('org-select--open'); });
    input.addEventListener('input', function () { render(input.value); wrap.classList.add('org-select--open'); });
    panel.addEventListener('click', function (e) {
      const it = e.target.closest('[data-org]');
      if (!it) return;
      input.value = it.getAttribute('data-org');
      wrap.classList.remove('org-select--open');
      if (onPick) onPick(input.value);
    });
    input.addEventListener('blur', function () { setTimeout(function () { wrap.classList.remove('org-select--open'); }, 180); });
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && onPick) onPick(input.value); });
  };

  /* ============================================================
     组织树多选（实施单位：局总部 → 二级单位 → 三级单位）
     三级单位为叶子；勾选二级 / 局总部会联动其下全部三级单位。
     支持节点展开 / 收起、名称模糊搜索、全选 / 清空；视觉复用区域树。
     ============================================================ */
  let orgTreeSeq = 0;
  D.orgTreePicker = function (opt) {
    opt = opt || {};
    const id = 'ot' + (++orgTreeSeq);
    return '<div class="dsc-region dsc-orgtree" data-orgtree data-orgtree-id="' + id +
      '" data-orgtree-key="' + esc(opt.key || '') + '" data-orgtree-value="' +
      esc(JSON.stringify(opt.value || [])) + '" data-orgtree-ph="' + esc(opt.ph || '请选择实施单位') + '">' +
      '<div class="dsc-region__box" data-orgtree-box><span class="dsc-region__ph">' +
      esc(opt.ph || '请选择实施单位') + '</span></div>' +
      '<div class="dsc-region__panel">' +
      '<div class="dsc-region__search"><input type="text" data-orgtree-search ' +
      'placeholder="搜索二级 / 三级单位" autocomplete="off"/></div>' +
      '<div class="dsc-region__tools"><span data-orgtree-all>全选</span>' +
      '<span data-orgtree-none>清空</span>' +
      '<span class="dsc-region__count" data-orgtree-count>未选择</span>' +
      '<span class="dsc-region__close" data-orgtree-close>收起</span></div>' +
      '<div class="dsc-region__tree dsc-scroll" data-orgtree-tree></div>' +
      '</div>' +
      '<input type="hidden" data-ck-field="' + esc(opt.field || '实施单位') + '" value=""/>' +
      '</div>';
  };

  function orgTreeInit(el, tree) {
    const t = tree || (D.orgTree ? D.orgTree() : []);
    const leaves = [], paths = {};
    function walk(node, path) {
      const kids = node.children || [];
      if (!kids.length) { leaves.push(node.label); paths[path] = [node.label]; return [node.label]; }
      let acc = [];
      kids.forEach(function (c) { acc = acc.concat(walk(c, path + '/' + c.label)); });
      paths[path] = acc;
      return acc;
    }
    t.forEach(function (n) { walk(n, n.label); });
    const leafSet = {};
    leaves.forEach(function (x) { leafSet[x] = 1; });
    let initial = [];
    try { initial = JSON.parse(el.getAttribute('data-orgtree-value') || '[]'); } catch (e) { initial = []; }
    if (!Array.isArray(initial)) initial = initial ? [initial] : [];
    el.__ot = {
      tree: t, leaves: leaves, paths: paths,
      selected: new Set(initial.filter(function (x) { return leafSet[x]; })),
      expanded: new Set()
    };
    if (t[0]) el.__ot.expanded.add(t[0].label);
    orgTreeRender(el);
  }
  function orgTreeMatch(node, kw) {
    return !kw || String(node.label).indexOf(kw) >= 0 || String(node.full || '').indexOf(kw) >= 0;
  }
  function orgTreeNodeState(el, path) {
    const paths = el.__ot.paths[path] || [];
    let n = 0;
    paths.forEach(function (x) { if (el.__ot.selected.has(x)) n++; });
    return { n: n, total: paths.length, state: n === 0 ? 'none' : (n === paths.length ? 'all' : 'some') };
  }
  /* 展示用节点：某个二级单位下的三级单位全选时，折叠成该二级单位，
     避免勾选「一公司」后输入框里出现一长串三级单位名 */
  function orgTreeDisplayNodes(el) {
    const out = [];
    function walk(node, path) {
      const kids = node.children || [];
      const leaves = el.__ot.paths[path] || [];
      if (kids.length && leaves.length && leaves.every(function (x) { return el.__ot.selected.has(x); })) {
        out.push({ label: node.label, full: node.full || node.label });
        return;
      }
      if (!kids.length) {
        if (el.__ot.selected.has(node.label)) out.push({ label: node.label, full: node.label });
        return;
      }
      kids.forEach(function (c) { walk(c, path + '/' + c.label); });
    }
    el.__ot.tree.forEach(function (n) { walk(n, n.label); });
    return out;
  }
  function orgTreeLeaf(el, node, path) {
    const checked = el.__ot.selected.has(node.label);
    return '<label class="dsc-region__leaf"><input type="checkbox" value="' + esc(node.label) +
      '" data-orgtree-leaf="' + esc(path) + '"' + (checked ? ' checked' : '') +
      '/><span>' + esc(node.label) + '</span></label>';
  }
  function orgTreeNode(el, node, path, kw) {
    const kids = node.children || [];
    const childHtml = kids.map(function (c) {
      return orgTreeNode(el, c, path + '/' + c.label, kw);
    }).join('');
    if (!orgTreeMatch(node, kw) && !childHtml) return '';
    if (!kids.length) return orgTreeLeaf(el, node, path);
    const st = orgTreeNodeState(el, path);
    const open = !!kw || el.__ot.expanded.has(path);
    return '<div class="dsc-region__node dsc-region__node--org">' +
      '<div class="dsc-region__row">' +
      '<button type="button" class="dsc-region__caret' + (open ? ' is-open' : '') +
      '" data-orgtree-toggle="' + esc(path) + '" aria-label="展开 / 收起">' + REGION_CARET + '</button>' +
      '<label class="dsc-region__check"><input type="checkbox" value="' + esc(path) +
      '" data-orgtree-parent="' + esc(path) + '" data-state="' + st.state + '"' +
      (st.state === 'all' ? ' checked' : '') + '/>' +
      '<span title="' + esc(node.full || node.label) + '">' + esc(node.label) + '</span>' +
      '<em>' + st.total + '</em></label></div>' +
      '<div class="dsc-region__children' + (open ? ' is-open' : '') + '">' + childHtml + '</div></div>';
  }
  function orgTreeRenderTree(el) {
    const host = el.querySelector('[data-orgtree-tree]');
    if (!host) return;
    const kw = (el.querySelector('[data-orgtree-search]').value || '').trim();
    const html = el.__ot.tree.map(function (n) {
      return orgTreeNode(el, n, n.label, kw);
    }).join('');
    host.innerHTML = html || '<div class="dsc-region__empty">未找到匹配单位</div>';
    host.querySelectorAll('[data-orgtree-parent][data-state="some"]').forEach(function (x) {
      x.indeterminate = true;
    });
  }
  function orgTreeRenderBox(el) {
    const ot = el.__ot;
    const vals = Array.from(ot.selected);
    const nodes = orgTreeDisplayNodes(el);
    const total = ot.leaves.length;
    const box = el.querySelector('[data-orgtree-box]');
    const count = el.querySelector('[data-orgtree-count]');
    const hidden = el.querySelector('[data-ck-field]');
    if (count) count.textContent = nodes.length ? '已选 ' + nodes.length + ' 个单位' : '未选择';
    if (hidden) {
      if (!vals.length) hidden.value = '';
      else if (vals.length >= total) hidden.value = '全部实施单位';
      else {
        const names = nodes.map(function (n) { return n.label; });
        hidden.value = names.length > 6
          ? names.slice(0, 6).join('、') + ' 等 ' + names.length + ' 个单位'
          : names.join('、');
      }
    }
    if (!box) return;
    if (!vals.length) {
      box.innerHTML = '<span class="dsc-region__ph">' +
        esc(el.getAttribute('data-orgtree-ph') || '请选择实施单位') + '</span>';
      return;
    }
    if (vals.length >= total) {
      box.innerHTML = '<span class="dsc-region__chip dsc-region__chip--all">全部实施单位（' + total + ' 个）</span>';
      return;
    }
    let html = nodes.slice(0, 2).map(function (n) {
      return '<span class="dsc-region__chip" title="' + esc(n.full) + '">' + esc(n.label) + '</span>';
    }).join('');
    if (nodes.length > 2) html += '<span class="dsc-region__chip">+' + (nodes.length - 2) + '</span>';
    box.innerHTML = html;
  }
  function orgTreeRender(el) {
    orgTreeRenderTree(el);
    orgTreeRenderBox(el);
  }
  function orgTreeEmit(el) {
    if (!el || !el.__ot || typeof CustomEvent !== 'function') return;
    el.dispatchEvent(new CustomEvent('orgchange', {
      bubbles: true,
      detail: { values: Array.from(el.__ot.selected) }
    }));
  }
  D.orgTreeClear = function (el) {
    if (!el || !el.__ot) return;
    el.__ot.selected.clear();
    const search = el.querySelector('[data-orgtree-search]');
    if (search) search.value = '';
    orgTreeRender(el);
    orgTreeEmit(el);
  };
  D.orgTreeValues = function (el) {
    return el && el.__ot ? Array.from(el.__ot.selected) : [];
  };
  /* 供筛选反馈展示：全选显示「全部实施单位」，否则用折叠后的二级 / 三级单位名 */
  D.orgTreeLabels = function (el) {
    if (!el || !el.__ot) return [];
    if (el.__ot.selected.size >= el.__ot.leaves.length) return ['全部实施单位'];
    return orgTreeDisplayNodes(el).map(function (n) { return n.label; });
  };
  D.bindOrgTreePickers = function (root, tree) {
    const box = typeof root === 'string' ? document.querySelector(root) : root;
    if (!box) return;
    box.querySelectorAll('[data-orgtree]').forEach(function (el) {
      if (!el.__ot) orgTreeInit(el, tree || (D.orgTree ? D.orgTree() : []));
    });
    if (box.__orgTreeBound) return;
    box.__orgTreeBound = true;
    box.addEventListener('click', function (e) {
      const el = e.target.closest('[data-orgtree]');
      if (!el) return;
      const toggle = e.target.closest('[data-orgtree-toggle]');
      if (toggle) {
        const path = toggle.getAttribute('data-orgtree-toggle');
        if (el.__ot.expanded.has(path)) el.__ot.expanded.delete(path);
        else el.__ot.expanded.add(path);
        orgTreeRenderTree(el);
        e.preventDefault(); e.stopPropagation(); return;
      }
      if (e.target.closest('[data-orgtree-box]')) {
        const open = !el.classList.contains('dsc-region--open');
        box.querySelectorAll('.dsc-region--open').forEach(function (x) { x.classList.remove('dsc-region--open'); });
        if (open) el.classList.add('dsc-region--open');
        e.stopPropagation(); return;
      }
      if (e.target.closest('[data-orgtree-all]')) {
        el.__ot.leaves.forEach(function (x) { el.__ot.selected.add(x); });
        orgTreeRender(el); orgTreeEmit(el); e.stopPropagation(); return;
      }
      if (e.target.closest('[data-orgtree-none]')) {
        el.__ot.selected.clear();
        orgTreeRender(el); orgTreeEmit(el); e.stopPropagation(); return;
      }
      if (e.target.closest('[data-orgtree-close]')) {
        el.classList.remove('dsc-region--open');
        e.stopPropagation(); return;
      }
      if (e.target.closest('.dsc-region__panel')) e.stopPropagation();
    });
    box.addEventListener('change', function (e) {
      const el = e.target.closest('[data-orgtree]');
      if (!el || !el.__ot) return;
      const parent = e.target.closest('[data-orgtree-parent]');
      if (parent) {
        const path = parent.getAttribute('data-orgtree-parent');
        const leaves = el.__ot.paths[path] || [];
        leaves.forEach(function (x) {
          if (parent.checked) el.__ot.selected.add(x); else el.__ot.selected.delete(x);
        });
        orgTreeRender(el); orgTreeEmit(el);
        /* 重绘会替换树节点；把焦点还给同一父节点，键盘多选不中断 */
        const again = Array.prototype.slice.call(el.querySelectorAll('[data-orgtree-parent]'))
          .filter(function (x) { return x.getAttribute('data-orgtree-parent') === path; })[0];
        if (again) again.focus();
        return;
      }
      const leaf = e.target.closest('[data-orgtree-leaf]');
      if (leaf) {
        const path = leaf.getAttribute('data-orgtree-leaf');
        if (leaf.checked) el.__ot.selected.add(leaf.value); else el.__ot.selected.delete(leaf.value);
        orgTreeRender(el); orgTreeEmit(el);
        const again = Array.prototype.slice.call(el.querySelectorAll('[data-orgtree-leaf]'))
          .filter(function (x) { return x.getAttribute('data-orgtree-leaf') === path; })[0];
        if (again) again.focus();
      }
    });
    box.addEventListener('input', function (e) {
      const input = e.target.closest('[data-orgtree-search]');
      if (input) orgTreeRenderTree(input.closest('[data-orgtree]'));
    });
  };

  /* ============================================================
     筛选条
     ============================================================ */
  D.filterBar = function (opt) {
    const id = opt.id || 'filter';
    const fields = opt.fields || [];
    const visible = opt.visibleCount || 6;
    return '<div class="dsc-filter-bar dsc-filter-bar--collapsed' + (opt.cls ? ' ' + opt.cls : '') + '" id="' + id + '">' +
      '<div class="dsc-filter-bar__grid">' + fields.slice(0, visible).map(fieldHTML).join('') + '</div>' +
      (fields.length > visible ? '<div class="dsc-filter-bar__grid dsc-filter-bar__extra" style="margin-top:12px">' +
        fields.slice(visible).map(fieldHTML).join('') + '</div>' : '') +
      '<div class="dsc-filter-bar__foot">' +
      /* 展开在最左（对齐 Axure 筛选条），随后是就地条件反馈，按钮固定贴右下角 */
      (fields.length > visible ? '<span class="dsc-filter-bar__toggle" data-f-toggle>展开' +
        '<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 6l4 4 4-4"/></svg></span>' : '') +
      '<span class="dsc-filter-bar__hint" data-f-hint' + (opt.conds ? '' : ' hidden') + '>' +
      esc(opt.conds || '') + '</span>' +
      '<div class="dsc-filter-bar__foot-right">' +
      '<button class="dsc-btn dsc-btn--primary" data-f-query>查询</button>' +
      '<button class="dsc-btn" data-f-clear>清空</button>' +
      '<button class="dsc-btn" data-f-reset>重置</button>' +
      '</div></div></div>';
  };
  function fieldHTML(f) {
    f = Object.assign({ ph: '请选择' }, f);
    let ctrl;
    if (f.type === 'multi' || f.type === 'tree') {
      ctrl = D.multiselect({ name: f.name, options: f.options, value: f.value || [], ph: f.ph, tree: f.type === 'tree' });
    } else if (f.type === 'org') {
      ctrl = D.orgSelect({ name: f.name, value: f.value || '', ph: f.ph });
    } else if (f.type === 'select') {
      ctrl = '<select class="dsc-field" data-f-name="' + esc(f.name) + '"><option value="">' + esc(f.ph) + '</option>' +
        (f.options || []).map(function (o) {
          const v = typeof o === 'string' ? o : o.value, l = typeof o === 'string' ? o : o.label;
          return '<option value="' + esc(v) + '"' + (f.value === v ? ' selected' : '') + '>' + esc(l) + '</option>';
        }).join('') + '</select>';
    } else if (f.type === 'daterange') {
      ctrl = '<div class="dsc-daterange">' +
        (f.grain ? '<select class="dsc-field dsc-daterange__grain" data-f-name="' + esc(f.name + 'Grain') + '" title="统计粒度">' +
          f.grain.map(function (g) {
            return '<option' + (f.grainValue === g ? ' selected' : '') + '>' + esc(g) + '</option>';
          }).join('') + '</select>' : '') +
        '<input class="dsc-field" type="date" data-f-name="' + esc(f.name) + '" value="' + esc(f.value ? f.value[0] : '') + '"/>' +
        '<span class="dsc-daterange__sep">~</span>' +
        '<input class="dsc-field" type="date" data-f-name="' + esc(f.name) + '2" value="' + esc(f.value ? f.value[1] : '') + '"/></div>';
    } else {
      ctrl = '<input class="dsc-field" type="text" placeholder="' + esc(f.ph) + '" data-f-name="' + esc(f.name) + '" value="' + esc(f.value || '') + '"/>';
    }
    /* f.wide：日期区间跨两格，避免两个原生日期输入把下一列的标签盖住 */
    return '<div class="dsc-filter-bar__item' + (f.wide ? ' dsc-filter-bar__item--wide' : '') + '">' +
      '<span class="dsc-filter-bar__label">' + esc(f.label) + '</span>' +
      '<span class="dsc-filter-bar__ctrl">' + ctrl + '</span></div>';
  }
  D.bindFilter = function (root, id, handlers) {
    const box = (typeof root === 'string' ? document.querySelector(root) : root).querySelector('#' + id);
    if (!box || box.__bound) return;
    box.__bound = true;
    box.addEventListener('click', function (e) {
      if (e.target.closest('[data-f-toggle]')) {
        const btn = e.target.closest('[data-f-toggle]');
        const collapsed = box.classList.toggle('dsc-filter-bar--collapsed');
        btn.classList.toggle('dsc-filter-bar__toggle--open', !collapsed);
        btn.childNodes[0].nodeValue = collapsed ? '展开' : '收起';
        return;
      }
      if (e.target.closest('[data-f-query]')) { handlers.query && handlers.query(D.readFilter(box)); return; }
      if (e.target.closest('[data-f-clear]')) {
        box.querySelectorAll('input[type=text],input[type=date]').forEach(function (i) { i.value = ''; });
        box.querySelectorAll('select').forEach(function (s) { s.value = ''; });
        box.querySelectorAll('input[type=checkbox]').forEach(function (c) { c.checked = false; });
        box.querySelectorAll('[data-ms]').forEach(function (m) { m.dataset.value = ''; m.querySelector('.dsc-multiselect__box').innerHTML = '<span class="dsc-multiselect__ph">请选择</span>'; });
        handlers.clear && handlers.clear();
        return;
      }
      if (e.target.closest('[data-f-reset]')) { handlers.reset && handlers.reset(); }
    });
  };
  D.readFilter = function (box) {
    const out = {};
    box.querySelectorAll('[data-f-name]').forEach(function (el) {
      const n = el.getAttribute('data-f-name');
      if (!el.value) return;
      if (out[n]) out[n] = [out[n], el.value]; else out[n] = el.value;
    });
    Object.keys(out).forEach(function (k) {
      if (k.slice(-1) === '2' && out[k.slice(0, -1)]) { out[k.slice(0, -1)] = [out[k.slice(0, -1)], out[k]]; delete out[k]; }
    });
    Object.assign(out, D.readMultiselect(box));
    return out;
  };

  /* ============================================================
     表格
     cols: [{key,name,width,num,link,sticky,sticky2,sortable,render,range}]
     ============================================================ */
  D.table = function (opt) {
    const cols = (opt.cols || []).filter(Boolean);
    const rows = opt.rows || [];
    if (!cols.length) return '<div class="dsc-empty">未配置列</div>';
    const sortKey = opt.sortKey, sortDir = opt.sortDir;
    function thOf(c, extra) {
      const cls = [c.num ? 'dsc-num' : '', c.sticky ? 'dsc-sticky-col' : (c.sticky2 ? 'dsc-sticky-col-2' : ''),
        c.sortable ? 'dsc-sortable' : '', sortKey === c.key ? ('dsc-sort-' + sortDir) : ''].filter(Boolean).join(' ');
      const inner = (c.sortable ? '<span class="dsc-sort">' + esc(c.name) + '</span>' : esc(c.name)) +
        /* c.info：列头 ⓘ，悬停/点击弹口径气泡（定义 / 口径 / 来源），由页面在 after 里用 D.metricTip 绑定；
           字形用 CSS 画（::after），不进 th 的文本，避免影响表头文字检索 */
        (c.info ? '<i class="ck-info dsc-thinfo" data-col-info="' + esc(c.key) + '" title="悬停查看口径说明"></i>' : '');
      /* fixed：固定表格布局下 min-width 不生效，列宽改用 width（长文本由使用方做省略） */
      return '<th class="' + cls + '" data-key="' + esc(c.key) + '" style="' + (opt.fixed ? 'width:' : 'min-width:') +
        (c.width || 120) + 'px"' + (extra || '') +
        (c.tip ? ' title="' + esc(c.tip) + '"' : '') +
        (c.sortable ? ' data-sort="' + esc(c.key) + '"' : '') + '>' + inner + '</th>';
    }
    /* 两级表头：带 group 的列合并出一行父表头，其余列 rowspan=2 占满两行 */
    let th;
    if (cols.some(function (c) { return c.group; })) {
      const top = [], sub = [];
      for (let i = 0; i < cols.length; i++) {
        const c = cols[i];
        if (!c.group) { top.push(thOf(c, ' rowspan="2"')); continue; }
        let j = i;
        while (j < cols.length && cols[j].group === c.group) j++;
        top.push('<th class="dsc-table__group" colspan="' + (j - i) + '">' + esc(c.group) + '</th>');
        for (let k = i; k < j; k++) sub.push(thOf(cols[k]));
        i = j - 1;
      }
      th = '<tr>' + top.join('') + '</tr><tr>' + sub.join('') + '</tr>';
    } else {
      th = '<tr>' + cols.map(function (c) { return thOf(c); }).join('') + '</tr>';
    }

    let body;
    if (!rows.length) {
      body = '<tr><td colspan="' + cols.length + '"><div class="dsc-empty">暂无符合条件的数据' +
        '<div class="dsc-empty__hint">可调整筛选条件后重新查询</div></div></td></tr>';
    } else {
      body = rows.map(function (r, ri) {
        /* 多级合并单元格（如项目结算明细 基本信息 → 关联信息 → 明细信息）：
           row.__span = { key: n } 表示该单元格 rowspan=n；row.__covered = { key: true } 表示该行此列被上方合并覆盖 */
        const covered = r.__covered || null;
        const spans = r.__span || null;
        return '<tr class="' + (opt.rowClass ? opt.rowClass(r, ri) : '') + '" data-row="' + ri + '">' + cols.map(function (c, i) {
          if (covered && covered[c.key]) return '';
          const cls = [c.num ? 'dsc-num' : '', c.sticky ? 'dsc-sticky-col' : (c.sticky2 ? 'dsc-sticky-col-2' : '')].filter(Boolean).join(' ');
          let v = r[c.key], html;
          if (c.key === 'idx') html = r.__idx != null ? r.__idx : ri + 1;
          else if (typeof c.render === 'function') html = c.render(v, r, ri);
          else if (v == null || v === '') html = '—';
          else if (c.pct) {
            const bad = c.range && (v < c.range[0] || v > c.range[1]);
            html = '<span' + (bad ? ' style="color:#F5222D;font-weight:700" title="超出阈值 ' + c.range.join('~') + '"' : '') + '>' + D.fmtNum(v, 2) + '%</span>';
          } else if (c.num) html = c.fmt ? c.fmt(v) : D.fmtNum(v, typeof v === 'number' && v % 1 !== 0 ? 2 : 0);
          else html = esc(v);
          if (c.link && v && v !== '—') html = '<span class="dsc-table__link" data-link="' + esc(v) + '">' + esc(v) + '</span>';
          const rs = spans && spans[c.key] >= 1 ? spans[c.key] : 0;
          return '<td class="' + cls + '" data-key="' + esc(c.key) + '"' + (rs ? ' rowspan="' + rs + '"' : '') + '>' + html + '</td>';
        }).join('') + '</tr>';
      }).join('');
      if (opt.totalRow) {
        const t = opt.totalRow;
        const totalHtml = '<tr class="dsc-total-row">' + cols.map(function (c, i) {
          const cls = [c.num ? 'dsc-num' : '', c.sticky ? 'dsc-sticky-col' : (c.sticky2 ? 'dsc-sticky-col-2' : '')].filter(Boolean).join(' ');
          let v = t[c.key];
          if (c.key === 'idx') v = '合计';
          else if (v == null) v = '';
          else if (c.pct) v = D.fmtNum(v, 2) + '%';
          else if (c.num) v = c.fmt ? c.fmt(v) : D.fmtNum(v, typeof v === 'number' && v % 1 !== 0 ? 2 : 0);
          return '<td class="' + cls + '" data-key="' + esc(c.key) + '">' + esc(v) + '</td>';
        }).join('') + '</tr>';
        /* totalRowTop：合计行放在数据行之前（长清单滚动区里不至于"看不见合计"，与排行表一致） */
        body = opt.totalRowTop ? totalHtml + body : body + totalHtml;
      }
    }
    return '<div class="dsc-table-wrap"><div class="dsc-table-wrap__scroll dsc-scroll" style="max-height:' +
      (opt.maxHeight || 520) + 'px"><table class="dsc-table"><thead>' + th + '</thead><tbody>' + body +
      '</tbody></table></div>' + (opt.foot || '') + '</div>';
  };

  /* 合计行工具：默认数值列求和、pct 列取均值（保持既有口径）。
     c.total 可覆盖：'sum' / 'avg' / 'none'，或 function (rows, t)（在基础合计之后执行，
     便于算「分子 ÷ 分母」型比率、去重项目数等非求和列）。 */
  D.totalOf = function (cols, rows) {
    const t = {};
    const deferred = [];
    cols.forEach(function (c) {
      if (c.total === 'none') return;
      /* 自定义合计函数是显式口径，pct 等非 num 列也可以使用（如率值「分子 ÷ 分母」） */
      if (typeof c.total === 'function') { deferred.push(c); return; }
      if (!c.num) return;
      const s = rows.reduce(function (a, r) { return a + (typeof r[c.key] === 'number' ? r[c.key] : 0); }, 0);
      if (c.total === 'sum') t[c.key] = +s.toFixed(2);
      else if (c.total === 'avg' || (c.total == null && c.pct)) t[c.key] = +(s / (rows.length || 1)).toFixed(2);
      else t[c.key] = +s.toFixed(2);
    });
    deferred.forEach(function (c) {
      const v = c.total(rows, t);
      if (v !== undefined) t[c.key] = v;
    });
    return t;
  };

  /* ============================================================
     动态列（表格右上角的齿轮「设置列」）
     store: key → 当前显示字段数组（会话内保持，与 Axure 各表独立的「列表字段选择」面板对应）
     ============================================================ */
  D.colStore = {};
  D.colsOf = function (key, all, def) {
    if (!D.colStore[key]) D.colStore[key] = (def || all.map(function (c) { return c.key; })).slice();
    const map = {};
    all.forEach(function (c) { map[c.key] = c; });
    return D.colStore[key].map(function (k) { return map[k]; }).filter(Boolean);
  };
  D.resetCols = function (key) { delete D.colStore[key]; };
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
    return '<div class="dsc-column-dialog dsc-column-dialog--grouped">' +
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
        if (o.beforeRender) o.beforeRender();
        if (o.after) o.after();
        D.toast('已应用 ' + keys.length + ' 个显示字段（会话内保持）');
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
      '<div class="dsc-column-dialog__tools"><a data-cd-all>全选</a><a data-cd-none>清空</a><a data-cd-default>恢复默认</a>' +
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
    ov.classList.add('dsc-modal-overlay--visible');
    D.__modalHandler = opt.onAction || null;
  };
  D.closeModal = function () {
    const ov = document.getElementById('modalOverlay');
    if (ov) {
      ov.classList.remove('dsc-modal-overlay--visible');
      const mEl = ov.querySelector('.dsc-modal');
      if (mEl) mEl.className = 'dsc-modal';
    }
    const body = document.getElementById('modalBody');
    if (body) body.onclick = null;
    D.__modalHandler = null;
  };
  D.bindModal = function () {
    const ov = document.getElementById('modalOverlay');
    if (!ov || ov.__bound) return;
    ov.__bound = true;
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
