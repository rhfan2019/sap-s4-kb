---
id: table-ACDOCA
type: table
title: "ACDOCA 通用日记账行项目 (Universal Journal Entry Line Items)"
summary: ACDOCA 是 S/4HANA 的“通用日记账”行项目表：财务会计和管理会计的记账行都放在这一张表里，一行同时带着科目、金额、成本中心、利润中心等信息。ECC 里没有这张表。
aliases: [ACDOCA, 通用日记账行项目, Universal Journal Entry Line Items]
prereqs: [obj-accounting-document, basics-double-entry]
related: [table-BKPF, table-BSEG]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [ACDOCA, "ACDOCA fields", "ACDOCA-DOCLN 数据元素 DOCLN6", "ACDOCA-RLDNR 数据元素 FINS_LEDGER", "ACDOCA-DRCRK 数据元素 SHKZG", "域 SHKZG 域值 S/H", "ACDOCA-RCNTR 数据元素 KOSTL", BKPF, BSEG]
sources:
  - { title: "SAP Learning – Discussing the Concept of the Universal Journal（Outlining Cost Management and Profitability Analysis 课程）", url: "https://learning.sap.com/courses/outlining-cost-management-and-profitability-analysis/discussing-the-concept-of-the-universal-journal_f62cf151-5562-44f5-8ff6-df16fb232e94" }
  - { title: "SAP PRESS Blog – What Is SAP's Universal Journal?", url: "https://blog.sap-press.com/what-is-saps-universal-journal" }
fields:
  - { name: RCLNT, desc: "集团号", key: true }
  - { name: RLDNR, desc: "账簿（ledger）", key: true }
  - { name: RBUKRS, desc: "公司代码", key: true }
  - { name: GJAHR, desc: "会计年度", key: true }
  - { name: BELNR, desc: "会计凭证号", key: true }
  - { name: DOCLN, desc: "日记账行号（6 位）", key: true }
  - { name: BUZEI, desc: "对应的会计凭证行号" }
  - { name: RACCT, desc: "科目" }
  - { name: DRCRK, desc: "借贷标识：S = 借方，H = 贷方" }
  - { name: WSL, desc: "凭证币种金额" }
  - { name: RWCUR, desc: "凭证币种" }
  - { name: HSL, desc: "公司代码本位币金额" }
  - { name: RHCUR, desc: "公司代码本位币" }
  - { name: BUDAT, desc: "过账日期" }
  - { name: POPER, desc: "过账期间" }
  - { name: BLART, desc: "凭证类型" }
  - { name: KOKRS, desc: "成本控制范围（管理会计的组织单元）" }
  - { name: RCNTR, desc: "成本中心" }
  - { name: PRCTR, desc: "利润中心" }
  - { name: AWTYP, desc: "来源业务类型" }
  - { name: AWREF, desc: "来源单据号" }
---
## 用途

ACDOCA 在系统中的描述是 “Universal Journal Entry Line Items”。它是 S/4HANA {{通用日记账}}（Universal Journal）的技术表名：{{财务会计}}（FI）和 {{管理会计}}（CO）的业务记在同一张表里，所以两边之间不需要再对账 [src:1]。

打个比方：以前学校的财务处和各学院各记一本账，月底要互相对一遍；现在大家都写同一本账，每一行既写“记哪个科目”（财务关心的），也写“算哪个部门的”（管理关心的）。

用本知识库的例子：发票 1000 元过账后，同一张会计凭证在 ACDOCA 里也有对应的行：GR/IR 那一行 {{ACDOCA-DRCRK}} = S，供应商那一行 {{ACDOCA-DRCRK}} = H。

（ECC 中没有 ACDOCA：总账、管理会计、资产等实际数据分在多张表里，S/4HANA 把它们都挪进了通用日记账这一张表 [src:2]。）

## 与其他表的关系

- **BKPF**：凭证抬头仍然在 [[table-BKPF]]，ACDOCA 用 RBUKRS + GJAHR + BELNR 对应到同一张凭证。
- **BSEG**：S/4HANA 里 BSEG 仍然存在 [src:2]。ACDOCA 是行项目这一层 [src:2]，但两张表的行不一定一一对应：有些 ACDOCA 分开记的行，BSEG 会汇总成一行 [src:2]。见 [[table-BSEG]]。
- {{ACDOCA-AWTYP}} 和 {{ACDOCA-AWREF}} 记着这一行是从哪张业务单据来的。

## 小心

- ACDOCA 的主键里有 {{ACDOCA-RLDNR}}（账簿）。{?同一张凭证可能在多个账簿里各有一套行，按凭证号查时要先确定账簿，否则金额会被重复计算。?}
- {?ACDOCA 的金额字段（如 {{ACDOCA-HSL}}）本身带正负号：借方为正、贷方为负；和 BSEG 的“金额 + 借贷标识”写法不同。?}
- ACDOCA 字段很多，入门只需要认识上面这些。
