/* ============================================================
   数据快照 / 指标口径字典 / 图表语义色 token
   从 data.js 拆出的口径元数据；依赖 data.js 已设置 D.today
   ============================================================ */
window.APP = window.APP || {};

(function (D) {
  'use strict';

  /* ============================================================
     数据快照与指标口径字典（P0）
     - 所有页面共享同一份数据截至时间与演示数据说明；
     - 易混淆 / 跨页复用的指标统一从 D.metricDict 取值与口径文案。
     ============================================================ */
  D.dataSnapshot = {
    asOf: D.today,
    updatedAt: '2026-09-15 08:00',
    label: '数据截至 ' + D.today,
    demoNote: '原型演示数据（确定性模拟，非生产实时数据）'
  };
  /* 大屏图表 / 高亮色 token（与 screen.css 的 CSS 变量保持一致） */
  D.theme = { highlight: '#FFD98A', accent: '#00E5FF', data: '#B2E1F0' };

  D.metricDict = (function () {
    const users = 62141;
    const dict = {
      bidCount: {
        name: '采购总次数', value: 126635, unit: '次',
        def: '统计期内发起的采购 / 招标总次数（原型演示口径）', source: '采购管理系统'
      },
      contractCount: {
        name: '采购签约份数', value: 273423, unit: '份',
        def: '统计期内签订的采购合同份数（原型演示口径）', source: '采购合同系统'
      },
      purchaseTotalAmt: {
        name: '采购总金额', value: 932.62, unit: '亿元',
        def: '采购规模卡片展示的累计采购总金额（原型演示口径，与本年度 / 上年度总采购额非简单相加关系）',
        source: '采购管理系统'
      },
      systemUsers: {
        name: '用户总数', value: users, unit: '人',
        def: '平台已开通账号的系统用户总数，不含分供商外部账号，非分供商数量', source: '平台用户中心'
      },
      monthActiveUsers: {
        name: '本月活跃用户', value: Math.round(users * 0.62), unit: '人', ratio: 0.62,
        def: '本月活跃用户 = 用户总数 × 62%（演示月活系数）', source: '平台用户中心', illustrative: true
      },
      monthBid: {
        name: '本月发起采购', value: 2283, unit: '次',
        def: '本月内发起的采购批次数量（原型演示口径）', source: '采购管理系统'
      },
      monthContract: {
        name: '本月签订合同', value: 4019, unit: '份',
        def: '本月内签订的采购合同份数（原型演示口径）', source: '采购合同系统'
      },
      monthOrder: {
        name: '本月下发订单', value: 5326, unit: '笔',
        def: '本月内下发的采购订单笔数（原型演示口径）', source: '采购订单系统'
      },
      inStockSuppliers: {
        name: '在库分供商数量', value: 61854, unit: '家',
        def: '截至统计时点在库状态的分供商数量（全系统口径）', source: '采购管理系统分供商模块'
      },
      screenSupplierSample: {
        name: '资源规模分类样本', value: 8562, unit: '家',
        def: '大屏「资源规模」10 个分供商分类的演示样本合计，仅用于展示分类结构，不等同于全系统在库分供商 61,854 家',
        source: '演示样本', illustrative: true
      }
    };
    dict.monthActiveUsers.value = Math.round(dict.systemUsers.value * dict.monthActiveUsers.ratio);
    return dict;
  })();
})(window.APP);
