/* ============================================================
   智慧运营数据平台 · 选择器组件（区域树多选 / 组织联想 / 组织树多选）
   自 ui.js 拆出；只依赖 D.esc 与 D.* 数据字典
   ============================================================ */
window.APP = window.APP || {};

(function (D) {
  'use strict';
  const esc = D.esc;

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

})(window.APP);
