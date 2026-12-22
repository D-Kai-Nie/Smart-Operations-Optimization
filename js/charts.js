/* ============================================================
   智慧运营数据平台 · 纯 SVG 图表绘制（折线 / 柱状 / 组合 / 迷你面积；零依赖）
   ============================================================ */
window.APP = window.APP || {};

(function (D) {
  'use strict';

  /* 基础绘制工具由 chart-core.js 提供（D.__chartKit） */
  const K = D.__chartKit;
  const PALETTE = K.PALETTE, chartUid = K.chartUid, esc = K.esc, fmt = K.fmt;
  const axisTicks = K.axisTicks, textW = K.textW, svgOpen = K.svgOpen, tip = K.tip, srTable = K.srTable;
  const splitSeries = K.splitSeries, seriesValues = K.seriesValues, seriesExtent = K.seriesExtent, seriesMax = K.seriesMax;
  const gradientCache = K.gradientCache, drawYGrid = K.drawYGrid, groupBarGeometry = K.groupBarGeometry;
  const barFill = K.barFill, barTip = K.barTip, drawLineSeries = K.drawLineSeries;
  const autoRedraw = K.autoRedraw, render = K.render;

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
      let s = svgOpen(w, h, opt.ariaLabel);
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
      const barDigits = opt.tipDigits != null ? opt.tipDigits : (opt.yDigits == null ? 0 : opt.yDigits);
      s += srTable(opt.ariaLabel || '柱状图数据表', ['分类'].concat(data.series.map(function (se) { return se.name || '数值'; })),
        data.categories.map(function (c, i) {
          return [String(c)].concat(data.series.map(function (se) {
            return fmt(se.data[i] || 0, barDigits) + (se.unit != null ? se.unit : (opt.unit || ''));
          }));
        }));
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

  /* 供拆分后的 chart-map.js 复用的内部绘图工具（非公开 API） */
  D.PALETTE = PALETTE;
})(window.APP);
