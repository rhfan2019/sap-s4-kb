---
id: table-EKKO
type: table
title: EKKO 采购凭证抬头 (Purchasing Document Header)
summary: EKKO 存采购订单（以及合同、计划协议、询价单等采购凭证）的抬头：每张单据一条记录，写着向哪个供应商买、哪个公司代码和采购组织、什么币种和付款条件。
aliases: [EKKO, 采购订单抬头, 采购凭证抬头, Purchasing Document Header]
prereqs: [obj-purchase-order]
related: [proc-p2p-tables, table-EKPO, tcode-ME21N, bapi-BAPI_PO_CREATE1, table-EKBE]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [EKKO, "EKKO fields", "EKKO-BSTYP 域值 F/K/L/A", "EKKO-AEDAT 数据元素 ERDAT", "EKKO-FRGKE 数据元素 FRGKE", "EKKO-LIFNR 数据元素 ELIFN", EKPO, EKBE]
sources:
  - { title: "SAP Help – Purchase Order（SAP Simple Finance 1.0 文档集中的 MM 说明）", url: "https://help.sap.com/doc/saphelp_sfin100/1.9/en-US/a0/7eb65334e6b54ce10000000a174cb4/content.htm" }
  - { title: "SAP Learning – Releasing Purchase Requisitions（Purchasing in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/purchasing-in-sap-s-4hana/releasing-purchase-requisitions" }
fields:
  - { name: MANDT, desc: "集团号", key: true }
  - { name: EBELN, desc: "采购凭证号（采购订单号，10 位）", key: true }
  - { name: BUKRS, desc: "公司代码：哪家公司付这笔钱、记这笔账" }
  - { name: BSTYP, desc: "采购凭证类别：F = 采购订单，K = 合同，L = 计划协议，A = 询价单，还有其他取值" }
  - { name: BSART, desc: "采购凭证类型（如标准采购订单），具体有哪些类型由配置决定" }
  - { name: LOEKZ, desc: "删除标记（只是标记，数据还在）" }
  - { name: AEDAT, desc: "创建日期（名字像“修改日期”，但数据元素是 ERDAT，即记录创建的日期）" }
  - { name: ERNAM, desc: "创建人" }
  - { name: LIFNR, desc: "供应商号：向谁买" }
  - { name: ZTERM, desc: "付款条件代码：例如“30 天内付清”，具体含义由配置决定" }
  - { name: EKORG, desc: "采购组织：哪个组织对外下的单" }
  - { name: EKGRP, desc: "采购组：哪个采购员（组）负责" }
  - { name: WAERS, desc: "币种" }
  - { name: BEDAT, desc: "采购凭证日期（订单日期）" }
  - { name: FRGKE, desc: "下达（审批）标识：这张单据当前的审批状态，取值由配置决定" }
---
## 用途

EKKO 是 {{采购订单}} 的“抬头表”：一张订单只有一条 EKKO 记录，放整张单子共用的信息——供应商、公司代码、采购组织、币种、付款条件等。SAP 对采购订单的说明也是这样分的：一张订单由一个抬头和若干行项目组成，付款条件、交货条件等写在抬头上 [src:1]。每一行买什么、买多少，放在行项目表 [[table-EKPO]]。

打个比方：网购订单页最上面那块“收货人、店铺、付款方式”就是 EKKO，下面一行一行的商品就是 EKPO。

## 读懂 BSTYP

EKKO 不只放采购订单。{{EKKO-BSTYP}}（采购凭证类别）的取值写在 SAP 标准域 EBSTYP 里（已在系统核对）：

- **F** = Purchase Order（采购订单）
- **K** = Contract（合同）、**L** = Scheduling Agreement（计划协议）
- **A** = Request for Quotation（询价单）

所以写程序只想取采购订单时，要加条件 BSTYP = 'F'。{{EKKO-BSART}}（凭证类型）是在类别之下更细的分类，具体有哪些由配置决定，不能凭字母猜。

## 与其他表的关系

- **EKPO**：订单行项目，靠 EBELN 挂在 EKKO 下面，见 [[table-EKPO]]。
- **EKBE**：订单每一行后来收货、开票的历史，见 [[table-EKBE]]。

## 小心

- {{EKKO-AEDAT}} 的数据元素是 ERDAT（记录创建日期），不是“最后修改日期”，别被字段名骗了。
- 订单是否已审批看 {{EKKO-FRGKE}}，具体取值由配置决定；被审批拦住（冻结）的订单不能输出发送给供应商 [src:2]。
