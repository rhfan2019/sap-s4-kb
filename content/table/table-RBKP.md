---
id: table-RBKP
type: table
title: "RBKP 发票凭证抬头 (Document Header: Invoice Receipt)"
summary: RBKP 存供应商发票的抬头：每张发票一条记录，写着哪个供应商开的、多少钱、什么日期，以及这张发票现在是暂存、已过账还是别的状态。
aliases: [RBKP, 发票抬头, 发票凭证抬头, Invoice Document Header]
prereqs: [obj-supplier-invoice]
related: [proc-p2p-tables, table-RSEG, tcode-MIRO, bapi-BAPI_INCOMINGINVOICE_CREATE1, table-EKBE, concept-price-variance-block, table-BKPF]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [RBKP, "RBKP fields", "RBKP-BELNR 数据元素 RE_BELNR", "RBKP-RBSTAT 域值 A/B/C/D/E/5", "RBKP-XRECH 数据元素 XRECH", "RBKP-LIFNR 数据元素 LIFRE", "RBKP-ZLSPR 数据元素 DZLSPR", "RBKP-STBLG 数据元素 RE_STBLG", RSEG, MIRO, MR8M, MRBR]
sources:
  - { title: "SAP Learning – Working with Logistics Invoice Verification（Invoice Verification in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/invoice-verification-in-sap-s-4hana/working-with-logistics-invoice-verification" }
  - { title: "SAP Learning – Parking of Documents（Invoice Verification in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/invoice-verification-in-sap-s-4hana/parking-of-documents" }
  - { title: "SAP Learning – Handling Credit Memos and Reversals（Invoice Verification in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/invoice-verification-in-sap-s-4hana/handling-credit-memos-and-reversals-1" }
fields:
  - { name: MANDT, desc: "集团号", key: true }
  - { name: BELNR, desc: "发票凭证号（物流发票校验这边的号，不是财务会计凭证号）", key: true }
  - { name: GJAHR, desc: "会计年度", key: true }
  - { name: BLART, desc: "凭证类型" }
  - { name: BLDAT, desc: "凭证日期：发票上写的开票日期" }
  - { name: BUDAT, desc: "过账日期" }
  - { name: USNAM, desc: "录入人" }
  - { name: XBLNR, desc: "参考凭证号" }
  - { name: BUKRS, desc: "公司代码" }
  - { name: LIFNR, desc: "开票方：开这张发票的供应商" }
  - { name: WAERS, desc: "币种" }
  - { name: RMWWR, desc: "发票总金额" }
  - { name: ZTERM, desc: "付款条件代码" }
  - { name: XRECH, desc: "发票/贷项标识（系统描述 Indicator: post invoice）" }
  - { name: STBLG, desc: "冲销凭证号：这张发票被冲销时，冲销它的那张凭证的号" }
  - { name: RBSTAT, desc: "发票凭证状态：A = 已暂存，5 = 已过账，还有其他取值" }
  - { name: ZLSPR, desc: "发票抬头上的付款冻结代码" }
---
## 用途

RBKP 在系统中的描述是 “Document Header: Invoice Receipt”。在 [[tcode-MIRO]] 里登记一张 {{供应商发票}}，就会在 RBKP 里留下一条抬头记录；发票的每一行（对应哪张订单的哪一行）在 [[table-RSEG]]。打个比方：RBKP 像报销单最上面那栏“谁开的票、哪天、总共多少钱、审到哪一步”。

{{RBKP-BELNR}} 是“发票凭证号”，属于采购这一侧（物流发票校验）。发票过账后，财务那边还有一张单独编号的 {{会计凭证}}；两个号不是同一个 [src:1]。

用本知识库的例子：供应商开来 1000 元的发票（不算税），过账后 RBKP 里有一条记录，{{RBKP-RMWWR}} = 1000，{{RBKP-RBSTAT}} = 5。

## 读懂 RBSTAT

{{RBKP-RBSTAT}} 告诉你这张发票走到哪一步了。取值写在 SAP 标准域 RBSTAT 里（已在系统核对），入门常见的几个：

| 值 | 系统里的描述 | 人话 |
|---|---|---|
| A | Parked | 已 {{暂存}}，还没正式过账 |
| B | Parked and completed | 暂存并标记为“已录完” |
| C | Parked and held | 暂存后被保留 |
| D | Entered and held | 录入后被保留 |
| E | Parked and released | 暂存后已放行 |
| 5 | Posted | 已过账 |

暂存的发票会生成状态为“Parked”（或“Parked and completed”）的发票凭证，并会更新采购订单历史 [src:2]；而“保留”（held）的发票只做最少的检查，不传到财务、也不更新采购订单历史 [src:2]。

## 与其他表的关系

- **RSEG**：发票行项目，靠 BELNR + GJAHR 挂在 RBKP 下面，见 [[table-RSEG]]。
- **EKBE**：发票过账后，采购订单历史 [[table-EKBE]] 里会记一行（VGABE = 2）。

## 小心

- 只看 RBKP 里有记录，不代表发票已经过账，要看 {{RBKP-RBSTAT}}。
- 冲销发票时，系统会根据原发票自动生成一张贷项凭证 [src:3]；{?原发票的 {{RBKP-STBLG}} 记下这张冲销凭证的号。?}冲销用事务码 MR8M（系统描述 “Cancel Invoice Document”）。
- {?{{RBKP-ZLSPR}} 记的是发票抬头上的付款冻结代码；因数量/价格差异被系统冻结的发票，冻结原因记在行项目上，真正阻止付款的冻结在财务的供应商行上。所以不能只靠 ZLSPR 判断发票是否被冻结。被冻结的发票可用 [[tcode-MRBR]] 解除。?}具体的冻结规则见 [[concept-price-variance-block]]。
