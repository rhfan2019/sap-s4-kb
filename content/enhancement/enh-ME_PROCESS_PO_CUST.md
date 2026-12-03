---
id: enh-ME_PROCESS_PO_CUST
type: enhancement
title: "ME_PROCESS_PO_CUST 采购订单处理增强 (Enhancements for Purchase Order Processing: Customer)"
summary: ME_PROCESS_PO_CUST 是 SAP 标准提供的 BAdI，让客户在 ME21N/ME22N 这类界面处理采购订单时加入自己的检查和默认值。
aliases: [ME_PROCESS_PO_CUST, IF_EX_ME_PROCESS_PO_CUST, 采购订单 BAdI]
prereqs: [obj-purchase-order]
related: [tcode-ME21N, table-EKKO, table-EKPO, bapi-BAPI_PO_CREATE1, enh-ME_PROCESS_REQ_CUST]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [ME_PROCESS_PO_CUST, IF_EX_ME_PROCESS_PO_CUST, "IF_EX_ME_PROCESS_PO_CUST 方法 INITIALIZE", "IF_EX_ME_PROCESS_PO_CUST 方法 OPEN", "IF_EX_ME_PROCESS_PO_CUST 方法 PROCESS_HEADER", "IF_EX_ME_PROCESS_PO_CUST 方法 PROCESS_ITEM", "IF_EX_ME_PROCESS_PO_CUST 方法 PROCESS_SCHEDULE", "IF_EX_ME_PROCESS_PO_CUST 方法 PROCESS_ACCOUNT", "IF_EX_ME_PROCESS_PO_CUST 方法 CHECK", "IF_EX_ME_PROCESS_PO_CUST 方法 POST", "IF_EX_ME_PROCESS_PO_CUST 方法 CLOSE", "IF_EX_ME_PROCESS_PO_CUST 方法 FIELDSELECTION_HEADER", "IF_EX_ME_PROCESS_PO_CUST 方法 FIELDSELECTION_HEADER_REFKEYS", "IF_EX_ME_PROCESS_PO_CUST 方法 FIELDSELECTION_ITEM", "IF_EX_ME_PROCESS_PO_CUST 方法 FIELDSELECTION_ITEM_REFKEYS", "IF_EX_ME_PROCESS_PO_CUST~OPEN 参数 IM_TRTYP", "IF_EX_ME_PROCESS_PO_CUST~CHECK 参数 IM_HOLD/IM_PARK/CH_FAILED", "IF_EX_ME_PROCESS_PO_CUST~POST 参数 IM_EBELN", ME21N, ME22N, BAPI_PO_CREATE1]
---
## 触发时机

ME_PROCESS_PO_CUST 是一个 {{BAdI}}，在系统中的描述是 “Enhancements for Purchase Order Processing: Customer”（客户用的“采购订单处理”增强）。它的接口是 IF_EX_ME_PROCESS_PO_CUST。它和采购申请的 [[enh-ME_PROCESS_REQ_CUST]] 是同一种设计，读懂一个，另一个就容易了。

{?在 ME21N / ME22N 等界面处理 {{采购订单}} 时，系统会在打开订单、处理抬头、每个行项目、每条计划行、每条账户分配、检查、保存、关闭等环节依次调用它的方法；从方法名大致能对应上这些环节（见下表）。?}

## 典型用途

- **加自己的检查**：例如某类采购订单必须填某个字段，不填就不让保存。{?在 CHECK 方法里把参数 CH_FAILED 设为 'X'，保存会被拦住。?}
- **带出默认值**：例如按工厂自动填库存地点，减少手工输入。
- 写检查时要注意两点。第一，{?不要在这些方法里直接写 MESSAGE … TYPE 'E' 这类会中断处理的消息，应当用采购模块自带的消息宏记录错误（写法可参考 [[enh-ME_PROCESS_REQ_CUST]]）。?}第二，{?PROCESS_ITEM 等方法在用户每次改动、回车时都可能被调用，不只保存时一次，所以里面的逻辑要能反复执行而不出问题（例如不要每次都弹窗或重复累加）。?}
- {?所有方法里都不要 COMMIT WORK；在 POST 里写自建表时用更新任务函数（IN UPDATE TASK），跟随订单一起提交。?}
- {?BAPI_PO_CREATE1 走的是和 ME21N 相同的处理逻辑，同样会调用这个 BAdI；写检查时要考虑没有界面的情况。?}

## 接口方法（系统中核对过的名称）

| 方法 | 从名字看负责的环节 |
|---|---|
| INITIALIZE / OPEN / CLOSE | 初始化、打开订单（OPEN 带参数 IM_TRTYP，{?表示是创建、修改还是显示?}）、关闭订单 |
| PROCESS_HEADER | 处理抬头 |
| PROCESS_ITEM | 处理行项目 |
| PROCESS_SCHEDULE | 处理{{计划行}} |
| PROCESS_ACCOUNT | 处理{{账户分配}} |
| CHECK | 检查（带参数 IM_HOLD、IM_PARK 和 CH_FAILED） |
| POST | 保存时调用（带参数 IM_EBELN，即订单号） |
| FIELDSELECTION_HEADER / FIELDSELECTION_ITEM（及对应的 _REFKEYS） | 字段选择：控制界面上字段的显示状态 |

右列是按方法名做的人话解释，具体调用顺序以系统为准。
