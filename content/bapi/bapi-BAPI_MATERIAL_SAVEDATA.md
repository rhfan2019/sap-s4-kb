---
id: bapi-BAPI_MATERIAL_SAVEDATA
type: bapi
title: BAPI_MATERIAL_SAVEDATA 创建和修改物料主数据 (Create and Change Material Master Data)
summary: 程序里创建或修改物料主数据用的 BAPI：一次调用可以同时写集团层、工厂层、库存地点层、计价层的资料，相当于在程序里做 MM01 / MM02。
aliases: [BAPI_MATERIAL_SAVEDATA, 物料主数据 BAPI]
prereqs: [obj-material]
related: [tcode-MM01, table-MARA]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [BAPI_MATERIAL_SAVEDATA, "BAPI_MATERIAL_SAVEDATA 参数 HEADDATA/CLIENTDATA/CLIENTDATAX/PLANTDATA/PLANTDATAX/STORAGELOCATIONDATA/STORAGELOCATIONDATAX/VALUATIONDATA/VALUATIONDATAX/RETURN/MATERIALDESCRIPTION/RETURNMESSAGES", BAPI_TRANSACTION_COMMIT, MM01, MM02, MARA, MARC, MARD, MBEW, MAKT, BAPIMATHEAD, BAPIMATHEAD-MATERIAL, BAPIMATHEAD-MATERIAL_LONG, BAPIMATHEAD-IND_SECTOR, BAPIMATHEAD-MATL_TYPE, BAPIMATHEAD-PURCHASE_VIEW, BAPI_MARA, BAPI_MARAX, BAPI_MARC, BAPI_MARCX, BAPI_MARD, BAPI_MARDX, BAPI_MBEW, BAPI_MBEWX, BAPI_MAKT, BAPIRET2, BAPI_MATRETURN2, "BAPIMATHEAD-MATERIAL 数据元素 MATNR18", "BAPIMATHEAD-MATERIAL_LONG 数据元素 MATNR40"]
---
## 用途

BAPI_MATERIAL_SAVEDATA 在系统中的描述是 “Create and Change Material Master Data”：一个 {{BAPI}} 同时负责**创建**和**修改**物料。它对应界面上的 [[tcode-MM01]]（创建）和 MM02（修改），适合在程序里成批处理物料。

## 关键参数

参数名与结构取自系统中的签名（只列入门需要的）：

| 参数 | 方向 | 结构 | 人话说明 |
|---|---|---|---|
| HEADDATA | import | BAPIMATHEAD | 抬头：物料号、行业领域、物料类型，以及这次要维护哪些视图（每个视图一个勾选字段，如 PURCHASE_VIEW = 采购视图） |
| CLIENTDATA / CLIENTDATAX | import | BAPI_MARA / BAPI_MARAX | 集团层资料（对应表 MARA）及其“更新标记” |
| PLANTDATA / PLANTDATAX | import | BAPI_MARC / BAPI_MARCX | 工厂层资料（对应表 MARC）及其更新标记 |
| STORAGELOCATIONDATA / STORAGELOCATIONDATAX | import | BAPI_MARD / BAPI_MARDX | 库存地点层资料（对应表 MARD） |
| VALUATIONDATA / VALUATIONDATAX | import | BAPI_MBEW / BAPI_MBEWX | 计价层资料（对应表 MBEW） |
| MATERIALDESCRIPTION | tables | BAPI_MAKT | 物料描述，每种语言一行（对应表 MAKT） |
| RETURN | export | BAPIRET2 | 处理结果（成功或错误信息） |
| RETURNMESSAGES | tables | BAPI_MATRETURN2 | 更详细的消息列表 |

“对应表”一列是按结构名推断的对应关系，方便记忆（例如 BAPI_MARA ↔ MARA）。

## 调用注意

- 上表中的 CLIENTDATA、PLANTDATA、STORAGELOCATIONDATA、VALUATIONDATA 各有一个名字多一个 X 的配套参数（如 CLIENTDATAX）——这是签名里能看到的事实（HEADDATA、MATERIALDESCRIPTION 没有）。{?X 参数的作用是标记“这次要更新哪些字段”：在 X 结构里把某字段设为 'X'，数据结构里的同名字段才会被写入；没标记的字段保持原值。?}
- {?HEADDATA 里没勾的视图，对应结构里的字段即使填了也不会保存（例如采购字段需要 PURCHASE_VIEW = 'X'）。?}
- 物料号在 HEADDATA 里有两个字段：MATERIAL（数据元素 MATNR18，18 位）和 MATERIAL_LONG（数据元素 MATNR40，40 位）。{?物料号超过 18 位时要用后者。?}
- 一定要检查 RETURN（以及 RETURNMESSAGES）里有没有错误消息，再决定下一步。
- {?调用成功后需要再调用 BAPI_TRANSACTION_COMMIT 提交，数据才真正保存到数据库。?}（BAPI_TRANSACTION_COMMIT 是 SAP 提供的{{功能模块}}，系统描述为 “Execute external Commit when using BAPIs”。）
