---
id: basics-double-entry
type: basics
title: 复式记账入门：借、贷、科目与清账 (Double-Entry Bookkeeping)
summary: 复式记账就是每一笔钱的变动都记两次：一个科目记在左边的“借方”，另一个科目记在右边的“贷方”，两边金额必须相等；借和贷只是“左栏”和“右栏”，不是“借钱”“贷款”的意思。之后把互相抵消的借、贷配成对并标记已结清，就叫清账。
aliases: [复式记账, 借贷, 借贷记账法, Double-Entry Bookkeeping, Debit and Credit, 借方和贷方]
prereqs: [basics-documents]
related: [concept-grir, basics-org-structure, basics-tcode-table, obj-accounting-document, obj-payment-run]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [BKPF, BSEG, ACDOCA, "BSEG-SHKZG 数据元素 SHKZG", "域 SHKZG 域值 S/H"]
sources:
  - { title: "OpenLearn（The Open University）– 2.5 T-accounts, debits and credits（Introduction to bookkeeping and accounting）", url: "https://www.open.edu/openlearn/money-business/introduction-bookkeeping-and-accounting/content-section-2.5" }
  - { title: "SAP Learning – Discovering Financial Basics（Handling Accounting in SAP Business One 课程）", url: "https://learning.sap.com/courses/handling-accounting-in-sap-business-one/discovering-financial-basics-1" }
  - { title: "SAP Help – Posting Documents in General Ledger Accounting（R/3 4.6C）", url: "https://help.sap.com/saphelp_46c/helpdata/en/96/8b3f3743ce11d189ee0000e81ddfac/content.htm" }
  - { title: "SAP Learning – Recording Financial Transactions for the General Ledger Accounting in SAP S/4HANA to Support the Universal Journal", url: "https://learning.sap.com/courses/outlining-processes-in-record-to-report/recording-financial-transactions-for-the-general-ledger-accounting-in-sap-s-4hana-to-support-the-universal-journal_c9331290-59f3-4e44-853a-08bfabc1a796" }
  - { title: "SAP Help – Clearing Open Items（R/3 4.6C）", url: "https://help.sap.com/saphelp_46c/helpdata/en/01/a9ba42455711d182b40000e829fbfe/content.htm" }
---
## 生活类比

你是社团的财务，社团有一个银行账户。今天你用社团账户付了 300 元，买了一台活动用的音箱，以后社团会一直用它。

如果只记一笔“银行少了 300 元”，一个月后翻账本你会疑惑：钱去哪了？
复式记账的想法是**每件事都从两头记**：

- 一头：社团多了一台值 300 元的音箱（钱**去了哪**）；
- 另一头：银行存款少了 300 元（钱**从哪来**）。

两头金额一样，所以整本账永远是平的；任何一笔钱都能追到“从哪来、到哪去”。这就是 {{复式记账}}。

## 借和贷：只是“左栏”和“右栏”

先忘掉“借钱”“贷款”的日常意思。在会计里：

- {{借方}}（Debit）= 一个账户的**左边一栏**；
- {{贷方}}（Credit）= 一个账户的**右边一栏** [src:1]。

每笔业务都要至少记两次：在一个账户里记一笔借，同时在另一个账户里记一笔贷 [src:1]。一笔业务也可以有多行（例如两个借方、一个贷方），只要借方合计 = 贷方合计。这里的“账户”就是 {{科目}}，例如“库存”“银行存款”“应付账款”。

## 哪边表示增加？

记在左边还是右边，取决于科目是哪一类（所有者权益 Equity = 公司属于股东的那部分）[src:2]：

| 科目类型 | 例子 | 增加记在 |
|---|---|---|
| {{资产}} | 库存、银行存款 | 借方 |
| {{费用}} | 办公用品、房租 | 借方 |
| {{负债}} | 欠供应商的钱（{{应付账款}}） | 贷方 |
| 收入 | 卖东西赚的钱 | 贷方 |
| 所有者权益 | 股东投进来的钱 | 贷方 |

反过来，资产减少记贷方，负债减少记借方 [src:2]。

所以上面社团的例子写成会计分录就是：

| | 科目 | 金额 |
|---|---|---|
| 借方 | 音箱（设备，资产） | 300 |
| 贷方 | 银行存款（资产） | 300 |

音箱这个资产增加，记借方；银行存款这个资产减少，记贷方 [src:2]。SAP 的 S/4HANA 财务课程里也有同样结构的例子：付一笔销售佣金，借记佣金费用科目、贷记银行科目 [src:4]。

一个科目的 {{余额}} 是借方合计与贷方合计的差额 [src:2]：借方多，叫借方余额；贷方多，叫贷方余额。资产、费用类科目的余额一般在借方，负债、收入、所有者权益类科目的余额一般在贷方 [src:2]。

## 在 SAP 里：借贷不平就不能过账

在 SAP 里，一条 {{分录}} 就是一张 {{会计凭证}}：抬头写过账日期、凭证类型（区分这是哪类业务的凭证，例如供应商发票还是付款）等整张共用的信息，下面每一行记一个科目和借方或贷方金额 [src:4]。**一张凭证里借方合计和贷方合计相等（差额为零）时才能 {{过账}}**；借贷不平，系统不让过账 [src:3]。过账后系统会更新各科目的余额 [src:3]。

用采购举例（100 个物料，每个 10 元，共 1000 元；没有算税；为了先看清借贷，这里**跳过了 GR/IR 这个中间站**，真实流程见 [[concept-grir]]）：

**第 1 步：货到了、发票也到了，钱还没付。** 公司多了 1000 元的库存，同时欠供应商 1000 元：

| | 科目 | 金额 |
|---|---|---|
| 借方 | 库存 | 1000 |
| 贷方 | 供应商（应付账款） | 1000 |

库存是资产，增加记借方；欠供应商的钱是负债，增加记贷方 [src:2]。

**第 2 步：付款。** 银行存款少了 1000 元，欠供应商的钱也没了：

| | 科目 | 金额 |
|---|---|---|
| 借方 | 供应商（应付账款） | 1000 |
| 贷方 | 银行存款 | 1000 |

负债减少记借方，资产减少记贷方 [src:2]。

两步走完，供应商科目里一贷 1000、一借 1000，余额为零。

## 清账：把“对上了”的借和贷配成对

余额为零还不够。财务还想知道：**哪一张发票已经付了**？这就需要 {{清账}}。

- 没有结清的记账行叫 {{未清项}}，它代表一件还没办完的事，例如一张还没付钱的供应商发票 [src:5]。
- 供应商（和客户）科目自动按未清项管理；普通总账科目要在科目主数据里单独打开这个选项，GR/IR 科目就是典型例子 [src:5]。
- 清账时，被配成一对（或一组）的几行，金额加起来必须正好为零 [src:5]；清账后，系统在这些行上写入清账凭证号和清账日期，它们就从“未清”变成“已清” [src:5]。

上面的例子里，第 2 步的付款行（借 1000）和第 1 步的发票行（贷 1000）配成一对、正好抵平，于是这张发票被清账，标为已付。实际业务里，供应商发票通常由付款程序在付款时顺带清账 [src:5]；GR/IR 科目的清账见 [[concept-grir]]。

## 技术细节

- 会计凭证抬头存在 BKPF（Accounting Document Header）。S/4HANA 的通用日记账（Universal Journal）把财务会计和管理会计的业务都记成日记账分录 [src:4]，它的行项目表是 ACDOCA（Universal Journal Entry Line Items）。{?ACDOCA 是 S/4HANA 才有的表，ECC 中没有：它是通用日记账的行项目表，每行同时带着财务（FI）和管理会计（CO）的维度；S/4HANA 中 BSEG 表仍然存在，继续存放财务会计（FI）凭证的行项目。?}
- SAP 在表里用一个字母表示借贷：S = 借方（德语 Soll），H = 贷方（德语 Haben）。例如会计凭证行项目表 BSEG 的字段 SHKZG 就是借贷标识（域 SHKZG 的固定值 S/H 已在系统核对）。

## 一句话记住

1. 借 = 左栏，贷 = 右栏；每笔业务至少一借一贷，可以有多行，借方合计 = 贷方合计。
2. 资产、费用增加记借方；负债、收入增加记贷方。
3. 借贷不平，SAP 不让过账。
4. 清账 = 把正好抵平的借和贷配成对，标为已结清。

下一步：读 [[concept-grir]]，看收货和发票在 SAP 里到底怎么记账、GR/IR 怎么清账。
