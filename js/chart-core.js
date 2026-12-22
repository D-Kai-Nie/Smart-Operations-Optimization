/* ============================================================
   智慧运营数据平台 · 纯 SVG 图表基础工具（零依赖）
   自 charts.js 拆出：格式化 / 刻度 / 提示 / 自动重绘 / 公共绘制底座 / 配色
   ============================================================ */
window.APP = window.APP || {};

(function (D) {
  'use strict';

  const PALETTE = ['#008EE0', '#13C2C2', '#F59A23', '#722ED1', '#52C41A', '#EB2F96',
    '#2F54EB', '#FA8C16', '#8DA0A0', '#8C8C8C'];

  /* 每张图独立前缀：同页多张图都会生成渐变，ID 不能只用系列下标，
     否则 url(#cgb0_0) 会解析到页面中第一张图的渐变（图表颜色串色）。 */
  let chartSeq = 0;
  function chartUid() {
    chartSeq += 1;
    return 'cv' + chartSeq;
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  D.esc = esc;

  function fmt(v, d) {
    if (v == null || isNaN(v)) return '—';
    const n = d == null ? 2 : d;
    return Number(v).toLocaleString('zh-CN', { minimumFractionDigits: n, maximumFractionDigits: n });
  }
  D.fmtNum = fmt;
  D.fmtInt = function (v) { return fmt(v, 0); };

  function niceNum(v) {
    if (v === 0) return 1;
    const exp = Math.floor(Math.log10(Math.abs(v)));
    const base = Math.pow(10, exp);
    const n = Math.abs(v) / base;
    const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
    return step * base;
  }
  function axisTicks(min, max, count) {
    count = count || 5;
    if (max === min) max = min + 1;
    let span = niceNum((max - min) / count);
    /* 整数值域不切 0.5 步长：按 0 位小数格式化会出现重复刻度（0,1,1,2,2） */
    if (span < 1 && Number.isInteger(min) && Number.isInteger(max)) span = 1;
    const lo = Math.floor(min / span) * span;
    const hi = Math.ceil(max / span) * span;
    const out = [];
    for (let v = lo; v <= hi + span / 2; v += span) out.push(+v.toFixed(6));
    return out;
  }

  /* 粗略文本宽度（px）：ASCII ≈ 6.4 / 全角 ≈ 11（以字号 11 为基准，fs 可指定）。
     图表里用来给刻度、数值标签预留边距——留少了文字会落到 viewBox 之外 */
  function textW(str, fs) {
    const k = (fs || 11) / 11;
    let px = 0;
    for (let i = 0; i < String(str).length; i++) px += String(str).charCodeAt(i) > 255 ? 11 : 6.4;
    return Math.round(px * k);
  }

  function svgOpen(w, h, label) {
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h +
      '"' + (label ? ' role="img" aria-label="' + esc(label) + '"' : '') +
      ' preserveAspectRatio="xMidYMid meet" style="width:100%;height:' + h + 'px">';
  }
  function tip(a) { return ' data-tip="' + esc(a) + '" class="dsc-hit"'; }
  /* 读屏可用的隐藏数据表（不改变视觉）：为图表提供文本等价物 */
  function srTable(caption, headers, rows) {
    if (!headers || !headers.length) return '';
    return '<table class="u-sr-only dsc-chart__sr"><caption>' + esc(caption || '图表数据') + '</caption><thead><tr>' +
      headers.map(function (h) { return '<th scope="col">' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      (rows || []).map(function (r) {
        return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table>';
  }

  /* ============================================================
     图表公共底座（barChart / comboChart 共用）
     只收敛重复的系列拆分、量程、渐变与左轴网格；各图自己的
     堆叠 / 柱宽 / 折线带 / 标签规则保持独立，避免视觉变化。
     ============================================================ */
  function splitSeries(series) {
    return {
      bars: series.filter(function (s) { return s.type !== 'line'; }),
      lines: series.filter(function (s) { return s.type === 'line'; })
    };
  }
  function seriesValues(list) {
    return list.reduce(function (a, s) {
      return a.concat(s.data.filter(function (x) { return x != null; }));
    }, []);
  }
  function seriesExtent(list) {
    const v = seriesValues(list);
    return v.length ? [Math.min.apply(null, v), Math.max.apply(null, v)] : [0, 1];
  }
  function seriesMax(list) {
    const v = seriesValues(list);
    return v.length ? Math.max.apply(null, v) : 1;
  }
  /* 渐变按「系列 / 颜色」复用，ID 带本图前缀，避免同页多图串色 */
  function gradientCache(uid, prefix) {
    const cache = {};
    let defs = '';
    return {
      fill: function (se, key, color) {
        if (!se.color2 || se.color2 === color) return color;
        const k = key + '|' + color + '|' + se.color2;
        if (!cache[k]) {
          const gid = uid + prefix + Object.keys(cache).length;
          cache[k] = 'url(#' + gid + ')';
          defs += '<linearGradient id="' + gid + '" x1="0" y1="1" x2="0" y2="0">' +
            '<stop offset="0%" stop-color="' + color + '"/><stop offset="100%" stop-color="' + se.color2 + '"/></linearGradient>';
        }
        return cache[k];
      },
      defs: function () { return defs; }
    };
  }
  function drawYGrid(s, o) {
    o.ticks.forEach(function (t) {
      s += '<line x1="' + o.x1 + '" y1="' + o.y(t).toFixed(1) + '" x2="' + o.x2 + '" y2="' + o.y(t).toFixed(1) +
        '" stroke="' + (o.gridColor || '#EEEEEE') + '"/>';
      s += '<text x="' + o.labelX + '" y="' + (o.y(t) + 4).toFixed(1) +
        '" text-anchor="end" font-size="' + (o.size || 11) + '" fill="' + (o.labelColor || '#999') + '">' +
        esc(fmt(t, o.digits)) + esc(o.unit || '') + '</text>';
    });
    return s;
  }
  /* 折线系列：柱状图与组合图共用；通过 o 保留两者在断点、圆点、标签上的差异 */
  /* 分组柱几何 / 柱色 / 提示：barChart 与 comboChart 共用 */
  function groupBarGeometry(o) {
    const x = o.cx - o.gw / 2 + o.bw * o.si;
    const y = o.y(o.min == null ? o.v : Math.max(o.v, o.min));
    return {
      x: x,
      y: y,
      w: o.width,
      h: Math.max(1, o.bottom - y)
    };
  }
  function barFill(se, i, si, grads, fallback) {
    const color = (se.colors && se.colors[i]) || se.color || fallback;
    return grads.fill(se, si, color);
  }
  function barTip(category, se, v, digits, unit, extra) {
    return tip('<b>' + esc(category) + '</b><br/>' + esc(se.name) + '：' +
      fmt(v, digits) + (unit || '') + (extra || ''));
  }
  function drawLineSeries(s, categories, lines, o) {
    lines.forEach(function (se) {
      const color = se.color || o.defaultColor;
      const pts = [];
      se.data.forEach(function (v, i) {
        if (v == null) return;
        pts.push({ i: i, x: o.x(i), y: o.y(se, v, i), v: v });
      });
      if (!pts.length) return;
      const poly = function (list) {
        return '<polyline points="' + list.map(function (p) {
          return p.x.toFixed(1) + ',' + p.y.toFixed(1);
        }).join(' ') + '" fill="none" stroke="' + color + '" stroke-width="' + o.lineWidth + '"/>';
      };
      if (o.breakOnNull) {
        let run = [];
        const flush = function () { if (run.length > 1) s += poly(run); run = []; };
        pts.forEach(function (p) {
          if (run.length && p.i !== run[run.length - 1].i + 1) flush();
          run.push(p);
        });
        flush();
      } else {
        s += poly(pts);
      }
      pts.forEach(function (p) {
        const unit = o.tipUnit ? o.tipUnit(se) : '';
        const extra = o.dotAttrs ? o.dotAttrs(p.i) : '';
        s += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + o.dotR +
          '" fill="' + (o.dotFill === 'color' ? color : o.dotFill) + '"' +
          (o.dotStroke ? ' stroke="' + color + '" stroke-width="' + o.dotStroke + '"' : '') + extra +
          tip('<b>' + esc(categories[p.i]) + '</b><br/>' + esc(se.name) + '：' +
            fmt(p.v, 2) + unit + (o.tipExtra || '')) + '/>';
        if (o.labels && p.i % (o.labelEvery || 1) === 0) {
          const lbl = fmt(p.v, o.labelDigits(p.v)) + (o.labelUnit || '');
          s += '<text x="' + p.x.toFixed(1) + '" y="' + (p.y + (o.labelOffset == null ? 15 : o.labelOffset)).toFixed(1) +
            '" text-anchor="middle" font-size="' + (o.labelSize || 10) + '" fill="' + (o.labelColor || color) + '"' +
            (o.labelPaint ? ' paint-order="stroke" stroke="#FFF" stroke-width="3" stroke-linejoin="round"' : '') +
            '>' + esc(lbl) + '</text>';
        }
      });
    });
    return s;
  }

  /* 统一悬停提示 */
  D.bindChartTips = function (root) {
    if (root.__tipsBound) return;
    root.__tipsBound = true;
    const box = document.createElement('div');
    box.className = 'dsc-chart__tip';
    root.appendChild(box);
    root.addEventListener('mousemove', function (e) {
      const hit = e.target.closest ? e.target.closest('.dsc-hit') : null;
      if (!hit) { box.style.display = 'none'; return; }
      const r = root.getBoundingClientRect();
      const svg = hit.closest('svg');
      const sr = svg ? svg.getBoundingClientRect() : r;
      let x, y;
      if (hit.__cx != null && svg && svg.viewBox.baseVal.width) {
        x = sr.left - r.left + hit.__cx * (sr.width / svg.viewBox.baseVal.width);
        y = sr.top - r.top + hit.__cy * (sr.height / svg.viewBox.baseVal.height);
      } else {
        const r2 = hit.getBoundingClientRect();
        x = r2.left - r.left + r2.width / 2;
        y = r2.top - r.top;
      }
      box.innerHTML = hit.getAttribute('data-tip');
      box.style.display = 'block';
      box.style.left = Math.max(70, Math.min(r.width - 70, x)) + 'px';
      box.style.top = Math.max(30, y - 8) + 'px';
    });
    root.addEventListener('mouseleave', function () { box.style.display = 'none'; });
  };

  function autoRedraw(el, draw) {
    draw();
    if (el.__ro) el.__ro.disconnect();
    /* 每个图表元素只登记一次页面级清理：读到的是最新一次创建的 __ro / __rt */
    if (D.onLeave && !el.__lifeTracked) {
      el.__lifeTracked = true;
      D.onLeave(function () {
        if (el.__ro) { try { el.__ro.disconnect(); } catch (e) { /* noop */ } el.__ro = null; }
        if (el.__rt) { clearTimeout(el.__rt); el.__rt = null; }
      });
    }
    if (typeof ResizeObserver === 'undefined') return;
    let w0 = el.clientWidth, h0 = el.clientHeight;
    el.__ro = new ResizeObserver(function () {
      /* 宽或高变化都要重绘：地图等依赖容器高度的图表在窗口缩放后才能即时适配 */
      if (Math.abs(el.clientWidth - w0) < 8 && Math.abs(el.clientHeight - h0) < 8) return;
      w0 = el.clientWidth;
      h0 = el.clientHeight;
      clearTimeout(el.__rt);
      el.__rt = setTimeout(draw, 120);
    });
    el.__ro.observe(el);
  }

  function render(el, html) {
    if (typeof el === 'string') el = document.getElementById(el);
    if (!el) return;
    el.classList.add('dsc-chart');
    el.innerHTML = html;
    D.bindChartTips(el);
  }

  /* ============================================================
     截图基准配色（局驾驶舱）
     ============================================================ */
  D.C = {
    blue: '#2F80ED', green: '#34A853', orange: '#FB923C', red: '#EA4335',
    navy: '#1F4E79', line: '#D0021B', area: '#7FC8F1', areaLine: '#0093E5',
    series: ['#4285F4', '#34A853', '#1F4E79', '#FB923C', '#EA4335', '#9B51E0', '#2D9CDB']
  };

  D.__chartKit = {
    esc: esc, fmt: fmt, textW: textW, svgOpen: svgOpen, tip: tip, srTable: srTable,
    render: render, axisTicks: axisTicks, autoRedraw: autoRedraw, bindChartTips: D.bindChartTips,
    PALETTE: PALETTE, chartUid: chartUid, niceNum: niceNum,
    splitSeries: splitSeries, seriesValues: seriesValues, seriesExtent: seriesExtent, seriesMax: seriesMax,
    gradientCache: gradientCache, drawYGrid: drawYGrid, groupBarGeometry: groupBarGeometry,
    barFill: barFill, barTip: barTip, drawLineSeries: drawLineSeries
  };
})(window.APP);
