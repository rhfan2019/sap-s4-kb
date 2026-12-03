---
id: bapi-BAPI_INCOMINGINVOICE_CREATE1
type: bapi
title: BAPI_INCOMINGINVOICE_CREATE1 创建供应商发票 (Hold/Park/Post Incoming Invoice)
summary: 程序里登记供应商发票用的 BAPI：传入发票抬头和发票行（对应哪张订单的哪一行、多少钱），可以选择保留、暂存或直接过账，返回发票凭证号和年度；相当于在程序里做 MIRO。
aliases: [BAPI_INCOMINGINVOICE_CREATE1, 发票 BAPI, 供应商发票 BAPI]
prereqs: [obj-supplier-invoice]
related: [tcode-MIRO, table-RBKP, table-RSEG]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [BAPI_INCOMINGINVOICE_CREATE1, "BAPI_INCOMINGINVOICE_CREATE1 参数 HEADERDATA/INVOICESTATUS/INVOICEDOCNUMBER/FISCALYEAR/ITEMDATA/ACCOUNTINGDATA/GLACCOUNTDATA/TAXDATA/RETURN/EXTENSIONIN/EXTENSIONOUT", BAPI_INCINV_CREATE_HEADER, "BAPI_INCINV_CREATE_HEADER-INVOICE_IND", "BAPI_INCINV_CREATE_HEADER-DOC_DATE", "BAPI_INCINV_CREATE_HEADER-PSTNG_DATE", "BAPI_INCINV_CREATE_HEADER-REF_DOC_NO", "BAPI_INCINV_CREATE_HEADER-COMP_CODE", "BAPI_INCINV_CREATE_HEADER-CURRENCY", "BAPI_INCINV_CREATE_HEADER-GROSS_AMOUNT", "BAPI_INCINV_CREATE_HEADER-CALC_TAX_IND", BAPI_INCINV_CREATE_STATUS, "BAPI_INCINV_CREATE_STATUS-RBSTAT", "域 RBSTAT 域值 5/A/B/D", BAPI_INCINV_FLD, "BAPI_INCINV_FLD-INV_DOC_NO", "BAPI_INCINV_FLD-FISC_YEAR", BAPI_INCINV_CREATE_ITEM, "BAPI_INCINV_CREATE_ITEM-INVOICE_DOC_ITEM", "BAPI_INCINV_CREATE_ITEM-PO_NUMBER", "BAPI_INCINV_CREATE_ITEM-PO_ITEM", "BAPI_INCINV_CREATE_ITEM-REF_DOC", "BAPI_INCINV_CREATE_ITEM-REF_DOC_YEAR", "BAPI_INCINV_CREATE_ITEM-REF_DOC_IT", "BAPI_INCINV_CREATE_ITEM-TAX_CODE", "BAPI_INCINV_CREATE_ITEM-ITEM_AMOUNT", "BAPI_INCINV_CREATE_ITEM-QUANTITY", "BAPI_INCINV_CREATE_ITEM-PO_UNIT", BAPI_INCINV_CREATE_ACCOUNT, BAPI_INCINV_CREATE_GL_ACCOUNT, BAPI_INCINV_CREATE_TAX, BAPIPAREX, BAPIRET2, BAPI_INCOMINGINVOICE_CREATE, BAPI_INCOMINGINVOICE_CANCEL, BAPI_INCOMINGINVOICE_PARK, BAPI_INCOMINGINVOICE_POST, BAPI_INCOMINGINVOICE_GETDETAIL, BAPI_TRANSACTION_COMMIT, BAPI_TRANSACTION_ROLLBACK, "BAPI_TRANSACTION_COMMIT 参数 WAIT", MIRO, RBKP, RSEG]
sources:
  - { title: "SAP Learning – Parking of Documents（Invoice Verification in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/invoice-verification-in-sap-s-4hana/parking-of-documents" }
---
## 用途

BAPI_INCOMINGINVOICE_CREATE1 在系统中的描述是 “Invoice Verification: Hold/ Park/ Park As Complete/ Post Incoming Invoice”。外部系统（例如发票扫描识别系统）要把 {{供应商发票}} 录进 SAP 时，调用这个 {{BAPI}}；效果相当于在 [[tcode-MIRO]] 里登记发票，结果存于 [[table-RBKP]]（抬头）和 [[table-RSEG]]（行项目）。

从描述可以看出，它不只能直接过账，还能把发票“保留”（Hold）、“{{暂存}}”（Park）或“暂存并标记为已录完”（Park As Complete）。

相关的还有：BAPI_INCOMINGINVOICE_CREATE（系统描述 “Invoice Verification: Post Incoming Invoice”）、BAPI_INCOMINGINVOICE_PARK（系统描述 “Invoice Verification: Park Incoming Invoice”）、BAPI_INCOMINGINVOICE_POST（把暂存的发票过账，描述 “Post Provisional Invoice”）、BAPI_INCOMINGINVOICE_CANCEL（冲销发票）、BAPI_INCOMINGINVOICE_GETDETAIL（显示发票）。{?BAPI_INCOMINGINVOICE_CREATE 只能直接过账；新开发用 CREATE1。?}

## 关键参数

参数名与结构取自系统中的签名（只列入门需要的）：

| 参数 | 方向 | 结构 | 人话说明 |
|---|---|---|---|
| HEADERDATA | import | BAPI_INCINV_CREATE_HEADER | 抬头：发票/贷项标识（INVOICE_IND）、凭证日期（DOC_DATE）、过账日期（PSTNG_DATE）、参考号（REF_DOC_NO）、公司代码（COMP_CODE）、币种（CURRENCY）、发票总额（GROSS_AMOUNT）、是否自动算税（CALC_TAX_IND）等 |
| INVOICESTATUS | import（默认 '5'） | BAPI_INCINV_CREATE_STATUS-RBSTAT | 发票保存成什么状态，见下文 |
| INVOICEDOCNUMBER | export | BAPI_INCINV_FLD-INV_DOC_NO | 新的发票凭证号 |
| FISCALYEAR | export | BAPI_INCINV_FLD-FISC_YEAR | 年度 |
| ITEMDATA | tables（**必填**） | BAPI_INCINV_CREATE_ITEM | 发票行：行号（INVOICE_DOC_ITEM）、采购订单号与行号（PO_NUMBER / PO_ITEM）、金额（ITEM_AMOUNT）、数量与单位（QUANTITY / PO_UNIT）、税码（TAX_CODE）、参考凭证（REF_DOC / REF_DOC_YEAR / REF_DOC_IT） |
| ACCOUNTINGDATA | tables（可选） | BAPI_INCINV_CREATE_ACCOUNT | 有账户分配的订单行的分配数据 |
| GLACCOUNTDATA | tables（可选） | BAPI_INCINV_CREATE_GL_ACCOUNT | 直接记到总账科目的行 |
| TAXDATA | tables（可选） | BAPI_INCINV_CREATE_TAX | 税额数据 |
| RETURN | tables（**必填**） | BAPIRET2 | 处理结果消息 |
| EXTENSIONIN / EXTENSIONOUT | tables（可选） | BAPIPAREX | 客户扩展字段 |

**INVOICESTATUS 取什么值**：它的类型来自发票状态字段 RBSTAT，取值写在 SAP 标准域 RBSTAT 里（已在系统核对）。系统中域值的描述：'5' = Posted，'A' = Parked，'B' = Parked and completed，'D' = Entered and held；签名里的默认值是 '5'。{?传 '5' 即直接过账，'A' 暂存，'B' 暂存并录完，'D' 保留。?}暂存的发票会更新采购订单历史，保留的发票则不会 [src:1]。

用本知识库的例子：对那张 100 个 × 10 元的订单开票 1000 元（不算税），HEADERDATA-GROSS_AMOUNT = 1000，ITEMDATA 一行：PO_NUMBER / PO_ITEM 指向订单行，QUANTITY = 100，ITEM_AMOUNT = 1000。

## 调用注意

- {?HEADERDATA-INVOICE_IND 传 'X' 表示发票，传空表示贷项凭证（供应商退钱的单据）。?}
- {?订单行要求按收货做发票校验时，ITEMDATA 还要用 REF_DOC / REF_DOC_YEAR / REF_DOC_IT 指明对应哪一次收货的物料凭证。?}
- RETURN 是 tables 参数（一张消息表），调用后要遍历它。{?RETURN 里有 TYPE = 'E' 或 'A' 的消息就算失败：不要提交，调用 BAPI_TRANSACTION_ROLLBACK；没有这类消息时才调用 BAPI_TRANSACTION_COMMIT（之后马上要读新凭证时传 WAIT = 'X'）；没提交之前，返回的凭证号不能当作已保存。?}
- BAPI_TRANSACTION_COMMIT 和 BAPI_TRANSACTION_ROLLBACK 都是 SAP 提供的{{功能模块}}，系统描述分别为 “Execute external Commit when using BAPIs” 和 “Execute external Rollback when using BAPIs”。BAPI_TRANSACTION_COMMIT 的参数 WAIT 不为空时，它执行的是 COMMIT WORK AND WAIT（等数据库更新完成再返回）。
- {?过账时同样会做数量、价格检查；差异超出容差时通常仍可过账但被冻结付款；视消息配置，也可能作为错误无法保存，和在 MIRO 里一样。?}
