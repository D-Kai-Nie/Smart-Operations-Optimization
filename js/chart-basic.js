/* ============================================================
   图表库 · 基础图（环状图 / 漏斗 / 饼图 / 小环图）
   自 charts.js 拆出；复用 D.__chartKit 内部工具与 D.C 配色
   ============================================================ */
window.APP = window.APP || {};

(function (D) {
  'use strict';
  const K = D.__chartKit;
  const esc = K.esc, fmt = K.fmt, textW = K.textW, svgOpen = K.svgOpen, tip = K.tip, render = K.render;
  const autoRedraw = K.autoRedraw, PALETTE = K.PALETTE;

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

})(window.APP);
