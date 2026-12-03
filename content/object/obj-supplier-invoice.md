---
id: obj-supplier-invoice
type: object
title: 供应商发票 (Supplier Invoice)
summary: 供应商发票是供应商开来的“请付款”的单据。财务在 SAP 里对照采购订单和收货登记它（发票校验），系统核对数量和价格，过账后这笔钱记到欠供应商的账上，等待付款。
aliases: [Supplier Invoice, Incoming Invoice, Vendor Invoice, BUS2081, 供应商发票, 发票, 进项发票]
bor: BUS2081
prereqs: [basics-documents, basics-double-entry, obj-purchase-order, obj-goods-receipt]
related: [tcode-MIRO, table-RBKP, table-RSEG, bapi-BAPI_INCOMINGINVOICE_CREATE1, concept-three-way-match, concept-grir, tcode-MRBR, table-EKBE, concept-price-variance-block, obj-accounting-document, obj-payment-run, proc-p2p]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [BUS2081, MIRO, MIR4, MIR5, MIR6, MIR7, MR8M, MRBR, RBKP, RSEG, "RBKP-BELNR", "RBKP-GJAHR", "RBKP-LIFNR", "RBKP-BLDAT", "RBKP-BUDAT", "RBKP-XBLNR", "RBKP-RMWWR", "RBKP-RBSTAT", "RBKP-RBSTAT 域值 A/5", "RBKP-ZLSPR", "RSEG-EBELN", "RSEG-EBELP", "RSEG-MENGE", "RSEG-WRBTR", EKBE, BAPI_INCOMINGINVOICE_CREATE1, BAPI_INCOMINGINVOICE_CANCEL, INVOICE_UPDATE, "IF_EX_INVOICE_UPDATE 方法 CHANGE_AT_SAVE", "IF_EX_INVOICE_UPDATE 方法 CHANGE_BEFORE_UPDATE", "IF_EX_INVOICE_UPDATE 方法 CHANGE_IN_UPDATE"]
sources:
  - { title: "SAP Learning – Entering an Invoice（Business Processes in SAP S/4HANA Sourcing & Procurement 课程）", url: "https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-procurement/entering-an-invoice" }
  - { title: "SAP Learning – Working with Logistics Invoice Verification（Invoice Verification in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/invoice-verification-in-sap-s-4hana/working-with-logistics-invoice-verification" }
  - { title: "SAP Learning – Parking of Documents（Invoice Verification in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/invoice-verification-in-sap-s-4hana/parking-of-documents" }
  - { title: "SAP Learning – Handling Credit Memos and Reversals（Invoice Verification in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/invoice-verification-in-sap-s-4hana/handling-credit-memos-and-reversals-1" }
  - { title: "SAP PRESS Blog – How to Create an Invoice Receipt in SAP S/4HANA", url: "https://blog.sap-press.com/how-to-create-an-invoice-receipt-in-sap-s4hana" }
  - { title: "SAP Learning – Discovering Financial Basics（Handling Accounting in SAP Business One 课程）", url: "https://learning.sap.com/courses/handling-accounting-in-sap-business-one/discovering-financial-basics-1" }
---
## 是什么

小风扇收到了，商家随后寄来一张发票：“100 个 × 10 元，共 1000 元，请付款”。社团的财务同学不会见票就付，而是先翻出订单和签收单比一比：订的是不是 100 个、每个 10 元？真收到 100 个了吗？都对得上，才在账本上记一笔“欠商家 1000 元”，等到付款日再付。

{{供应商发票}}（Supplier Invoice）就是商家寄来的这张发票；“比一比再记账”的动作，SAP 叫 {{发票校验}}（Logistics Invoice Verification）。

| 社团财务 | SAP 发票校验 |
|---|---|
| 翻出订单和签收单 | 输入订单号，系统带出订单行，并按订单和收货建议数量、金额 [src:1] |
| 比数量、比价格、算总数 | 检查内容、价格、算术是否正确，有差异时提示 [src:1] |
| 记一笔“欠商家 1000 元” | 过账：生成发票凭证和 {{会计凭证}} [src:1] |
| 到日子再付钱 | 付款不属于发票校验，是后面单独的一步 [src:1] |

## 生命周期与状态

用本知识库的例子：订单 100 个 × 10 元，已收货 100 个，发票 1000 元（不算税，假设发票价格和订单价格一样）。

1. **登记**：财务在 [[tcode-MIRO]] 或 Fiori 应用 Create Supplier Invoice 里输入发票 [src:2]。输入订单号后，系统建议订单行，并带出开票方、付款条件、币种 [src:2]。
2. **（可选）暂存**：资料不全时可以先 {{暂存}}（MIR7）。暂存会生成状态为“Parked”的发票凭证，同时在财务生成一张暂存凭证，并更新采购订单历史 [src:3]。另有一种“保留”（held）的发票，只做最少的检查，不传财务、也不更新订单历史 [src:3]。发票当前是哪种状态，记在 {{RBKP-RBSTAT}}（A = 已暂存，5 = 已过账，取值见 [[table-RBKP]]）。
3. **核对**：模拟或过账时，系统把发票的数量和金额与订单行比较 [src:2]——订单、收货、发票三方对照，这就是 [[concept-three-way-match]]。差异超出允许范围时，系统可以冻结这张发票、让它暂时不能付款 [src:1]；冻结原因怎么判断，见 [[concept-price-variance-block]]，解除冻结用 [[tcode-MRBR]]。
4. **过账**：生成发票凭证和会计凭证，并更新采购订单和财务里的信息 [src:1]：

| | 科目 | 金额 |
|---|---|---|
| {{借方}} | {{GR/IR}} | 1000 |
| {{贷方}} | {{供应商}}（{{应付账款}}） | 1000 |

为什么是这个方向：收货时 GR/IR 记在贷方，现在发票来了，借记 GR/IR 把它抵平；同时公司欠供应商 1000 元，{{负债}} 增加，所以贷记供应商 [src:5]。收货那一步的分录和两步合起来的效果见 [[concept-grir]]；会计凭证本身见 [[obj-accounting-document]]。

5. **付款**：发票过账后，这笔欠款等着付款。付款不属于发票校验 [src:1]。付款时欠款（负债）减少记借方、银行存款（资产）减少记贷方 [src:6]，分录见 [[basics-double-entry]]。付款怎么批量进行，见 [[obj-payment-run]]。
6. **冲销**：发票登错了，用 MR8M 冲销。冲销时系统根据原发票自动生成一张 {{贷项凭证}}（Credit Memo：方向和发票相反的单据，表示供应商少收或退钱）；只冲一部分则要手工开贷项凭证 [src:4]。冲销凭证本身不能再冲销 [src:4]。

发票过账后，[[table-EKBE]] 里这一订单行会多一条发票记录（VGABE = 2）。

## 关键要素

| 要素 | 人话 | 存在哪 |
|---|---|---|
| 发票凭证号 + 年度 | 唯一确定一张发票（采购这侧的号） | {{RBKP-BELNR}} + {{RBKP-GJAHR}} |
| 开票方 | 哪个供应商开的 | {{RBKP-LIFNR}} |
| 参考号 | 发票上的号码等参考信息 | {{RBKP-XBLNR}} |
| 凭证日期 / 过账日期 | 发票上的日期 / 记账日期 | {{RBKP-BLDAT}} / {{RBKP-BUDAT}} |
| 发票总额 | 含税总额；本例不算税，所以是 1000 元 | {{RBKP-RMWWR}} |
| 状态 | 暂存、已过账等 | {{RBKP-RBSTAT}} |
| 付款冻结码 | {?发票抬头上手工选的付款冻结码；因差异被系统自动冻结时不一定写在这里，详见 [[concept-price-variance-block]]?} | {{RBKP-ZLSPR}} |
| 对应的订单行 | 这部分金额对应哪张订单的哪一行 | {{RSEG-EBELN}} + {{RSEG-EBELP}} |
| 行数量、行金额 | 例：100 个、1000 元 | {{RSEG-MENGE}}、{{RSEG-WRBTR}} |

注意有**两个号**：发票凭证号属于采购这侧，财务那边的会计凭证另有编号 [src:2]。

## 事务码

- [[tcode-MIRO]]：登记并过账发票。
- MIR7：暂存发票；MIR4：系统描述 “Call MIRO - Change Status”；MIR5：发票凭证清单；MIR6：发票总览。
- MR8M：冲销发票。
- [[tcode-MRBR]]：解除被冻结的发票。

## 表

- [[table-RBKP]]：发票抬头，每张发票一条。
- [[table-RSEG]]：发票行项目，对应订单行。
- [[table-EKBE]]：订单历史中的发票记录。

## BAPI

- [[bapi-BAPI_INCOMINGINVOICE_CREATE1]]：程序里登记发票，可选择保留、暂存或直接过账。
- BAPI_INCOMINGINVOICE_CANCEL：冲销发票。

## 增强

- INVOICE_UPDATE：标准 {{BAdI}}（系统描述 “Business Add-In: Logistics Invoice Verification”），有 CHANGE_AT_SAVE、CHANGE_BEFORE_UPDATE、CHANGE_IN_UPDATE 三个方法，{?从名字看分别在保存时、写入数据库之前、更新过程中被调用。?}入门阶段了解它存在即可。
