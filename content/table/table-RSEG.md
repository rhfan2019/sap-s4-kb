---
id: table-RSEG
type: table
title: "RSEG 发票凭证行项目 (Document Item: Incoming Invoice)"
summary: RSEG 存供应商发票的行项目：每一行写着这部分金额对应哪张采购订单的哪一行、多少数量、多少钱。
aliases: [RSEG, 发票行项目, 发票凭证行项目, Invoice Document Item]
prereqs: [obj-supplier-invoice, table-RBKP]
related: [proc-p2p-tables, table-EKPO, table-EKBE, tcode-MIRO, bapi-BAPI_INCOMINGINVOICE_CREATE1, concept-price-variance-block]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [RSEG, "RSEG fields", "RSEG-BUZEI 数据元素 RBLGP", "RSEG-WRBTR 数据元素 WRBTR_CS", "RSEG-MENGE 数据元素 MENGE_D", RBKP, EKPO, EKBE]
sources:
  - { title: "SAP Learning – Entering an Invoice（Business Processes in SAP S/4HANA Sourcing & Procurement 课程）", url: "https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-procurement/entering-an-invoice" }
  - { title: "SAP Learning – Working with Logistics Invoice Verification（Invoice Verification in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/invoice-verification-in-sap-s-4hana/working-with-logistics-invoice-verification" }
fields:
  - { name: MANDT, desc: "集团号", key: true }
  - { name: BELNR, desc: "发票凭证号（同 RBKP-BELNR）", key: true }
  - { name: GJAHR, desc: "会计年度", key: true }
  - { name: BUZEI, desc: "发票凭证里的行号", key: true }
  - { name: EBELN, desc: "采购订单号：这一行对应哪张订单" }
  - { name: EBELP, desc: "采购订单行号" }
  - { name: ZEKKN, desc: "账户分配序号（订单行拆给多个费用对象时用来区分）" }
  - { name: MATNR, desc: "物料号" }
  - { name: WERKS, desc: "工厂" }
  - { name: WRBTR, desc: "这一行的金额（凭证货币）" }
  - { name: SHKZG, desc: "借贷标识" }
  - { name: MWSKZ, desc: "税码：按什么税率算税，取值由配置决定" }
  - { name: MENGE, desc: "开票数量" }
  - { name: BSTME, desc: "订单单位" }
  - { name: EREKZ, desc: "最终发票标识" }
  - { name: LFBNR, desc: "参考凭证号（例如收货的物料凭证号）" }
  - { name: LFGJA, desc: "参考凭证的年度" }
  - { name: LFPOS, desc: "参考凭证的行号" }
  - { name: LIFNR, desc: "供应商号" }
---
## 用途

RSEG 在系统中的描述是 “Document Item: Incoming Invoice”。一张 {{供应商发票}} 的抬头在 [[table-RBKP]]，每一行在 RSEG，用 {{RSEG-BELNR}} + {{RSEG-GJAHR}} + {{RSEG-BUZEI}} 区分。打个比方：RSEG 像发票上逐行列出的商品明细，只是每一行还多写了一句“这是哪张订单的哪一行”。

在 [[tcode-MIRO]] 里输入采购订单号后，系统会把订单行带出来作为发票行的建议 [src:2]；{?直接记总账科目的发票行不在 RSEG。?}对着订单行开票的那些行，存在 RSEG 里，靠 {{RSEG-EBELN}} + {{RSEG-EBELP}} 指回订单行。

用本知识库的例子：发票对 100 个物料开票 1000 元，RSEG 里一行 {{RSEG-MENGE}} = 100、{{RSEG-WRBTR}} = 1000，EBELN / EBELP 指向那张订单的那一行。

## 与其他表的关系

- **RBKP**：抬头，见 [[table-RBKP]]。
- **EKPO**：{{RSEG-EBELN}} + {{RSEG-EBELP}} 指回 [[table-EKPO]] 的订单行。
- **EKBE**：发票过账后，订单行的历史 [[table-EKBE]] 里会多一行发票记录，三张表就这样串起来：订单 → 发票行 → 订单历史。
- **收货凭证**：{?按收货做发票校验时（订单行上勾了 {{EKPO-WEBRE}}），发票行要逐笔对应某一次收货，{{RSEG-LFBNR}} / {{RSEG-LFGJA}} / {{RSEG-LFPOS}} 记的就是那次收货的物料凭证号、年度、行号。?}

## 小心

- 发票过账时，系统按订单检查数量和价格是否对得上 [src:1]，这就是 [[concept-three-way-match]] 讲的事；允许差多少（{{容差}}）由配置决定。
- {{RSEG-WRBTR}} 是凭证货币金额（发票上的币种），不一定是本币。
