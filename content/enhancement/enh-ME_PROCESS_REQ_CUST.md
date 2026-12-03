---
id: enh-ME_PROCESS_REQ_CUST
type: enhancement
title: "ME_PROCESS_REQ_CUST 采购申请处理增强 (Enhancements for Processing Enjoy PReqs: Customer)"
summary: ME_PROCESS_REQ_CUST 是 SAP 标准提供的 BAdI，让客户在 ME51N/ME52N 这类界面处理采购申请时加入自己的检查和默认值。
aliases: [ME_PROCESS_REQ_CUST, IF_EX_ME_PROCESS_REQ_CUST, 采购申请 BAdI]
prereqs: [obj-purchase-requisition]
related: [tcode-ME51N, table-EBAN, bapi-BAPI_PR_CREATE]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [ME_PROCESS_REQ_CUST, IF_EX_ME_PROCESS_REQ_CUST, "IF_EX_ME_PROCESS_REQ_CUST 方法 INITIALIZE", "IF_EX_ME_PROCESS_REQ_CUST 方法 OPEN", "IF_EX_ME_PROCESS_REQ_CUST 方法 PROCESS_HEADER", "IF_EX_ME_PROCESS_REQ_CUST 方法 PROCESS_ITEM", "IF_EX_ME_PROCESS_REQ_CUST 方法 PROCESS_ACCOUNT", "IF_EX_ME_PROCESS_REQ_CUST 方法 CHECK", "IF_EX_ME_PROCESS_REQ_CUST 方法 POST", "IF_EX_ME_PROCESS_REQ_CUST 方法 CLOSE", "IF_EX_ME_PROCESS_REQ_CUST 方法 FIELDSELECTION_HEADER", "IF_EX_ME_PROCESS_REQ_CUST 方法 FIELDSELECTION_HEADER_REFKEYS", "IF_EX_ME_PROCESS_REQ_CUST 方法 FIELDSELECTION_ITEM", "IF_EX_ME_PROCESS_REQ_CUST 方法 FIELDSELECTION_ITEM_REFKEYS", "IF_EX_ME_PROCESS_REQ_CUST~CHECK 参数 CH_FAILED", "IF_EX_ME_PROCESS_REQ_CUST~POST 参数 IM_BANFN", MM_MESSAGES_MAC, BAPI_PR_CREATE, ME51N, ME52N]
---
## 触发时机

ME_PROCESS_REQ_CUST 是一个 {{BAdI}}，在系统中的描述是 “Enhancements for Processing Enjoy PReqs: Customer”（客户用的“采购申请处理”增强）。它的接口是 IF_EX_ME_PROCESS_REQ_CUST。

{?在 ME51N / ME52N 等界面处理 {{采购申请}} 时，系统会在打开单据、处理抬头和每个行项目、处理账户分配、检查、保存、关闭等环节依次调用它的方法；从方法名大致能对应上这些环节（见下表）。?}

## 典型用途

- **加自己的检查**：例如某类物料的申请必须填需求者，不填就不让保存。{?在 CHECK 方法里把参数 CH_FAILED 设为 'X'，保存会被拦住。?}{?检查不通过时用 MM 采购的消息宏（如 mmpur_message，在 include MM_MESSAGES_MAC 中定义）记录消息，不要直接 MESSAGE … TYPE 'E'，否则可能中断事务；PROCESS_ITEM 每次改动行项目都会调用，不只保存时一次。?}
- **带出默认值**：例如按工厂自动填采购组，减少手工输入。
- {?BAPI_PR_CREATE 用的是和 ME51N 相同的处理逻辑，同样会调用这个 BAdI；写检查时要考虑没有界面的情况。?}

## 接口方法（系统中核对过的名称）

| 方法 | 从名字看负责的环节 |
|---|---|
| INITIALIZE / OPEN / CLOSE | 初始化、打开单据、关闭单据 |
| PROCESS_HEADER | 处理抬头 |
| PROCESS_ITEM | 处理行项目 |
| PROCESS_ACCOUNT | 处理账户分配 |
| CHECK | 检查（带参数 CH_FAILED） |
| POST | 保存时调用（带参数 IM_BANFN，即申请号）；采购申请保存不产生凭证 |
| FIELDSELECTION_HEADER / FIELDSELECTION_ITEM（及对应的 _REFKEYS） | 字段选择：控制界面上字段的显示状态 |

右列是按方法名做的人话解释，具体调用顺序以系统为准。
