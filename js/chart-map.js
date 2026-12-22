/* ============================================================
   图表库 · 中国地图（热力 / 焦点光晕 / 省名碰撞避让 / 读屏数据表）
   自 charts.js 拆出；复用 charts.js 暴露的 D.__chartKit 内部工具
   ============================================================ */
window.APP = window.APP || {};

(function (D) {
  'use strict';
  const K = D.__chartKit;
  const esc = K.esc, fmt = K.fmt, textW = K.textW, svgOpen = K.svgOpen, tip = K.tip, srTable = K.srTable, render = K.render;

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

    /* 控制器与 ResizeObserver 只创建一次：焦点轮跳只更新数据并重绘，不重复创建观察器 */
    if (!el.__mapCtl) {
      const ctl = el.__mapCtl = {
        rows: [], opt: {}, w0: el.clientWidth, h0: el.clientHeight, rt: null, ro: null, paint: null
      };
      ctl.paint = function () {
      const rows = ctl.rows, opt = ctl.opt;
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

      let s = svgOpen(w, h, '全国各省采购额热力分布地图，颜色越深表示采购额越高，数据截至 ' +
        (D.dataSnapshot ? D.dataSnapshot.asOf : ''));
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
      const mapRows = (rows || []).slice().sort(function (a, b) { return b.value - a.value; });
      s += srTable((opt.valueLabel || '采购额') + '按省份分布（数据截至 ' +
        (D.dataSnapshot ? D.dataSnapshot.asOf : '') + '）', ['省份', (opt.valueLabel || '数值') + '（' + (opt.unit || '') + '）'],
        mapRows.map(function (r) { return [r.name, fmt(r.value || 0, opt.digits == null ? 0 : opt.digits)]; }));
      render(el, s);
      };
      if (typeof ResizeObserver !== 'undefined') {
        ctl.ro = new ResizeObserver(function () {
          if (Math.abs(el.clientWidth - ctl.w0) < 8 && Math.abs(el.clientHeight - ctl.h0) < 8) return;
          ctl.w0 = el.clientWidth;
          ctl.h0 = el.clientHeight;
          clearTimeout(ctl.rt);
          ctl.rt = setTimeout(function () { if (el.__mapCtl && el.__mapCtl.paint) el.__mapCtl.paint(); }, 120);
        });
        ctl.ro.observe(el);
      }
      if (D.onLeave) D.onLeave(function () {
        if (ctl.ro) { try { ctl.ro.disconnect(); } catch (e) { /* noop */ } ctl.ro = null; }
        if (ctl.rt) { clearTimeout(ctl.rt); ctl.rt = null; }
      });
    }
    el.__mapCtl.rows = rows || [];
    el.__mapCtl.opt = opt;
    el.__mapCtl.paint();
  };
})(window.APP);
