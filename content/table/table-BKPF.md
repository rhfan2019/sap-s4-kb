---
id: table-BKPF
type: table
title: "BKPF 会计凭证抬头 (Accounting Document Header)"
summary: BKPF 存会计凭证的抬头：每张会计凭证一条记录，写着哪个公司代码、哪一年、凭证号、凭证类型、过账日期，以及这张凭证是从哪个业务（例如供应商发票）来的。
aliases: [BKPF, 会计凭证抬头, Accounting Document Header]
prereqs: [obj-accounting-document]
related: [proc-p2p-tables, table-BSEG, table-ACDOCA, table-RBKP]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [BKPF, "BKPF fields", "BKPF-BELNR 数据元素 BELNR_D", "BKPF-BSTAT 数据元素 BSTAT_D", "BKPF-BSTAT 域值 V/D/M/S/L/U", "BKPF-AWTYP 数据元素 AWTYP", "BKPF-AWTYP 值表 TTYP", "BKPF-AWKEY 数据元素 AWKEY", "BKPF-XREVERSAL", BSEG, ACDOCA, FB08, "RBKP-BELNR"]
sources:
  - { title: "SAP Learning – Configuring the Header and Line Items of Financial Accounting (FI) Documents", url: "https://learning.sap.com/courses/customizing-core-settings-in-financial-accounting-in-sap-s4hana/configuring-the-header-and-line-items-of-financial-accounting-fi-documents" }
  - { title: "SAP PRESS Blog – What Is SAP's Universal Journal?", url: "https://blog.sap-press.com/what-is-saps-universal-journal" }
  - { title: "SAP Learning – Working with Logistics Invoice Verification（Invoice Verification in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/invoice-verification-in-sap-s-4hana/working-with-logistics-invoice-verification" }
fields:
  - { name: MANDT, desc: "集团号", key: true }
  - { name: BUKRS, desc: "公司代码", key: true }
  - { name: BELNR, desc: "会计凭证号", key: true }
  - { name: GJAHR, desc: "会计年度", key: true }
  - { name: BLART, desc: "凭证类型：区分这是哪一类业务的凭证（具体代码由配置决定）" }
  - { name: BLDAT, desc: "凭证日期：原始单据（例如发票）上的日期" }
  - { name: BUDAT, desc: "过账日期：记到哪一天的账上" }
  - { name: MONAT, desc: "会计期间：通常一个月一期，但不一定等于日历月份" }
  - { name: CPUDT, desc: "录入日期：凭证在系统里实际创建的日期" }
  - { name: USNAM, desc: "创建人" }
  - { name: TCODE, desc: "创建这张凭证时用的事务码" }
  - { name: XBLNR, desc: "参考凭证号，例如供应商发票上的号码" }
  - { name: BKTXT, desc: "抬头文本" }
  - { name: WAERS, desc: "凭证币种" }
  - { name: HWAER, desc: "本位币：公司代码记账用的币种" }
  - { name: STBLG, desc: "冲销关联凭证号：原凭证和冲销凭证互相记着对方的号" }
  - { name: STJAH, desc: "冲销凭证所在的会计年度" }
  - { name: BSTAT, desc: "凭证状态：空 = 普通凭证，V = 暂存凭证，还有其他取值" }
  - { name: AWTYP, desc: "来源业务类型：这张凭证是哪类业务带出来的" }
  - { name: AWKEY, desc: "来源单据键：通常是来源单据号和年度拼成的一个字符串（不是单纯的单据号）" }
---
## 用途

BKPF 在系统中的描述是 “Accounting Document Header”。每张 {{会计凭证}} 在 BKPF 里有一条 {{抬头}} 记录，写整张凭证共用的信息；凭证的每一行（哪个科目、借还是贷、多少钱）在 [[table-BSEG]] 和 [[table-ACDOCA]]。打个比方：会计凭证像账本上的一页，BKPF 就是每页最上面那一栏“哪天、什么事、第几页”，下面一行行的明细在别的表里。

一张会计凭证靠“凭证号 + 公司代码 + 会计年度”唯一确定 [src:1]，所以查一张凭证要同时给出 {{BKPF-BUKRS}}、{{BKPF-BELNR}}、{{BKPF-GJAHR}} 三个值。

用本知识库的例子：供应商发票 1000 元过账后，财务这边会多一张会计凭证，BKPF 里多一条记录。这张凭证的号和发票凭证号（{{RBKP-BELNR}}）是两个不同的号 [src:3]。

## 读懂 BSTAT

{{BKPF-BSTAT}} 告诉你这是不是一张“正常记账”的凭证。取值写在 SAP 标准域 BSTAT 里（已在系统核对），入门常见的几个：

| 值 | 系统里的描述（德文） | 人话 |
|---|---|---|
| 空 | Normaler Beleg | 普通凭证 |
| V | Vorerfaßter Beleg | {{暂存}} 凭证，还没正式记账 |
| D | Dauerbuchungsbeleg | 定期凭证 |
| M | Musterbeleg | 样本凭证 |
| S | Merkposten | 备忘项 |
| L | Buchung in nicht führendes Ledger | 只记到非主账簿（ledger）里的凭证 |
| U | Vereinheitlichter Beleg | 统一凭证 |

## 与其他表的关系

- **BSEG**：会计凭证行项目，用 BUKRS + BELNR + GJAHR 挂在 BKPF 下面，见 [[table-BSEG]]。
- **ACDOCA**：S/4HANA 的 {{通用日记账}} 行项目表，也用公司代码、会计年度、凭证号对应到同一张凭证，见 [[table-ACDOCA]]。S/4HANA 里 BKPF 和 BSEG 仍然存在 [src:2]。
- **业务单据**：{{BKPF-AWTYP}} 和 {{BKPF-AWKEY}} 记着这张凭证是哪张业务单据带出来的。{?例如物流发票校验过账产生的会计凭证，AWTYP 是 RMRP，AWKEY 是发票凭证号（10 位，含前导零）+ 会计年度（4 位）；收货产生的会计凭证，AWKEY 是物料凭证号 + 物料凭证年度。一张业务单据可能带出多张会计凭证（例如涉及多个公司代码），按 AWKEY 查时不要假设只有一条。AWTYP 有哪些取值由表 TTYP 决定。?}

## 小心

- BKPF 里有记录，不代表凭证已经正式记账：{{BKPF-BSTAT}} = V 的是暂存凭证，还有样本凭证、备忘项等其他状态。
- 只用 BELNR 查凭证会查错：不同公司代码、不同年度可以有相同的凭证号。
- {?原凭证被冲销后，原凭证和冲销凭证的 {{BKPF-STBLG}} 互相记着对方的凭证号；要区分哪张是原凭证、哪张是冲销凭证，看字段 XREVERSAL。查报表时两张都要考虑，它们合起来金额为零。?}冲销用事务码 FB08。
