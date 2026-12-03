---
id: obj-material
type: object
title: 物料 (Material)
summary: 物料主数据是公司里每样“东西”的档案：按部门分成多个视图（基本数据、采购、会计……），按集团、工厂、库存地点分层存放；采购申请、采购订单、收货都引用它的物料号。
aliases: [Material, Material Master, 物料主数据, BUS1001, BUS1001006, MM01]
bor: BUS1001
prereqs: [basics-org-structure, basics-documents]
related: [table-MARA, tcode-MM01, bapi-BAPI_MATERIAL_SAVEDATA, obj-info-record, obj-purchase-requisition, proc-p2p]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [BUS1001, BUS1001006, MM01, MM02, MM03, MARA, "MARA-MATNR", "MARA-MTART", "MARA-MBRSH", "MARA-MATKL", "MARA-MEINS", "MARA-BSTME", "MARA-LVORM", MARC, "MARC-EKGRP", MARD, MBEW, MAKT, BAPI_MATERIAL_SAVEDATA]
sources:
  - { title: "SAP Learning – Maintaining Material Master Data（Business Processes in SAP S/4HANA Sourcing & Procurement 课程）", url: "https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-procurement/maintaining-material-master-data" }
  - { title: "SAP Learning – Creating Material Master Records for Purchasing（Purchasing in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/purchasing-in-sap-s-4hana/creating-material-master-records-for-purchasing" }
---
## 是什么

想象学校的**图书馆藏书档案**：每本书有一个统一书号，档案卡上记着书名、作者（全校都一样）；每个分馆另有一张卡，记着本馆放在哪层、有几本；财务处还有一张卡，记着这本书值多少钱。各部门只填自己关心的那张卡，但书号是同一个。

SAP 里的 {{物料}} 主数据就是这样一份档案。它是公司里所有物料资料的集中来源 [src:1]，按**部门**分成多个视图（基本数据、采购、会计等），各部门维护自己的视图 [src:1]；又按**组织层次**存放：有的资料对整个 {{集团}} 都一样，有的按 {{工厂}}、按 {{库存地点}} 各一份 [src:1]；计价资料按计价范围存放，计价范围在配置中设成 {{公司代码}} 或工厂 [src:1]。

| 图书档案 | SAP 物料主数据 |
|---|---|
| 统一书号 | 物料号 |
| 书名、作者（全校通用） | 基本数据视图（集团层） |
| 各分馆的馆藏卡 | 工厂层、库存地点层的资料 |
| 财务处的价值卡 | 会计视图（计价资料） |

## 生命周期与状态

物料是主数据，没有单据那样的状态流转，它的一生大致是：

1. **创建**：在 [[tcode-MM01]] 里先选 {{物料类型}} 和行业 [src:1]，再选要维护的视图、填写组织层次（如工厂）[src:2]。行业建好后不能改 [src:1]。
2. **扩展**：{?以后其他部门或其他工厂要用这个物料，是给已有物料补上新的视图或新的工厂（仍用 MM01），而不是另建一个物料。?}
3. **使用**：采购申请、采购订单、收货等单据引用物料号。下采购订单时，物料必须已维护采购视图（维护状态 E）[src:2]。
4. **删除标记**：不再使用时打删除标记（{{MARA-LVORM}} 是集团层的标记），数据仍保留。

## 关键要素

| 要素 | 人话 | 存在哪 |
|---|---|---|
| 物料号 | 物料的唯一编号 | {{MARA-MATNR}} |
| 物料类型 | 大类，决定号段、能维护哪些视图等 [src:2] | {{MARA-MTART}} |
| 行业 | 创建后不能改 [src:1] | {{MARA-MBRSH}} |
| 物料组 | 把相似物料归在一起 | {{MARA-MATKL}} |
| 基本计量单位 | 系统内部记数量的单位 | {{MARA-MEINS}} |
| 订单单位 | 采购时用的单位，属于采购视图 [src:2] | {{MARA-BSTME}} |
| 采购组 | 在采购视图中按工厂维护 [src:2] | MARC-EKGRP |

物料类型举例：SAP 预置的 NLAG（非库存物料）、UNBW（非计价物料）、SERV（服务）[src:2]，企业还可以自己定义 [src:1]。会计视图里的价格控制有两种 [src:1]：标准价（S，库存按事先定好的固定单价计价）和移动平均价（V，库存单价随每次进货的实际价格变动）。

## 事务码

- [[tcode-MM01]]：创建物料，也用来给已有物料扩展视图或工厂。
- MM02：修改物料；MM03：显示物料。

## 表

- [[table-MARA]]：集团层的一般数据，每个物料号一行。
- MAKT（物料描述，按语言各一行）、MARC（工厂层）、MARD（库存地点层）、MBEW（计价层），关系见 [[table-MARA]]。

（{?ECC 中物料号最长 18 位；S/4HANA 把字段加长到 40 位，但默认仍按 18 位使用，40 位需要另外启用。?}）

## BAPI

- [[bapi-BAPI_MATERIAL_SAVEDATA]]：程序里创建或修改物料，一次可写多个层次的数据。

## 增强

入门阶段无需关注。
