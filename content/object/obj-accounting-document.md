---
id: obj-accounting-document
type: object
title: 会计凭证 (Accounting Document)
summary: 会计凭证是财务账本上的“一页记录”：收货、发票、付款这些动到钱的业务，过账后都会生成一张会计凭证，写明哪个科目记借方、哪个科目记贷方、各多少钱。S/4HANA 里它的抬头在 BKPF，行项目在 BSEG 和通用日记账 ACDOCA。
aliases: [Accounting Document, BKPF, 会计凭证, 财务凭证, FI 凭证, FI Document, Journal Entry]
bor: BKPF
prereqs: [basics-documents, basics-double-entry]
related: [table-BKPF, table-BSEG, table-ACDOCA, concept-grir, obj-supplier-invoice, obj-payment-run, obj-goods-receipt, proc-p2p]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [BKPF, BSEG, ACDOCA, "BKPF-BUKRS", "BKPF-BELNR", "BKPF-GJAHR", "BKPF-BLART", "BKPF-BUDAT", "BKPF-BSTAT 域值 V", "BKPF-STBLG", "BKPF-XREVERSAL", "BKPF-AWTYP", "BKPF-AWKEY", "RBKP-BELNR", "BSEG-BSCHL", "BSEG-HKONT", "BSEG-SHKZG", "BSEG-AUGBL", "BSEG-AUGDT", FB03, FB50, FB08, FBL1N, BAPI_ACC_DOCUMENT_POST, "BAPI_ACC_DOCUMENT_POST 参数 DOCUMENTHEADER/ACCOUNTGL/ACCOUNTPAYABLE/CURRENCYAMOUNT/RETURN/EXTENSION2", BAPI_ACC_DOCUMENT_CHECK, BAPI_ACC_DOCUMENT_REV_POST, BAPI_TRANSACTION_COMMIT, BAPI_TRANSACTION_ROLLBACK, ACC_DOCUMENT]
sources:
  - { title: "SAP Learning – Configuring the Header and Line Items of Financial Accounting (FI) Documents", url: "https://learning.sap.com/courses/customizing-core-settings-in-financial-accounting-in-sap-s4hana/configuring-the-header-and-line-items-of-financial-accounting-fi-documents" }
  - { title: "SAP Help – Posting Documents in General Ledger Accounting（R/3 4.6C）", url: "https://help.sap.com/saphelp_46c/helpdata/en/96/8b3f3743ce11d189ee0000e81ddfac/content.htm" }
  - { title: "SAP Help – Clearing Open Items（R/3 4.6C）", url: "https://help.sap.com/saphelp_46c/helpdata/en/01/a9ba42455711d182b40000e829fbfe/content.htm" }
  - { title: "SAP PRESS Blog – What Is SAP's Universal Journal?", url: "https://blog.sap-press.com/what-is-saps-universal-journal" }
  - { title: "SAP Learning – Posting a Goods Receipt（Business Processes in SAP S/4HANA Sourcing & Procurement 课程）", url: "https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-procurement/posting-a-goods-receipt" }
  - { title: "SAP Learning – Entering an Invoice（Business Processes in SAP S/4HANA Sourcing & Procurement 课程）", url: "https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-procurement/entering-an-invoice" }
  - { title: "SAP Learning – Running the Payment Program（Configuring Additional Settings in Financial Accounting in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/configuring-additional-settings-in-financial-accounting-in-sap-s-4hana/running-the-payment-program" }
  - { title: "SAP Learning – Understanding Purchasing (MM Integration)（Configuring Additional Settings in Financial Accounting in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/configuring-additional-settings-in-financial-accounting-in-sap-s-4hana/understanding-purchasing-mm-integration" }
  - { title: "SAP PRESS Blog – How to Create an Invoice Receipt in SAP S/4HANA", url: "https://blog.sap-press.com/how-to-create-an-invoice-receipt-in-sap-s4hana" }
  - { title: "SAP Learning – Discovering Financial Basics（Handling Accounting in SAP Business One 课程）", url: "https://learning.sap.com/courses/handling-accounting-in-sap-business-one/discovering-financial-basics-1" }
  - { title: "SAP Learning – Discussing the Concept of the Universal Journal（Outlining Cost Management and Profitability Analysis 课程）", url: "https://learning.sap.com/courses/outlining-cost-management-and-profitability-analysis/discussing-the-concept-of-the-universal-journal_f62cf151-5562-44f5-8ff6-df16fb232e94" }
---
## 是什么

社团的财务同学有一本账本。每发生一件动到钱的事——买的小风扇到了、商家的发票来了、钱转出去了——他就在账本上新写一页：今天几号、什么事，下面几行写“哪个科目记左栏（借）多少、哪个科目记右栏（贷）多少”，左右两边加起来必须相等。

SAP 里的这一页就是 {{会计凭证}}（Accounting Document）。它有一个 {{抬头}}（整张凭证共用的信息，例如过账日期、{{凭证类型}}）和至少两行、最多 999 行的 {{行项目}} [src:1]；每一行的 {{记账码}} 决定这一行记哪类科目、记借方还是贷方 [src:1]。

| 社团账本 | SAP 会计凭证 |
|---|---|
| 账本上新写一页 | 过账生成一张会计凭证 |
| 页码 | 凭证号；和公司代码、会计年度一起才唯一 [src:1] |
| 左右两栏必须相等 | 借方合计 = 贷方合计才能 {{过账}} [src:2] |
| 账还清后打个勾 | {{清账}}：在行上写入清账凭证号和清账日期 [src:3] |

在[[proc-p2p|采购到付款]]里，大部分会计凭证不是财务手工录的，而是业务动作顺带生成的。用本知识库的例子（100 个 × 10 元 = 1000 元，不算税），一共有三张：

**收货**：计价的收货除了物料凭证，还会生成一张会计凭证 [src:5]。

| | 科目 | 金额 |
|---|---|---|
| {{借方}} | 库存（存货科目） | 1000 |
| {{贷方}} | GR/IR | 1000 |

收货时系统借记库存科目，对方科目就是 GR/IR [src:8]。

**发票校验**：发票过账时生成发票凭证和会计凭证 [src:6]。

| | 科目 | 金额 |
|---|---|---|
| 借方 | GR/IR | 1000 |
| 贷方 | {{供应商}}（{{应付账款}}） | 1000 |

发票过账时借记 GR/IR、贷记供应商 [src:9]，GR/IR 上这笔就抵平了，详见 [[concept-grir]]。

**付款**：付款运行生成付款凭证 [src:7]。

| | 科目 | 金额 |
|---|---|---|
| 借方 | 供应商（应付账款） | 1000 |
| 贷方 | 银行存款（实际系统里通常先记银行清账子科目，见下） | 1000 |

负债减少记借方，资产减少记贷方 [src:10]。{?实际付款运行常常先贷记一个“银行清账科目”（在途，也就是钱已经发出、银行还没确认到账），等银行对账单回来再转到银行存款科目；这里为了好懂直接写成银行存款。?}付款怎么跑见 [[obj-payment-run]]。

## 生命周期与状态

1. **（可选）暂存**：先保存但不记账，{{BKPF-BSTAT}} = V（系统描述 “Vorerfaßter Beleg”，预先录入的凭证）。
2. **过账**：借贷平衡才能过账；过账后系统更新各科目余额 [src:2]。普通记账凭证 BSTAT 为空（“Normaler Beleg”）。
3. **清账**：供应商行这样的 {{未清项}}，被付款抵平后清账，系统在行上写入清账凭证号 {{BSEG-AUGBL}} 和清账日期 {{BSEG-AUGDT}} [src:3]。实际业务里，供应商发票通常由付款程序在付款时顺带清账 [src:3]。
4. **{{冲销}}**：要撤销一张已过账的会计凭证，用事务码 FB08（Reverse Document）冲销。{?冲销会生成一张方向相反的冲销凭证。?}{?原凭证被冲销后，原凭证和冲销凭证的 {{BKPF-STBLG}} 互相记着对方的凭证号；区分哪张是原凭证、哪张是冲销凭证看 BKPF-XREVERSAL。?}{?由收货、发票带出来的会计凭证，一般要在原业务那边冲销（见 [[obj-goods-receipt]]、[[obj-supplier-invoice]]），而不是直接用 FB08。?}

## 关键要素

| 要素 | 人话 | 存在哪 |
|---|---|---|
| 公司代码 + 凭证号 + 会计年度 | 一起唯一确定一张凭证 [src:1] | {{BKPF-BUKRS}} + {{BKPF-BELNR}} + {{BKPF-GJAHR}} |
| 凭证类型 | 区分这是哪类业务的凭证 [src:1]；代码由配置决定 | {{BKPF-BLART}} |
| 过账日期 | 记到哪一天的账上 | {{BKPF-BUDAT}} |
| 来源 | 这张凭证是哪张业务单据（例如供应商发票）带出来的 | {{BKPF-AWTYP}} + {{BKPF-AWKEY}} |
| 记账码 | 每行记哪类科目、借还是贷 [src:1] | {{BSEG-BSCHL}} |
| 科目 | 每行记哪个总账科目 | {{BSEG-HKONT}} |
| 借贷 | S = 借方，H = 贷方 | {{BSEG-SHKZG}} |

注意：供应商发票有两个号——采购这一侧的发票凭证号（{{RBKP-BELNR}}）和财务这一侧的会计凭证号（BKPF-BELNR），两个号不同。

## 事务码

- FB03（Display Document）：按公司代码、凭证号、年度显示一张会计凭证。
- FB50（G/L Acct Pstg: Single Screen Trans.）：手工录一张总账凭证。
- FB08（Reverse Document）：冲销会计凭证。
- FBL1N（Vendor Line Items）：看一个供应商的行项目，哪些未清、哪些已清。

## 表

- [[table-BKPF]]：凭证抬头，每张凭证一条。
- [[table-BSEG]]：凭证行项目；S/4HANA 里仍然存在，在未清项管理中仍然重要 [src:4]。
- [[table-ACDOCA]]：S/4HANA 的 {{通用日记账}} 行项目表，{{财务会计}} 和 {{管理会计}} 的业务记在这一张表里 [src:11]。

（ECC 中没有 ACDOCA：总账、管理会计等实际数据分在多张表里，S/4HANA 把它们都挪进了通用日记账 [src:4]。）

## BAPI

- BAPI_ACC_DOCUMENT_POST（系统描述 “Accounting: Posting”）：在程序里过账一张会计凭证。主要参数：抬头 DOCUMENTHEADER；总账行 ACCOUNTGL、供应商行 ACCOUNTPAYABLE（都是可选的表参数，按需要填）；金额 CURRENCYAMOUNT（必填）；返回消息 RETURN（必填）。
- BAPI_ACC_DOCUMENT_CHECK（“Accounting: Check”）：只检查不过账，可以先用它试一下。
- BAPI_ACC_DOCUMENT_REV_POST（“Accounting: Post Reversal”）：冲销。
- {?调用 BAPI_ACC_DOCUMENT_POST 后，要先看 RETURN：里面有类型为 E 或 A 的消息就是失败，应调用 BAPI_TRANSACTION_ROLLBACK；没有错误时再调用 BAPI_TRANSACTION_COMMIT，凭证才真正保存。?}

## 增强

- ACC_DOCUMENT：标准 {{BAdI}}（系统描述 “Change to External Document before Accessing Acc. Interface”）。{?常用于在通过 BAPI_ACC_DOCUMENT_POST 过账前，把 EXTENSION2 里传进来的附加字段写进凭证。?}入门阶段了解它存在即可。
