---
id: concept-three-way-match
type: concept
title: 三单匹配 (Three-Way Match)
summary: 三单匹配就是付钱前把“订了什么价”（采购订单）、“到了多少”（收货）、“要收多少钱”（发票）三样东西放在一起核对；对得上就正常记账等付款，差得太多就记账但先冻结付款。
aliases: [Three-Way Match, 3-way match, 三方匹配, 三单核对]
prereqs: [basics-documents, concept-grir]
related: [concept-grir, table-EKBE, tcode-MIRO, tcode-MRBR, obj-supplier-invoice, concept-price-variance-block, concept-po-history]
diagram: three-way-match
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [MIRO, MRBR, EKBE, "EKBE-VGABE 域值 1/2", EKPO, EKPO-WEBRE, "EKPO-WEBRE 数据元素 WEBRE", RBKP, RBKP-ZLSPR, "RBKP-ZLSPR 数据元素 DZLSPR", RSEG]
sources:
  - { title: "SAP Learning – Understanding Purchasing (MM Integration)（S/4HANA Financial Accounting 课程）", url: "https://learning.sap.com/courses/configuring-additional-settings-in-financial-accounting-in-sap-s-4hana/understanding-purchasing-mm-integration" }
  - { title: "SAP Learning – Entering Invoices with Variances（Invoice Verification in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/invoice-verification-in-sap-s-4hana/entering-invoices-with-variances-1" }
  - { title: "SAP Learning – Releasing Blocked Invoices（Invoice Verification in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/invoice-verification-in-sap-s-4hana/releasing-blocked-invoices-1" }
  - { title: "SAP Help – Goods-Receipt-Based Invoice Verification（S/4HANA 1610）", url: "https://help.sap.com/doc/ea71b6531de6b64ce10000000a174cb4/1610%20002/en-US/c76fb6531de6b64ce10000000a174cb4.html" }
  - { title: "SAP Learning – Use Further Blocking Reasons（Invoice Verification in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/invoice-verification-in-sap-s-4hana/use-further-blocking-reasons" }
---
## 生活类比

社团买 100 件文化衫，每件 10 元，你负责报销。付钱给商家之前，你会掏出三样东西对一对：

1. **订单截图**：当初说好 100 件、每件 10 元；
2. **签收记录**：实际只到了 80 件；
3. **商家的收款单**：写着 100 件、每件 10.5 元，共 1050 元。

一对就发现两个问题：件数多收了 20 件的钱，单价也比说好的贵了 0.5 元。你不会直接付 1050 元，而是先把这张收款单“压着”，问清楚再说。

这三样东西放一起核对，就是 {{三单匹配}}（Three-Way Match）：订单 = {{采购订单}}，签收记录 = {{收货}}，收款单 = 供应商发票。

## 为什么需要它

公司每天收到大量发票。如果只看发票就付钱，多收、错价、货没到就收钱的情况都可能漏过去。三单匹配是 SAP 里记采购业务的标准做法，用来保证每张发票都有对应的收货、每批收到的货都有发票 [src:1]。在 SAP 里，这个核对发生在 {{发票校验}}（Invoice Verification）这一步，界面是 [[tcode-MIRO]]。

## 在 SAP 里怎么体现

还是用上面的例子：订单 100 件 × 10 元，已收货 80 件，发票 100 件 × 10.5 元。（为便于理解，这里不算税。）

**系统比什么** [src:2]：

| 比较项 | 怎么比 | 例子里的结果 |
|---|---|---|
| 数量差异 | 发票数量 vs “还可以开票的数量”（已收货数量 − 已开票数量） | 发票 100 件，可开票只有 80 件 → 有差异 |
| 价格差异 | 发票单价（发票金额 ÷ 发票数量） vs 采购订单净价 | 10.5 元 vs 10 元 → 有差异 |

已收货多少、已开票多少，都按订单行记在采购订单历史里（[[table-EKBE]]）。

**差异多大算“对上了”**：公司会预先设好 {{容差}}。系统按差异大小分三种结果 [src:2]：

- 差异在容差内：直接接受，不提示、不冻结；
- 超过下限：给提示，但发票可以过账，也不冻结；
- 超过上限：给提示，发票**仍然可以过账**，但会被自动 {{冻结付款}}。

注意冻结是整张发票的事：哪怕只有一行有差异，整张发票都不能付款 [src:2]。

**冻结之后** —— 发票过账、该记的账照常记（记账方式见 [[concept-grir]]），只是到付款时会被跳过 [src:3]。采购员和供应商把差异弄清楚后，在 [[tcode-MRBR]] 里解除冻结 [src:3]；如果后来补收了货、或者改了订单价格，让原来的差异不再成立，MRBR 的自动解除功能能把它放行 [src:3]。解除后，系统去掉的是财务凭证里供应商那一行上的付款冻结 [src:3]。

### 收货在前，还是发票在前？

有些订单行设置了“基于收货的发票校验”（Goods-Receipt-Based Invoice Verification）：采购员在订单行上决定开不开 [src:4]。开了以后，发票的每一行都能一一对到某一次收货 [src:4]——分几批送货时尤其有用。{?不开这个设置时，发票也可能先于收货登记；这时发票金额先记到 GR/IR，等货到了再对平。?}

### 除了数量和价格

价格和数量是最常见的冻结原因。除此之外，财务也可以在发票抬头上手工选一个付款冻结码（例如 R = Invoice Verification），或按金额、随机抽查来冻结 [src:5]。这些不属于三单匹配本身，入门知道“冻结原因不止一种”即可。冻结原因记在哪里、怎么解冻，见 [[concept-price-variance-block]]。

<!-- diagram -->

## 技术细节

- 登记发票并做匹配：[[tcode-MIRO]]（Enter Incoming Invoice）。
- 解除冻结：[[tcode-MRBR]]（Release Blocked Invoices）。
- 已收货 / 已开票的历史：[[table-EKBE]]（VGABE = 1 收货，2 发票）。
- “基于收货的发票校验”开关是采购订单行表 EKPO 的字段 WEBRE（数据元素描述：Indicator: GR-Based Invoice Verification，已在系统核对）。
- 发票抬头存于 RBKP，行项目存于 RSEG。RBKP 上有付款冻结字段 ZLSPR（已在系统核对存在）；{?MIRO 抬头上手工选的付款冻结码就存在这个字段里。?}
