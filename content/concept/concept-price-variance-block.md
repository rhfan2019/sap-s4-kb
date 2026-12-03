---
id: concept-price-variance-block
type: concept
title: 价格差异与发票冻结 (Price Variance and Invoice Blocking)
summary: 发票单价比订单贵太多（或数量、日期等对不上）时，SAP 照样让发票过账，但把它冻结付款：冻结原因记在发票行上，真正挡住付款的冻结记在财务凭证的供应商行上；差异弄清楚后，在 MRBR 里解冻，付款运行才会付它。
aliases: [Price Variance Block, Invoice Block, 发票冻结, 价格差异冻结, 价差冻结, Blocked Invoice]
prereqs: [concept-three-way-match, obj-supplier-invoice]
related: [tcode-MRBR, concept-three-way-match, obj-payment-run, table-RSEG, table-RBKP, table-BSEG, tcode-MIRO]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [MIRO, MRBR, F110, RSEG, "RSEG-SPGRP 数据元素 SPGRP", "RSEG-SPGRM 数据元素 SPGRM", "RSEG-SPGRT 数据元素 SPGRT", "RSEG-SPGRQ 数据元素 SPGRQ", "RSEG-SPGRS 数据元素 SPGRS", "RSEG-SPGRC 数据元素 SPGRC", RBKP, "RBKP-ZLSPR 数据元素 DZLSPR", BSEG, "BSEG-ZLSPR 数据元素 DZLSPR", "域 ZAHLS 值表 T008", T008]
sources:
  - { title: "SAP Learning – Entering Invoices with Variances（Invoice Verification in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/invoice-verification-in-sap-s-4hana/entering-invoices-with-variances-1" }
  - { title: "SAP Learning – Use Further Blocking Reasons（Invoice Verification in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/invoice-verification-in-sap-s-4hana/use-further-blocking-reasons" }
  - { title: "SAP Learning – Releasing Blocked Invoices（Invoice Verification in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/invoice-verification-in-sap-s-4hana/releasing-blocked-invoices-1" }
  - { title: "SAP Learning – Running the Payment Program（Configuring Additional Settings in Financial Accounting in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/configuring-additional-settings-in-financial-accounting-in-sap-s-4hana/running-the-payment-program" }
---
## 生活类比

社团订了 100 个小风扇，说好每个 10 元。货到了，100 个一个不少。可商家的账单写的是每个 10.5 元，共 1050 元。

财务同学的做法是：

1. 账单照样记进账本（确实欠着商家的钱，只是金额还有争议）；
2. 在“单价”那一行旁边贴一张便签：“价格不对”；
3. 因为账单是整张一起付的，在整张账单的封面上再盖个章：“先别付”；
4. 每周五统一转账时，看到盖章的账单就跳过；
5. 等采购同学和商家谈妥（比如商家退回多收的 50 元，或者社团同意改成 10.5 元），撕掉便签、去掉章，下周五正常付款。

便签 = 发票行上的 {{冻结原因}}；封面上的章 = 财务凭证供应商行上的 {{冻结付款}}；每周五的统一转账 = [[obj-payment-run]]。

## 在 SAP 里怎么体现

### 什么时候会冻结

在 [[tcode-MIRO]] 登记发票时，系统把发票和订单、收货做比较（比什么、容差怎么分档，见 [[concept-three-way-match]]）。{{价格差异}} 指发票单价（发票金额 ÷ 发票数量）和采购订单净价不一样 [src:1]。差异超过容差上限时，发票**仍然可以过账**，但会被自动冻结付款 [src:1]。

例子里：发票单价 10.5 元，订单单价 10 元。假设公司设的容差容不下这 0.5 元的差，这张 1050 元的发票就会过账并被冻结。

注意两点：

- **冻结的是整张发票**：哪怕只有一行有差异，整张发票都不能付款 [src:1]。
- 这里说的“价格差异”是发票单价和订单单价对不上导致的付款冻结，和 [[concept-grir]] 里提到的“价格差异科目”（标准价物料收货时的记账）不是一回事。

### 冻结记在哪里：三个地方

| 位置 | 记什么 | 存在哪 |
|---|---|---|
| 发票的行项目 | 冻结原因：这一行为什么被冻结（价格、数量、日期……）[src:1] | RSEG 上的一组冻结原因字段，例如 `SPGRP`（Blocking Reason: Price） |
| 财务会计凭证的供应商行 | 付款冻结：付款时真正看的标记，系统自动设置 [src:2] | {{BSEG-ZLSPR}} |
| 发票抬头 | 手工选的付款冻结码，例如 R（Invoice verification）[src:2] | {{RBKP-ZLSPR}} |

所以**不能只看一个字段**判断发票是否被冻结：因差异自动冻结时，原因在行项目上、冻结在供应商行上；手工冻结在抬头上。{?MIRO 付款页签上手工选的冻结码存在 RBKP-ZLSPR；因差异自动冻结时，供应商行上的冻结码在标准系统中通常也是 R。?}付款冻结码有哪些、各代表什么，是表 T008 里的配置。

RSEG 上的冻结原因字段（数据元素描述已在系统核对）：

| 字段 | 系统描述 | 人话 |
|---|---|---|
| `SPGRP` | Blocking Reason: Price | 价格差异 |
| `SPGRM` | Blocking Reason: Quantity | 数量差异 |
| `SPGRT` | Blocking Reason: Date | 日期差异（发票来时还没到约定的交货日期） |
| `SPGRS` | Blocking Reason: Item Amount | 行金额超过上限 |
| `SPGRC` | Blocking Reason: Quality | 质检还没做出“合格”的使用决策 |
| `SPGRQ` | Manual Blocking Reason | 手工冻结这一行 |

### 除了差异，还有这些冻结

- **手工冻结**：在发票抬头选一个付款冻结码，或勾选某一行的手工冻结 [src:2]。
- **按金额冻结**：行金额超过设定上限的，这一行记上冻结原因，整张发票被冻结 [src:2]。
- **随机抽查冻结**：按设定随机冻结整张发票 [src:2]。

这些冻结（随机抽查是整张发票级的，没有行项目原因）都会让系统在财务凭证的供应商行上自动设置付款冻结 [src:2]。

### 冻结期间：付款运行会跳过

付款冻结用来阻止某些发票或某些供应商被付款 [src:4]。付款运行生成付款建议时不会付被冻结的发票；在编辑付款建议时能不能去掉冻结，取决于冻结的类型 [src:4]。

### 怎么解冻：MRBR

在 [[tcode-MRBR]]（或同名 Fiori 应用 Release Blocked Invoices）里解冻 [src:3]：

- **手工解除**：可以按“因差异冻结”“手工付款冻结”“随机冻结”等筛选 [src:3]。删掉一张发票最后一个冻结原因并保存，这张发票就被放行 [src:3]。
- **自动解除**：只适用于因差异冻结的发票 [src:3]。系统检查原因是否已经不成立：数量冻结在后来又收了货或开了贷项后可以解除；价格冻结在订单价格改了或有了后续贷记（subsequent credit）后可以解除；质量冻结在质检做出“合格”的使用决策后解除；日期冻结在到了交货日期后解除 [src:3]。
- **抬头上的手工冻结要单独解除** [src:3]。
- 放行整张发票时，系统删掉的是供应商行上的付款冻结，**行项目上的冻结原因不会被改动** [src:3]。

例子里：如果采购员确认 10.5 元是对的，把订单价格改成 10.5 元，价格冻结的原因就不成立了，可以用 MRBR 的自动解除放行这张发票 [src:3]；之后付款运行就能付这 1050 元。

### 容易搞错的地方

- 发票被冻结 ≠ 发票没过账。被冻结的发票已经记账，欠款已经在供应商账上 [src:1]。
- 整张放行时，行项目上的冻结原因不会被改动 [src:3]，所以不能只拿它来判断“现在还冻不冻结”，要看财务凭证供应商行上的付款冻结。
- 冻结码的取值（如 R）和容差都是配置，不同公司可能不一样。

## 技术细节

- 登记发票、产生冻结：[[tcode-MIRO]]。解除冻结：[[tcode-MRBR]]（Release Blocked Invoices）。付款：[[tcode-F110]]。
- 冻结原因：发票行项目表 [[table-RSEG]] 的 `SPGRP`、`SPGRM`、`SPGRT`、`SPGRS`、`SPGRC`、`SPGRQ` 等字段。
- 付款冻结：会计凭证行项目 [[table-BSEG]] 的 {{BSEG-ZLSPR}}，发票抬头 [[table-RBKP]] 的 {{RBKP-ZLSPR}}；两者的数据元素都是 DZLSPR（Schlüssel für Zahlungssperre，付款冻结键），可选的值来自表 T008（系统描述 “Blocking Reasons for Automatic Payment Transcations”，原文如此）。
