---
id: table-EBAN
type: table
title: EBAN 采购申请 (Purchase Requisition)
summary: EBAN 存采购申请：主键是“申请号 + 行号”，每个申请行一条记录，写着要什么物料、多少、哪天要、送到哪个工厂，以及审批状态和后来转成了哪张采购订单。
aliases: [EBAN, 采购申请表, Purchase Requisition Table]
prereqs: [obj-purchase-requisition]
related: [proc-p2p-tables, tcode-ME51N, bapi-BAPI_PR_CREATE, enh-ME_PROCESS_REQ_CUST, table-EKPO]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [EBAN, "EBAN fields", "EBAN-STATU 域值 N/B/A/K/L", "EBAN-FRGKZ 数据元素 FRGKZ", "EBAN-FLIEF 数据元素 FLIEF", "EBAN-LIFNR 数据元素 WLIEF", "EBAN-BSMNG 数据元素 BSMNG", "EBAN-LOEKZ 数据元素 ELOEK", "EBAN-EBAKZ 数据元素 EBAKZ", "EBAN-FRGZU 数据元素 FRGZU", "EBAN-EBELN 数据元素 BSTNR", "EBAN-EBELP 数据元素 BSTPO", "EBAN-INFNR", EBKN, "EBKN-BANFN", "EBKN-BNFPO", "EBKN-ZEBKN", EKKO, EKPO, EINA, EINE]
sources:
  - { title: "SAP Learning – Releasing Purchase Requisitions（Purchasing in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/purchasing-in-sap-s-4hana/releasing-purchase-requisitions" }
fields:
  - { name: MANDT, desc: "集团号", key: true }
  - { name: BANFN, desc: "采购申请号（10 位）", key: true }
  - { name: BNFPO, desc: "采购申请行号", key: true }
  - { name: STATU, desc: "处理状态：N = 还没处理，B = 已建采购订单，A = 已建询价单，K = 已建合同，L = 已建计划协议，还有其他取值" }
  - { name: LOEKZ, desc: "删除标记：这一行已被删除（只是标记，数据还在）" }
  - { name: FRGZU, desc: "下达状态：这一行审批已经走到哪一步，取值由配置决定" }
  - { name: FRGKZ, desc: "下达标识：这一行（或整张申请）当前的审批状态，具体取值由配置决定" }
  - { name: EKGRP, desc: "采购组：由哪个采购员（组）负责处理" }
  - { name: AFNAM, desc: "需求者：提出这个需求的人" }
  - { name: MATNR, desc: "物料号（没有物料主数据时可为空，只写文字描述）" }
  - { name: WERKS, desc: "工厂：东西送到哪个工厂" }
  - { name: MENGE, desc: "申请数量" }
  - { name: LFDAT, desc: "交货日期：希望哪天到货" }
  - { name: FLIEF, desc: "固定供应商：指定必须向谁买" }
  - { name: BSMNG, desc: "已订货数量：这一行已经有多少转成了采购订单" }
  - { name: EBAKZ, desc: "已关闭标识：这一行不再继续处理" }
  - { name: EBELN, desc: "采购订单号：这一行转成的采购订单" }
  - { name: EBELP, desc: "采购订单行号" }
---
## 用途

EBAN 存 {{采购申请}}。它的主键是 BANFN（申请号）+ BNFPO（行号），所以**每个申请行是一条记录**；申请号相同的几行，合起来就是界面上看到的“一张采购申请”。{?EBAN 没有单独的抬头表，界面上的“抬头”信息（如抬头文本）另外存放。?}

打个比方：社团的“采购需求登记本”，每一行写一件要买的东西——谁要、要多少、哪天要；采购部看完一行，就在这一行后面写上“已下单，订单号 4500000123”。

## 读懂 STATU 和 FRGKZ

- {{EBAN-STATU}}（处理状态）：取值写在 SAP 标准域 BANST 里（已在系统核对），常见的有 N（Not edited，还没处理）、B（PO created，已建采购订单）、A（RFQ created，已建询价单）。
- {{EBAN-FRGKZ}}（下达标识）：表示这一行或整张申请当前的审批状态 [src:1]。具体有哪些取值、哪个值代表“已批准”，由配置决定，不能凭字母猜。

## 与其他表的关系

- **EBKN**（系统描述 “Purchase Requisition Account Assignment”）：申请行的 {{账户分配}}（费用记到哪个成本中心等），主键是申请号 + 行号 + 一个序号（ZEBKN），所以一个申请行可以有多条账户分配记录{?（例如把费用按比例分给两个成本中心）?}。
- **EKKO / EKPO**（采购订单）：转成采购订单后，{{EBAN-EBELN}} / {{EBAN-EBELP}} 指向订单的抬头和行。
- **EINA / EINE**（采购信息记录）：EBAN-INFNR（信息记录号）记着这一行用哪条信息记录作为供应源，见 [[table-EINA]]。

## 小心

- 一个申请行**可以分几次**转成采购订单：{{EBAN-BSMNG}} 记的是“已订货数量”。{?此时 EBAN-EBELN / EBELP 只能放一个订单号，记的是最近一次转出的那张订单；要查全部订单，应从采购订单行这边按申请号反查。?}
- 判断“这一行能不能下单”时，不要只看 STATU：被审批策略拦住的行，在下达之前不能转成后续单据（采购订单、询价单）[src:1]。
- EBAN-LIFNR 是“期望供应商”（数据元素 WLIEF），EBAN-FLIEF 是“固定供应商”（数据元素 FLIEF），两者含义不同。
- 程序里挑“还要处理的申请行”时，要排除删除标记 {{EBAN-LOEKZ}} 不为空、已关闭标识 {{EBAN-EBAKZ}} 不为空的行；审批走到哪一步看 {{EBAN-FRGZU}}（取值由配置决定）。
