/* ============================================================
   智慧运营数据平台 · 纯 SVG 图表库（零依赖）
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

  function svgOpen(w, h) {
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h +
      '" preserveAspectRatio="xMidYMid meet" style="width:100%;height:' + h + 'px">';
  }
  function tip(a) { return ' data-tip="' + esc(a) + '" class="dsc-hit"'; }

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
     折线图
     ============================================================ */
  D.lineChart = function (el, data, opt) {
    opt = opt || {};
    autoRedraw(el, function () {
      const w = Math.max(320, el.clientWidth || 600);
      const h = opt.height || 250;
      const pad = { t: 18, r: opt.padR || 18, b: 30, l: opt.padL || 52 };
      const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
      const all = data.series.reduce(function (a, s) { return a.concat(s.data); }, []);
      const ticks = axisTicks(Math.min.apply(null, all), Math.max.apply(null, all), opt.yTicks || 5);
      const vmin = ticks[0], vmax = ticks[ticks.length - 1];
      const X = function (i) { return pad.l + (data.categories.length <= 1 ? iw / 2 : i * iw / (data.categories.length - 1)); };
      const Y = function (v) { return pad.t + ih - (v - vmin) / (vmax - vmin || 1) * ih; };
      let s = svgOpen(w, h);
      ticks.forEach(function (t) {
        s += '<line x1="' + pad.l + '" y1="' + Y(t).toFixed(1) + '" x2="' + (w - pad.r) + '" y2="' + Y(t).toFixed(1) + '" stroke="#EEEEEE"/>';
        s += '<text x="' + (pad.l - 8) + '" y="' + (Y(t) + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="#999">' +
          esc(fmt(t, opt.yDigits == null ? (vmax < 10 ? 1 : 0) : opt.yDigits)) + esc(opt.yUnit || '') + '</text>';
      });
      const step = Math.ceil(data.categories.length / (opt.maxX || 12));
      /* 首尾标签居中会被挤出画布 → 贴边时把锚点收到画布内（svg{overflow:visible} 会画到整页上） */
      const clampX = function (x, txt) {
        const half = textW(txt) / 2;
        return Math.max(1 + half, Math.min(x, w - 1 - half));
      };
      data.categories.forEach(function (c, i) {
        if (i % step) return;
        s += '<text x="' + clampX(X(i), String(c)).toFixed(1) + '" y="' + (h - 10) +
          '" text-anchor="middle" font-size="11" fill="#999">' + esc(c) + '</text>';
      });
      data.series.forEach(function (se, si) {
        const color = se.color || PALETTE[si % PALETTE.length];
        const pts = se.data.map(function (v, i) { return X(i).toFixed(1) + ',' + Y(v).toFixed(1); }).join(' ');
        if (opt.area !== false) {
          s += '<polygon points="' + pad.l + ',' + (pad.t + ih) + ' ' + pts + ' ' + (w - pad.r) + ',' + (pad.t + ih) + '" fill="' + color + '" opacity="0.10"/>';
        }
        s += '<polyline points="' + pts + '" fill="none" stroke="' + color + '" stroke-width="' + (opt.lineWidth || 2) +
          '" stroke-linejoin="round"/>';
        se.data.forEach(function (v, i) {
          s += '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(v).toFixed(1) + '" r="' + (opt.dotR == null ? 3.5 : opt.dotR) +
            '" fill="#fff" stroke="' + color + '" stroke-width="2"' +
            tip('<b>' + esc(data.categories[i]) + '</b><br/>' + esc(se.name || '') + '：' + fmt(v, opt.tipDigits) + (opt.unit || '')) + '/>';
          if (opt.dataLabels) {
            const lt = fmt(v, opt.labelDigits == null ? 2 : opt.labelDigits) + (opt.unit || '%');
            s += '<text x="' + clampX(X(i), lt).toFixed(1) + '" y="' + (Y(v) - 9).toFixed(1) +
              '" text-anchor="middle" font-size="11" fill="' + color + '">' + esc(lt) + '</text>';
          }
        });
      });
      s += '</svg>';
      render(el, s);
    });
  };

  /* ============================================================
     柱状图（可分组 / 可叠加折线双轴）
     ============================================================ */
  D.barChart = function (el, data, opt) {
    opt = opt || {};
    autoRedraw(el, function () {
      const w = Math.max(320, el.clientWidth || 600);
      const h = opt.height || 280;
      const rotate = opt.rotateX || 0;
      const hasSub = !!(opt.categorySubLabels && opt.categorySubLabels.length);
      const pad = { t: opt.padT || 22, r: opt.padR || 48, b: opt.padB || (rotate ? 92 : hasSub ? 54 : 38), l: opt.padL || 56 };
      const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
      const split = splitSeries(data.series);
      const bars = split.bars, lines = split.lines;
      /* se.axis==='right'：该柱用右轴刻度（双轴分组柱，如「金额(万元) + 数量(家)」） */
      const barsL = bars.filter(function (s) { return s.axis !== 'right'; });
      const barsR = bars.filter(function (s) { return s.axis === 'right'; });
      const stack = bars.some(function (s) { return s.stack; });
      /* 柱状图基线从 0 起：若按 min..max 取刻度，柱子会被截断，差异被视觉放大 */
      /* 堆叠柱的量程必须按「每类各系列之和」取：按单系列最大值取量程时，
         堆叠总和（如 100% 堆叠）会冲出量程顶部被画到画布之外 */
      const stackExt = function () {
        let hi = 0;
        data.categories.forEach(function (c, i) {
          hi = Math.max(hi, barsL.reduce(function (a, s) { return a + (s.data[i] || 0); }, 0));
        });
        return [0, hi || 1];
      };
      const exL = stack ? stackExt() : seriesExtent(barsL), exR = seriesExtent(lines.concat(barsR));
      /* yMax：压缩左轴，把柱子往下压；y2Max：收紧右轴，把折线往上飘，
         两者共同保证折线在柱顶上方留出距离 */
      const tL = axisTicks.call(null, 0, opt.yMax != null ? opt.yMax : Math.max(0, exL[1]), opt.yTicks || 5);
      const tR = (lines.length || barsR.length)
        ? axisTicks.call(null, 0, opt.y2Max != null ? opt.y2Max : Math.max(0, exR[1]), 5) : null;
      const lmin = tL[0], lmax = tL[tL.length - 1];
      const rmin = tR ? tR[0] : 0, rmax = tR ? tR[tR.length - 1] : 1;
      const YL = function (v) { return pad.t + ih - (v - lmin) / (lmax - lmin || 1) * ih; };
      const YR = function (v) { return pad.t + ih - (v - rmin) / (rmax - rmin || 1) * ih; };
      const band = iw / data.categories.length;
      /* barWidthScale < 1 时收窄柱子（组）宽度，柱间距随留白自然变大 */
      const barScale = opt.barWidthScale == null ? 1 : opt.barWidthScale;
      const gw = (stack ? Math.min(band * 0.5, 46) : Math.min(band * 0.62, 46 * bars.length)) * barScale;
      const bw = bars.length ? gw / bars.length : 0;
      const showLine = opt.lineLabels == null ? !!opt.dataLabels : opt.lineLabels;
      /* 渐变按「系列 + 颜色」复用，不再为每根柱子重复输出一份 defs */
      const uid = chartUid();
      const grads = gradientCache(uid, 'b');
      let s = svgOpen(w, h);
      s = drawYGrid(s, {
        ticks: tL, y: YL, x1: pad.l, x2: w - pad.r, labelX: pad.l - 8,
        digits: opt.yDigits == null ? 0 : opt.yDigits, unit: opt.yUnit,
        size: opt.ySize, gridColor: opt.gridColor || '#EEEEEE'
      });
      /* 纵轴竖线（淡灰色）：柱图需要明确显示纵轴时开启 */
      if (opt.yAxisLine) {
        s += '<line x1="' + pad.l + '" y1="' + pad.t + '" x2="' + pad.l + '" y2="' + (pad.t + ih).toFixed(1) +
          '" stroke="' + (opt.yAxisColor || 'rgba(188, 202, 216, 0.45)') + '" stroke-width="1"/>';
      }
      if (tR) {
        tR.forEach(function (t) {
          s += '<text x="' + (w - pad.r + 8) + '" y="' + (YR(t) + 4).toFixed(1) + '" font-size="11" fill="' +
            (opt.y2Color || '#F59A23') + '">' +
            esc(fmt(t, opt.rDigits == null ? 1 : opt.rDigits)) + esc(opt.y2Unit || '') + '</text>';
        });
      }
      data.categories.forEach(function (c, i) {
        const cx = pad.l + band * i + band / 2;
        let acc = stack ? lmin : 0;
        bars.forEach(function (se, si) {
          const v = se.data[i] || 0;
          const right = se.axis === 'right';
          let x, y, bwid, hgt;
          if (stack) {
            x = cx - gw / 2;
            bwid = Math.max(1, gw - 3);
            const y0 = YL(acc);
            acc += v;
            const y1 = YL(acc);
            y = Math.min(y0, y1);
            hgt = Math.abs(y0 - y1);
          } else {
            const g = groupBarGeometry({
              cx: cx, gw: gw, bw: bw, si: si, v: v, min: right ? rmin : lmin,
              y: right ? YR : YL, width: Math.max(1, bw - 3), bottom: pad.t + ih
            });
            x = g.x; y = g.y; bwid = g.w; hgt = g.h;
          }
          const fill = barFill(se, i, si, grads, PALETTE[si % PALETTE.length]);
          const barAttr = opt.onBarClick ? ' data-bar-i="' + i + '"' : '';
          s += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bwid.toFixed(1) +
            '" height="' + Math.max(1, hgt).toFixed(1) + '" rx="2" fill="' + fill + '" opacity="' + (opt.barOpacity || 0.88) + '"' +
            barAttr + barTip(c, se, v, opt.yDigits,
              se.units ? (se.units[i] || '') : (se.unit != null ? se.unit : (opt.unit || ''))) + '/>';
          if (opt.dataLabels && !stack) {
            /* se.units：逐柱单位（物料小类的计量单位不一致时使用） */
            const unitTxt = opt.dataLabelUnit === false ? ''
              : (se.units ? (se.units[i] || '') : (se.unit != null ? se.unit : (opt.unit || '')));
            /* 柱顶标签默认画在柱子上方；需要同时显示折线标签时可切到柱内顶部，
               避免金额与百分比在柱顶附近互相压字。柱子太矮时仍回落到柱顶上方。 */
            const inside = !!opt.barLabelInside && hgt >= (opt.barLabelInsideMin || 26);
            s += '<text x="' + (x + bwid / 2).toFixed(1) + '" y="' +
              (inside ? y + (opt.barLabelInsideOffset || 15)
                : y - (opt.barLabelGap == null ? 5 : opt.barLabelGap)).toFixed(1) +
              '" text-anchor="middle" font-size="' + (inside ? (opt.barLabelSize || 10) : (opt.barLabelOutsideSize || 11)) + '" fill="' +
              (inside ? (opt.barLabelInsideColor || '#FFFFFF') : (opt.labelColor || '#7FE7FF')) + '">' +
              esc(fmt(v, opt.yDigits == null ? 0 : opt.yDigits)) + esc(unitTxt) + '</text>';
          }
        });
        /* 柱顶合计标签（如堆叠柱的「984.88万元」） */
        if (opt.categoryTopLabels && opt.categoryTopLabels[i] != null) {
          const topV = stack ? acc : barsL.reduce(function (m, se) { return Math.max(m, se.data[i] || 0); }, lmin);
          const topGap = opt.topLabelOffset == null ? 6 : opt.topLabelOffset;
          const topY = YL(topV);
          s += '<text x="' + cx.toFixed(1) + '" y="' + (topY - topGap).toFixed(1) +
            '" text-anchor="middle" font-size="' + (opt.topLabelSize || 11) + '" fill="' + (opt.labelColor || '#7FE7FF') + '">' +
            esc(opt.categoryTopLabels[i]) + '</text>';
        }
        if (rotate) {
          /* 类目名长（如「土木公司总部」）时斜置，避免横向压成一串；rotateX 为正 → 逆时针倾斜 */
          s += '<text x="' + cx.toFixed(1) + '" y="' + (pad.t + ih + 12).toFixed(1) + '" text-anchor="end" font-size="' +
            (opt.xSize || 11) + '" fill="' +
            (opt.xColor || '#666') + '" transform="rotate(-' + rotate + ' ' + cx.toFixed(1) + ' ' +
            (pad.t + ih + 12).toFixed(1) + ')">' + esc(String(c).slice(0, 14)) + '</text>';
        } else {
          /* xStagger：水平分类名过多时上下错开两行，仍保持水平朝向且不互相挤压 */
          const lxY = hasSub ? h - 25 : (opt.xStagger ? h - ((i % 2) ? 23 : 11) : h - 12);
          s += '<text x="' + cx.toFixed(1) + '" y="' + lxY + '" text-anchor="middle" font-size="' +
            (opt.xSize || 11) + '" fill="' +
            (opt.xColor || '#666') + '">' + esc(String(c).slice(0, 7)) + '</text>';
          if (hasSub && opt.categorySubLabels[i] != null) {
            s += '<text x="' + cx.toFixed(1) + '" y="' + (h - 8) + '" text-anchor="middle" font-size="10" fill="#999">' +
              esc(opt.categorySubLabels[i]) + '</text>';
          }
        }
      });
      s = drawLineSeries(s, data.categories, lines, {
        /* 折线允许 null（如使用率首档没有上一级，不算转化率）：断开而不是落到 0 */
        x: function (i) { return pad.l + band * i + band / 2; },
        y: function (se, v) { return YR(v); },
        defaultColor: '#F59A23', lineWidth: 2, breakOnNull: true,
        dotR: 3.5, dotFill: '#fff', dotStroke: 2,
        tipUnit: function (se) { return se.unit != null ? se.unit : (opt.y2Unit || ''); },
        labels: showLine,
        labelDigits: function () { return opt.lineLabelDigits == null ? 1 : opt.lineLabelDigits; },
        labelUnit: opt.lineLabelUnit == null ? '' : opt.lineLabelUnit,
        labelEvery: opt.lineLabelEvery, labelOffset: opt.lineLabelOffset,
        labelSize: opt.lineLabelSize, labelColor: opt.lineLabelColor, labelPaint: true
      });
      const gd = grads.defs();
      if (gd) s = s.replace('>', '><defs>' + gd + '</defs>');
      s += '</svg>';
      render(el, s);
      if (opt.onBarClick) {
        el.style.cursor = 'pointer';
        el.onclick = function (e) {
          const bar = e.target && e.target.closest ? e.target.closest('[data-bar-i]') : null;
          if (bar) opt.onBarClick(+bar.getAttribute('data-bar-i'));
        };
      } else {
        el.style.cursor = '';
        el.onclick = null;
      }
    });
  };

  /* ============================================================
     环状图（支持扇区点击）
     ============================================================ */
  D.donutChart = function (el, rows, opt) {
    opt = opt || {};
    autoRedraw(el, function () {
      const w = Math.max(220, el.clientWidth || 320);
      const h = opt.height || 220;
      const legend = !!opt.legend;
      const cx = opt.center === 'right' ? w * 0.72 : (legend ? w * 0.34 : w / 2), cy = h / 2;
      const R = Math.min(cx - 10, h / 2 - 10);
      const r = R * (opt.hole || 0.62);
      const total = rows.reduce(function (a, x) { return a + x.value; }, 0) || 1;
      let a0 = -Math.PI / 2;
      let s = svgOpen(w, h);
      const donutHit = function (row) {
        if (!opt.clickable) return '';
        return ' data-donut="' + esc(row.key || row.name) + '" tabindex="0" role="button" ' +
          'aria-label="' + esc(row.name + ' ' + fmt(row.value, opt.digits) + (opt.unit || '') +
            '，点击查看明细') + '" style="cursor:pointer"';
      };
      rows.forEach(function (row, i) {
        const sweep = row.value / total * Math.PI * 2;
        const a1 = a0 + sweep;
        const color = row.color || PALETTE[i % PALETTE.length];
        const attrs = ' fill="' + color + '" opacity="0.9"' + donutHit(row) +
          tip('<b>' + esc(row.name) + '</b><br/>' + fmt(row.value, opt.digits) + (opt.unit || '') +
            '（' + (row.value / total * 100).toFixed(1) + '%）');
        /* 值为 0 的扇区不画（起止点重合会画出零面积路径） */
        if (sweep > 0.0001) {
          if (sweep >= Math.PI * 2 - 0.0001) {
            /* 单段占满整圆：SVG 的 A 命令在起止点重合时不绘制，必须用圆环描边 */
            s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + ((R + r) / 2).toFixed(1) + '" fill="none" stroke="' +
              color + '" stroke-width="' + (R - r).toFixed(1) + '" opacity="0.9"' + donutHit(row) +
              tip('<b>' + esc(row.name) + '</b><br/>' + fmt(row.value, opt.digits) + (opt.unit || '') + '（100.0%）') + '/>';
          } else {
            const large = sweep > Math.PI ? 1 : 0;
            const x0 = cx + R * Math.cos(a0), y0 = cy + R * Math.sin(a0);
            const x1 = cx + R * Math.cos(a1), y1 = cy + R * Math.sin(a1);
            const x2 = cx + r * Math.cos(a1), y2 = cy + r * Math.sin(a1);
            const x3 = cx + r * Math.cos(a0), y3 = cy + r * Math.sin(a0);
            s += '<path d="M' + x0.toFixed(1) + ',' + y0.toFixed(1) + ' A' + R + ',' + R + ' 0 ' + large + ' 1 ' +
              x1.toFixed(1) + ',' + y1.toFixed(1) + ' L' + x2.toFixed(1) + ',' + y2.toFixed(1) + ' A' + r + ',' + r +
              ' 0 ' + large + ' 0 ' + x3.toFixed(1) + ',' + y3.toFixed(1) + ' Z"' + attrs + '/>';
          }
        }
        a0 = a1;
      });
      if (opt.centerText) {
        s += '<text x="' + cx + '" y="' + (cy - 3) + '" text-anchor="middle" font-size="12" fill="#999">' + esc(opt.centerText) + '</text>';
        s += '<text x="' + cx + '" y="' + (cy + 19) + '" text-anchor="middle" font-size="18" font-weight="700" fill="#333">' + esc(opt.centerValue || '') + '</text>';
      }
      if (legend && rows.length) {
        /* 横向空间足够时在环图右侧画图例，不改变容器高度 */
        const lx = Math.min(w - 8, cx + R + 26);
        const lh = 20;
        const top = Math.max(10, (h - rows.length * lh) / 2 + 10);
        rows.forEach(function (row, i) {
          const color = row.color || PALETTE[i % PALETTE.length];
          const y = top + i * lh;
          s += '<rect x="' + lx + '" y="' + (y - 8) + '" width="10" height="10" rx="2" fill="' + color + '"/>' +
            '<text x="' + (lx + 16) + '" y="' + (y + 1) + '" font-size="11" fill="#666">' +
            esc(row.name) + '</text>';
        });
      }
      s += '</svg>';
      render(el, s);
    });
  };

  /* ============================================================
     漏斗
     ============================================================ */
  D.funnelChart = function (el, rows, opt) {
    opt = opt || {};
    autoRedraw(el, function () {
      const w = Math.max(300, el.clientWidth || 600);
      const h = opt.height || 150;
      const n = rows.length || 1;
      const gap = 8, bw = (w - gap * (n - 1)) / n;
      const max = Math.max.apply(null, rows.map(function (r) { return r.value; }).concat([1]));
      let s = svgOpen(w, h);
      rows.forEach(function (r, i) {
        const x = i * (bw + gap);
        const bh = Math.max(6, r.value / max * (h - 46));
        const y = 28 + (h - 46 - bh);
        s += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) +
          '" rx="3" fill="url(#funnelGrad)" opacity="0.9"' +
          tip('<b>' + esc(r.name) + '</b><br/>笔数：' + fmt(r.value, 0) + '<br/>转化：' + fmt(r.rate, 1) + '%') + '/>';
        s += '<text x="' + (x + bw / 2).toFixed(1) + '" y="18" text-anchor="middle" font-size="12" fill="#666">' + esc(r.name) + '</text>';
        s += '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (y - 6).toFixed(1) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#008EE0">' + esc(fmt(r.value, 0)) + '</text>';
        s += '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (h - 6) + '" text-anchor="middle" font-size="11" fill="#999">' + esc(fmt(r.rate, 1)) + '%</text>';
      });
      s = s.replace('<svg ', '<svg ><defs><linearGradient id="funnelGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#69C0FF"/><stop offset="100%" stop-color="#008EE0"/></linearGradient></defs>');
      s += '</svg>';
      render(el, s);
    });
  };

  /* ============================================================
     简化地图热力（省份网格近似示意）
     ============================================================ */
  /* 省名碰撞布局：焦点与采购额较高省份优先，密集区域自动错位，仍无法容纳时省略低优先级标签 */
  function provinceLabelLayout(CM, map, opt, tx, ty, k, w, h) {
    const focus = opt.focus || '';
    const fontSize = opt.labelSize || 9;
    const list = CM.provinces.filter(function (p) { return !!p.short; }).slice().sort(function (a, b) {
      if (a.short === focus) return -1;
      if (b.short === focus) return 1;
      return (map[b.short] || 0) - (map[a.short] || 0);
    });
    const placed = [], out = [];
    list.forEach(function (p) {
      if (focus && p.short !== focus && opt.focusLabelsOnly) return;
      const fs = p.short === focus ? fontSize + 1 : fontSize;
      const tw = textW(p.short, fs) + 5, th = fs + 4;
      const offsets = [[0, 0], [0, -10], [0, 10], [-8, -6], [8, 6], [-10, 0], [10, 0], [0, -16], [0, 16]];
      let chosen = null;
      for (let i = 0; i < offsets.length; i++) {
        const x = tx + p.cx * k + offsets[i][0], y = ty + p.cy * k + offsets[i][1];
        const box = [x - tw / 2, y - th / 2, x + tw / 2, y + th / 2];
        if (box[0] < 1 || box[2] > w - 1 || box[1] < 1 || box[3] > h - 1) continue;
        const hit = placed.some(function (b) {
          return !(box[2] + 2 < b[0] || box[0] - 2 > b[2] || box[3] + 2 < b[1] || box[1] - 2 > b[3]);
        });
        if (!hit) { chosen = { x: x, y: y, box: box }; break; }
      }
      if (!chosen) return;
      placed.push(chosen.box);
      out.push({ short: p.short, x: chosen.x, y: chosen.y, fs: fs, focus: p.short === focus });
    });
    return out;
  }

  D.mapChart = function (el, rows, opt) {
    opt = opt || {};
    const CM = D.chinaMap;
    if (!CM) { render(el, ''); return; }
    const VB = CM.viewBox.split(' ');
    const VW = +VB[2], VH = +VB[3];

    autoRedraw(el, function () {
      /* 始终按容器当前宽高重算，不使用首次绘制时传入的固定高度 */
      const w = Math.max(240, Math.round(el.clientWidth || 520));
      const h = Math.max(160, Math.round(el.clientHeight || opt.height || (w * VH / VW)));
      /* 地图原始坐标（VW×VH）等比缩放到容器内（仅留很小内边距），居中 */
      const inset = opt.inset == null ? 4 : opt.inset;
      const k = Math.min(Math.max(1, w - inset * 2) / VW, Math.max(1, h - inset * 2) / VH) * (opt.zoom || 1);
      const tx = (w - VW * k) / 2, ty = (h - VH * k) / 2;
      const map = {};
      (rows || []).forEach(function (r) {
        map[r.name] = (map[r.name] || 0) + r.value;
      });
      const vals = Object.keys(map).map(function (m) { return map[m]; });
      const max = Math.max.apply(null, vals.concat([1]));
      const min = Math.min.apply(null, vals.concat([0]));

      let s = svgOpen(w, h);
      s += '<defs>' +
        '<filter id="scrMapGlow" x="-25%" y="-25%" width="150%" height="150%">' +
        '<feGaussianBlur stdDeviation="6" result="b"/>' +
        '<feMerge><feMergeNode in="b"/><feMergeNode in="b"/></feMerge></filter>' +
        '<linearGradient id="scrMapFill" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="#2A4674"/><stop offset="100%" stop-color="#16294A"/></linearGradient>' +
        '</defs>';
      s += '<g transform="translate(' + tx.toFixed(1) + ',' + ty.toFixed(1) + ') scale(' + k.toFixed(4) + ')">';

      /* 底层：发光轮廓 */
      s += '<g filter="url(#scrMapGlow)" opacity="0.5">';
      CM.provinces.forEach(function (p) {
        s += '<path d="' + p.d + '" fill="#2E6FA8" stroke="none"/>';
      });
      s += '</g>';

      /* 省面：heat 模式下颜色深浅与采购额线性挂钩（金额越高蓝色越深越饱和）；
         焦点省份只叠加描边与光晕，不覆盖金额色阶 */
      const focus = opt.focus || '';
      const heat = !!opt.heat;
      CM.provinces.forEach(function (p) {
        const v = map[p.short];
        const isFocus = !!focus && p.short === focus;
        let fill = 'url(#scrMapFill)';
        let opacity = 0.95;
        let stroke = '#3E85B8';
        let sw = (1 / k).toFixed(2);
        if (heat) {
          if (v) {
            const t = max === min ? 1 : (v - min) / (max - min);
            /* 低值偏灰蓝 → 高值深蓝，色深与金额同向 */
            const r = Math.round(22 + t * 22), g = Math.round(50 + t * 74), b = Math.round(88 + t * 147);
            fill = 'rgb(' + r + ',' + g + ',' + b + ')';
          } else {
            fill = 'rgb(19,46,81)';
          }
          opacity = isFocus ? 1 : 0.94;
          stroke = isFocus ? '#DDF8FF' : '#3C78AE';
          sw = isFocus ? Math.max(1.2, 1.5 / k) : (1 / k).toFixed(2);
        } else {
          if (v) {
            const t = max === min ? 1 : (v - min) / (max - min);
            fill = 'rgba(24,64,120,' + (0.36 + t * 0.30).toFixed(2) + ')';
          }
          if (isFocus) fill = 'rgba(46,160,240,0.95)';
          stroke = focus ? (isFocus ? '#BFEBFF' : '#3C6E9C') : '#3E85B8';
          opacity = focus && !isFocus ? 0.7 : 0.95;
        }
        s += '<path d="' + p.d + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' +
          sw + '" stroke-linejoin="round" opacity="' + opacity + '"' +
          tip('<b>' + esc(p.name) + '</b><br/>' + esc(opt.valueLabel || '项目数') + '：' +
            fmt(v || 0, opt.digits == null ? 0 : opt.digits) + esc(opt.unit || '个')) + '/>';
      });
      s += '</g>';

      /* 焦点省份的微弱光晕：位置随轮跳移动，不使用无业务含义的椭圆旋转元素 */
      if (focus && opt.focusGlow) {
        const f = CM.provinces.filter(function (p) { return p.short === focus; })[0];
        if (f) {
          const fx = tx + f.cx * k, fy = ty + f.cy * k;
          s += '<circle cx="' + fx.toFixed(1) + '" cy="' + fy.toFixed(1) + '" r="13" fill="rgba(76,201,255,0.10)" stroke="rgba(126,224,255,0.34)" stroke-width="1"/>';
          s += '<circle cx="' + fx.toFixed(1) + '" cy="' + fy.toFixed(1) + '" r="4" fill="rgba(177,241,255,0.62)"/>';
        }
      }

      /* 省名（画在缩放组外，焦点与高采购额省份优先，碰撞时自动错位 / 省略） */
      if (opt.labels !== false) {
        provinceLabelLayout(CM, map, opt, tx, ty, k, w, h).forEach(function (L) {
          s += '<text x="' + L.x.toFixed(1) + '" y="' + L.y.toFixed(1) +
            '" text-anchor="middle" font-size="' + L.fs + '" fill="' +
            (L.focus ? '#E4FAFF' : 'rgba(148,181,207,0.82)') + '"' +
            (L.focus ? ' font-weight="700" paint-order="stroke" stroke="#06213D" stroke-width="3"' : '') +
            ' pointer-events="none">' + esc(L.short) + '</text>';
        });
      }

      /* 项目定位标签 */
      if (focus && opt.marker) {
        const f = CM.provinces.filter(function (p) { return p.short === focus; })[0];
        if (f) {
          const mx = tx + f.cx * k, my = ty + f.cy * k;
          const tw = Math.max(96, String(opt.marker).length * 11 + 16);
          s += '<rect x="' + (mx - tw / 2).toFixed(1) + '" y="' + (my - 9).toFixed(1) + '" width="' + tw +
            '" height="18" rx="2" fill="#2F80ED" stroke="#BFEBFF" stroke-width="1"/>' +
            '<text x="' + mx.toFixed(1) + '" y="' + (my + 4).toFixed(1) + '" text-anchor="middle" font-size="11" ' +
            'fill="#FFFFFF" pointer-events="none">' + esc(String(opt.marker).slice(0, 14)) + '</text>';
        }
      }
      s += '</svg>';
      render(el, s);
    });
  };

  /* ============================================================
     截图基准配色（局驾驶舱）
     ============================================================ */
  D.C = {
    blue: '#2F80ED', green: '#34A853', orange: '#FB923C', red: '#EA4335',
    navy: '#1F4E79', line: '#D0021B', area: '#7FC8F1', areaLine: '#0093E5',
    series: ['#4285F4', '#34A853', '#1F4E79', '#FB923C', '#EA4335', '#9B51E0', '#2D9CDB']
  };

  /* ============================================================
     饼图（带引线与彩色标签）
     ============================================================ */
  D.pieChart = function (el, rows, opt) {
    opt = opt || {};
    autoRedraw(el, function () {
      /* minW：极小环图（如 1/3 窄卡内的双环）可放宽最小画布宽度，默认仍为 300 */
      const w = Math.max(opt.minW || 300, el.clientWidth || 420);
      const h = opt.height || 300;
      const total = rows.reduce(function (a, r) { return a + (r.value || 0); }, 0) || 1;
      const cx = w * (opt.cx || 0.46), cy = h / 2;
      /* 默认两侧各留 110px 放引线标签；labels:false 时改由外部图例承担，
         insideLabels 时标签画在扇区内部，两者都只需留 20px；opt.margin 可自定义留白 */
      const margin = (opt.labels === false || opt.insideLabels) ? 20 : (opt.margin || 110);
      const R = Math.max(50, Math.min(cx - margin, w - cx - margin, h / 2 - 14, opt.r || 999));
      const inner = opt.hole ? R * opt.hole : 0;
      const P = function (a, rr) { return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]; };
      /* labelMax：标签里过长的类目名截断为「前 N 字 + …」（悬停 tooltip 仍显示全名；不传则原样显示） */
      const labelText = function (name) {
        const str = String(name == null ? '' : name);
        return opt.labelMax && str.length > opt.labelMax ? str.slice(0, opt.labelMax) + '…' : str;
      };
      let a0 = -Math.PI / 2;
      let s = svgOpen(w, h);
      const positive = rows.filter(function (r) { return (r.value || 0) > 0; });
      /* 只有一个有效扇区时，A 命令起止点重合不会绘制；饼图 / 环图直接用整圆 */
      if (positive.length === 1) {
        const only = positive[0];
        const color = only.color || D.C.series[0];
        const tipTxt = tip('<b>' + esc(only.name) + '</b><br/>' + fmt(only.value, opt.digits) +
          (opt.unit || '') + '（100.00%）');
        if (inner) {
          s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + ((R + inner) / 2).toFixed(1) +
            '" fill="none" stroke="' + color + '" stroke-width="' + (R - inner).toFixed(1) + '"' + tipTxt + '/>';
        } else {
          s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + R.toFixed(1) + '" fill="' + color + '"' + tipTxt + '/>';
        }
        s += '</svg>';
        render(el, s);
        return;
      }
      const labels = { left: [], right: [] };
      const inside = [];
      rows.forEach(function (r, i) {
        const frac = (r.value || 0) / total;
        const a1 = a0 + frac * Math.PI * 2;
        const color = r.color || D.C.series[i % D.C.series.length];
        const large = (a1 - a0) > Math.PI ? 1 : 0;
        const p0 = P(a0, R), p1 = P(a1, R);
        const tipTxt = tip('<b>' + esc(r.name) + '</b><br/>' + fmt(r.value, opt.digits) + (opt.unit || '') +
          '（' + (frac * 100).toFixed(2) + '%）');
        if (inner) {
          const q0 = P(a1, inner), q1 = P(a0, inner);
          s += '<path d="M' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) +
            ' A' + R + ' ' + R + ' 0 ' + large + ' 1 ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) +
            ' L' + q0[0].toFixed(1) + ' ' + q0[1].toFixed(1) + ' A' + inner + ' ' + inner + ' 0 ' + large + ' 0 ' +
            q1[0].toFixed(1) + ' ' + q1[1].toFixed(1) + ' Z" fill="' + color + '" stroke="#FFF" stroke-width="1.5"' + tipTxt + '/>';
        } else {
          s += '<path d="M' + cx + ' ' + cy + ' L' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) +
            ' A' + R + ' ' + R + ' 0 ' + large + ' 1 ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) +
            ' Z" fill="' + color + '" stroke="#FFF" stroke-width="1.5"' + tipTxt + '/>';
        }
        /* 引线 + 标签（先收集，最后统一做纵向去重叠） */
        const am = (a0 + a1) / 2;
        /* 扇区内标签（opt.insideLabels）：类目名 + 金额 + 占比画在扇区内部，窄卡片不放引线标签 */
        if (opt.insideLabels && frac >= (opt.insideMin == null ? 0.08 : opt.insideMin)) {
          inside.push({ name: r.name, value: r.value || 0, frac: frac,
            x: cx + Math.cos(am) * R * (opt.insideRadius || 0.62),
            y: cy + Math.sin(am) * R * (opt.insideRadius || 0.62) });
        }
        const e0 = P(am, R + 2), e1 = P(am, R + 16);
        labels[Math.cos(am) >= 0 ? 'right' : 'left'].push({
          color: color, name: r.name, frac: frac, value: r.value,
          ax: e0[0], ay: e0[1], ly: e1[1], side: Math.cos(am) >= 0 ? 'right' : 'left'
        });
        a0 = a1;
      });
      /* 两侧标签各自按 y 排序后强制最小间距，再画引线与文字（labels:false / insideLabels 时不画） */
      if (opt.labels !== false && !opt.insideLabels) ['left', 'right'].forEach(function (side) {
        const list = labels[side].sort(function (a, b) { return a.ly - b.ly; });
        /* 三行紧凑标签（labelStack）的下两行文字落在 ly 之后约 26px，底部留白相应加大，避免压出画布 */
        const gap = opt.labelGap || 30, top = 16, bottom = h - (opt.labelStack ? 32 : 16);
        const labelSize = opt.labelSize || 11;
        let prev = -1e9;
        list.forEach(function (L) {
          L.ly = Math.max(L.ly, prev + gap, top);
          prev = L.ly;
        });
        /* 底部越界则整体上推 */
        for (let i = list.length - 1; i >= 0; i--) {
          if (list[i].ly > bottom) list[i].ly = bottom - (list.length - 1 - i) * gap;
          else break;
        }
        list.forEach(function (L) {
          /* 文字紧贴饼图两侧排布：左列右对齐、右列左对齐，避免浪费画布宽度 */
          const tx = side === 'right' ? cx + R + 8 : cx - R - 8;
          const anchor = side === 'right' ? 'start' : 'end';
          const elbow = side === 'right' ? tx - 6 : tx + 6;
          const valTxt = fmt(L.value, opt.digits) + (opt.unit || '');
          const pctTxt = (L.frac * 100).toFixed(2) + '%';
          s += '<polyline points="' + L.ax.toFixed(1) + ',' + L.ay.toFixed(1) + ' ' + elbow + ',' + L.ly.toFixed(1) +
            ' ' + tx + ',' + L.ly.toFixed(1) + '" fill="none" stroke="' + L.color + '" stroke-width="1"/>';
          if (opt.labelStack) {
            /* 三行紧凑标注：名称 / 金额 / 占比 —— 数值直接标在图上，适合窄卡片 */
            const pctStack = (L.frac * 100).toFixed(opt.pctDigits == null ? 1 : opt.pctDigits) + '%';
            s += '<text x="' + tx + '" y="' + (L.ly - 2).toFixed(1) + '" text-anchor="' + anchor + '" font-size="' +
              labelSize + '" fill="' + L.color + '">' + esc(labelText(L.name)) + '</text>';
            s += '<text x="' + tx + '" y="' + (L.ly + 12).toFixed(1) + '" text-anchor="' + anchor + '" font-size="' +
              labelSize + '" fill="' + L.color + '">' + esc(valTxt) + '</text>';
            s += '<text x="' + tx + '" y="' + (L.ly + 26).toFixed(1) + '" text-anchor="' + anchor + '" font-size="' +
              labelSize + '" fill="' + L.color + '">' + esc(pctStack) + '</text>';
          } else {
            s += '<text x="' + tx + '" y="' + (L.ly - 3).toFixed(1) + '" text-anchor="' + anchor + '" font-size="' + labelSize + '" fill="' +
              L.color + '">' + esc(labelText(L.name)) + '</text>';
            s += '<text x="' + tx + '" y="' + (L.ly + 11).toFixed(1) + '" text-anchor="' + anchor + '" font-size="' + labelSize + '" fill="' +
              L.color + '">' + esc(opt.labelValueFirst ? valTxt + ' · ' + pctTxt : pctTxt + ' (' + valTxt + ')') + '</text>';
          }
        });
      });
      inside.forEach(function (L) {
        const valTxt = fmt(L.value, opt.digits) + (opt.unit || '');
        const pctTxt = (L.frac * 100).toFixed(opt.pctDigits == null ? 1 : opt.pctDigits) + '%';
        const fs = opt.insideLabelSize || 10;
        const x = L.x.toFixed(1);
        s += '<text x="' + x + '" y="' + (L.y - 9).toFixed(1) + '" text-anchor="middle" font-size="' + (fs + 1) +
          '" font-weight="600" fill="#FFFFFF">' + esc(labelText(L.name)) + '</text>';
        s += '<text x="' + x + '" y="' + (L.y + 5).toFixed(1) + '" text-anchor="middle" font-size="' + fs +
          '" fill="#FFFFFF">' + esc(valTxt) + '</text>';
        s += '<text x="' + x + '" y="' + (L.y + 19).toFixed(1) + '" text-anchor="middle" font-size="' + fs +
          '" fill="#FFFFFF">' + esc(pctTxt) + '</text>';
      });
      s += '</svg>';
      render(el, s);
    });
  };

  /* ============================================================
     分组柱 + 折线（双轴，带数据标签）
     series: [{name, data, type:'bar'|'line', color, color2, axis:'left'|'right', unit}]
     ============================================================ */
  D.comboChart = function (el, data, opt) {
    opt = opt || {};
    autoRedraw(el, function () {
      const w = Math.max(360, el.clientWidth || 900);
      const rotate = opt.rotateX || 0;
      const h = opt.height || 300;
      const split = splitSeries(data.series);
      const bars = split.bars, lines = split.lines;
      const left = bars.filter(function (s) { return s.axis !== 'right'; });
      const right = bars.filter(function (s) { return s.axis === 'right'; });
      /* 右轴量程要同时看「右轴柱」和「右轴折线」：此前只看右轴柱，
         若折线单独用右轴（如 资产周转情况的周转次数线）→ rmax 回落为 1，
         所有 >1 的点 Y 坐标为负 → 越出 viewBox，再叠加 .dsc-chart svg{overflow:visible}
         就被原样画到整页上（斜穿页签条与区块标题） */
      const rightLines = lines.filter(function (s) { return s.axis === 'right'; });
      /* yMax：压缩左轴，把柱子往下压；y2Max：收紧右轴，把折线往上飘，
         两者共同保证折线在柱顶上方留出距离 */
      const tL = axisTicks(0, opt.yMax != null ? opt.yMax : seriesMax(left.length ? left : bars), 5);
      const rightPool = right.length ? right : rightLines;
      const tR = rightPool.length ? axisTicks(0, opt.y2Max != null ? opt.y2Max : seriesMax(rightPool), 5) : null;
      /* 刻度文字的预留宽度按「实际最长的一条」算：右轴刻度从 w-pad.r+8 起画、左轴刻度在 pad.l-8 处右对齐，
         pad 小于文字宽度时文字会落到 viewBox 之外（svg{overflow:visible} 会把它画到整页上） */
      const chars = function (list, digits, unit) {
        return list.reduce(function (a, t) {
          return Math.max(a, textW(fmt(t, digits) + (unit || '')));
        }, 0);
      };
      const y1w = chars(tL, opt.yDigits == null ? 0 : opt.yDigits, opt.yUnit);
      const y2w = tR ? chars(tR, 0, opt.y2Unit) : 0;
      const pad = { t: opt.padT == null ? 26 : opt.padT,
        r: Math.max(opt.padR || 46, y2w ? 12 + y2w : 0),
        b: opt.padB || (rotate ? 74 : 40),
        l: Math.max(opt.padL || 52, 14 + y1w) };
      const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
      const lmax = tL[tL.length - 1] || 1, rmax = tR ? tR[tR.length - 1] || 1 : 1;
      const YL = function (v) { return pad.t + ih - (v / lmax) * ih; };
      const YR = function (v) { return pad.t + ih - (v / rmax) * ih; };
      const n = data.categories.length;
      const band = iw / n;
      const gw = Math.min(band * 0.6, 26 * bars.length);
      const bw = bars.length ? gw / bars.length : 0;
      const showLabel = opt.dataLabels !== false;
      const showLineLabel = opt.lineLabels == null ? showLabel : opt.lineLabels;
      const clickable = !!opt.clickable;
      const activeIndex = opt.activeIndex == null ? -1 : +opt.activeIndex;
      /* 渐变按「系列 + 颜色」复用，ID 带本图前缀，避免同页多图串色 */
      const uid = chartUid();
      const grads = gradientCache(uid, 'g');
      let s = svgOpen(w, h);
      if (opt.yTitle) {
        s += '<text x="8" y="12" text-anchor="start" font-size="11" fill="#666">' +
          esc(opt.yTitle) + '</text>';
      }
      if (opt.y2Title) {
        s += '<text x="' + (w - 8) + '" y="12" text-anchor="end" font-size="11" fill="#666">' +
          esc(opt.y2Title) + '</text>';
      }
      s = drawYGrid(s, {
        ticks: tL, y: YL, x1: pad.l, x2: w - pad.r, labelX: pad.l - 8,
        digits: opt.yDigits == null ? 0 : opt.yDigits, unit: opt.yUnit, gridColor: '#EEF1F5'
      });
      if (tR) {
        /* 右轴刻度小数位可指定：右轴挂的是比率（如 1.32 次 / 8.31%）时固定 0 位会全被四舍五入成 0、1、2 */
        const rDig = opt.rDigits == null ? (rmax < 10 ? 1 : 0) : opt.rDigits;
        tR.forEach(function (t) {
          s += '<text x="' + (w - pad.r + 8) + '" y="' + (YR(t) + 4).toFixed(1) + '" font-size="11" fill="#999">' +
            esc(fmt(t, rDig)) + esc(opt.y2Unit || '') + '</text>';
        });
      }
      if (clickable) {
        /* 键盘热区：整列透明矩形作为可聚焦「按钮」，方向键在本图内切换，Enter / Space 触发下钻。
           tabindex 采用 roving：只有第一列是 0，其余 -1，Tab 进入图表只占一个停靠点。 */
        const ariaFor = function (c, i) {
          const parts = [];
          bars.concat(lines).forEach(function (se) {
            const v = se.data[i];
            if (v == null) return;
            parts.push(se.name + ' ' + fmt(v, 2) + (se.unit || ''));
          });
          return String(c) + (parts.length ? '：' + parts.join('，') : '') + '，按 Enter 下钻';
        };
        data.categories.forEach(function (c, i) {
          s += '<rect x="' + (pad.l + band * i).toFixed(1) + '" y="' + pad.t + '" width="' + band.toFixed(1) +
            '" height="' + ih.toFixed(1) + '" fill="transparent" data-combo-index="' + i +
            '" data-combo-nav="' + uid + '" role="button" tabindex="' + (i === 0 ? '0' : '-1') +
            '" aria-label="' + esc(ariaFor(c, i)) + '" style="cursor:pointer"/>';
        });
      }
      data.categories.forEach(function (c, i) {
        const cx2 = pad.l + band * i + band / 2;
        bars.forEach(function (se, si) {
          const v = se.data[i];
          if (v == null) return;
          const Y = se.axis === 'right' ? YR : YL;
          const g = groupBarGeometry({
            cx: cx2, gw: gw, bw: bw, si: si, v: v, y: Y,
            width: Math.max(3, bw - 4), bottom: pad.t + ih
          });
          const fill = barFill(se, i, si, grads, D.C.blue);
          s += '<rect x="' + g.x.toFixed(1) + '" y="' + g.y.toFixed(1) + '" width="' + g.w.toFixed(1) +
            '" height="' + Math.max(1, g.h).toFixed(1) + '" rx="1.5" fill="' + fill + '"' +
            (activeIndex >= 0 && activeIndex !== i ? ' opacity=".32"' : '') +
            (clickable ? ' data-combo-index="' + i + '" style="cursor:pointer"' : '') +
            barTip(c, se, v, opt.yDigits, se.unit || '', clickable ? '<br/>点击下钻' : '') + '/>';
          if (showLabel && v > 0) {
            /* 默认对 ≥10000 的数值自动折成「万」；但若轴本身就是「万元」，
               再折一次会出现「1.89万」（= 18,900 万元）这种反直觉读数 → barLabelRaw 关掉换算 */
            const lbl = opt.barLabelRaw ? fmt(v, opt.yDigits == null ? (v >= 100 ? 0 : 2) : opt.yDigits)
              : (v >= 10000 ? fmt(v / 10000, 2) + '万' : fmt(v, v >= 100 ? 0 : 2));
            s += '<text x="' + (g.x + g.w / 2).toFixed(1) + '" y="' + (g.y - 4).toFixed(1) +
              '" text-anchor="middle" font-size="' + (opt.barLabelSize || 10) + '" fill="#333">' +
              esc(lbl) + '</text>';
          }
        });
        if (rotate) {
          s += '<text x="' + cx2.toFixed(1) + '" y="' + (pad.t + ih + 12).toFixed(1) + '" text-anchor="end" font-size="11" fill="#666" ' +
            'transform="rotate(-' + rotate + ' ' + cx2.toFixed(1) + ' ' + (pad.t + ih + 12) + ')">' +
            esc(String(c).slice(0, 14)) + '</text>';
        } else {
          s += '<text x="' + cx2.toFixed(1) + '" y="' + (h - 14) + '" text-anchor="middle" font-size="11" fill="#666">' +
            esc(String(c)) + '</text>';
        }
      });
      const lineTop = opt.lineBandTop == null ? 0.94 : opt.lineBandTop;
      const lineBottom = opt.lineBandBottom == null ? 0.74 : opt.lineBandBottom;
      s = drawLineSeries(s, data.categories, lines, {
        x: function (i) { return pad.l + band * i + band / 2; },
        y: function (se, v) {
          if (se.axis === 'right') return YR(v);
          /* 均价线默认用独立标尺，映射到 opt.lineBandTop~Bottom 的窄带；
             参考图的均价线位于绘图区中上部，调用方可上移该窄带。 */
          const vals = se.data.filter(function (x) { return x != null; });
          const lmin = Math.min.apply(null, vals), lmax = Math.max.apply(null, vals);
          const t = (v - lmin) / ((lmax - lmin) || 1);
          const yy = pad.t + ih * (lineTop - t * (lineTop - lineBottom));
          /* 兜底夹取：任何折线点都不允许落到绘图区外（越界会被画到整页上） */
          return Math.max(pad.t - 1, Math.min(pad.t + ih + 1, yy));
        },
        defaultColor: D.C.line, lineWidth: 1.6, breakOnNull: false,
        dotR: 3, dotFill: 'color', dotStroke: 0,
        dotAttrs: function (i) {
          return clickable ? ' data-combo-index="' + i + '" style="cursor:pointer"' : '';
        },
        tipExtra: clickable ? '<br/>点击下钻' : '',
        labels: showLineLabel,
        labelDigits: function (v) { return opt.lineLabelDigits == null ? (v >= 100 ? 0 : 2) : opt.lineLabelDigits; },
        labelUnit: opt.lineLabelUnit || '',
        labelEvery: opt.lineLabelEvery, labelOffset: opt.lineLabelOffset,
        labelSize: opt.lineLabelSize, labelColor: opt.lineLabelColor, labelPaint: true
      });
      const gd = grads.defs();
      if (gd) s = s.replace('>', '><defs>' + gd + '</defs>');
      s += '</svg>';
      render(el, s);
    });
  };

  /* ============================================================
     迷你面积图（招采分析阶段卡）
     ============================================================ */
  D.areaMini = function (el, values, opt) {
    opt = opt || {};
    autoRedraw(el, function () {
      const w = Math.max(120, el.clientWidth || 220);
      const h = opt.height || 96;
      const pad = { t: 8, r: 8, b: 20, l: 32 };
      const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
      const max = Math.max.apply(null, values.concat([1])) * 1.08;
      const n = values.length;
      const X = function (i) { return pad.l + (n <= 1 ? iw / 2 : i * iw / (n - 1)); };
      const Y = function (v) { return pad.t + ih - v / max * ih; };
      const pts = values.map(function (v, i) { return X(i).toFixed(1) + ',' + Y(v).toFixed(1); }).join(' ');
      let s = svgOpen(w, h);
      [0, max / 2, max].forEach(function (t) {
        s += '<line x1="' + pad.l + '" y1="' + Y(t).toFixed(1) + '" x2="' + (w - pad.r) + '" y2="' + Y(t).toFixed(1) +
          '" stroke="#EEF1F5"/>';
        s += '<text x="' + (pad.l - 5) + '" y="' + (Y(t) + 3.5).toFixed(1) + '" text-anchor="end" font-size="9" fill="#999">' +
          esc(fmt(t, max < 10 ? 1 : 0)) + '</text>';
      });
      s += '<polygon points="' + pad.l + ',' + (pad.t + ih) + ' ' + pts + ' ' + (w - pad.r) + ',' + (pad.t + ih) +
        '" fill="' + (opt.fill || D.C.area) + '" opacity="0.9"/>';
      s += '<polyline points="' + pts + '" fill="none" stroke="' + (opt.color || D.C.areaLine) + '" stroke-width="1.2"/>';
      /* 分类标签只有 3 个（首/中/末），按分类位数摊开画，不能复用 X(i)——
         X 按数据点个数等分，两者个数不同会把标签挤在一起并溢出右边界 */
      const cats = opt.categories || [];
      if (cats.length) {
        const ANCHOR = ['start', 'middle', 'end'];
        [0, Math.floor((cats.length - 1) / 2), cats.length - 1].forEach(function (k, j) {
          if (cats[k] == null) return;
          const x = pad.l + (cats.length <= 1 ? iw / 2 : k * iw / (cats.length - 1));
          s += '<text x="' + x.toFixed(1) + '" y="' + (h - 5) + '" text-anchor="' + ANCHOR[j] +
            '" font-size="9" fill="#999">' + esc(cats[k]) + '</text>';
        });
      }
      s += '</svg>';
      render(el, s);
    });
  };

  /* ============================================================
     小环图（物资小类卡：灰色轨道 + 蓝色弧 + 中心百分比）
     ============================================================ */
  D.ringChart = function (el, pct, opt) {
    opt = opt || {};
    autoRedraw(el, function () {
      const size = opt.size || 100;
      const cx = size / 2, cy = size / 2, R = size / 2 - 8, r = R - 9;
      const pctNum = Math.max(0, Math.min(100, +pct || 0));
      const a1 = -Math.PI / 2 + pctNum / 100 * Math.PI * 2;
      const P = function (a, rr) { return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]; };
      const p0 = P(-Math.PI / 2, R), p1 = P(a1, R), p2 = P(a1, r), p3 = P(-Math.PI / 2, r);
      const large = pctNum > 50 ? 1 : 0;
      const col = opt.color || D.C.areaLine;
      let s = svgOpen(size, size);
      s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + ((R + r) / 2) + '" fill="none" stroke="#E4EAF2" stroke-width="' +
        (R - r) + '"/>';
      if (pctNum >= 99.999) {
        /* 100% 时 A 命令起止点重合不会绘制，必须用整圆描边 */
        s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + ((R + r) / 2) + '" fill="none" stroke="' + col +
          '" stroke-width="' + (R - r) + '"/>';
      } else {
        s += '<path d="M' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) + ' A' + R + ' ' + R + ' 0 ' + large + ' 1 ' +
          p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + ' L' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1) +
          ' A' + r + ' ' + r + ' 0 ' + large + ' 0 ' + p3[0].toFixed(1) + ' ' + p3[1].toFixed(1) + ' Z" fill="' + col + '"/>';
      }
      s += '<text x="' + cx + '" y="' + (cy + 6) + '" text-anchor="middle" font-size="15" font-weight="700" fill="' + col +
        '">' + pctNum.toFixed(2) + '%</text>';
      s += '</svg>';
      render(el, s);
    });
  };

  D.PALETTE = PALETTE;
})(window.APP);
