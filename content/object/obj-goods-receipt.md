---
id: obj-goods-receipt
type: object
title: 收货与物料凭证 (Goods Receipt / Material Document)
summary: 收货是仓库确认“供应商的货到了、数量对”的动作；在 SAP 里对着采购订单过账收货，会生成一张物料凭证，物料要计价时还会生成一张会计凭证；收进仓库的库存物料，库存随之增加。
aliases: [Goods Receipt, GR, Material Document, 物料凭证, 收货, BUS2017, Goods Movement, 货物移动]
bor: BUS2017
prereqs: [basics-documents, basics-double-entry, obj-purchase-order]
related: [table-MATDOC, tcode-MIGO, bapi-BAPI_GOODSMVT_CREATE, enh-MB_DOCUMENT_BADI, concept-grir, table-EKBE, obj-supplier-invoice, proc-p2p]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [BUS2017, MIGO, MB51, MBST, MATDOC, "MATDOC-MBLNR", "MATDOC-MJAHR", "MATDOC-ZEILE", "MATDOC-BWART", "MATDOC-MATNR", "MATDOC-WERKS", "MATDOC-LGORT", "MATDOC-INSMK", "MATDOC-MENGE", "MATDOC-EBELN", "MATDOC-EBELP", "MATDOC-BUDAT", MKPF, MSEG, EKBE, "EKPO-ELIKZ", BAPI_GOODSMVT_CREATE, BAPI_GOODSMVT_CANCEL, MB_DOCUMENT_BADI, MB_MIGO_BADI]
sources:
  - { title: "SAP Learning – Posting a Goods Receipt（Business Processes in SAP S/4HANA Sourcing & Procurement 课程）", url: "https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-procurement/posting-a-goods-receipt" }
  - { title: "SAP Learning – Posting a Goods Receipt with Reference（Inventory Management and Physical Inventory in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/inventory-management-and-physical-inventory-in-sap-s-4hana/posting-a-goods-receipt-with-reference" }
  - { title: "SAP Learning – Posting Cancellations, Return Deliveries, and Returns（Inventory Management and Physical Inventory in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/inventory-management-and-physical-inventory-in-sap-s-4hana/posting-cancellations-return-deliveries-and-returns" }
  - { title: "SAP Help – material document（R/3 4.6C 术语表）", url: "https://help.sap.com/saphelp_46c/helpdata/en/34/55c7b198482bc0e10000009b38f91f/content.htm" }
  - { title: "SAP Learning – Understanding Purchasing (MM Integration)（Configuring Additional Settings in Financial Accounting in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/configuring-additional-settings-in-financial-accounting-in-sap-s-4hana/understanding-purchasing-mm-integration" }
  - { title: "SAP Learning – Analyzing Material Valuation（Business Processes in SAP S/4HANA Sourcing & Procurement 课程）", url: "https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-procurement/analyzing-material-valuation" }
  - { title: "SAP KBA 3757564（公开预览）", url: "https://userapps.support.sap.com/sap/support/knowledge/en/3757564" }
---
## 是什么

社团订的 100 个小风扇送到了活动室。负责的同学拆箱点数：100 个，没坏的，于是在快递单上签字，并在社团的物资登记本上记一笔“某日收到小风扇 100 个，来自某订单”。

{{收货}}（Goods Receipt，GR）就是这个“点数 + 签收 + 登记”的动作；登记本上的那一笔，在 SAP 里叫 {{物料凭证}}（Material Document）。物料凭证是一次或多次货物移动的证明，包含一行或多行，可以打印成收货单 [src:4]。

| 社团签收 | SAP 收货 |
|---|---|
| 对着订单点数 | 参照采购订单收货，系统带出还没收的行 [src:1] |
| 登记本上记一笔 | 生成物料凭证（物料、数量、工厂、库存地点）[src:1] |
| 社团的物资变多了 | 收进仓库的物料，库存数量增加；物料要计价时还生成一张 {{会计凭证}} [src:1] |
| 在订单上打勾“已收” | 采购订单历史自动更新 [src:1] |

收货只是“货物移动”的一种，发货、转库也会生成物料凭证。SAP 给“货物移动”这类业务对象定的类型编号是 BUS2017（BOR 对象类型，可以理解为系统内部给这类单据起的编号），它在系统中的描述就是 “Goods Movement”（货物移动）。本页只讲按采购订单收货。

## 生命周期与状态

用本知识库的例子：订单买 100 个，每个 10 元，共 1000 元（不算税）。

1. **过账收货**：仓库在 [[tcode-MIGO]]（或 Fiori 应用 Post Goods Movement）参照订单收货 [src:2]。打了 {{交货完成标识}}（{{EKPO-ELIKZ}}）的订单行不会再被带出来 [src:2]。按采购订单收货，标准系统中通常使用 {{移动类型}} 101 [src:2]；移动类型决定库存和记账科目怎么更新 [src:1]。货可以收进非限制使用库存、质检库存或冻结库存（{{库存类型}}），不论哪种，库存数量和价值都会增加（不计价值的物料类型除外）[src:2]。
2. **系统生成的单据**：一张物料凭证；物料要计价时，还有一张会计凭证 [src:1]：

| | 科目 | 金额 |
|---|---|---|
| {{借方}} | 库存（存货科目） | 1000 |
| {{贷方}} | {{GR/IR}} | 1000 |

为什么是这个方向：货进了仓库，公司的存货（{{资产}}）增加，所以借记库存；发票还没来，暂时记在 GR/IR 这个过渡科目的贷方，等发票到了再抵平 [src:5]。贷记 GR/IR 的金额是“收货数量 × 订单价格” [src:6]。“计价”就是给库存定一个单价。物料的价格控制有两种：标准价（库存按事先定好的固定单价计价）和移动平均价（库存单价随每次进货的实际价格变动）。上表假设物料按移动平均价计价，库存也按订单价格入账；按标准价计价的物料，库存按标准价入账，和订单价格的差额记到专门的价格差异科目 [src:6]。完整的来龙去脉见 [[concept-grir]]。

{?如果订单行带账户分配（例如记到成本中心），货是直接用掉的，借方是费用科目，不增加库存，见 [[concept-grir]]。?}

3. **收错了：冲销或退货**。推荐的做法是参照原物料凭证做 {{冲销}}，生成一张 {{冲销凭证}} [src:3]；标准系统中冲销的移动类型通常是原移动类型加 1（101 → 102），退货给供应商通常用 122 [src:3]。发票登记后还能不能冲销收货，由配置决定 [src:3]。
4. **之后**：财务参照同一张订单登记供应商发票，见 [[obj-supplier-invoice]]。

{?物料凭证过账后，数量等内容不再修改；要撤销就用冲销凭证抵消，原凭证保留（凭证的通用规则见 [[basics-documents]]）。?}

## 关键要素

| 要素 | 人话 | 存在哪 |
|---|---|---|
| 凭证号 + 年度 + 行号 | 业务上用来认出物料凭证的一行（注意不是 MATDOC 的技术主键，见 [[table-MATDOC]]） | {{MATDOC-MBLNR}} + {{MATDOC-MJAHR}} + {{MATDOC-ZEILE}} |
| 移动类型 | 这是哪种货物移动（例：101） | {{MATDOC-BWART}} |
| 物料、数量 | 收了什么、多少（例：100 个） | {{MATDOC-MATNR}}、{{MATDOC-MENGE}} |
| 工厂、库存地点 | 收到哪里 | {{MATDOC-WERKS}}、{{MATDOC-LGORT}} |
| 库存类型 | 收进可用、质检还是冻结库存 | {{MATDOC-INSMK}} |
| 采购订单 + 行号 | 对着哪张订单的哪一行收的 | {{MATDOC-EBELN}} + {{MATDOC-EBELP}} |
| 过账日期 | 记在哪一天 | {{MATDOC-BUDAT}} |

## 事务码

- [[tcode-MIGO]]：收货（也可做发货、转移）。
- MB51：物料凭证清单。MBST：冲销物料凭证。

## 表

- [[table-MATDOC]]：物料凭证的抬头和行项目信息都在这张表里。它取代了 ECC 中的 MKPF（抬头）+ MSEG（行项目）[src:7]。{?系统里 MKPF、MSEG 的名字还在，老程序读它们仍能拿到数据，但那是系统把读取转到 MATDOC 上；新数据不再写进这两张表。?}
- [[table-EKBE]]：收货后订单历史里多一行（VGABE = 1）。

## BAPI

- [[bapi-BAPI_GOODSMVT_CREATE]]：程序里过账收货等货物移动，返回物料凭证号。
- BAPI_GOODSMVT_CANCEL：冲销货物移动。

## 增强

- [[enh-MB_DOCUMENT_BADI]]：物料凭证生成时调用的标准 {{BAdI}}，能读到凭证数据，但不能改。
- MB_MIGO_BADI：在 MIGO 界面上加自己的子屏幕。
