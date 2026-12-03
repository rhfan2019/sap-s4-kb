---
id: tcode-ME11
type: tcode
title: ME11 创建采购信息记录 (Create Purchasing Info Record)
summary: ME11 用来手工创建采购信息记录：输入供应商、物料（或物料组）、采购组织和工厂，再填价格、交货天数等采购条件。
aliases: [ME11, Create Purchasing Info Record, 创建信息记录]
prereqs: [obj-info-record]
related: [table-EINA, table-EINE]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [ME11, ME12, ME13, EINA, EINE]
sources:
  - { title: "SAP Learning – Working with Purchasing Info Records（Purchasing in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/purchasing-in-sap-s-4hana/working-with-purchasing-info-records-1" }
  - { title: "SAP Help – Purchasing Info Record（R/3 4.6C）", url: "https://help.sap.com/saphelp_46C/helpdata/EN/75/ee102f55c811d189900000e8322d00/content.htm" }
---
## 用途

ME11 在系统中的描述是 `Create Purchasing Info Record`（创建采购信息记录），是创建信息记录的事务码 [src:1]。

创建时要说明这条记录是哪个供应商和哪个物料（没有物料主数据时可以是物料组）之间的关系 [src:1]，属于哪个采购组织、是否只针对某个工厂 [src:1]，以及信息类别（标准、外协、寄售、管道）[src:2]。之后填写的内容包括价格和条件、供应商的物料号、计划交货天数、过量/不足交货容差等 [src:1]。

## 对应的业务动作

ME11 处理的对象是 [[obj-info-record]]，维护的是 {{主数据}}，不产生凭证。信息记录建好以后，也会被采购订单“顺手”更新：采购订单上勾选了“信息更新”（InfoUpdate）时，订单数据会更新信息记录，但价格条件不会因此被创建或更新 [src:1]。

## 相关事务码

- ME12（`Change Purchasing Info Record`）：修改信息记录 [src:1]。
- ME13（`Display Purchasing Info Record`）：显示信息记录 [src:1]。

## 技术提示

- 一般数据存于 [[table-EINA]]，采购组织（及工厂）层的数据存于 [[table-EINE]]。
