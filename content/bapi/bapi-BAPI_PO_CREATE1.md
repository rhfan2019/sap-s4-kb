---
id: bapi-BAPI_PO_CREATE1
type: bapi
title: BAPI_PO_CREATE1 创建采购订单 (Create Purchase Order)
summary: 程序里创建采购订单用的 BAPI：传入抬头结构和行项目、计划行、账户分配、条件等表格，返回新的采购订单号；相当于在程序里做 ME21N。
aliases: [BAPI_PO_CREATE1, 采购订单 BAPI, 创建采购订单 BAPI]
prereqs: [obj-purchase-order]
related: [tcode-ME21N, table-EKKO, table-EKPO, enh-ME_PROCESS_PO_CUST]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [BAPI_PO_CREATE1, "BAPI_PO_CREATE1 参数 POHEADER/POHEADERX/TESTRUN/EXPPURCHASEORDER/EXPHEADER/RETURN/POITEM/POITEMX/POSCHEDULE/POSCHEDULEX/POACCOUNT/POACCOUNTX/POCOND/POCONDX/POTEXTITEM/POPARTNER/EXTENSIONIN", BAPIMEPOHEADER, "BAPIMEPOHEADER-PO_NUMBER", "BAPIMEPOHEADER-VENDOR", "BAPIMEPOHEADER-PURCH_ORG", "BAPIMEPOHEADER-COMP_CODE", BAPIMEPOHEADERX, BAPIFLAG, "BAPIFLAG-BAPIFLAG", BAPIMEPOITEM, "BAPIMEPOITEM-PO_ITEM", "BAPIMEPOITEM-MATERIAL", "BAPIMEPOITEM-PLANT", "BAPIMEPOITEM-QUANTITY", "BAPIMEPOITEM-NET_PRICE", BAPIMEPOITEMX, BAPIMEPOSCHEDULE, BAPIMEPOSCHEDULX, BAPIMEPOACCOUNT, BAPIMEPOACCOUNTX, BAPIMEPOCOND, BAPIMEPOCONDX, BAPIMEPOTEXT, BAPIEKKOP, BAPIPAREX, BAPIRET2, BAPI_PO_CREATE, BAPI_PO_CHANGE, BAPI_PO_GETDETAIL1, BAPI_TRANSACTION_COMMIT, BAPI_TRANSACTION_ROLLBACK, "BAPI_TRANSACTION_COMMIT 参数 WAIT", ME21N, EKKO, EKPO]
---
## 用途

BAPI_PO_CREATE1 在系统中的描述是 “Create Purchase Order”。它对应界面上的 [[tcode-ME21N]]：外部系统或程序要批量下 {{采购订单}} 时，调用这个 {{BAPI}} 创建订单。

系统里还有一个名字很像的 BAPI_PO_CREATE（描述同样是 “Create Purchase Order”）。{?BAPI_PO_CREATE 是旧接口，在 S/4HANA 中已不推荐或不再支持，新开发用 BAPI_PO_CREATE1。?}修改订单用 BAPI_PO_CHANGE，读取订单详情用 BAPI_PO_GETDETAIL1。

## 关键参数

参数名与结构取自系统中的签名（只列入门需要的）：

| 参数 | 方向 | 结构 | 人话说明 |
|---|---|---|---|
| POHEADER | import（**必填**） | BAPIMEPOHEADER | 抬头：供应商（VENDOR）、采购组织（PURCH_ORG）、公司代码（COMP_CODE）、凭证类型等 |
| POHEADERX | import（可选） | BAPIMEPOHEADERX | 抬头的更新标记（用法见下文“调用注意”） |
| TESTRUN | import（可选） | BAPIFLAG-BAPIFLAG | 试运行标记 |
| EXPPURCHASEORDER | export | BAPIMEPOHEADER-PO_NUMBER | 新建的采购订单号 |
| EXPHEADER | export | BAPIMEPOHEADER | 创建后的抬头数据 |
| POITEM / POITEMX | tables（可选） | BAPIMEPOITEM / BAPIMEPOITEMX | 行项目：行号（PO_ITEM）、物料（MATERIAL）、工厂（PLANT）、数量（QUANTITY）、净价（NET_PRICE）等，及其更新标记（用法见下文“调用注意”） |
| POSCHEDULE / POSCHEDULEX | tables（可选） | BAPIMEPOSCHEDULE / BAPIMEPOSCHEDULX | {{计划行}}：分几次送、各哪天送多少 |
| POACCOUNT / POACCOUNTX | tables（可选） | BAPIMEPOACCOUNT / BAPIMEPOACCOUNTX | {{账户分配}}（例如成本中心） |
| POCOND / POCONDX | tables（可选） | BAPIMEPOCOND / BAPIMEPOCONDX | 价格条件（例如折扣、运费） |
| POTEXTITEM | tables（可选） | BAPIMEPOTEXT | 行项目文本 |
| POPARTNER | tables（可选） | BAPIEKKOP | 合作伙伴数据 |
| EXTENSIONIN | tables（可选） | BAPIPAREX | 给客户扩展字段传值用 |
| RETURN | tables（可选） | BAPIRET2 | 处理结果消息 |

签名里 POHEADER 没有标 OPTIONAL；POITEM 虽然标为可选，{?实际要创建有内容的订单，至少要传一行行项目。?}

## 调用注意

- {?X 结构（POHEADERX、POITEMX、POSCHEDULEX 等）用来标记“哪些字段要按传入值写入”：在 X 结构里把字段设为 'X'，对应的数据字段才生效；POITEMX 每行要带与 POITEM 相同的行号 PO_ITEM。?}
- RETURN 是 tables 参数（一张消息表），调用后要遍历它。{?RETURN 里有 TYPE = 'E' 或 'A' 的消息就算失败：不要提交，调用 BAPI_TRANSACTION_ROLLBACK；没有这类消息时才调用 BAPI_TRANSACTION_COMMIT（之后马上要读新单据时传 WAIT = 'X'）；没提交之前，返回的单据号不能当作已保存。?}
- BAPI_TRANSACTION_COMMIT 和 BAPI_TRANSACTION_ROLLBACK 都是 SAP 提供的{{功能模块}}，系统描述分别为 “Execute external Commit when using BAPIs” 和 “Execute external Rollback when using BAPIs”。BAPI_TRANSACTION_COMMIT 的参数 WAIT 不为空时，它执行的是 COMMIT WORK AND WAIT（等数据库更新完成再返回）。
- {?TESTRUN 传 'X' 时只做检查、不保存，可以先试跑一遍看 RETURN 里的消息。?}
- {?这个 BAPI 走的是和 ME21N 相同的处理逻辑，所以 [[enh-ME_PROCESS_PO_CUST]] 里写的检查也会对它生效。?}
