---
id: table-LFA1
type: table
title: LFA1 供应商主数据一般部分 (Supplier Master (General Section))
summary: LFA1 是传统的供应商主表：每个供应商号一行，存名称、地址、冻结标识等通用资料。S/4HANA 里人们在业务伙伴上维护供应商，系统再自动把数据同步进 LFA1，采购订单、发票等单据上引用的供应商号仍是 LFA1 里的号。
aliases: [LFA1, 供应商主数据, Vendor Master, Supplier Master]
prereqs: [obj-business-partner]
related: [proc-p2p-tables, table-BUT000, tcode-BP]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [LFA1, "LFA1 fields", "LFA1-LIFNR 数据元素 LIFNR", "LFA1-KTOKK 数据元素 KTOKK", "LFA1-SPERR 数据元素 SPERB_X", "LFA1-SPERM 数据元素 SPERM_X", LFB1, LFM1, CVI_VEND_LINK, "CVI_VEND_LINK-VENDOR 数据元素 LIFNR", BUT000, EKKO, "EKKO-LIFNR"]
sources:
  - { title: "SAP Learning – Creating Business Partners（Purchasing in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/purchasing-in-sap-s-4hana/creating-business-partners" }
  - { title: "SAP Learning – Working with Business Partners（Functions and Innovations in SAP S/4HANA Sales 课程）", url: "https://learning.sap.com/courses/functions-innovations-in-sap-s-4hana-sales/working-with-business-partners_a6b68cce-1d88-41a5-b2c4-513775c98be6" }
fields:
  - { name: MANDT, desc: "集团号", key: true }
  - { name: LIFNR, desc: "供应商号（10 位）。采购订单、发票上写的供应商就是这个号", key: true }
  - { name: NAME1, desc: "供应商名称第 1 行" }
  - { name: SORTL, desc: "检索项：一个便于查找的简称" }
  - { name: LAND1, desc: "国家代码（如 CN）" }
  - { name: ORT01, desc: "城市" }
  - { name: PSTLZ, desc: "邮政编码" }
  - { name: STRAS, desc: "街道和门牌号" }
  - { name: KTOKK, desc: "供应商科目组：给供应商分的大类（有哪些取值由配置决定）" }
  - { name: STCEG, desc: "增值税登记号（税号的一种）" }
  - { name: SPERR, desc: "集中记账冻结标识：打上后表示这个供应商整体被冻结记账" }
  - { name: SPERM, desc: "集中采购冻结标识：打上后表示这个供应商整体被冻结采购" }
  - { name: LOEVM, desc: "集中删除标记：表示这个供应商准备删除（只是标记，数据还在）" }
  - { name: ERDAT, desc: "创建日期" }
  - { name: ERNAM, desc: "创建人" }
---
## 用途

LFA1 存的是 {{供应商}} 的通用资料：叫什么、在哪儿、有没有被冻结。它的作用就像通讯录里的一条联系人：不管哪个部门要找这家供应商，看到的都是同一条。

在 S/4HANA 里，人们不直接“建 LFA1”，而是建一个 {{业务伙伴}} 并给它加上供应商角色；系统通过 {{CVI}} 自动更新供应商主数据表 [src:2]，并在后台建出对应的供应商记录 [src:1]。所以 LFA1 在 S/4HANA 里仍然存在、仍然被大量程序读取：采购订单抬头上的供应商号 EKKO-LIFNR，就是这里的 LIFNR。

## 三层资料，三张表

供应商资料分三层 [src:1]，每层一张表：

| 层 | 内容（举例） | 表 |
|---|---|---|
| 一般数据（整个集团通用） | 名称、地址、冻结标识 | LFA1 |
| 公司代码数据（每个公司代码一份） | 统驭科目、付款方式（财务付款用） | LFB1（系统描述 “Vendor Master (Company Code)”） |
| 采购组织数据（每个采购组织一份） | 订单货币、交货条件 | LFM1（系统描述 “Vendor master record purchasing organization data”） |

（统驭科目：把这个供应商的应付款汇总到总账里哪个 {{科目}}。）同一个供应商号在 LFA1 里只有一行，在 LFB1、LFM1 里则是每个公司代码、每个采购组织各一行。

## 与其他表的关系

- **BUT000**：业务伙伴主表，见 [[table-BUT000]]。两者靠 CVI_VEND_LINK 对应：CVI_VEND_LINK 的 VENDOR 列就是 LFA1-LIFNR。
- **EKKO**：采购订单抬头，用 EKKO-LIFNR 指向这里。

## 小心

- 不要假设供应商号 LIFNR 等于业务伙伴号：两者是否相同取决于配置 [src:1]，要经过 CVI_VEND_LINK 对应。
- SPERR、SPERM 的数据元素描述分别是“集中记账冻结”“集中采购冻结”（已核对）。“集中”指对这个供应商整体生效；{?只针对某个公司代码或某个采购组织的冻结，另外记在 LFB1 / LFM1 这一层。?}
