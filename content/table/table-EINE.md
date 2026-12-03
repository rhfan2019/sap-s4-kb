---
id: table-EINE
type: table
title: "EINE 采购信息记录采购组织数据 (Purchasing Info Record: Purchasing Organization Data)"
summary: EINE 是采购信息记录的“下半张”：同一条信息记录在每个采购组织（以及需要时每个工厂、每种信息类别）下各一行，存净价、计划交货天数、过量/不足交货容差、上一张采购订单号等采购条件。
aliases: [EINE, 信息记录采购组织数据, Info Record Purchasing Organization Data]
prereqs: [obj-info-record, table-EINA]
related: [tcode-ME11]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [EINE, "EINE fields", "EINE-ESOKZ 域值 0/1/2/3/P", "EINE-WERKS 数据元素 EWERK", "EINE-EKORG 数据元素 EKORG", "EINE-NETPR 数据元素 IPREI", "EINE-APLFZ 数据元素 PLIFZ", EINA, "EINA-INFNR"]
sources:
  - { title: "SAP Help – Purchasing Info Record（R/3 4.6C）", url: "https://help.sap.com/saphelp_46C/helpdata/EN/75/ee102f55c811d189900000e8322d00/content.htm" }
  - { title: "SAP Learning – Working with Purchasing Info Records（Purchasing in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/purchasing-in-sap-s-4hana/working-with-purchasing-info-records-1" }
fields:
  - { name: MANDT, desc: "集团号", key: true }
  - { name: INFNR, desc: "信息记录号，指回 EINA 的那一行", key: true, check: EINA }
  - { name: EKORG, desc: "采购组织：这些采购条件属于哪个采购组织", key: true }
  - { name: ESOKZ, desc: "信息类别：0 = 标准，3 = 外协加工，2 = 寄售，P = 管道，1 = Chargeable（见下文）", key: true }
  - { name: WERKS, desc: "工厂：这一行条件只对哪个工厂有效（可以为空，见下文）", key: true }
  - { name: EKGRP, desc: "采购组：负责这条信息记录的采购员（组）" }
  - { name: WAERS, desc: "币种" }
  - { name: NETPR, desc: "净价（不含税的单价）" }
  - { name: PEINH, desc: "价格单位：NETPR 是多少个单位的价格（例如每 100 个）" }
  - { name: APLFZ, desc: "计划交货天数：从下单到到货一般要几天" }
  - { name: NORBM, desc: "标准采购数量：通常一次订多少" }
  - { name: UEBTO, desc: "过量交货容差（%）：允许多送百分之几" }
  - { name: UNTTO, desc: "不足交货容差（%）：允许少送百分之几" }
  - { name: EBELN, desc: "最近一张相关采购订单的单号" }
  - { name: LOEKZ, desc: "删除标记（只是标记，数据还在）" }
---
## 用途

EINE 存的是 {{采购信息记录}} 在某个 {{采购组织}} 下的**采购条件**：价格、交货天数、允许多送少送多少等。信息记录可以维护在采购组织层，也可以细到采购组织 + 工厂层 [src:1][src:2]。

信息记录里的数据（例如价格）会作为新建采购订单时的默认值 [src:1]；信息记录里还记着最近一张采购订单的单号 [src:1]，对应字段 {{EINE-EBELN}}。

## 读懂 ESOKZ 和 WERKS

{{EINE-ESOKZ}}（信息类别）的取值写在 SAP 标准域 ESOKZ 里（已在系统核对）。入门只需要认识四种 [src:1]：

- **0 = 标准（Normal）**：普通采购订单用的价格。
- **3 = 外协加工（Lohnbearbeitung，Subcontracting）**：我们提供零件、供应商加工，记的是加工费。
- **2 = 寄售（Konsignation，Consignment）**：供应商把货放在我们这里、用了才算钱，记的是领用时的价格。
- **P = 管道（Pipeline）**：通过管道等方式持续供应的东西（如水、电、油），按用量计价。

域里还有 1（系统文本为 “Chargeable”），入门阶段遇到再查。

{{EINE-WERKS}}（工厂）是主键的一部分。信息记录可以对采购组织下的所有工厂有效，也可以只对某一个工厂有效 [src:2]；{?在表里，前者是 WERKS 为空的一行，后者是 WERKS 填了具体工厂的一行，两种可以同时存在。?}

## 与其他表的关系

- **EINA**：用 INFNR 指回信息记录的一般数据，见 [[table-EINA]]。关系是一对多：一条 EINA 下面可以有多条 EINE（主键 = INFNR + EKORG + ESOKZ + WERKS）。
- 供应商、物料不在 EINE 里，要经过 EINA 取。

## 小心

- 程序里按“供应商 + 物料 + 采购组织 + 工厂”找价格时，要先在 EINA 里按 LIFNR、MATNR 找到 INFNR，再到 EINE 里按 INFNR + EKORG + ESOKZ + WERKS 读；别忘了 ESOKZ，否则可能读到外协或寄售的那一行。
- {?采购订单真正带出的价格来自信息记录的“条件”（带有效期，另外存放），不一定等于 EINE-NETPR。?}
