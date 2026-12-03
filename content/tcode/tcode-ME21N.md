---
id: tcode-ME21N
type: tcode
title: ME21N 创建采购订单 (Create Purchase Order)
summary: ME21N 是手工创建采购订单的界面：采购员在这里选供应商、填要买的物料、数量和价格（或从采购申请带过来），保存后订单可以发给供应商。
aliases: [ME21N, Create Purchase Order, 创建采购订单]
prereqs: [obj-purchase-order]
related: [table-EKKO, table-EKPO, bapi-BAPI_PO_CREATE1, enh-ME_PROCESS_PO_CUST, tcode-ME51N]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [ME21N, ME22N, ME23N, ME29N, ME2L, ME2M, ME2N, ME59N, ME21, EKKO, EKPO]
sources:
  - { title: "SAP Learning – Creating a Purchase Order（Business Processes in SAP S/4HANA Sourcing & Procurement 课程）", url: "https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-procurement/creating-a-purchase-order" }
  - { title: "SAP Learning – Creating a Purchase Order with Reference to a Purchase Requisition（Business Processes in SAP S/4HANA Sourcing & Procurement 课程）", url: "https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-procurement/creating-a-purchase-order-with-reference-to-a-purchase-requisition" }
---
## 用途

ME21N 在系统中的描述是 `Create Purchase Order`（创建采购订单）。

采购员在抬头填 {{采购组织}} 等信息，行项目里填物料、数量、工厂等 [src:1]。很多内容系统会自动建议：供应商主数据带出订货地址、付款条件；物料主数据带出短文本、订单单位、{{物料组}}；{{采购信息记录}} 可以带出价格 [src:1]。

行项目也可以参照已有的单据创建，例如参照另一张采购订单、{{采购申请}}、报价或合同 [src:1]。

## 对应的业务动作

ME21N 对应业务动作“下 {{采购订单}}”。常见的情形是采购员把采购申请转成采购订单 [src:2]：申请里写着要什么、要多少，订单再定下向哪个供应商买、什么价。

采购订单是一张“约定”，所以说“保存”订单，而不说“过账”。{?保存采购订单本身不生成 {{会计凭证}}。?}保存时系统会为订单生成输出消息并排队，可以在保存时立即发出，也可以稍后由定时作业统一发出 [src:1]。

## 相关事务码

- ME22N 修改采购订单；ME23N 显示采购订单。
- ME29N：系统描述 “Release purchase order”，审批（{{下达}}）采购订单。
- ME2L / ME2M / ME2N：按供应商、按物料、按订单号列出一批采购订单。
- ME59N：系统描述 “Automatic generation of POs”（自动生成采购订单）。
- [[tcode-ME51N]]：创建采购申请，常常是采购订单的上一步。

## 技术提示

- ME21N 保存的订单，抬头存于 [[table-EKKO]]，行项目存于 [[table-EKPO]]。
- 系统里还有不带 N 的 ME21（描述同为 “Create Purchase Order”）。{?ME21 是旧界面，在 S/4HANA 中已不推荐或不再支持，用 ME21N。?}
- 程序里创建采购订单用 [[bapi-BAPI_PO_CREATE1]]；想在 ME21N 里加自己的检查或默认值，看 [[enh-ME_PROCESS_PO_CUST]]。
