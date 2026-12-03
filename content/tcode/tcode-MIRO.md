---
id: tcode-MIRO
type: tcode
title: MIRO 输入供应商发票 (Enter Incoming Invoice)
summary: MIRO 是登记供应商发票的界面：财务在这里输入发票，系统顺手把发票和采购订单、收货做三单匹配，然后过账。
aliases: [MIRO, Enter Incoming Invoice, 输入发票]
prereqs: [basics-documents]
related: [concept-three-way-match, tcode-MRBR, concept-grir, obj-supplier-invoice, bapi-BAPI_INCOMINGINVOICE_CREATE1]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [MIRO, MRBR, RBKP, RSEG]
sources:
  - { title: "SAP Learning – Entering Invoices with Variances（Invoice Verification in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/invoice-verification-in-sap-s-4hana/entering-invoices-with-variances-1" }
  - { title: "SAP Learning – Understanding Purchasing (MM Integration)（S/4HANA Financial Accounting 课程）", url: "https://learning.sap.com/courses/configuring-additional-settings-in-financial-accounting-in-sap-s-4hana/understanding-purchasing-mm-integration" }
---
## 用途

MIRO 在系统中的描述是 “Enter Incoming Invoice”（输入收到的发票）。

财务拿到供应商发票后，在 MIRO 里填上采购订单号，系统会把订单行带出来，并按收货情况建议数量和金额；财务核对、补上发票上的金额后过账。

## 对应的业务动作

MIRO 对应业务动作 {{发票校验}}。过账时系统把发票和订单、收货比一比——这就是 [[concept-three-way-match]]——差异超出允许范围时，发票仍可以过账，但会被自动 {{冻结付款}} [src:1]。

发票过账后，除了发票本身，系统还会在财务里生成一张 {{会计凭证}} [src:2]，记账方式见 [[concept-grir]]。

## 相关事务码

- [[tcode-MRBR]]：解除被冻结的发票，让它可以付款。

## 技术提示

- MIRO 过账的发票，抬头存于 RBKP（Document Header: Invoice Receipt），行项目存于 RSEG（Document Item: Incoming Invoice），表名与描述已在系统核对。
