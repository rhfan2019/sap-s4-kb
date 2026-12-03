---
id: basics-documents
type: basics
title: 主数据 vs 业务单据：“凭证”是什么
summary: SAP 里的数据分两类：长期不变、反复引用的“主数据”（供应商、物料），和每做一笔业务就新建一张的“业务单据”（采购订单）；而像收货这样的业务动作一旦“过账”，系统就会留下一张有编号的正式记录，这就是“凭证”。
aliases: [主数据, 业务单据, 凭证, Master Data, Transaction Data, Document]
related: [concept-grir, table-EKBE, basics-sap-client, basics-org-structure, basics-tcode-table, basics-double-entry, obj-business-partner, obj-material, obj-info-record, obj-purchase-requisition, obj-purchase-order, obj-goods-receipt, obj-supplier-invoice, proc-p2p]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [EKKO, EKPO, MATDOC, RBKP, RSEG]
sources:
  - { title: "SAP Help – Master Data（SAP Library, R/3 4.6C）", url: "https://help.sap.com/saphelp_46c/helpdata/en/d2/6f7df9415e11d182b10000e829fbfe/content.htm" }
  - { title: "SAP Help – transaction data (BC-DWB) 术语解释（R/3 4.70）", url: "https://help.sap.com/saphelp_470/helpdata/en/35/26b2fcafab52b9e10000009b38f974/content.htm" }
  - { title: "SAP Learning – Analyzing Material Valuation（S/4HANA Sourcing & Procurement 课程）", url: "https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-procurement/analyzing-material-valuation" }
---
## 生活类比

想象你在网上买东西：

- 你的**收货地址**、店铺里的**商品详情页**，填一次就一直在那儿，每次下单都直接引用——这像 {{主数据}}。
- 你每次下的**订单**，是这一次购买才有的记录，下次买东西会新生成一张——这像 {{业务单据}}。
- 付款成功后拿到的**电子收据**，有编号、有时间，想退款只能再开一张退款单，而不是把收据改掉——这像 {{凭证}}。

## 在 SAP 里怎么体现

**主数据：录一次，到处用。** SAP 把不随每笔业务变化、只需录入一次的通用资料叫主数据 [src:1]。采购里最常见的两种是 {{供应商}} 和 {{物料}}：供应商叫什么、银行账号是多少；物料叫什么、用什么单位计量。

**业务单据：每笔业务新建一张，并引用主数据。** SAP 把这类短期的、挂在某个主数据上的数据叫“交易数据”（Transaction Data）[src:2]。例如一张 {{采购订单}}：它写着“向供应商 A 买 100 个物料 B”，其中供应商 A、物料 B 都只是引用主数据里的编号，而“100 个、这一次”是订单自己的内容。

**凭证：过账后留下的正式记录。** 有些业务要真正“记账”。比如仓库确认货到了，就要做 {{收货}} 并 {{过账}}。过账时系统会生成一张 {{物料凭证}}（证明货物动了）；如果这批货要计价入账，还会同时生成至少一张 {{会计凭证}}（记录钱怎么记）[src:3]。

一句话记住三者的关系：

1. 主数据是“名词”：谁（供应商）、什么（物料）。
2. 业务单据是“一件事”：这一次要买什么。
3. 凭证是“这件事已经正式发生”的证据。{?凭证原则上不能直接改金额和数量，要撤销只能再做一张反向凭证?}，这个撤销动作叫 {{冲销}}。

> 小提醒：SAP 英文里采购订单、物料凭证、会计凭证都叫 *Document*（例如系统里采购订单抬头表 EKKO 的描述就是 “Purchasing Document Header”）。{?中文顾问口语里通常只把过账后产生的物料凭证、会计凭证叫“凭证”，把采购订单叫“订单”或“单据”。不过 SAP 的中文界面也会把采购订单叫“采购凭证”，所以在 EKBE 等页面看到“采购凭证号”时，通常就是采购订单号。?}

## 技术细节

不同的单据、凭证存在不同的表里（这里只先认个脸，后面的页会细讲）：

- 采购订单：{{抬头}}在 EKKO，{{行项目}}在 EKPO。
- 物料凭证：S/4HANA 里存在 MATDOC（{?ECC 时代存在 MKPF/MSEG 两张表?}）。
- 供应商发票：抬头 RBKP，行项目 RSEG。
- 采购订单后来发生了什么（收了几次货、来了几张发票），记在 [[table-EKBE]]。

想看一个把这些单据和凭证串起来的例子，读 [[concept-grir]]。会计凭证里的“借”“贷”是什么意思，先读 [[basics-double-entry]]；单据上的公司代码、工厂等是什么，读 [[basics-org-structure]]；表和界面的关系，读 [[basics-tcode-table]]。
