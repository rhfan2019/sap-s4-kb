---
id: tcode-MIGO
type: tcode
title: MIGO 货物移动 (Goods Movement)
summary: MIGO 是仓库做收货、发货、转移等货物移动的界面；按采购订单收货时，输入订单号，系统带出还没收的行，确认数量后过账，生成物料凭证。
aliases: [MIGO, Goods Movement, 货物移动, 收货事务码]
prereqs: [obj-goods-receipt]
related: [table-MATDOC, bapi-BAPI_GOODSMVT_CREATE, enh-MB_DOCUMENT_BADI, table-EKBE, concept-grir]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [MIGO, MIGO_GR, MIGO_GI, MIGO_TR, MB51, MBST, MB5S, MATDOC, MB_MIGO_BADI]
sources:
  - { title: "SAP Learning – Posting a Goods Receipt（Business Processes in SAP S/4HANA Sourcing & Procurement 课程）", url: "https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-procurement/posting-a-goods-receipt" }
  - { title: "SAP Learning – Posting a Goods Receipt with Reference（Inventory Management and Physical Inventory in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/inventory-management-and-physical-inventory-in-sap-s-4hana/posting-a-goods-receipt-with-reference" }
  - { title: "SAP Learning – Posting Cancellations, Return Deliveries, and Returns（Inventory Management and Physical Inventory in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/inventory-management-and-physical-inventory-in-sap-s-4hana/posting-cancellations-return-deliveries-and-returns" }
---
## 用途

MIGO 在系统中的描述是 `Goods Movement`（货物移动）。

一个界面能做多种货物移动：收货、发货、转移等。系统里还有 MIGO_GR、MIGO_GI、MIGO_TR 这几个事务码，从名字看分别对应收货（Goods Receipt）、发货（Goods Issue）、转移（Transfer）。

## 对应的业务动作

在[[proc-p2p|采购到付款]]流程里，MIGO 用来做 {{收货}}：仓库参照 {{采购订单}} 收货，系统建议订单里还没收完的行 [src:1]；已打上 {{交货完成标识}} 的订单行不会再被带出来 [src:2]。

- **移动类型**：按采购订单收货时，标准系统中通常使用 {{移动类型}} 101 [src:2]。移动类型是收货时自动确定记账科目的关键 [src:1]。
- **收进哪种库存**：可以收进非限制使用库存、质检库存或冻结库存（{{库存类型}}）；不论哪一种，库存数量和价值都会增加 [src:2]。
- **过账结果**：生成一张 {{物料凭证}}；物料要计价时，还会生成一张 {{会计凭证}}；采购订单历史也会自动更新 [src:1]。会计凭证怎么记，见 [[concept-grir]]。

收错了怎么办：推荐的做法是在 MIGO 里参照原物料凭证做 {{冲销}}，系统生成冲销凭证 [src:3]；标准系统中冲销的移动类型通常是原移动类型加 1（例如 101 → 102）[src:3]。

## 相关事务码

- MB51：物料凭证清单（系统描述 “Material Doc. List”）。
- MBST：冲销物料凭证（系统描述 “Cancel Material Document”）。
- MB5S：查看 GR/IR 余额清单（系统描述 “Display List of GR/IR Balances”）。
- [[tcode-MIRO]]：收货之后，财务登记供应商发票。

## 技术提示

- MIGO 过账的物料凭证存在 [[table-MATDOC]]。
- 程序里过账货物移动用 [[bapi-BAPI_GOODSMVT_CREATE]]。
- 增强：物料凭证生成时可用 [[enh-MB_DOCUMENT_BADI]]；MIGO 界面上加自己的子屏幕可用 BAdI MB_MIGO_BADI（系统描述 “BAdI in MIGO for External Detail Subscreens”）。
