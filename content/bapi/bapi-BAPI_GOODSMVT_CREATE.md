---
id: bapi-BAPI_GOODSMVT_CREATE
type: bapi
title: BAPI_GOODSMVT_CREATE 过账货物移动 (Post Goods Movements)
summary: 程序里过账收货、发货等货物移动用的 BAPI：传入抬头、一个“业务场景代码”和行项目表，返回新的物料凭证号和年度；按采购订单收货时相当于在程序里做 MIGO。
aliases: [BAPI_GOODSMVT_CREATE, 收货 BAPI, 货物移动 BAPI]
prereqs: [obj-goods-receipt]
related: [tcode-MIGO, table-MATDOC, enh-MB_DOCUMENT_BADI]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [BAPI_GOODSMVT_CREATE, "BAPI_GOODSMVT_CREATE 参数 GOODSMVT_HEADER/GOODSMVT_CODE/TESTRUN/GOODSMVT_HEADRET/MATERIALDOCUMENT/MATDOCUMENTYEAR/GOODSMVT_ITEM/RETURN/EXTENSIONIN", BAPI2017_GM_HEAD_01, "BAPI2017_GM_HEAD_01-PSTNG_DATE", "BAPI2017_GM_HEAD_01-DOC_DATE", "BAPI2017_GM_HEAD_01-REF_DOC_NO", BAPI2017_GM_CODE, "BAPI2017_GM_CODE-GM_CODE", "BAPI2017_GM_CODE-GM_CODE 检查表 T158G", T158G, BAPI2017_GM_GEN, "BAPI2017_GM_GEN-TESTRUN", BAPI2017_GM_HEAD_RET, "BAPI2017_GM_HEAD_RET-MAT_DOC", "BAPI2017_GM_HEAD_RET-DOC_YEAR", BAPI2017_GM_ITEM_CREATE, "BAPI2017_GM_ITEM_CREATE-MATERIAL", "BAPI2017_GM_ITEM_CREATE-PLANT", "BAPI2017_GM_ITEM_CREATE-STGE_LOC", "BAPI2017_GM_ITEM_CREATE-MOVE_TYPE", "BAPI2017_GM_ITEM_CREATE-MOVE_TYPE 检查表 T156", "BAPI2017_GM_ITEM_CREATE-STCK_TYPE", "BAPI2017_GM_ITEM_CREATE-ENTRY_QNT", "BAPI2017_GM_ITEM_CREATE-ENTRY_UOM", "BAPI2017_GM_ITEM_CREATE-PO_NUMBER", "BAPI2017_GM_ITEM_CREATE-PO_ITEM", "BAPI2017_GM_ITEM_CREATE-NO_MORE_GR", "BAPI2017_GM_ITEM_CREATE-MVT_IND 数据元素 KZBEW", "域 KZBEW 域值 B", T156, BAPIPAREX, BAPIRET2, BAPI_GOODSMVT_CANCEL, BAPI_GOODSMVT_GETDETAIL, BAPI_TRANSACTION_COMMIT, BAPI_TRANSACTION_ROLLBACK, "BAPI_TRANSACTION_COMMIT 参数 WAIT", MIGO, MATDOC]
sources:
  - { title: "SAP Learning – Posting a Goods Receipt with Reference（Inventory Management and Physical Inventory in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/inventory-management-and-physical-inventory-in-sap-s-4hana/posting-a-goods-receipt-with-reference" }
---
## 用途

BAPI_GOODSMVT_CREATE 在系统中的描述是 “Post Goods Movements with MB_CREATE_GOODS_MOVEMENT”（过账货物移动）。外部系统（例如仓库系统、扫码枪程序）要把收货结果写进 SAP 时，调用这个 {{BAPI}}；按 {{采购订单}} {{收货}} 时，效果相当于在 [[tcode-MIGO]] 里收货，结果是一张 {{物料凭证}}（存于 [[table-MATDOC]]）。

相关的还有 BAPI_GOODSMVT_CANCEL（冲销货物移动）和 BAPI_GOODSMVT_GETDETAIL（显示物料凭证详情）。

## 关键参数

参数名与结构取自系统中的签名（只列入门需要的）：

| 参数 | 方向 | 结构 | 人话说明 |
|---|---|---|---|
| GOODSMVT_HEADER | import | BAPI2017_GM_HEAD_01 | 抬头：过账日期（PSTNG_DATE）、凭证日期（DOC_DATE）、参考凭证号（REF_DOC_NO，例如送货单号）等 |
| GOODSMVT_CODE | import | BAPI2017_GM_CODE | 业务场景代码（GM_CODE），告诉 BAPI 这是哪一类货物移动 |
| TESTRUN | import（默认空） | BAPI2017_GM_GEN-TESTRUN | 试运行标记 |
| MATERIALDOCUMENT | export | BAPI2017_GM_HEAD_RET-MAT_DOC | 新生成的物料凭证号 |
| MATDOCUMENTYEAR | export | BAPI2017_GM_HEAD_RET-DOC_YEAR | 物料凭证年度 |
| GOODSMVT_HEADRET | export | BAPI2017_GM_HEAD_RET | 上面两个合在一起的结构 |
| GOODSMVT_ITEM | tables（**必填**） | BAPI2017_GM_ITEM_CREATE | 行项目，见下文 |
| RETURN | tables（**必填**） | BAPIRET2 | 处理结果消息 |
| EXTENSIONIN | tables（可选） | BAPIPAREX | 给客户扩展字段传值用 |

GOODSMVT_ITEM 每一行常用的字段：物料（MATERIAL）、工厂（PLANT）、库存地点（STGE_LOC）、{{移动类型}}（MOVE_TYPE）、{{库存类型}}（STCK_TYPE）、数量与单位（ENTRY_QNT / ENTRY_UOM）、采购订单号与行号（PO_NUMBER / PO_ITEM）、交货完成（NO_MORE_GR），以及移动标识（MVT_IND）。

用本知识库的例子：按采购订单收 100 个，GOODSMVT_ITEM 传一行：PO_NUMBER / PO_ITEM 指向那张订单的那一行，ENTRY_QNT = 100，MVT_IND = 'B'。MVT_IND 的取值写在 SAP 标准域 KZBEW 里（已在系统核对），B 在系统中的描述是德文 “Warenbewegung zur Bestellung”（按采购订单的货物移动）。

## 调用注意

- GOODSMVT_CODE 的取值不是固定写死的域值，而是来自表 T158G；{?按采购订单收货通常用 GM_CODE = '01'；其他代码（如 02–06）对应别的场景。?}
- MOVE_TYPE 的取值同样来自配置（表 T156）。按采购订单收货时，标准系统中通常使用移动类型 101 [src:1]；实际取值以本系统配置为准。
- RETURN 是 tables 参数（一张消息表），调用后要遍历它。{?RETURN 里有 TYPE = 'E' 或 'A' 的消息就算失败：不要提交，调用 BAPI_TRANSACTION_ROLLBACK；没有这类消息时才调用 BAPI_TRANSACTION_COMMIT（之后马上要读新凭证时传 WAIT = 'X'）；没提交之前，返回的凭证号不能当作已保存。?}
- BAPI_TRANSACTION_COMMIT 和 BAPI_TRANSACTION_ROLLBACK 都是 SAP 提供的{{功能模块}}，系统描述分别为 “Execute external Commit when using BAPIs” 和 “Execute external Rollback when using BAPIs”。BAPI_TRANSACTION_COMMIT 的参数 WAIT 不为空时，它执行的是 COMMIT WORK AND WAIT（等数据库更新完成再返回）。
- {?TESTRUN 传 'X' 时只做检查、不过账。?}
