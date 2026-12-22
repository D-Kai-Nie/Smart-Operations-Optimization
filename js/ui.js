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
     页面级生命周期：定时器 / 观察器统一登记，离开或重绘时自动释放
     ============================================================ */
  D.__leaveCleanups = [];
  D.onLeave = function (fn) {
    if (typeof fn === 'function') D.__leaveCleanups.push(fn);
  };
  D.runLeaveCleanups = function () {
    const list = D.__leaveCleanups.splice(0);
    list.forEach(function (fn) { try { fn(); } catch (e) { /* 单个清理失败不阻断其余 */ } });
  };
  /* 仅内部计量：便于回归验证离页后无残留页面定时器 */
  D.__life = { intervals: 0, timeouts: 0 };
  D.setPageInterval = function (fn, ms) {
    const id = setInterval(fn, ms);
    D.__life.intervals += 1;
    D.onLeave(function () { clearInterval(id); D.__life.intervals = Math.max(0, D.__life.intervals - 1); });
    return id;
  };
  D.setPageTimeout = function (fn, ms) {
    const id = setTimeout(fn, ms);
    D.__life.timeouts += 1;
    D.onLeave(function () { clearTimeout(id); D.__life.timeouts = Math.max(0, D.__life.timeouts - 1); });
    return id;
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
      return '<th scope="col" class="' + cls + '" data-key="' + esc(c.key) + '" style="' + (opt.fixed ? 'width:' : 'min-width:') +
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
        top.push('<th scope="colgroup" class="dsc-table__group" colspan="' + (j - i) + '">' + esc(c.group) + '</th>');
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
})(window.APP);
