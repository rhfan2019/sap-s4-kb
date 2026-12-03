---
id: tcode-MM01
type: tcode
title: MM01 创建物料 (Create Material)
summary: MM01 是创建物料主数据的界面：先选物料类型和要维护的“视图”（基本数据、采购、会计……），再按工厂等组织层次把资料一层层填进去；也用它给已有物料补充新的视图或新的工厂。
aliases: [MM01, Create Material, 创建物料]
prereqs: [obj-material]
related: [table-MARA, bapi-BAPI_MATERIAL_SAVEDATA]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [MM01, MM02, MM03, MARA, MARC]
sources:
  - { title: "SAP Learning – Creating Material Master Records for Purchasing（Purchasing in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/purchasing-in-sap-s-4hana/creating-material-master-records-for-purchasing" }
  - { title: "SAP Learning – Maintaining Material Master Data（Business Processes in SAP S/4HANA Sourcing & Procurement 课程）", url: "https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-procurement/maintaining-material-master-data" }
---
## 用途

MM01 在系统中的描述是 `Create Material &`（创建物料）。末尾的 & 是描述文本里的占位符，读作 “Create Material” 即可；{?它在界面标题上会被替换成具体内容或省略。?}

物料主数据的资料按部门分成不同的“视图”，例如基本数据、采购、MRP、会计、存储等 [src:1]。在 MM01 里，先输入物料号（或让系统给号）、选行业领域和 {{物料类型}}，再勾选这次要维护的视图，并给出视图所需的组织层次（例如工厂、库存地点）。

MM01 不只用来“从无到有”建物料：给已有物料补上还没维护过的视图或组织层次，也用“创建”功能；“修改”只能改已经维护过的视图和组织层次 [src:2]。

## 对应的业务动作

MM01 处理的对象是 [[obj-material]]，维护的是 {{主数据}}，不产生凭证。采购部门最关心的是采购视图：例如每个工厂负责的 {{采购组}}、采购订单单位 [src:1]。

## 相关事务码

- MM02（`Change Material &`）：修改物料。
- MM03（`Display Material &`）：显示物料。

## 技术提示

- 集团层面的资料存于 [[table-MARA]]，工厂层面的资料存于 MARC。
- 程序里批量创建或修改物料，常用 [[bapi-BAPI_MATERIAL_SAVEDATA]]。
