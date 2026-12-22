/* ============================================================
   F2 局驾驶舱 · 采购榜单数据与列渲染
   自 view-cockpit-overview.js 拆出：三个榜单 100 条名称扩展、行数据、TOP 口径、列 HTML、下钻跳转
   ============================================================ */
window.APP = window.APP || {};

(function (D) {
  'use strict';
  const esc = D.esc;
  const medal = D.ckUI.medal;

  /* ---------- 采购榜单 ---------- */
  const BOARD = [
    { key: 'project', name: '项目履约情况', col: '项目名称' },
    { key: 'supplier', name: '供应商履约情况', col: '供应商名称' },
    { key: 'material', name: '物料品类采购金额', col: '物料小类' }
  ];
  const BOARD_NAMES = {};

  /* 三个榜单各补足 100 条演示数据：前段保留项目 / 分供商 / 物料真实名称，
     后段按城市 + 业态、城市 + 供应商类型、物料 + 规格扩展，保证 TOP 调整有足够行可展示。 */
  function boardNames(kind) {
    if (BOARD_NAMES[kind]) return BOARD_NAMES[kind];
    const seen = {};
    const push = function (arr, n) { if (n && !seen[n] && arr.length < 100) { seen[n] = 1; arr.push(n); } };
    const names = [];
    if (kind === 'project') {
      D.projects.forEach(function (p) { push(names, p.name); });
      const places = ['济南', '青岛', '上海', '南京', '杭州', '合肥', '武汉', '长沙', '成都', '重庆',
        '西安', '广州', '深圳', '北京', '天津', '郑州', '南昌', '昆明', '贵阳', '南宁',
        '海口', '厦门', '苏州', '宁波', '温州', '沈阳', '大连', '长春', '哈尔滨', '兰州',
        '西宁', '银川', '乌鲁木齐', '太原', '石家庄', '呼和浩特'];
      const themes = ['城市更新', '产业园区', '市政道路', '轨道交通', '医疗卫生', '教育配套',
        '安置房', '净水厂', '科创中心', '物流基地'];
      for (let i = 0; names.length < 100 && i < 1000; i++) {
        push(names, places[i % places.length] + themes[Math.floor(i / places.length) % themes.length] + '项目');
      }
    } else if (kind === 'supplier') {
      D.suppliers.forEach(function (s) { push(names, s.name); });
      const cities = ['济南', '青岛', '上海', '南京', '杭州', '合肥', '武汉', '长沙', '成都', '重庆',
        '西安', '广州', '深圳', '北京', '天津', '郑州', '南昌', '昆明', '贵阳', '南宁',
        '海口', '厦门', '苏州', '宁波', '温州', '沈阳', '大连', '长春', '哈尔滨', '兰州'];
      const kinds = ['建设工程', '供应链管理', '贸易', '材料科技', '劳务', '装饰工程'];
      for (let i = 0; names.length < 100 && i < 1000; i++) {
        push(names, cities[i % cities.length] + kinds[Math.floor(i / cities.length) % kinds.length] + '有限公司');
      }
    } else {
      D.material.small.forEach(function (m) { push(names, m); });
      const specs = ['HRB400E', 'C30', 'P.O42.5', 'YJV-4×25', 'Q235B', 'Φ8', 'Φ10', 'Ⅰ级'];
      for (let i = 0; names.length < 100 && i < 1000; i++) {
        push(names, D.material.small[i % D.material.small.length] + '（' + specs[Math.floor(i / D.material.small.length) % specs.length] + '）');
      }
    }
    BOARD_NAMES[kind] = names.slice(0, 100);
    return BOARD_NAMES[kind];
  }

  function boardRows(kind) {
    return boardNames(kind).map(function (n, i) {
      return { name: n, value: D.round(27.84 - i * 0.18, 2) };
    });
  }

  function boardJump(kind, name) {
    const range = D.defaultRange;
    if (kind === 'project') {
      D.nav('report', { ds: 'material', view: 'detail', project: name, start: range[0], end: range[1] });
    } else if (kind === 'supplier') {
      D.nav('report', { ds: 'supplier', tab: 'cooperation', name: name, start: range[0], end: range[1] });
    }
  }

  function boardTop(kind) {
    const tops = (D.cockpitState && D.cockpitState.boardTops) || {};
    const n = +(tops[kind]) || 10;
    return Math.max(1, Math.min(100, Math.round(n)));
  }
  function boardColumns() {
    return BOARD.map(function (b) {
      const top = boardTop(b.key);
      return '<div class="ck-board__col" data-board-kind="' + b.key + '">' +
        '<div class="ck-board__title"><span>' + esc(b.name) + '</span>' +
        '<label class="ck-board__top">TOP <input type="number" min="1" max="100" step="1" ' +
        'value="' + top + '" data-board-top="' + b.key + '" aria-label="' + esc(b.name) + ' TOP 条数"/></label></div>' +
        '<table class="ck-table ck-table--board"><thead><tr>' +
        '<th style="width:56px">排序</th><th>' + esc(b.col) + '</th><th class="is-num">采购金额（亿元）</th>' +
        '</tr></thead><tbody>' +
        boardRows(b.key).slice(0, top).map(function (r, i) {
          const jump = b.key === 'project' || b.key === 'supplier';
          const name = jump
            ? '<span class="ck-board__link" role="link" data-board-jump="' + b.key + '" data-board-name="' +
              esc(r.name) + '" aria-label="查看' + esc(r.name) + '的' +
              (b.key === 'project' ? '物资明细' : '分供商合作分析') + '">' + esc(r.name) + '</span>'
            : esc(r.name);
          return '<tr><td class="is-center">' + medal(i) + '</td>' +
            '<td class="ck-table__name" title="' + esc(r.name) + '">' + name + '</td>' +
            '<td class="is-num">' + D.fmtNum(r.value, 2) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }).join('');
  }

  D.cockpitBoard = {
    BOARD: BOARD, boardNames: boardNames, boardRows: boardRows,
    boardJump: boardJump, boardTop: boardTop, boardColumns: boardColumns
  };
})(window.APP);
