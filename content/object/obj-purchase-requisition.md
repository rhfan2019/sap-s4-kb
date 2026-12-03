---
id: obj-purchase-requisition
type: object
title: 采购申请 (Purchase Requisition)
summary: 采购申请是公司内部交给采购部的“请帮我买”的单子：要什么、要多少、哪天要、送到哪个工厂；需要审批的要先下达，之后由采购部转成采购订单等后续单据，它本身不发给供应商。
aliases: [Purchase Requisition, PR, PReq, BUS2105, 采购申请, 请购单]
bor: BUS2105
prereqs: [basics-documents, basics-org-structure, obj-material]
related: [table-EBAN, tcode-ME51N, bapi-BAPI_PR_CREATE, enh-ME_PROCESS_REQ_CUST, obj-info-record, obj-business-partner, obj-purchase-order, proc-p2p]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [BUS2105, ME51N, ME52N, ME53N, ME54N, ME55, ME5A, EBAN, "EBAN-BANFN", "EBAN-BNFPO", "EBAN-MATNR", "EBAN-MENGE", "EBAN-LFDAT", "EBAN-WERKS", "EBAN-EKGRP", "EBAN-AFNAM", "EBAN-FLIEF", "EBAN-LIFNR 数据元素 WLIEF", "EBAN-FRGKZ", "EBAN-STATU 域值 N/B/A/K/L", "EBAN-BSMNG", EBKN, BAPI_PR_CREATE, BAPI_TRANSACTION_COMMIT, ME_PROCESS_REQ_CUST]
sources:
  - { title: "SAP Help – Purchase Requisition（R/3 4.6C）", url: "https://help.sap.com/saphelp_46C/helpdata/EN/75/ee0b6255c811d189900000e8322d00/content.htm" }
  - { title: "SAP Learning – Creating a Purchase Requisition（Business Processes in SAP S/4HANA Sourcing & Procurement 课程）", url: "https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-procurement/creating-a-purchase-requisition" }
  - { title: "SAP Learning – Releasing Purchase Requisitions（Purchasing in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/purchasing-in-sap-s-4hana/releasing-purchase-requisitions" }
---
## 是什么

社团要办活动，需要 20 箱矿泉水。干事不会自己去跟商家谈，而是填一张“采购需求单”交给负责采购的同学：要什么、要多少、哪天要、送到哪；社长签字同意后，采购同学再去找商家下单。

{{采购申请}}（Purchase Requisition，PR）就是这张需求单。它是需求部门交给采购部、请采购部在某个时间买到一定数量物料或服务的请求 [src:1]。它是公司**内部**单据，不在企业外部使用 [src:1][src:2]——不发给供应商，真正发给供应商的是后面的采购订单（后续批次的页面再讲）。

| 社团需求单 | 采购申请 |
|---|---|
| 干事填单 | 需求部门创建（或系统自动生成） |
| 20 箱矿泉水、周五要、送到活动室 | 物料、数量、交货日期、工厂 |
| 社长签字 | {{下达}}（审批） |
| 采购同学去找商家下单 | 采购部转成采购订单 |

## 生命周期与状态

1. **创建**：有两种来源 [src:2]。
   - **直接**：需求部门在 [[tcode-ME51N]] 手工填写。
   - **间接**：由其他功能自动生成，例如 {{物料需求计划}}（MRP）、维护订单、生产订单。
2. **审批（下达）**：如果配置了审批策略，申请要先批准才能继续处理；被拦住的行不能转成后续单据 [src:3]。按配置，要么逐行审批，要么整张一起审批 [src:3]。逐张审批用 ME54N，成批审批用 ME55 [src:3]。
3. **转成后续单据**：采购部把申请转成询价单、采购订单或框架协议（outline agreement，如合同、计划协议）[src:2]。一个申请行可以分几次转，{{EBAN-BSMNG}} 记已经转了多少。
4. **审批撤销**：只有在还没转成后续单据时，才能撤销审批 [src:3]。

行的处理状态记在 {{EBAN-STATU}}：N 表示还没处理，B 表示已建采购订单，A 表示已建询价单等（取值见 [[table-EBAN]]）。

## 关键要素

采购申请的数据按**行**存，申请号相同的行组成一张申请。

| 要素 | 人话 | 存在哪 |
|---|---|---|
| 申请号 + 行号 | 唯一确定一个申请行 | {{EBAN-BANFN}} + {{EBAN-BNFPO}} |
| 物料 | 要什么（也可以只写文字描述） | {{EBAN-MATNR}} |
| 数量 | 要多少 | {{EBAN-MENGE}} |
| 交货日期 | 哪天要 | {{EBAN-LFDAT}} |
| 工厂 | 送到哪个工厂 | {{EBAN-WERKS}} |
| 采购组 | 由哪位采购员负责 | {{EBAN-EKGRP}} |
| 需求者 | 谁提的需求 | {{EBAN-AFNAM}} |
| 固定供应商 | 指定必须向谁买 | {{EBAN-FLIEF}} |
| 下达标识 | 审批状态；审批规则在配置中定义 [src:3] | {{EBAN-FRGKZ}} |
| {{账户分配}} | 费用记到哪里（如成本中心），须填有效对象 [src:2] | 表 EBKN |

**供应源**指“从哪个供应商、按哪条信息记录或哪份框架协议来买”。申请行上有两个供应商字段：EBAN-LIFNR 是期望供应商（只是建议），{{EBAN-FLIEF}} 是固定供应商（指定必须向谁买），见 [[table-EBAN]]。{?供应源可以在创建申请时就填，也可以之后由采购员分配。?}如果申请没有指定供应源，转成采购订单时系统会建议 [[obj-info-record]] 里的价格 [src:2]。

## 事务码

- [[tcode-ME51N]]：创建；ME52N 修改；ME53N 显示。
- ME54N：逐张审批；ME55：成批审批 [src:3]。
- ME5A：按条件列出一批采购申请。

## 表

- [[table-EBAN]]：每个申请行一条记录（{?没有单独的抬头表?}）。
- EBKN：申请行的账户分配，一个申请行可以有多条。

## BAPI

- [[bapi-BAPI_PR_CREATE]]：程序里创建采购申请，相当于在程序里做 ME51N。

## 增强

- [[enh-ME_PROCESS_REQ_CUST]]：标准 {{BAdI}}，可在界面处理采购申请时加入自己的检查或默认值。
