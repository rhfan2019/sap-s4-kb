---
id: obj-purchase-order
type: object
title: 采购订单 (Purchase Order)
summary: 采购订单是公司正式发给供应商的“我要买”的单子：向谁买、买什么、多少、什么价、哪天送到哪个工厂。它保存后发给供应商，之后的收货和发票都对着它来核对。
aliases: [Purchase Order, PO, BUS2012, 采购订单, 订单]
bor: BUS2012
prereqs: [basics-documents, basics-org-structure, obj-purchase-requisition]
related: [table-EKKO, table-EKPO, tcode-ME21N, bapi-BAPI_PO_CREATE1, enh-ME_PROCESS_PO_CUST, table-EKBE, obj-goods-receipt, obj-supplier-invoice, obj-info-record, concept-three-way-match, proc-p2p]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [BUS2012, ME21N, ME22N, ME23N, ME29N, ME2L, ME2M, ME2N, EKKO, EKPO, EKET, EKKN, EKBE, "EKKO-EBELN", "EKKO-LIFNR", "EKKO-BUKRS", "EKKO-EKORG", "EKKO-EKGRP", "EKKO-ZTERM", "EKKO-FRGKE", "EKPO-EBELP", "EKPO-MATNR", "EKPO-MENGE", "EKPO-NETPR", "EKPO-WERKS", "EKPO-ELIKZ", "EKPO-EREKZ", "EKPO-BANFN", "EKKO-BSART", "EKPO-PEINH", "EKPO-PSTYP", "EKPO-KNTTP", "EKPO-WEBRE", "EKKO-BSTYP 域值 F", BAPI_PO_CREATE1, BAPI_PO_CHANGE, BAPI_PO_GETDETAIL1, ME_PROCESS_PO_CUST]
sources:
  - { title: "SAP Help – Purchase Order（SAP Simple Finance 1.0 文档集中的 MM 说明）", url: "https://help.sap.com/doc/saphelp_sfin100/1.9/en-US/a0/7eb65334e6b54ce10000000a174cb4/content.htm" }
  - { title: "SAP Help – Purchase Orders (MM-PUR-PO)（R/3 4.6C）", url: "https://help.sap.com/saphelp_46C/helpdata/EN/75/ee0ccb55c811d189900000e8322d00/content.htm" }
  - { title: "SAP Learning – Creating a Purchase Order（Business Processes in SAP S/4HANA Sourcing & Procurement 课程）", url: "https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-procurement/creating-a-purchase-order" }
  - { title: "SAP Learning – Creating a Purchase Order with Reference to a Purchase Requisition（Business Processes in SAP S/4HANA Sourcing & Procurement 课程）", url: "https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-procurement/creating-a-purchase-order-with-reference-to-a-purchase-requisition" }
  - { title: "SAP Learning – Releasing Purchase Requisitions（Purchasing in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/purchasing-in-sap-s-4hana/releasing-purchase-requisitions" }
---
## 是什么

还是社团办活动的例子：干事交来需求单（采购申请），社长签了字。负责采购的同学挑好商家，在网上下单：“100 个小风扇，每个 10 元，周五前送到活动室”。商家收到这张订单，就知道要送什么、送多少、收多少钱。

{{采购订单}}（Purchase Order，PO）就是这张发给商家的订单。SAP 的定义是：采购组织向供应商（或另一个工厂）发出的正式请求或指示，要求在某个时间前供应一定数量的物料或服务 [src:1]。和 [[obj-purchase-requisition]] 不同，采购订单是**对外**的：它会发给供应商。

| 网上下单 | 采购订单 |
|---|---|
| 选好商家 | {{供应商}} |
| 购物车里的每样商品 | {{行项目}}：物料、数量、价格、工厂 |
| 订单页上方的收货人、付款方式 | {{抬头}}：供应商、币种、付款条件 |
| 提交订单 | 保存，然后输出发给供应商 |
| 快递到了、签收 | {{收货}} |
| 商家开的发票 | {{供应商发票}} |

一张订单由一个抬头和若干行项目组成，付款条件、交货条件写在抬头上 [src:1]。采购订单适合一次性的采购；和供应商长期合作，更常用合同、计划协议这类框架协议 [src:2]。

## 生命周期与状态

用本知识库的例子：买 100 个物料，每个 10 元，共 1000 元（不算税）。

1. **创建**：采购员在 [[tcode-ME21N]] 创建。常见做法是把已批准的采购申请转成采购订单 [src:4]；行项目也可以参照另一张订单、报价或合同创建 [src:3]。系统会从供应商、物料主数据和 [[obj-info-record]] 带出地址、付款条件、短文本、价格等建议值 [src:3]。订单**保存**后得到订单号——订单是一张约定，所以说“保存”，不说“过账”。
2. **审批（下达）**：如果配置了审批策略，订单要先 {{下达}}；被拦住（冻结）的订单不能输出发送给供应商 [src:5]。
3. **发给供应商**：保存时系统为订单生成输出消息并排队，可以立即发出，也可以稍后由定时作业统一发出（通常的做法），方式可以是打印、邮件或 XML [src:3]。供应商还可以回复确认 [src:1]。
4. **收货**：货到了，仓库参照订单做收货，见 [[obj-goods-receipt]]。
5. **发票**：供应商发票来了，财务参照订单登记，见 [[obj-supplier-invoice]]。

收货、发票这些后续动作都会按行记进订单的 {{采购订单历史}} [src:1][src:2]，存在 [[table-EKBE]]。{?一行是否还在等送货、等发票，要看 {{EKPO-ELIKZ}}（交货完成）、{{EKPO-EREKZ}}（最终发票）和订单历史。?}

## 关键要素

| 要素 | 人话 | 存在哪 |
|---|---|---|
| 订单号 + 行号 | 唯一确定一个订单行 | {{EKKO-EBELN}} + {{EKPO-EBELP}} |
| 供应商 | 向谁买 | {{EKKO-LIFNR}} |
| 公司代码 | 哪家公司收发票、付钱 | {{EKKO-BUKRS}} |
| 采购组织 / 采购组 | 哪个组织对外下单、哪个采购员负责 | {{EKKO-EKORG}} / {{EKKO-EKGRP}} |
| 付款条件 | 多少天内付款 | {{EKKO-ZTERM}} |
| 物料 | 买什么 | {{EKPO-MATNR}} |
| 凭证类型 | 订单的细分类型（如标准采购订单），取值由配置决定 | {{EKKO-BSART}} |
| 数量、净价 | 买多少、什么价（例：100 个，每个 10 元）；净价是“每个价格单位”的价格 | {{EKPO-MENGE}}、{{EKPO-NETPR}} |
| 价格单位 | 净价按每多少个计（例：1） | {{EKPO-PEINH}} |
| 行项目类别 / 账户分配类别 | 这一行是标准、委外加工还是寄售等；费用记到哪类对象上 | {{EKPO-PSTYP}} / {{EKPO-KNTTP}} |
| 基于收货的发票校验 | 发票要按每一次收货逐笔对应（见 [[concept-three-way-match]]） | {{EKPO-WEBRE}} |
| 工厂 | 送到哪个工厂 | {{EKPO-WERKS}} |
| 来源采购申请 | 这一行是从哪个申请转来的 | {{EKPO-BANFN}} |
| 下达标识 | 审批状态 | {{EKKO-FRGKE}} |

{?净价由价格条件（毛价、折扣、运费等）算出。?}

每个行项目都送到某个工厂，而工厂属于某个公司代码——这个公司代码（一般情况下）就是收发票的那家公司 [src:1]。行项目还可以带 {{账户分配}}，把费用记到成本中心等对象上 [src:1]。

## 事务码

- [[tcode-ME21N]]：创建；ME22N 修改；ME23N 显示。
- ME29N：审批（下达）采购订单。
- ME2L / ME2M / ME2N：按供应商、按物料、按订单号列出一批订单。

## 表

- [[table-EKKO]]：抬头，每张订单一条。EKKO 也存合同、计划协议等其他采购凭证，采购订单的 {{EKKO-BSTYP}} 是 F。
- [[table-EKPO]]：行项目，每行一条。
- EKET：{{计划行}}（按送货日期拆开的明细；{?采购订单的计划行也存在这张表，虽然它的系统描述是 “Scheduling Agreement Schedule Lines”?}）；EKKN：账户分配。
- [[table-EKBE]]：订单历史，每次收货、每张发票各记一行（还有其他类型的记录）。

## BAPI

- [[bapi-BAPI_PO_CREATE1]]：程序里创建采购订单，相当于在程序里做 ME21N。
- BAPI_PO_CHANGE 修改，BAPI_PO_GETDETAIL1 读取详情。

## 增强

- [[enh-ME_PROCESS_PO_CUST]]：标准 {{BAdI}}，可在界面处理采购订单时加入自己的检查或默认值。
