---
id: table-MATDOC
type: table
title: MATDOC 物料凭证 (Material Documents)
summary: MATDOC 是 S/4HANA 里存物料凭证的表：收货、发货、转移等每一次货物移动的每一行都在这里，写着哪个物料、多少数量、什么移动类型、对应哪张采购订单。
aliases: [MATDOC, 物料凭证表, Material Documents]
prereqs: [obj-goods-receipt]
related: [proc-p2p-tables, table-EKBE, table-EKPO, tcode-MIGO, bapi-BAPI_GOODSMVT_CREATE]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [MATDOC, "MATDOC fields", "MATDOC-MBLNR 数据元素 MBLNR", "MATDOC-MJAHR 数据元素 MJAHR", "MATDOC-ZEILE 数据元素 MBLPO", "MATDOC-EBELN 数据元素 BSTNR", "MATDOC-SMBLN 数据元素 MBLNR", "MATDOC-CANCELLED 数据元素 NSDM_CANCELLED_IND", "MATDOC-BWART 数据元素 BWART", "MATDOC-SHKZG 数据元素 SHKZG", "MATDOC-SHKZG 域值 S/H", "MATDOC-RECORD_TYPE 数据元素 NSDM_RECORD_TYPE", "MATDOC-RECORD_TYPE 域值 MDOC/MDOC_CP/PERFY/CORR", MKPF, MSEG, MB51, EKBE]
sources:
  - { title: "SAP Help – material document（R/3 4.6C 术语表）", url: "https://help.sap.com/saphelp_46c/helpdata/en/34/55c7b198482bc0e10000009b38f91f/content.htm" }
  - { title: "SAP Learning – Posting a Goods Receipt（Business Processes in SAP S/4HANA Sourcing & Procurement 课程）", url: "https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-procurement/posting-a-goods-receipt" }
  - { title: "SAP Learning – Posting Cancellations, Return Deliveries, and Returns（Inventory Management and Physical Inventory in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/inventory-management-and-physical-inventory-in-sap-s-4hana/posting-cancellations-return-deliveries-and-returns" }
  - { title: "SAP KBA 3757564（公开预览）", url: "https://userapps.support.sap.com/sap/support/knowledge/en/3757564" }
fields:
  - { name: MANDT, desc: "集团号", key: true }
  - { name: RECORD_TYPE, desc: "记录类型：MDOC = 普通物料凭证，还有其他类型" }
  - { name: KEY1, desc: "技术主键的第一段。MATDOC 的主键是 MANDT + KEY1～KEY6，都是系统内部用的值，读数据时一般不用它们", key: true }
  - { name: MBLNR, desc: "物料凭证号（不是主键字段）" }
  - { name: MJAHR, desc: "物料凭证年度" }
  - { name: ZEILE, desc: "物料凭证里的行号" }
  - { name: BWART, desc: "移动类型：这一行是哪一种货物移动" }
  - { name: MATNR, desc: "物料号" }
  - { name: WERKS, desc: "工厂" }
  - { name: LGORT, desc: "库存地点" }
  - { name: INSMK, desc: "库存类型：收进可用库存、质检库存还是冻结库存" }
  - { name: MENGE, desc: "数量（基本计量单位）" }
  - { name: DMBTR, desc: "本币金额" }
  - { name: BUDAT, desc: "过账日期" }
  - { name: EBELN, desc: "采购订单号（按采购订单收货时有值）" }
  - { name: EBELP, desc: "采购订单行号" }
  - { name: LIFNR, desc: "供应商号" }
  - { name: SHKZG, desc: "借贷标识：S = 借（Soll），H = 贷（Haben）" }
  - { name: SMBLN, desc: "被冲销的原物料凭证号（这一行是冲销时有值）" }
  - { name: CANCELLED, desc: "已冲销标识：这一行是否已被冲销" }
---
## 用途

MATDOC 在系统中的描述是 “Material Documents”。{{物料凭证}} 是一次或多次货物移动的证明，包含一行或多行 [src:1]。按采购订单 {{收货}} 时，系统生成物料凭证，记下物料、数量、工厂、库存地点 [src:2]——这些就存在 MATDOC 里。打个比方：它像仓库门口的出入库登记本，每进出一次货就记上一行或几行。

在 S/4HANA 中，物料凭证的抬头和行项目信息都在 MATDOC 这一张表里，它取代了 ECC 中的 MKPF（抬头）+ MSEG（行项目）两张表 [src:4]。系统里 MKPF（“Header: Material Document”）和 MSEG（“Document Segment: Material”）的名字还在，读老程序时会看到它们；{?老程序读它们仍能拿到数据，但那是系统把读取转到 MATDOC 上，新数据不再写进这两张表。?}

用本知识库的例子：按采购订单收货 100 个，MATDOC 里就有一行：{{MATDOC-MATNR}} 是那个物料，{{MATDOC-MENGE}} = 100，{{MATDOC-EBELN}} / {{MATDOC-EBELP}} 指向那张订单的那一行。

## 与其他表的关系

- **EKBE**：按采购订单收货时，采购订单历史 [[table-EKBE]] 里也会记一行（VGABE = 1），其中的凭证号就是 {{MATDOC-MBLNR}}。
- **EKPO**：{{MATDOC-EBELN}} + {{MATDOC-EBELP}} 指回 [[table-EKPO]] 的订单行。
- 收货同时生成的 {{会计凭证}} 不在这张表里，而在财务的表里。

## 小心

- {?MATDOC 的数量、金额都是正数，增减看 {{MATDOC-SHKZG}}（S 增加，H 减少）。?}SHKZG 的取值写在 SAP 标准域 SHKZG 里（已在系统核对）：S = Soll（借），H = Haben（贷）。
- 表里不只有普通物料凭证行。{{MATDOC-RECORD_TYPE}}（记录类型）的取值写在 SAP 标准域 NSDM_RECORD_TYPE 里（已在系统核对），MDOC 的描述是 “Material Document”，另外还有 MDOC_CP、PERFY、CORR 等其他类型。{?做汇总时要注意按 RECORD_TYPE 过滤。?}

- **主键不是凭证号**：系统中 MATDOC 的主键字段是 MANDT 和 KEY1～KEY6，{{MATDOC-MBLNR}}、{{MATDOC-MJAHR}}、{{MATDOC-ZEILE}} 都不是主键字段。按凭证号查时要用 MBLNR + MJAHR（+ ZEILE）作条件，不能按主键直接读一条。
- 冲销不会删掉原来那行：冲销是参照原物料凭证再生成一张冲销凭证 [src:3]。{?冲销凭证行上的 {{MATDOC-SMBLN}} 指回被冲销的原凭证，原凭证行上的 {{MATDOC-CANCELLED}} 会被打上标记。?}
- 想在界面上看物料凭证清单，可以用事务码 MB51（系统描述 “Material Doc. List”）。
