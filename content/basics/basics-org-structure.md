---
id: basics-org-structure
type: basics
title: 组织结构：公司代码、工厂、库存地点、采购组织、采购组 (Organizational Structure)
summary: 在 SAP 里先要把企业“画”出来：集团下面有独立记账的公司代码，公司代码下面有工厂，工厂里再分库存地点；采购这边由采购组织对外买东西、采购组负责具体经办。每张采购订单都会写明它属于哪些组织单元。
aliases: [组织结构, Organizational Structure, Enterprise Structure, 企业结构, 组织单元]
prereqs: [basics-sap-client]
related: [basics-documents, basics-double-entry, basics-tcode-table]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [T001, T001W, T001L, T024E, T024, EKKO, EKPO, "EKKO-BUKRS 数据元素 BUKRS", "EKKO-EKORG 数据元素 EKORG", "EKKO-EKGRP 数据元素 BKGRP", "EKPO-WERKS 数据元素 EWERK", "EKPO-LGORT 数据元素 LGORT_D"]
sources:
  - { title: "SAP Learning – Identifying the Organizational Units in Procurement（S/4HANA Sourcing & Procurement 课程）", url: "https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-procurement/identifying-the-organizational-units-in-procurement" }
  - { title: "SAP Help – Plant: Integration (Organizational Units)（R/3 4.6C）", url: "https://help.sap.com/saphelp_46c/helpdata/fr/ec/aa79997df411d29c550000e8a51c6e/content.htm" }
---
## 生活类比

想象一家连锁奶茶集团：

- 它在上海、北京各注册了一家**独立的公司**，各自报税、各自出财务报表 —— 这像 {{公司代码}}。
- 上海公司下面有一个**中央厨房**和两家**门店**，都是“干活和放货的地方” —— 这像 {{工厂}}。
- 中央厨房里又分**冷库**和**干货仓** —— 这像 {{库存地点}}。
- 总部有个**采购部**，负责和茶叶、牛奶供应商谈价格、签合同 —— 这像 {{采购组织}}。
- 采购部里，小王专管茶叶、小李专管包材，供应商有事就找他们 —— 这像 {{采购组}}。

SAP 里的 {{组织结构}} 就是把这张“公司地图”录进系统，之后每一张单据都要说清楚：这是哪家公司的、货送到哪个工厂哪个仓库、由哪个采购部门下的单。

## 在 SAP 里怎么体现

最上面是 [[basics-sap-client|集团]]（Client），它代表整个企业集团 [src:1]。往下：

**公司代码（Company Code）：独立记账的最小单位。** 公司代码是对外财务会计里最小的组织单元，可以单独出一套完整的账 [src:1]。它用 4 位代码标识，在集团内唯一 [src:1]。所以后面讲 [[basics-double-entry|借贷记账]] 时，说到“公司的账本”，指的就是某个公司代码的账。

**工厂（Plant）：干活和放货的地方。** 工厂是物流上的组织单元，用来划分生产、采购、设备维护和物料计划 [src:1]，也是 4 位代码 [src:1]。一个工厂只属于一个公司代码 [src:2]（反过来，一个公司代码下面可以有好几个工厂 [src:1]）。

**库存地点（Storage Location）：工厂里的仓库。** 库存地点用来把一个工厂里的库存分开存放，按数量管理库存、盘点都在这一层做 [src:1]。注意这一层只管**数量**：{?库存的金额（价值）不细到库存地点，而是在工厂（或公司代码）层面计算。?}它的 4 位代码只要求在本工厂内唯一 [src:1]，每个库存地点只属于一个工厂 [src:2]。

**采购组织（Purchasing Organization）：对外买东西的部门。** 采购组织负责采购物料和服务、和供应商谈采购条件，并对这些采购业务负责 [src:1]。它可以（也可以不）分配给一个公司代码，并且必须分配给它负责采购的一个或多个工厂 [src:1]；反过来，一个工厂也可以分配给多个采购组织 [src:1]。分配方式反映了企业是集中采购还是分散采购 [src:1]：

| 类型 | 分配方式 | 意思 |
|---|---|---|
| 工厂级 | 1 个公司代码 + 1 个工厂 | 每个工厂自己采购 |
| 跨工厂 | 1 个公司代码 + 该公司的多个工厂 | 一家公司统一采购 |
| 跨公司代码 | 不分配公司代码，只分配工厂 | 集团层面集中采购 |

**采购组（Purchasing Group）：具体经办的采购员。** 采购组是一个采购员或一组采购员的代号：对内负责某种或某类物料的采购，对外是供应商的联系人 [src:1]。它不分配给其他组织单元 [src:1]，所以和上面几层不是“上下级”关系，更像是给订单贴一个“谁经办”的标签。

## 一张采购订单上的组织单元

用一张 {{采购订单}} 串起来：上海公司（公司代码 1000）向牛奶供应商买 100 箱牛奶，送到中央厨房（工厂 1100）的冷库（库存地点 0001），由总部采购部（采购组织 1000）下单，经办人是采购组 001。（代码都是举例，每家企业自己定。）

在表里，这些组织单元分别记在订单的不同字段（字段和它的数据元素已在系统核对，数据元素就是 SAP 给字段定的“含义标签”，例如 EKKO-BUKRS 的数据元素 BUKRS 就是公司代码）：

| 组织单元 | 记在哪 | 说明 |
|---|---|---|
| 公司代码 | 抬头 EKKO-BUKRS | 整张订单属于哪家公司 |
| 采购组织 | 抬头 EKKO-EKORG | 哪个采购部门下的单 |
| 采购组 | 抬头 EKKO-EKGRP | 谁经办 |
| 工厂 | 行项目 EKPO-WERKS | 这一行的货送到哪个工厂 |
| 库存地点 | 行项目 EKPO-LGORT | 送到工厂里的哪个仓库 |

注意工厂、库存地点在{{行项目}}上：同一张订单的不同行，可以送到不同的工厂。{?但这些工厂都必须属于订单抬头上的公司代码。?}

## 技术细节

组织单元本身是配置数据，各有一张清单表（只认个脸，表名与英文描述已在系统核对）：

- 公司代码：T001（Company Codes）
- 工厂：T001W（Plants/Branches）
- 库存地点：T001L（Storage Locations）
- 采购组织：T024E（Purchasing Organizations）
- 采购组：T024（Purchasing Groups）

## 一句话记住

集团 → 公司代码（独立记账）→ 工厂（干活放货）→ 库存地点（工厂里的仓库）；采购组织负责对外采购，采购组是具体经办人。

下一步：读 [[basics-documents]] 看单据和凭证是什么；读 [[basics-double-entry]] 看公司代码的“账”是怎么记的。
