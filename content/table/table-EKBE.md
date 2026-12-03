---
id: table-EKBE
type: table
title: EKBE 采购订单历史 (History per Purchasing Document)
summary: EKBE 是采购订单的“流水账”：这张订单的每一行后来收了几次货、来了几张发票，每发生一次就记一行，并写明对应的是哪张凭证。
aliases: [EKBE, 采购订单历史, PO History, 采购凭证历史]
prereqs: [basics-documents]
related: [proc-p2p-tables, concept-grir, concept-three-way-match, obj-purchase-order, table-EKPO, table-MATDOC, table-RBKP, concept-po-history]
sources:
  - { title: "SAP Help – Displaying the Purchase Order History（R/3 4.6C）", url: "https://help.sap.com/saphelp_46c/helpdata/en/fd/45becd9d6411d189b60000e829fbbd/content.htm" }
  - { title: "SAP Help – Displaying Invoices in the Purchase Order History（R/3 4.6C）", url: "https://help.sap.com/SAPHelp_46c/helpdata/EN/6e/121bd09f0411d189b80000e829fbbd/content.htm" }
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [EKBE, "EKBE fields", "EKBE-VGABE 域值 1/2/3/4/9/P", "EKBE-SHKZG 域值 S/H", "EKBE-BEWTP 值表 T163B", "EKBE-GJAHR 数据元素 MJAHR", "EKBE-BELNR 数据元素 MBLNR", "EKBE-BUZEI 数据元素 MBLPO", EKKO, EKPO, MATDOC, RBKP, RSEG]
fields:
  - { name: EBELN, desc: "采购订单号（采购凭证号）", key: true, check: EKKO }
  - { name: EBELP, desc: "采购订单行号", key: true, check: EKPO }
  - { name: ZEKKN, desc: "账户分配序号。账户分配 = 这笔采购的费用记到谁头上（例如哪个成本中心）；一行订单拆给多个对象时，用它区分是哪一份", key: true }
  - { name: VGABE, desc: "这条历史是哪种业务：1 = 收货（Goods Receipt），2 = 发票（Invoice Receipt），还有其他取值", key: true }
  - { name: GJAHR, desc: "后续凭证（物料凭证或发票凭证）的年度", key: true }
  - { name: BELNR, desc: "后续凭证号：这条历史对应的那张凭证的编号（是哪种凭证，看 VGABE）", key: true }
  - { name: BUZEI, desc: "后续凭证里的行号", key: true }
  - { name: BEWTP, desc: "采购订单历史类别（取值由 SAP 表 T163B 定义）" }
  - { name: BWART, desc: "移动类型：三位数代码，说明这是哪一种货物移动（例如采购收货、退货）" }
  - { name: BUDAT, desc: "过账日期" }
  - { name: MENGE, desc: "数量" }
  - { name: DMBTR, desc: "本币金额（本币 = 公司记账用的货币，例如人民币）" }
  - { name: WAERS, desc: "币种" }
  - { name: SHKZG, desc: "借贷标识：S = 借方（Soll），H = 贷方（Haben）" }
---
## 用途

一张 {{采购订单}} 下出去之后，后面还会陆续发生很多事：货分两次送到、发票来了一张、又退了一部分货……EKBE 就是专门记这些“后来发生的事”的表；在采购订单界面的“采购订单历史”页签里，看到的就是收货和发票的历史 [src:1]（{?这个页签的数据就来自 EKBE?}）。打个比方：采购订单是你的点餐单，EKBE 是服务员在单子背面一笔一笔记的“上了哪道菜、结了多少钱”。

每当有人针对某个订单行做 {{收货}} 或 {{发票校验}} 并过账，系统就往 EKBE 里加一行，写明：

- 是哪张订单、哪一行（{{EKBE-EBELN}}、{{EKBE-EBELP}}）；
- 发生的是什么业务（{{EKBE-VGABE}}）；
- 对应哪张凭证（{{EKBE-GJAHR}} + {{EKBE-BELNR}} + {{EKBE-BUZEI}}）；
- 多少数量、多少钱（{{EKBE-MENGE}}、{{EKBE-DMBTR}}），以及是加还是减（{{EKBE-SHKZG}}）。

## 读懂 VGABE

{{EKBE-VGABE}} 是理解 EKBE 最关键的字段。它的取值写在 SAP 标准域 VGABE 里（本站已在系统中核对），入门只需要记住两个：

- **1 = Goods Receipt（收货）**：这一行对应一张物料凭证。
- **2 = Invoice Receipt（发票）**：这一行对应一张供应商发票（{?此时 BELNR 是发票凭证号，即 RBKP 里的号码?}）。

其他取值还有 3（后续借/贷）、4（预付款）、9（服务确认单）、P（Invoice Parking，暂存的发票，见 [[concept-po-history]]）等，遇到再查。

## 与其他表的关系

- **EKKO / EKPO**：采购订单的{{抬头}}和{{行项目}}。EKBE 用 EBELN + EBELP 挂在 EKPO 的某一行下面。
- **MATDOC**：S/4HANA 存物料凭证的表。当 VGABE = 1 时，EKBE 的 GJAHR + BELNR + BUZEI 就是物料凭证的年度、编号和行号（这三个字段的数据元素正是物料凭证用的 MJAHR、MBLNR、MBLPO，已在系统核对）。
- **RBKP / RSEG**：供应商发票的抬头和行项目。{?当 VGABE = 2 时，EKBE 的 GJAHR + BELNR 指向 RBKP 中的那张发票。?}

所以想回答“这张订单收了多少货、开了多少票”，查 EKBE 就够了；它也是理解 {{GR/IR}} 的钥匙，见 [[concept-grir]]。

## 小心

- EKBE 的主键里有 GJAHR + BELNR + BUZEI，但它们的含义**随 VGABE 变**：VGABE = 1 时是物料凭证号，VGABE = 2 时是发票号。{?VGABE 取其他值时，BELNR 还可能是别的凭证号（例如服务确认单号、预付款的会计凭证号）。?} 写程序关联其他表前，一定先按 VGABE 过滤。
- VGABE = 1 / 2 时，EKBE 里的 BELNR 是物料凭证号或发票号，**不是**财务的会计凭证号：从订单历史里点发票号，还要再选“后续凭证 → 会计凭证”才能看到财务那张凭证 [src:2]。
