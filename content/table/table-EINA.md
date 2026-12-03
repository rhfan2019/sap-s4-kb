---
id: table-EINA
type: table
title: "EINA 采购信息记录一般数据 (Purchasing Info Record: General Data)"
summary: EINA 是采购信息记录的“上半张”：每条信息记录一行，写明是哪个供应商、哪个物料（或物料组），以及供应商自己的物料号等不分采购组织的资料。价格等采购条件在下半张 EINE 里。
aliases: [EINA, 信息记录一般数据, Info Record General Data]
prereqs: [obj-info-record]
related: [proc-p2p-tables, table-EINE, tcode-ME11]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [EINA, "EINA fields", "EINA-LIFNR 数据元素 ELIFN", "EINA-MEINS 数据元素 BSTME", EINE, "EINE-INFNR", LFA1, MARA]
sources:
  - { title: "SAP Help – Purchasing Info Record（R/3 4.6C）", url: "https://help.sap.com/saphelp_46C/helpdata/EN/75/ee102f55c811d189900000e8322d00/content.htm" }
  - { title: "SAP Learning – Working with Purchasing Info Records（Purchasing in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/purchasing-in-sap-s-4hana/working-with-purchasing-info-records-1" }
fields:
  - { name: MANDT, desc: "集团号", key: true }
  - { name: INFNR, desc: "信息记录号（10 位）：一条信息记录的编号", key: true }
  - { name: LIFNR, desc: "供应商号" }
  - { name: MATNR, desc: "物料号。没有物料主数据、按物料组建的信息记录这里为空" }
  - { name: MATKL, desc: "物料组" }
  - { name: TXZ01, desc: "短文本（简短描述）" }
  - { name: IDNLF, desc: "供应商自己的物料号（供应商目录里的编号）" }
  - { name: MEINS, desc: "采购订单单位：向这个供应商订货用的单位" }
  - { name: UMREZ, desc: "单位换算的分子：和 UMREN 一起把订单单位换算成基本计量单位" }
  - { name: UMREN, desc: "单位换算的分母" }
  - { name: LOEKZ, desc: "删除标记（只是标记，数据还在）" }
  - { name: ERDAT, desc: "创建日期" }
  - { name: ERNAM, desc: "创建人" }
---
## 用途

EINA 记录“**谁**卖**什么**给我们”。它和 [[table-EINE]] 合起来才是一条完整的 {{采购信息记录}}：

- EINA：供应商 + 物料这对关系本身，以及和采购组织无关的资料（供应商的物料号、订单单位等）；
- EINE：这对关系在某个采购组织（或某个工厂）下的采购条件，例如价格、计划交货天数 [src:1][src:2]。

打个比方：EINA 是“小王的奶茶店卖珍珠奶茶”这条事实；EINE 是“对我们社团、在东校区这家分店，珍珠奶茶 12 元一杯、提前 1 天订”这些条件。

信息记录不一定挂在物料号上：也可以记录某个物料组和某个供应商之间的关系 [src:2]，这时 {{EINA-MATNR}} 为空、只填 {{EINA-MATKL}}。

## 与其他表的关系

- **EINE**：用 INFNR 挂在 EINA 下面。一条 EINA 可以对应**多条** EINE（不同采购组织、不同工厂、不同信息类别各一条），详见 [[table-EINE]]。
- **LFA1**：EINA-LIFNR 指向供应商，见 [[table-LFA1]]。
- **MARA**：EINA-MATNR 指向物料，见 [[table-MARA]]。

## 小心

- EINA 的主键只有 INFNR，供应商和物料不是主键字段。按“供应商 + 物料”找信息记录时，要用 LIFNR 和 MATNR 做条件查询，而不是按主键直接读。{?标准系统中，同一个供应商 + 同一个物料通常只有一条 EINA。?}
- 价格**不在** EINA 里：EINE 里有一个净价字段，{?但实际生效的价格以“条件”形式另外存放，带有效期，EINE 上的净价只是其中一个参考值。?}
