---
id: obj-info-record
type: object
title: 采购信息记录 (Purchasing Info Record)
summary: 采购信息记录记下“某个供应商供应某个物料”的采购资料：价格条件、交货天数、容差、上一张订单号等；下采购订单时，系统把这些资料当作默认值带出来。
aliases: [Purchasing Info Record, Info Record, PIR, BUS3003, 信息记录, 采购信息记录]
bor: BUS3003
prereqs: [obj-business-partner, obj-material, basics-org-structure]
related: [table-EINA, table-EINE, tcode-ME11, obj-purchase-requisition, obj-purchase-order, proc-p2p]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [BUS3003, ME11, ME12, ME13, EINA, "EINA-INFNR", "EINA-LIFNR", "EINA-MATNR", "EINA-MATKL", "EINA-IDNLF", EINE, "EINE-EKORG", "EINE-ESOKZ 域值 0/1/2/3/P", "EINE-WERKS", "EINE-NETPR", "EINE-APLFZ", "EINE-UEBTO", "EINE-UNTTO", "EINE-EBELN", ME_INFORECORD_MAINTAIN_MULTI, BAPI_INFORECORD_GETLIST]
sources:
  - { title: "SAP Help – Purchasing Info Record（R/3 4.6C）", url: "https://help.sap.com/saphelp_46C/helpdata/EN/75/ee102f55c811d189900000e8322d00/content.htm" }
  - { title: "SAP Learning – Working with Purchasing Info Records（Purchasing in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/purchasing-in-sap-s-4hana/working-with-purchasing-info-records-1" }
  - { title: "SAP Learning – Creating a Purchase Requisition（Business Processes in SAP S/4HANA Sourcing & Procurement 课程）", url: "https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-procurement/creating-a-purchase-requisition" }
---
## 是什么

你常点外卖的那家奶茶店，手机里会记着：“这家店的珍珠奶茶 15 元一杯，一般 30 分钟送到，上次订单号 1234”。下次再点，这些信息直接带出来，不用重新问。

{{采购信息记录}}（Purchasing Info Record）就是采购部的这本“常点记录”：它记的是**一个供应商和一个物料之间**的采购资料 [src:1]——价格和条件、计划交货天数、过量/不足交货容差、最近一张采购订单的单号等 [src:1]。下采购订单时，这些资料作为默认值带出 [src:1]。没有物料主数据的东西，也可以按“供应商 + {{物料组}}”建信息记录 [src:2]。

| 外卖记录 | 采购信息记录 |
|---|---|
| 哪家店、哪款奶茶 | 哪个供应商、哪个物料（或物料组） |
| 15 元一杯 | 价格条件 |
| 30 分钟送到 | 计划交货天数 |
| 上次订单号 | 最近一张采购订单号 |

## 生命周期与状态

信息记录是 {{主数据}}，没有单据式的状态流转：

1. **创建**：用 [[tcode-ME11]] 手工建，选好供应商、物料（或物料组）、{{采购组织}}，需要时再指定工厂 [src:2]，以及信息类别（标准、外协、寄售、管道）[src:1]。
2. **被采购订单更新**：采购订单上勾选“信息更新”时，订单数据会更新信息记录，但价格条件不会因此被创建或更新 [src:2]。
3. **被引用**：下采购订单时，有效的条件价格会作为默认价格；没有有效条件时，系统**可以**带出上一张订单的价格（用户默认设置可以关掉）[src:2]。从采购申请转采购订单、申请上没有指定供应源时，系统也会建议信息记录里的价格 [src:3]。
4. **删除标记**：不再使用时打删除标记，数据仍保留。

## 关键要素

信息记录分“上下两半”：上半张是一般数据，下半张是采购组织（及工厂）层的采购数据。

| 要素 | 人话 | 存在哪 |
|---|---|---|
| 信息记录号 | 这条记录的编号 | {{EINA-INFNR}} |
| 供应商 | 向谁买 | {{EINA-LIFNR}} |
| 物料 / 物料组 | 买什么 | {{EINA-MATNR}} / {{EINA-MATKL}} |
| 供应商物料号 | 供应商自己对这个物料的编号 | {{EINA-IDNLF}} |
| 采购组织、工厂 | 这些条件适用于哪个采购组织（及工厂） | {{EINE-EKORG}}、{{EINE-WERKS}} |
| 信息类别 | 标准：普通采购；外协：我们提供零件、供应商加工，记加工费；寄售：货放在我们这里、用了才算钱；管道：水、电、油等持续供应，按用量计价 | {{EINE-ESOKZ}} |
| 净价 | 扣除折扣后的单价（不含税）；{?实际下单时用的价格以带有效期的“条件”为准，另外存放，不一定等于这里的净价?} | {{EINE-NETPR}} |
| 计划交货天数 | 一般几天到货 | {{EINE-APLFZ}} |
| 过量 / 不足交货容差 | 允许多送、少送的百分比 | {{EINE-UEBTO}}、{{EINE-UNTTO}} |
| 最近一张采购订单 | 上次下单的单号 | {{EINE-EBELN}} |

## 事务码

- [[tcode-ME11]]：创建信息记录；ME12 修改，ME13 显示 [src:2]。

## 表

- [[table-EINA]]：一般数据（供应商、物料等），每条信息记录一行。
- [[table-EINE]]：采购组织层数据，一条 EINA 下可以有多行。

## BAPI

- ME_INFORECORD_MAINTAIN_MULTI：系统描述为 “RFC Function Module to Create and Change multiple Info Records”，可在程序里批量创建、修改信息记录。
- BAPI_INFORECORD_GETLIST：系统描述为 “Display Purchasing Info Records”，用于读取信息记录列表。

## 增强

入门阶段无需关注。
