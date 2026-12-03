---
id: table-EKPO
type: table
title: EKPO 采购凭证行项目 (Purchasing Document Item)
summary: EKPO 存采购订单（以及其他采购凭证）的行项目：每一行写着买什么物料、多少、什么价、送到哪个工厂，以及这一行要不要收货、要不要开票、是否已经交货完成。
aliases: [EKPO, 采购订单行项目, 采购凭证行项目, Purchasing Document Item]
prereqs: [obj-purchase-order, table-EKKO]
related: [proc-p2p-tables, table-EKBE, table-EBAN, tcode-ME21N, bapi-BAPI_PO_CREATE1]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [EKPO, "EKPO fields", "EKPO-NETPR 数据元素 BPREI", "EKPO-PEINH 数据元素 EPEIN", "EKPO-NETWR 数据元素 BWERT", "EKPO-ELIKZ 数据元素 ELIKZ", "EKPO-EREKZ 数据元素 EREKZ", "EKPO-WEPOS 数据元素 WEPOS", "EKPO-REPOS 数据元素 REPOS", "EKPO-LOEKZ 数据元素 ELOEK", "EKPO-PSTYP 数据元素 PSTYP", "EKPO-PSTYP 值表 T163", T163, EKKO, EKBE, EBAN, EKET, EKKN]
sources:
  - { title: "SAP Help – Purchase Order（SAP Simple Finance 1.0 文档集中的 MM 说明）", url: "https://help.sap.com/doc/saphelp_sfin100/1.9/en-US/a0/7eb65334e6b54ce10000000a174cb4/content.htm" }
  - { title: "SAP Learning – Creating a Purchase Order（Business Processes in SAP S/4HANA Sourcing & Procurement 课程）", url: "https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-procurement/creating-a-purchase-order" }
  - { title: "SAP Learning – Posting a Goods Receipt with Reference（Inventory Management and Physical Inventory in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/inventory-management-and-physical-inventory-in-sap-s-4hana/posting-a-goods-receipt-with-reference" }
fields:
  - { name: MANDT, desc: "集团号", key: true }
  - { name: EBELN, desc: "采购凭证号（属于哪张订单）", key: true }
  - { name: EBELP, desc: "行号", key: true }
  - { name: LOEKZ, desc: "删除标记" }
  - { name: MATNR, desc: "物料号（不买库存物料时可以为空，只写短文本）" }
  - { name: WERKS, desc: "工厂：货送到哪个工厂" }
  - { name: LGORT, desc: "库存地点：收进哪个仓库" }
  - { name: INFNR, desc: "采购信息记录号：价格从哪条信息记录带出来" }
  - { name: MENGE, desc: "订单数量（例：100）" }
  - { name: NETPR, desc: "净价（例：10 元）" }
  - { name: PEINH, desc: "价格单位：净价是“每多少个”的价格（例：1，即每 1 个 10 元）" }
  - { name: NETWR, desc: "这一行的净值（例：1000 元）" }
  - { name: PSTYP, desc: "行项目类别（内部编码）：区分标准、委外加工、寄售等，取值定义在表 T163（Item Categories in Purchasing Document）里" }
  - { name: KNTTP, desc: "账户分配类别：这一行的费用记到哪类对象上（如成本中心），取值由配置决定" }
  - { name: ELIKZ, desc: "交货完成标识：这一行不再等后续送货" }
  - { name: EREKZ, desc: "最终发票标识：这一行不再等后续发票" }
  - { name: WEPOS, desc: "收货标识：这一行要不要做收货" }
  - { name: REPOS, desc: "发票收据标识：这一行要不要来发票" }
  - { name: WEBRE, desc: "基于收货的发票校验：发票要按每一次收货逐笔对应" }
  - { name: BANFN, desc: "来源采购申请号（如果这一行是从申请转来的）" }
---
## 用途

EKPO 是 {{采购订单}} 的“行项目表”：订单有几行，EKPO 就有几条记录，用 {{EKPO-EBELN}} + {{EKPO-EBELP}} 区分。整张订单共用的信息（供应商、币种等）在抬头表 [[table-EKKO]]。打个比方：网购订单页下面一行一行的商品，就是 EKPO。

每一行可以是不同的采购类型，例如标准采购、委外加工、寄售、库存转储、外部服务 [src:1]；每一行都要送到某个工厂 [src:1]。建行时系统会从物料主数据带出短文本、订单单位、物料组，并可以从 {{采购信息记录}} 带出价格 [src:2]。

用本知识库的例子：买 100 个物料，每个 10 元，这一行就是 {{EKPO-MENGE}} = 100、{{EKPO-NETPR}} = 10、{{EKPO-PEINH}} = 1、{{EKPO-NETWR}} = 1000。

## 后续处理的开关

这几个字段决定这一行后面还要发生什么，读程序或查问题时经常用到：

- {{EKPO-WEPOS}}：要不要收货。
- {{EKPO-REPOS}}：要不要来发票。
- {{EKPO-WEBRE}}：发票是否要按每一次收货逐笔对应。
- {{EKPO-ELIKZ}}：交货完成。打了这个标识的订单行，收货时不会再被带出来 [src:3]。
- {{EKPO-EREKZ}}：最终发票，表示这一行不再等后续发票。

## 与其他表的关系

- **EKKO**：抬头，见 [[table-EKKO]]。
- **EKBE**：这一行后来的收货、发票历史，见 [[table-EKBE]]。
- **EBAN**：如果这一行是从采购申请转来的，{{EKPO-BANFN}} / BNFPO（申请行号）指回 [[table-EBAN]] 里的申请行。
- **EKKN**：这一行的账户分配（表描述 “Account Assignment in Purchasing Document”）。
- **EKET**：按送货日期拆开的 {{计划行}}。{?系统中 EKET 的表描述是 “Scheduling Agreement Schedule Lines”，但采购订单的计划行也存在这张表。?}

## 小心

- {?{{EKPO-PSTYP}} 在数据库里存的是内部编码，界面上显示的是外部字母（如委外加工显示 L）；写程序时不能拿界面上的字母当条件，例如委外加工在表里存的是 '3'。?}
- 价格要配合价格单位看：{{EKPO-NETPR}} 是“每 {{EKPO-PEINH}} 个”的价格，不一定是单价。
- {?{{EKPO-KNTTP}} 不为空时，这一行买的通常不是进库存的东西，而是直接记到费用对象上（见 [[concept-grir]] 中关于费用科目的说明）。?}
