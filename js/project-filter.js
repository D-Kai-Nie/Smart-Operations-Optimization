/* ============================================================
   F3 项目驾驶舱 · 列表筛选字段匹配（纯函数）
   自 view-project.js 拆出：筛选标签 → 行字段别名 / 树形物料分类 / 日期区间 / 模糊匹配
   ============================================================ */
window.APP = window.APP || {};

(function (D) {
  'use strict';

  /* 筛选标签 → 行字段：列名对上时直接用列 key，对不上的在这里补别名 */
  const PJ_FIELD_ALIAS = {
    '月度需用计划号': 'planCode', '盘点单号': 'invCode', '处理方案编号': 'applyCode',
    '处理记录编号': 'applyCode', '分供商': 'name', '分供商名称': 'supplier', '供应商': 'supplier',
    '合同': 'contractCode', '合同单号': 'contractCode', '收货单号': 'receiveCode',
    '关联收货单号': 'receiveCode', '领料单号': 'pickCode', '对账单号': 'checkCode',
    '领用对账单号': 'checkCode',
    '处理日期': 'date', '退货日期': 'date', '结算日期': 'date', '合同签订日期': 'date',
    '调拨申请时间': 'applyDate', '调拨完成时间': 'transferDate', '处置日期': 'disposeDate',
    '是否办理总结算': 'isFinalSettle', '其他采购属性': 'otherAttr', '达处置条件': 'condition',
    '局评价等级': 'grade', '局评价结果': 'grade', '反向评价结果': 'reverseEval',
    '保管人': 'keeperUser', '是否处置': 'disposed', '调拨方向': 'pjDir',
    /* 月度 / 日常需用计划的查询条件 → 行字段 */
    '物料分类': 'matSmall', '月度需用计划号': 'planCode', '需用计划号': 'planCode',
    '物料主数据编码': 'matCode', '物料描述': 'matDesc', '项目名称': 'project',
    '编制人': 'maker', '计划编制人': 'maker', '编制日期': 'madeDate', '审批通过日期': 'approveDate'
  };
  function pjRowKey(listKey, label, lists) {
    const def = (lists || {})[listKey];
    const cols = def ? def.cols : [];
    const exact = cols.filter(function (c) { return c.name === label; })[0];
    if (exact) return exact.key;
    const near = cols.filter(function (c) {
      return c.name.indexOf(label) === 0 || label.indexOf(c.name) === 0;
    })[0];
    return near ? near.key : (PJ_FIELD_ALIAS[label] || '');
  }
  function pjMatchRow(row, conds, listKey, lists) {
    return Object.keys(conds).every(function (label) {
      const want = String(conds[label]);
      /* 物料分类：树多选，值可能是大类 / 中类 / 小类任意层级（逗号分隔），逐项命中任一物料字段 */
      if (label === '物料分类') {
        const vals = want.split(',').filter(Boolean);
        const tree = D.material.tree || [];
        return !vals.length || vals.some(function (v) {
          /* 勾选父级时连同其下所有中 / 小类一起命中，符合树形筛选直觉 */
          if (v.slice(0, 2) === 'b:') {
            const name = v.slice(2);
            if (String(row.matBig || '') === name) return true;
            const big = tree.filter(function (n) { return n.label === name; })[0];
            return !!big && (big.children || []).some(function (mid) {
              return String(row.matMid || '') === mid.label ||
                (mid.children || []).some(function (s) { return String(row.matSmall || '') === s.label; });
            });
          }
          if (v.slice(0, 2) === 'm:') {
            const parts = v.slice(2).split('/');
            const midName = parts.pop(), bigName = parts.join('/');
            if (String(row.matMid || '') === midName) return true;
            const big = tree.filter(function (n) { return n.label === bigName; })[0];
            const mid = big && (big.children || []).filter(function (m) { return m.label === midName; })[0];
            return !!mid && (mid.children || []).some(function (s) {
              return String(row.matSmall || '') === s.label;
            });
          }
          if (v.slice(0, 2) === 's:') return String(row.matSmall || '') === v.slice(2);
          return [row.matBig, row.matMid, row.matSmall].some(function (x) {
            return String(x || '').indexOf(v) >= 0;
          });
        });
      }
      const key = pjRowKey(listKey, label, lists);
      /* 日期起止区间（2026-03-01 ~ 2026-04-30 或 2026-03 ~ 2026-04）：
         优先按条件对应字段比较；字段缺失时才退化为任一行内日期字段 */
      const m = want.match(/^(\d{4}-\d{2}(?:-\d{2})?)\s*~\s*(\d{4}-\d{2}(?:-\d{2})?)$/);
      if (m) {
        const n = Math.min(m[1].length, m[2].length);
        const vals = key && row[key] != null ? [row[key]] : Object.keys(row).map(function (rk) { return row[rk]; });
        return vals.some(function (rv) {
          return typeof rv === 'string' && /^\d{4}-\d{2}/.test(rv) &&
            rv.slice(0, n) >= m[1].slice(0, n) && rv.slice(0, n) <= m[2].slice(0, n);
        });
      }
      if (key && row[key] != null) return String(row[key]).indexOf(want) >= 0;
      /* 未映射字段：退化为「任一字段包含」，不让条件被静默忽略 */
      return Object.keys(row).some(function (rk) {
        return row[rk] != null && String(row[rk]).indexOf(want) >= 0;
      });
    });
  }

  D.projectFilter = {
    PJ_FIELD_ALIAS: PJ_FIELD_ALIAS, pjRowKey: pjRowKey, pjMatchRow: pjMatchRow
  };
})(window.APP);
