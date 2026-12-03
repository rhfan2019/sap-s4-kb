---
id: obj-business-partner
type: object
title: 业务伙伴 / 供应商 (Business Partner / Supplier)
summary: 在 S/4HANA 里，供应商是一个带“供应商角色”的业务伙伴：先建业务伙伴（通用资料），再加上供应商角色，并按公司代码、采购组织补充资料，采购和付款单据引用的仍是供应商号。
aliases: [Business Partner, BP, BUS1006, 业务伙伴, 供应商, Supplier, Vendor]
bor: BUS1006
prereqs: [basics-org-structure, basics-documents]
related: [table-BUT000, table-LFA1, tcode-BP, obj-material, obj-info-record, proc-p2p]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [BUS1006, "BOR LFA1", BP, XK01, BUT000, "BUT000-PARTNER", "BUT000-TYPE 域值 1/2/3", "BUT000-BU_GROUP", "BUT000-NAME_ORG1", BUT100, CVI_VEND_LINK, LFA1, "LFA1-LIFNR", "LFA1-KTOKK", "LFA1-SPERR", "LFA1-SPERM", "LFA1-LOEVM", LFB1, LFM1, BAPI_BUPA_CREATE_FROM_DATA, "BAPI_BUPA_CREATE_FROM_DATA 参数 PARTNERCATEGORY/PARTNERGROUP/CENTRALDATA/ADDRESSDATA", BAPI_BUPA_ROLE_ADD_2, BAPI_BUPA_ROLE_ADD]
sources:
  - { title: "SAP Learning – Creating Business Partners（Purchasing in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/purchasing-in-sap-s-4hana/creating-business-partners" }
  - { title: "SAP Learning – Working with Business Partners（Functions and Innovations in SAP S/4HANA Sales 课程）", url: "https://learning.sap.com/courses/functions-innovations-in-sap-s-4hana-sales/working-with-business-partners_a6b68cce-1d88-41a5-b2c4-513775c98be6" }
---
## 是什么

先想想学校的**一卡通**：同一个人只办一张卡、一个号，卡上记着姓名、学院这些通用信息；他去食堂吃饭时是“消费者”身份，去图书馆借书时是“读者”身份——身份可以叠加，但人还是那一个。

SAP S/4HANA 里的 {{业务伙伴}}（Business Partner，BP）就是这张“一卡通”：公司要打交道的个人或组织，都先登记成一个业务伙伴，这是集中维护的{{主数据}} [src:1]。要从它那里买东西，就给这个业务伙伴加上**供应商**的 {{业务伙伴角色}}，系统会在后台建立对应的 {{供应商}} 记录 [src:1]。同一个伙伴可以同时有客户和供应商等多个角色 [src:2]，名称、地址只录一次。

| 一卡通 | SAP |
|---|---|
| 一张卡、一个卡号 | 一个业务伙伴、一个 BP 号 |
| 姓名、学院 | 一般数据（名称、地址等） |
| “消费者”“读者”身份 | 业务伙伴角色（如供应商角色） |
| 在食堂、图书馆各自的设置 | {{公司代码}}层、{{采购组织}}层的供应商资料 |

（ECC 中供应商用 XK01 等事务码单独维护；S/4HANA 中老事务码会被自动转到 BP [src:2]。）

## 生命周期与状态

业务伙伴是主数据，没有“下单—收货—付款”那样的单据状态流转，它的一生大致是：

1. **创建**：在 [[tcode-BP]] 里选类别（个人、组织或组），类别建好后不能再改 [src:1]；选分组，分组决定编号从哪个号段取 [src:1]。
2. **加供应商角色、补资料**：一般数据放在集团层 [src:1]。标准系统中预置的供应商相关角色有 [src:1]：
   - FLVN00（财务供应商）：公司代码层资料，如统驭科目（把应付给这个供应商的钱汇总到哪个总账科目）、付款方式；
   - FLVN01（供应商）：采购组织层资料，如订单币种、国际贸易术语。
3. **同步**：保存时，{{CVI}}（客户/供应商集成）自动更新传统的供应商表 [src:2]。
4. **使用**：采购订单、发票等单据引用供应商号（后续批次的页面再讲）。
5. **冻结、删除标记**：不再合作时可以冻结或打删除标记，数据仍保留（见 [[table-LFA1]] 的 SPERR、SPERM、LOEVM 字段）。

## 关键要素

| 要素 | 人话 | 存在哪 |
|---|---|---|
| BP 号 | 业务伙伴的编号 | {{BUT000-PARTNER}} |
| 类别 | 个人 / 组织 / 组 | {{BUT000-TYPE}} |
| 分组 | 决定编号号段 [src:1] | {{BUT000-BU_GROUP}} |
| 名称 | 组织名称 | {{BUT000-NAME_ORG1}} |
| 供应商号 | 采购单据上引用的号，不一定等于 BP 号 | {{LFA1-LIFNR}} |
| 账户组 | 供应商侧的分组 | {{LFA1-KTOKK}} |
| 冻结标识 | 冻结过账 / 冻结采购 | {{LFA1-SPERR}}、{{LFA1-SPERM}} |

BP 号和供应商号可以设成相同（“Same Numbers”）[src:1]，但不是必须相同。

## 事务码

- [[tcode-BP]]：创建、修改、显示业务伙伴（包括供应商角色）。
- XK01 在系统里仍存在（描述 “Create Vendor (Centrally)”），但在 S/4HANA 里不再用来维护供应商，见上文 ECC 差异。

## 表

- [[table-BUT000]]：业务伙伴的一般数据，每个 BP 一行；角色存于 BUT100。
- [[table-LFA1]]：供应商一般数据，每个供应商号一行；公司代码层在 LFB1，采购组织层在 LFM1。
- CVI_VEND_LINK：记录哪个 BP 对应哪个供应商号，详见 [[table-BUT000]]。

## BAPI

- BAPI_BUPA_CREATE_FROM_DATA（系统描述 “SAP BP, BAPI: Create Business Partner”）可在程序里创建业务伙伴。它的签名里只有类别、分组、一般数据、地址等参数，没有角色、公司代码、采购组织相关的参数。
- 给业务伙伴加角色可用 BAPI_BUPA_ROLE_ADD_2（系统描述 “SAP BP, BAPI: Add BP Role”）；另有 BAPI_BUPA_ROLE_ADD，它的系统描述中已标为 Obsolete（过时）。

## 增强

入门阶段无需关注。
