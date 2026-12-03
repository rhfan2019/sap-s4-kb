---
id: tcode-ME51N
type: tcode
title: ME51N 创建采购申请 (Create Purchase Requisition)
summary: ME51N 是手工创建采购申请的界面：需求部门在这里写下要买什么、要多少、哪天要、送到哪个工厂，保存后交给采购部处理。
aliases: [ME51N, Create Purchase Requisition, 创建采购申请]
prereqs: [obj-purchase-requisition]
related: [table-EBAN, bapi-BAPI_PR_CREATE, enh-ME_PROCESS_REQ_CUST]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [ME51N, ME52N, ME53N, ME54N, ME55, ME5A, ME51, EBAN, EBKN]
sources:
  - { title: "SAP Learning – Creating a Purchase Requisition（Business Processes in SAP S/4HANA Sourcing & Procurement 课程）", url: "https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-procurement/creating-a-purchase-requisition" }
  - { title: "SAP Learning – Releasing Purchase Requisitions（Purchasing in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/purchasing-in-sap-s-4hana/releasing-purchase-requisitions" }
---
## 用途

ME51N 在系统中的描述是 `Create Purchase Requisition`（创建采购申请）。

“手工创建”就是 SAP 所说的**直接**创建：有需求的部门自己建申请，自己决定要什么物料或服务、多少、哪天要 [src:1]。在 ME51N 里，每一行写一样东西（物料号或文字描述、数量、交货日期、工厂）；如果这一行的费用要直接记到某个对象上（例如某个成本中心），还要选账户分配类别并填写有效的 {{账户分配}} 对象 [src:1]。

## 对应的业务动作

ME51N 处理的对象是 [[obj-purchase-requisition]]。采购申请是公司内部的单据 [src:1]，保存后不会发给供应商。{?保存采购申请也不会生成会计凭证。?}

## 相关事务码

- ME52N（`Change Purchase Requisition`）：修改采购申请。
- ME53N（`Display Purchase Requisition`）：显示采购申请。
- ME54N（`Release Purchase Requisition`）：逐张审批（下达）采购申请；ME55（`Collective Release of Purchase Reqs.`）用于成批审批 [src:2]。
- ME5A（`Purchase Requisitions: List Display`）：按条件列出一批采购申请。
- 系统里还有不带 N 的老事务码（如 ME51）；{?带 N 的是现在常用的单屏界面，老事务码保留但已不推荐使用。?}

## 技术提示

- 申请的每一行存于 [[table-EBAN]]，账户分配存于 EBKN。
- 程序里创建采购申请可用 [[bapi-BAPI_PR_CREATE]]；保存前想加自己的检查，可用 [[enh-ME_PROCESS_REQ_CUST]]。
