---
id: table-MARA
type: table
title: MARA 物料一般数据 (General Material Data)
summary: MARA 是物料主数据的“总表”：每个物料号一行，存物料类型、物料组、基本计量单位等对整个集团都一样的资料；按工厂、库存地点、计价区域不同的资料放在别的表里。
aliases: [MARA, 物料一般数据, General Material Data, 物料主表]
prereqs: [obj-material]
related: [proc-p2p-tables, tcode-MM01, bapi-BAPI_MATERIAL_SAVEDATA]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [MARA, "MARA fields", "MARA-MATNR 数据元素 MATNR", MARC, "MARC-MATNR", "MARC-WERKS", "MARC-EKGRP", MARD, "MARD-WERKS", "MARD-LGORT", MBEW, "MBEW-BWKEY", "MBEW-BWTAR", MAKT, "MAKT-SPRAS"]
sources:
  - { title: "SAP Learning – Maintaining Material Master Data（Business Processes in SAP S/4HANA Sourcing & Procurement 课程）", url: "https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-procurement/maintaining-material-master-data" }
  - { title: "SAP Learning – Creating Material Master Records for Purchasing（Purchasing in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/purchasing-in-sap-s-4hana/creating-material-master-records-for-purchasing" }
fields:
  - { name: MANDT, desc: "集团号", key: true }
  - { name: MATNR, desc: "物料号。在本系统的字典里这个字段长 40 个字符", key: true }
  - { name: ERSDA, desc: "创建日期" }
  - { name: ERNAM, desc: "创建人" }
  - { name: LAEDA, desc: "最后修改日期" }
  - { name: LVORM, desc: "集团层面的删除标记：表示这个物料准备删除（只是标记，数据还在）" }
  - { name: MTART, desc: "物料类型，例如非库存物料（有哪些类型由配置决定）" }
  - { name: MBRSH, desc: "行业领域：物料属于哪个行业" }
  - { name: MATKL, desc: "物料组：把相似物料归在一起的分组代码" }
  - { name: MEINS, desc: "基本计量单位：系统内部记数量用的单位，如“个”" }
  - { name: BSTME, desc: "采购订单单位：向供应商订货时默认用的单位，如“箱”" }
  - { name: BRGEW, desc: "毛重" }
  - { name: NTGEW, desc: "净重" }
  - { name: GEWEI, desc: "重量单位" }
---
## 用途

MARA 存的是 {{物料}} 在**集团层面**的资料，也就是不管哪个工厂、哪个仓库都一样的那部分：它是什么类型、属于哪个组、用什么单位计数。

物料主数据按组织层次分层存放：有些资料对所有组织层次都有效，有些只对某个工厂、某个库存地点有效 [src:1]。打个比方：MARA 像一本商品的“说明书封面”——名字、规格、单位；至于每家门店进货找谁、库房里还剩多少，写在各门店自己的本子上。

## 读懂 MTART 和 MEINS

- {{MARA-MTART}}（{{物料类型}}）：决定这个物料能维护哪些界面、编号怎么取、可选哪些计价类别等 [src:2]。SAP 预置了一些物料类型，企业还可以在配置里自己定义 [src:1]。例如 NLAG 用于经常采购但不入库管理的东西（如办公用品），收货时不记库存科目 [src:2]。
- {{MARA-MBRSH}}（行业领域）：创建物料时选定，之后不能再改 [src:1]。
- {{MARA-MEINS}}（{{基本计量单位}}）：属于基本数据 [src:2]；而向供应商下单时默认用的采购订单单位 {{MARA-BSTME}} 属于采购资料 [src:2]。

## 与其他表的关系

| 表 | 系统描述 | 存什么 | 主键（除集团外） |
|---|---|---|---|
| MAKT | Material Descriptions | 物料的文字描述，每种语言一行 | MATNR + SPRAS（语言） |
| MARC | Plant Data for Material | 物料在某个工厂的资料，例如负责的采购组（MARC-EKGRP） | MATNR + WERKS |
| MARD | Storage Location Data for Material | 物料在某个库存地点的资料 | MATNR + WERKS + LGORT |
| MBEW | Material Valuation | 物料的计价资料（价格、计价方式） | MATNR + BWKEY（计价范围）+ BWTAR（计价类型） |

所以“一个物料”在数据库里往往是 MARA 一行 + MARC 若干行（每个维护过的工厂一行）+ MARD、MBEW 若干行。计价范围（BWKEY）就是“在哪一层算库存金额”，在配置里设成公司代码或工厂 [src:1]。

## 小心

- {?一个物料在 MARA 里有记录，不代表它已经能在某个工厂使用：通常还要先在该工厂维护过资料（MARC 里有这个物料 + 工厂的一行），才能在该工厂采购、收货。?}
- {?ECC 中物料号最长 18 位；S/4HANA 把字段加长到 40 位，但是否真正启用 40 位要另外设置。?}
