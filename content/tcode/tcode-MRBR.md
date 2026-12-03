---
id: tcode-MRBR
type: tcode
title: MRBR 解除冻结的发票 (Release Blocked Invoices)
summary: MRBR 用来给“被冻结付款”的发票解冻：差异核实清楚后，在这里放行，发票才能被付款。
aliases: [MRBR, Release Blocked Invoices, 解除发票冻结]
prereqs: [concept-three-way-match]
related: [tcode-MIRO, concept-price-variance-block]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [MRBR, MIRO]
sources:
  - { title: "SAP Learning – Releasing Blocked Invoices（Invoice Verification in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/invoice-verification-in-sap-s-4hana/releasing-blocked-invoices-1" }
---
## 用途

MRBR 在系统中的描述是 “Release Blocked Invoices”（解除冻结的发票），用来给被冻结付款的发票放行。

它有两种用法 [src:1]：

- **手工解除**：按冻结的类型（例如因差异冻结、手工冻结）筛出发票，逐条看原因，确认没问题后放行。
- **自动解除**：只适用于“因差异冻结”的发票。系统逐条检查冻结原因是否已经不成立——比如后来又收了一批货，数量对上了；或者采购订单价格改了，价格对上了——原因都消失时自动放行。

解除整张发票时，系统去掉的是财务凭证里供应商那一行上的付款冻结 [src:1]。S/4HANA 还提供同名的 Fiori 应用（Release Blocked Invoices）做同样的事 [src:1]。

## 对应的业务动作

在 [[tcode-MIRO]] 里过账时，如果发票和订单、收货差得太多，发票会被 {{冻结付款}}；MRBR 就是解冻的地方 [src:1]。背景知识见 [[concept-three-way-match]]。冻结原因和冻结记在哪里，见 [[concept-price-variance-block]]。

## 相关事务码

- [[tcode-MIRO]]：登记发票，冻结在这里产生。
