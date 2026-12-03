---
id: table-BSEG
type: table
title: "BSEG 会计凭证行项目 (Accounting Document Segment)"
summary: BSEG 存会计凭证的每一行：记到哪个科目、借方还是贷方、多少钱；供应商那一行还带着付款条件、付款冻结和清账信息。
aliases: [BSEG, 会计凭证行项目, Accounting Document Segment]
prereqs: [obj-accounting-document, basics-double-entry]
related: [proc-p2p-tables, table-BKPF, table-ACDOCA, concept-price-variance-block, obj-payment-run]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [BSEG, "BSEG fields", "BSEG-KOART 数据元素 KOART", "域 KOART 域值 A/D/K/M/S", BSIK, "BSEG-SHKZG 数据元素 SHKZG", "域 SHKZG 域值 S/H", "BSEG-ZLSPR 数据元素 DZLSPR", "域 ZAHLS 值表 T008", T008, BKPF, ACDOCA, FBL1N]
sources:
  - { title: "SAP Learning – Configuring the Header and Line Items of Financial Accounting (FI) Documents", url: "https://learning.sap.com/courses/customizing-core-settings-in-financial-accounting-in-sap-s4hana/configuring-the-header-and-line-items-of-financial-accounting-fi-documents" }
  - { title: "SAP Help – Clearing Open Items（R/3 4.6C）", url: "https://help.sap.com/saphelp_46c/helpdata/en/01/a9ba42455711d182b40000e829fbfe/content.htm" }
  - { title: "SAP PRESS Blog – What Is SAP's Universal Journal?", url: "https://blog.sap-press.com/what-is-saps-universal-journal" }
  - { title: "SAP Learning – Use Further Blocking Reasons（Invoice Verification in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/invoice-verification-in-sap-s-4hana/use-further-blocking-reasons" }
  - { title: "SAP Learning – Running the Payment Program（Configuring Additional Settings in Financial Accounting in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/configuring-additional-settings-in-financial-accounting-in-sap-s-4hana/running-the-payment-program" }
fields:
  - { name: MANDT, desc: "集团号", key: true }
  - { name: BUKRS, desc: "公司代码", key: true }
  - { name: BELNR, desc: "会计凭证号", key: true }
  - { name: GJAHR, desc: "会计年度", key: true }
  - { name: BUZEI, desc: "行号：这是凭证里的第几行", key: true }
  - { name: BSCHL, desc: "记账码：决定这一行记哪类科目、借还是贷" }
  - { name: KOART, desc: "科目类型：K = 供应商，D = 客户，S = 总账科目，还有其他取值" }
  - { name: SHKZG, desc: "借贷标识：S = 借方，H = 贷方" }
  - { name: DMBTR, desc: "本位币金额" }
  - { name: WRBTR, desc: "凭证币种金额" }
  - { name: HKONT, desc: "总账科目" }
  - { name: LIFNR, desc: "供应商编号；判断哪一行是供应商行要看 KOART = K，不要只看 LIFNR 有没有值" }
  - { name: KOSTL, desc: "成本中心" }
  - { name: ZUONR, desc: "分配号：用来排序、配对的参考号" }
  - { name: ZFBDT, desc: "付款基准日：算付款到期日的起点" }
  - { name: ZTERM, desc: "付款条件代码" }
  - { name: ZLSCH, desc: "付款方式" }
  - { name: ZLSPR, desc: "付款冻结代码：有值时自动付款会跳过这一行" }
  - { name: AUGDT, desc: "清账日期" }
  - { name: AUGBL, desc: "清账凭证号" }
---
## 用途

BSEG 在系统中的描述是 “Accounting Document Segment”。一张 {{会计凭证}} 至少有两行，最多 999 行 [src:1]；每一行在 BSEG 里是一条记录，用 BUKRS + BELNR + GJAHR 挂在抬头 [[table-BKPF]] 下面，用 {{BSEG-BUZEI}} 区分是第几行。

打个比方：会计凭证像账本上的一页，BKPF 是这页的抬头，BSEG 就是下面一行一行的“记哪个科目、借还是贷、多少钱”。

每一行的 {{记账码}}（{{BSEG-BSCHL}}）决定这一行记哪类科目、用哪些字段、记借方还是贷方 [src:1]。SAP 标准里，总账科目常用 40（借）/ 50（贷），供应商常用 21（借）/ 31（贷）[src:1]。

用本知识库的例子：供应商发票 1000 元过账生成的会计凭证在 BSEG 里有两行——GR/IR 那一行 {{BSEG-SHKZG}} = S（借方），供应商那一行 {{BSEG-SHKZG}} = H（贷方），{{BSEG-KOART}} = K。

## 供应商那一行上的付款信息

供应商那一行除了金额，还带着付款要用的信息：付款基准日 {{BSEG-ZFBDT}}、付款条件 {{BSEG-ZTERM}}、付款方式 {{BSEG-ZLSCH}}、付款冻结 {{BSEG-ZLSPR}}。发票因差异被冻结时，系统会在财务凭证的供应商行上自动设置付款冻结 [src:4]，详见 [[concept-price-variance-block]]。ZLSPR 能填哪些代码，来自表 T008（系统描述 “Blocking Reasons for Automatic Payment Transcations”，原文如此）里的配置。

付款以后这一行被 {{清账}}：系统在被配对的行上写入清账凭证号 {{BSEG-AUGBL}} 和清账日期 {{BSEG-AUGDT}} [src:2]。{?所以 AUGBL 为空的供应商行一般就是还没结清的 {{未清项}}（备忘项等 BKPF-BSTAT 不为空的特殊凭证除外）。写程序查未清项时，一般不直接按供应商号扫 BSEG，而用 SAP 为未清项提供的视图（如 BSIK）或标准报表 FBL1N。?}

## 与其他表的关系

- **BKPF**：凭证抬头，见 [[table-BKPF]]。
- **ACDOCA**：S/4HANA 的 {{通用日记账}} 行项目表。S/4HANA 里 BSEG 仍然存在，在未清项管理中仍然重要 [src:3]；有些 ACDOCA 分开记的行，在 BSEG 里会被汇总成一行 [src:3]。见 [[table-ACDOCA]]。
- 查供应商的未清项和已清项，可以用事务码 FBL1N（Vendor Line Items）。

## 小心

- {?{{BSEG-DMBTR}} 和 {{BSEG-WRBTR}} 存的金额本身不带正负号，借还是贷要看 {{BSEG-SHKZG}}；直接把金额相加而不看 SHKZG 会算错。?}
- 不要只靠 {{BSEG-ZLSPR}} 判断一张供应商发票能不能付：冻结也可能设在供应商主数据上，那样这个供应商的所有发票都不付 [src:5]，发票这边还有抬头和行项目上的冻结标记，见 [[concept-price-variance-block]]。
- {?MM 带出的凭证里，非供应商行上也可能带着供应商号；判断供应商行要看 {{BSEG-KOART}} = K。?}
- 因为 BSEG 和 ACDOCA 的行不一定一一对应，两张表的行数对不上不一定是错 [src:3]。
