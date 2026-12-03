---
id: bapi-BAPI_PR_CREATE
type: bapi
title: BAPI_PR_CREATE 创建采购申请 (Create Enjoy Purchase Requisition)
summary: 程序里创建采购申请用的 BAPI：传入抬头（结构）以及行项目、账户分配等表格，返回新的申请号；相当于在程序里做 ME51N。
aliases: [BAPI_PR_CREATE, 采购申请 BAPI]
prereqs: [obj-purchase-requisition]
related: [tcode-ME51N, table-EBAN]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [BAPI_PR_CREATE, "BAPI_PR_CREATE 参数 PRHEADER/PRHEADERX/TESTRUN/NUMBER/RETURN/PRITEM/PRITEMX/PRACCOUNT/PRACCOUNTX/PRITEMTEXT/EXTENSIONIN", BAPIMEREQHEADER, "BAPIMEREQHEADER-PREQ_NO", BAPIMEREQHEADERX, BAPIFLAG, "BAPIFLAG-BAPIFLAG", BAPIMEREQITEMIMP, BAPIMEREQITEMIMP-PREQ_ITEM, BAPIMEREQITEMX, BAPIMEREQITEMX-PREQ_ITEM, BAPIMEREQACCOUNT, BAPIMEREQACCOUNTX, BAPIMEREQITEMTEXT, BAPIPAREX, BAPIRET2, BAPI_REQUISITION_CREATE, BAPI_TRANSACTION_COMMIT, ME51N, EBAN, EBKN]
---
## 用途

BAPI_PR_CREATE 在系统中的描述是 “Create Enjoy Purchase Requisition”。它对应界面上的 [[tcode-ME51N]]：外部系统或程序要批量提交采购需求时，调用这个 {{BAPI}} 创建 {{采购申请}}。

老程序里常见的 BAPI_REQUISITION_CREATE（系统描述 “Create Purchase Requisition”）是更早的接口；新开发用 BAPI_PR_CREATE。

## 关键参数

参数名与结构取自系统中的签名（只列入门需要的）：

| 参数 | 方向 | 结构 | 人话说明 |
|---|---|---|---|
| PRHEADER / PRHEADERX | import（可选） | BAPIMEREQHEADER / BAPIMEREQHEADERX | 抬头数据（例如单据类型）及其更新标记 |
| TESTRUN | import（可选） | BAPIFLAG-BAPIFLAG | 试运行标记（见下文“调用注意”） |
| NUMBER | export | BAPIMEREQHEADER-PREQ_NO | 新建的采购申请号 |
| PRITEM | tables（**必填**） | BAPIMEREQITEMIMP | 行项目：物料、数量、工厂、交货日期等，每行一条 |
| PRITEMX | tables（可选） | BAPIMEREQITEMX | 行项目的更新标记 |
| PRACCOUNT / PRACCOUNTX | tables（可选） | BAPIMEREQACCOUNT / BAPIMEREQACCOUNTX | {{账户分配}}（例如成本中心） |
| PRITEMTEXT | tables（可选） | BAPIMEREQITEMTEXT | 行项目文本 |
| EXTENSIONIN | tables（可选） | BAPIPAREX | 给客户扩展字段传值用 |
| RETURN | tables（可选） | BAPIRET2 | 处理结果消息 |

签名里只有 PRITEM 没有标 OPTIONAL，也就是说至少要传一行行项目。

## 调用注意

- 注意 RETURN 在这里是 **tables** 参数（一张消息表），和有些 BAPI 把 RETURN 放在 export 里不同；调用后要遍历它，看有没有类型为错误的消息。
- {?X 结构（PRHEADERX、PRITEMX、PRACCOUNTX）用来标记“哪些字段要按传入值写入”：在 X 结构里把字段设为 'X'，对应的数据字段才生效。PRITEMX 每行要带与 PRITEM 相同的行号 PREQ_ITEM；PRACCOUNT / PRACCOUNTX 按行号 + 序号对应。?}
- {?调用成功后要再调用 BAPI_TRANSACTION_COMMIT 提交，申请才真正保存。?}（BAPI_TRANSACTION_COMMIT 是 SAP 提供的{{功能模块}}，系统描述为 “Execute external Commit when using BAPIs”。）
- {?TESTRUN 传 'X' 时只做检查、不保存，可以先试跑一遍看 RETURN 里的消息，再正式创建。?}
