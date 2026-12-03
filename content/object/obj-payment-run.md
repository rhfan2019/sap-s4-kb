---
id: obj-payment-run
type: object
title: 付款运行 (Payment Run)
summary: 付款运行是财务定期让系统“批量付钱”的动作：系统挑出到期该付的供应商发票，先出一份付款建议给人检查，确认后生成付款凭证、把这些发票清账，再生成给银行的付款文件。被冻结付款的发票会被跳过。
aliases: [Payment Run, Automatic Payment Program, 付款运行, 自动付款, 付款程序, F110]
prereqs: [basics-double-entry, obj-accounting-document, obj-supplier-invoice]
related: [tcode-F110, concept-price-variance-block, table-BSEG, tcode-MRBR, proc-p2p]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [F110, F110S, FBL1N, REGUH, REGUP, "REGUH-LAUFD 数据元素 LAUFD", "REGUH-LAUFI 数据元素 LAUFI", "REGUH-XVORL 数据元素 XVORL", "REGUH-LIFNR", "REGUH-VBLNR 数据元素 VBLNR", "BSEG-ZLSPR", "BSEG-AUGBL", "BSEG-AUGDT", BKPF, BSEG, ACDOCA, MRBR]
sources:
  - { title: "SAP Learning – Running the Payment Program（Configuring Additional Settings in Financial Accounting in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/configuring-additional-settings-in-financial-accounting-in-sap-s-4hana/running-the-payment-program" }
  - { title: "SAP Learning – Executing an Automatic Payment Run（Configuring Additional Settings in Financial Accounting in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/configuring-additional-settings-in-financial-accounting-in-sap-s-4hana/executing-an-automatic-payment-run" }
  - { title: "SAP Help – Maintain Payment Program Parameters（R/3 4.6C）", url: "https://help.sap.com/SAPHelp_46c/helpdata/EN/6e/121b089f0411d189b80000e829fbbd/content.htm" }
  - { title: "SAP Learning – Discovering Financial Basics（Handling Accounting in SAP Business One 课程）", url: "https://learning.sap.com/courses/handling-accounting-in-sap-business-one/discovering-financial-basics-1" }
  - { title: "SAP Help – Clearing Open Items（R/3 4.6C）", url: "https://help.sap.com/saphelp_46c/helpdata/en/01/a9ba42455711d182b40000e829fbfe/content.htm" }
  - { title: "SAP Learning – Entering an Invoice（Business Processes in SAP S/4HANA Sourcing & Procurement 课程）", url: "https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-procurement/entering-an-invoice" }
---
## 是什么

社团的财务同学不会每来一张发票就跑一趟银行。他每周五把这周到期的账单一起拿出来：先列一张“打算付哪些、各付多少”的清单给社长看；社长划掉一张有问题的（比如商家多收了钱），剩下的一次性转账，再在账本上把这些账单都打勾“已付”。

SAP 里这一整套动作叫 {{付款运行}}（Payment Run），主界面是 [[tcode-F110]]。发票校验只负责把发票记成“欠供应商的钱”，付钱是财务会计后面单独的一步 [src:6]。

| 社团财务 | SAP 付款运行 |
|---|---|
| 每周五付一次 | 每次运行用“运行日期 + 标识”来认 [src:3] |
| 列出这周到期的账单 | 付款建议：系统挑出到期的未清项，按供应商分组，定好付款方式和银行 [src:1] |
| 社长划掉有问题的 | 编辑建议：可以改付款冻结、现金折扣（在约定日期内提前付款可以少付的折扣）等 [src:1] |
| 一次性转账、在账本上打勾 | 正式运行：生成付款凭证，把发票清账 [src:1] |
| 打印转账单交给银行 | 用打印程序生成付款介质（付款单据或银行文件）[src:2] |

## 生命周期与状态

1. **维护参数**：在 [[tcode-F110]] 填运行日期和标识，再填要付的 {{公司代码}}、付款方式、供应商范围，以及下一次付款运行的日期 [src:3]。系统参照下一次付款运行的日期决定这次付哪些发票、要不要享受现金折扣 [src:3]。{?等不到下一次付款运行就会过期的发票，这次就得付。?}同一天可以跑多次，靠标识区分 [src:1]。
2. **付款建议**：系统挑出符合参数的 {{未清项}}，生成 {{付款建议}} 清单和例外清单 [src:1]。例外清单里是符合参数但因故不能付的凭证，例如没有有效付款方式或银行信息的 [src:1]。
3. **编辑建议**：财务检查清单，可以改付款冻结、现金折扣等 [src:1]。冻结是哪种类型，决定了能不能在这一步去掉 [src:1]。
4. **正式付款**：系统生成或过账付款凭证，把未清项清账，并记到总账和明细账（按供应商分开记的账）[src:1]。
5. **付款介质**：打印程序生成付款介质 [src:2]。

用本知识库的例子，正式付款这一步生成的 {{会计凭证}}：

| | 科目 | 金额 |
|---|---|---|
| {{借方}} | 供应商（应付账款） | 1000 |
| {{贷方}} | 银行存款（实际系统里通常先记银行清账子科目，见下） | 1000 |

负债减少记借方，资产减少记贷方 [src:4]。{?实际系统里贷方常常先记到一个“银行清账科目”（在途，也就是钱已经发出、银行还没确认到账），等银行对账单回来再转到银行存款科目；这里为了好懂直接写成银行存款。?}

付款行和原来发票的供应商贷方行（贷 1000）正好抵平，于是发票被 {{清账}}：系统在这些行上写入清账凭证号 {{BSEG-AUGBL}} 和清账日期 {{BSEG-AUGDT}} [src:5]。

## 关键要素

| 要素 | 人话 | 存在哪 |
|---|---|---|
| 运行日期 + 标识 | 认出是哪一次付款运行 [src:3] | REGUH-LAUFD + REGUH-LAUFI |
| 是否只是建议 | 区分建议运行和正式运行的数据 | REGUH-XVORL（数据元素描述 “Kennzeichen: Nur Vorschlagslauf ?”） |
| 收款的供应商 | 付给谁 | REGUH-LIFNR |
| 付款凭证号 | 正式付款生成的会计凭证号 | REGUH-VBLNR（数据元素描述 “Belegnummer des Zahlungsbeleges”） |
| 付款冻结 | 发票供应商行上的“先别付”标记 | {{BSEG-ZLSPR}} |

**冻结付款**：发票校验出问题时，发票通常会被 {{冻结付款}} [src:1]；被冻结的发票不会被付 [src:1]。冻结也可以设在供应商主数据上，那样这个供应商的发票都不付 [src:1]。发票的冻结怎么来、怎么解，见 [[concept-price-variance-block]]。

## 事务码

- [[tcode-F110]]：付款运行的主界面（Parameters for Automatic Payment）。
- F110S（Automatic Scheduling of Payment Prog）：定时自动安排付款运行。
- FBL1N（Vendor Line Items）：看供应商的行项目，付款前后哪些未清、哪些已清。
- [[tcode-MRBR]]：解除发票的付款冻结。

## 表

- REGUH（Settlement data from payment program）：付款运行的结算数据。{?大致每个收款方、每笔付款一条。?}
- REGUP（Processed items from payment program）：付款运行处理过的发票行。
- 付款生成的会计凭证和普通凭证一样，存在 [[table-BKPF]]、[[table-BSEG]] 和 ACDOCA。

## BAPI

入门阶段无需关注。

## 增强

入门阶段无需关注。
