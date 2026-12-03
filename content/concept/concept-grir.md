---
id: concept-grir
type: concept
title: GR/IR 收货/发票暂估科目 (GR/IR Clearing Account)
summary: GR/IR 是一个“等对方到齐”的过渡科目：货先到时先在这里记一笔“欠着但还没收到发票”，发票到了再把这笔转给供应商，两边对上后它就归零。
aliases: [GR/IR, GR/IR 清账科目, 收货发票暂估, GR/IR clearing account, WE/RE]
prereqs: [basics-documents, basics-double-entry]
related: [table-EKBE, concept-three-way-match, obj-goods-receipt, obj-supplier-invoice, obj-accounting-document, concept-po-history]
diagram: grir-flow
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [EKBE, "EKBE-VGABE 域值 1/2", MB5S, F.13, MATDOC, RBKP, RSEG]
sources:
  - { title: "SAP Help – GR/IR Clearing Account（R/3 4.6C 术语解释）", url: "https://help.sap.com/saphelp_46c/helpdata/en/96/8b328343ce11d189ee0000e81ddfac/content.htm" }
  - { title: "SAP Learning – Understanding Purchasing (MM Integration)（Configuring Additional Settings in Financial Accounting in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/configuring-additional-settings-in-financial-accounting-in-sap-s-4hana/understanding-purchasing-mm-integration" }
  - { title: "SAP PRESS Blog – How to Create an Invoice Receipt in SAP S/4HANA", url: "https://blog.sap-press.com/how-to-create-an-invoice-receipt-in-sap-s4hana" }
  - { title: "SAP Help – Postings at Goods Receipt and Invoice Receipt（R/3 4.6C）", url: "https://help.sap.com/saphelp_46C/helpdata/EN/47/60ff6f49f011d1894c0000e829fbbd/content.htm" }
  - { title: "SAP Learning – Analyzing Material Valuation（S/4HANA Sourcing & Procurement 课程）", url: "https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-procurement/analyzing-material-valuation" }
---
## 生活类比

你在网上买了一台 1000 元的显示器，选的是“先收货、月底统一开票付款”。

- 快递到了，显示器已经在你桌上——你心里清楚：**我欠商家 1000 元**，但正式的账单还没来，不知道最后精确是多少。于是你在记事本上写一行“欠着，等账单”。
- 月底账单来了，正好 1000 元——你把“欠着，等账单”那行划掉，改记到“应付给商家：1000 元”。

那行“欠着，等账单”，就是 {{GR/IR}}。

## 为什么需要它

在公司里，**货**和**发票**几乎从不同时到达：仓库做 {{收货}} 的那天，财务可能还没收到供应商的发票。{?可货一进仓库，公司的资产就增加了，账上需要马上反映。?}SAP 的做法是：收货和发票都先对着同一个过渡 {{科目}} 记账，这个科目就是 GR/IR（Goods Receipt / Invoice Receipt）[src:1][src:4]。等收货和发票都到齐、金额对上，这个科目里的这笔钱就正好抵平。

## 在 SAP 里怎么记账

还是用上面的例子：一张 {{采购订单}}，买 100 个 {{物料}}，每个 10 元，共 1000 元。

**第 1 步：收货（Goods Receipt）** —— 仓库 {{过账}} 收货，系统生成 {{物料凭证}}，同时生成一张 {{会计凭证}}：

| | 科目 | 金额 |
|---|---|---|
| {{借方}} | 库存（存货科目） | 1000 |
| {{贷方}} | GR/IR | 1000 |

收货时系统借记库存科目，对方科目就是 GR/IR [src:2]。收货在发票之前时，贷记 GR/IR 的金额是“收货数量 × 订单价格” [src:5]。库存那一边要看物料的计价方式 [src:5]：按移动平均价计价的物料，库存也按订单价格入账（就是上表的样子）；按标准价计价的物料，库存按“数量 × 标准价”入账，和订单价格的差额记到价格差异科目。{?如果买的不是入库的物料而是直接用掉的东西（例如办公用品，采购订单上指定了成本中心），借方是费用科目而不是库存。?}

**第 2 步：{{发票校验}}（Invoice Verification）** —— 财务登记供应商发票，系统再生成一张会计凭证：

| | 科目 | 金额 |
|---|---|---|
| 借方 | GR/IR | 1000 |
| 贷方 | {{供应商}}（{{应付账款}}） | 1000 |

发票过账时借记 GR/IR、贷记供应商 [src:3]；发票记到供应商账上后，这笔订单在 GR/IR 上的余额就抵平了 [src:4]。

两步走完：GR/IR 一借一贷，余额为零；库存多了 1000，欠供应商 1000。（为便于理解，这里没有算税，也假设发票价格和订单价格完全一样。）

## “未清 GR/IR” 是什么意思

只要收货和发票**还没对上**，GR/IR 里就会留着余额，财务叫它“未清”。SAP 的说明是 [src:1]：

- **贷方余额** = 货已经收了，发票还没来；
- **借方余额** = 发票已经来了，货还没收。

月底出报表前，财务要分析这些余额，确认每一笔是正常的“在途”还是出了问题（比如数量对不上）[src:1]。

注意“余额抵平”和“明细已清”是两回事：余额为零只说明借贷金额相等；把对应的那一借一贷配对、正式标为已结清，这个动作叫 {{清账}}。{?实际清账通常由财务定期运行自动清账程序完成（例如事务码 F.13 Automatic Clearing）。?}{?如果收货和发票的数量不一致、之后也不会再有收货或发票补齐，就需要人工清账。?}

## EKBE 怎么把三者串起来

采购订单、收货、发票三张东西，靠 [[table-EKBE]] 连在一起：订单的每一行下面，每收一次货记一行（{{EKBE-VGABE}} = 1），每来一张发票记一行（VGABE = 2）。{?把同一个订单行的“收货金额合计”减去“发票金额合计”，大致就能看出这一行在 GR/IR 上还剩多少没对上。?} {{事务码}} MB5S（List of GR/IR Balances）可以按采购订单号查每一行收了多少、开票多少 [src:3]。

<!-- diagram -->

## 技术细节

- 采购订单历史表：[[table-EKBE]]（收货 VGABE = 1，发票 VGABE = 2，取值已在系统核对）。
- 收货生成的物料凭证在 S/4HANA 存于 MATDOC；发票存于 RBKP / RSEG。
- 事务码 MB5S：查看 GR/IR 余额清单（事务码存在性已在系统核对）。
