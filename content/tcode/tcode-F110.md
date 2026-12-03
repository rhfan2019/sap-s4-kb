---
id: tcode-F110
type: tcode
title: F110 自动付款参数 (Parameters for Automatic Payment)
summary: F110 是付款运行的操作界面：财务在这里填好“付哪些公司、哪些供应商、用什么方式付”，先出一份付款建议检查，确认后正式付款。
aliases: [F110, Parameters for Automatic Payment, 自动付款, 付款运行事务码]
prereqs: [obj-payment-run]
related: [obj-payment-run, concept-price-variance-block, tcode-MRBR]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [F110, F110S, FBL1N, REGUH, "REGUH-LAUFD 数据元素 LAUFD", "REGUH-LAUFI 数据元素 LAUFI", "REGUH-XVORL 数据元素 XVORL", REGUP, MRBR]
sources:
  - { title: "SAP Help – Maintain Payment Program Parameters（R/3 4.6C）", url: "https://help.sap.com/SAPHelp_46c/helpdata/EN/6e/121b089f0411d189b80000e829fbbd/content.htm" }
  - { title: "SAP Learning – Running the Payment Program（Configuring Additional Settings in Financial Accounting in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/configuring-additional-settings-in-financial-accounting-in-sap-s-4hana/running-the-payment-program" }
  - { title: "SAP Learning – Executing an Automatic Payment Run（Configuring Additional Settings in Financial Accounting in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/configuring-additional-settings-in-financial-accounting-in-sap-s-4hana/executing-an-automatic-payment-run" }
---
## 用途

F110 在系统中的描述是 `Parameters for Automatic Payment`（自动付款的参数）。它是 {{付款运行}} 的主界面，菜单位置在 Accounting → Financial Accounting → Accounts Payable → Periodic Processing → Payments [src:1]。

一次付款运行用“运行日期 + 标识”两个值来认 [src:1]：同一天可以跑好几次付款，靠标识区分 [src:2]。

## 对应的业务动作

在 F110 里，一次付款运行大致按这几步走 [src:3]：

1. **填参数**：付哪些 {{公司代码}}、用哪些付款方式、哪些供应商，以及下一次付款运行的日期 [src:1]。系统参照下一次付款运行的日期决定这次付哪些发票、要不要享受现金折扣（在约定日期内提前付款可以少付的折扣）[src:1]。{?等不到下一次付款运行就会过期的发票，这次就得付。?}
2. **排 {{付款建议}}**：系统挑出到期的 {{未清项}}，按供应商分组，定好付款方式和银行，生成建议清单和例外清单 [src:2]。
3. **编辑建议**：财务检查清单，可以改付款冻结、现金折扣等 [src:2]。
4. **排付款运行**：系统生成付款凭证，把已付的发票 {{清账}}，并更新总账和明细账（按供应商分开记的账）[src:2]。
5. **生成付款介质**：用打印程序生成付款单据或银行文件 [src:3]。

被 {{冻结付款}} 的发票不会被付 [src:2]{?，它们会出现在例外清单里?}；发票冻结是怎么来的、怎么解，见 [[concept-price-variance-block]] 和 [[tcode-MRBR]]。

## 相关事务码

- F110S（系统描述 “Automatic Scheduling of Payment Prog”）：定时自动安排付款运行。
- FBL1N（系统描述 “Vendor Line Items”）：查某个供应商有哪些发票已付、哪些还没付。
- [[tcode-MRBR]]：解除发票校验时被冻结的供应商发票，之后发票才能进付款建议。

## 技术提示

- 付款运行的结果存在 REGUH（系统描述 “Settlement data from payment program”）和 REGUP（“Processed items from payment program”）。REGUH 的主键里有运行日期 LAUFD、标识 LAUFI，以及“是否只是建议运行”的标识 XVORL（数据元素描述 “Kennzeichen: Nur Vorschlagslauf ?”）。
- {?查 REGUH / REGUP 时要看 XVORL：建议运行和正式运行的记录都在里面，只看正式付款要筛 XVORL 为空的记录。?}
