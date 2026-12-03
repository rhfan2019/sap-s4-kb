---
id: concept-po-history
type: concept
title: 采购订单历史 (Purchase Order History)
summary: 采购订单历史是挂在每个订单行下面的“后续流水账”：每收一次货、每来一张发票，系统都自动记一笔。看它就知道这一行订了多少、到了多少、开票多少、还差多少；发票校验也靠它来建议数量和金额。
aliases: [Purchase Order History, PO History, 订单历史, 采购订单历史, PO 历史]
prereqs: [obj-purchase-order, obj-goods-receipt, obj-supplier-invoice]
related: [table-EKBE, concept-grir, concept-three-way-match, obj-purchase-order]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [EKBE, "EKBE-VGABE 域值 1/2/3/9/P", "EKBE-MENGE", "EKBE-DMBTR", "EKBE-SHKZG 数据元素 SHKZG", "域 SHKZG 域值 S/H", ME23N, MB5S, MIRO]
sources:
  - { title: "SAP Help – Displaying the Purchase Order History（R/3 4.6C）", url: "https://help.sap.com/saphelp_46c/helpdata/en/fd/45becd9d6411d189b60000e829fbbd/content.htm" }
  - { title: "SAP Learning – Posting a Goods Receipt（Business Processes in SAP S/4HANA Sourcing & Procurement 课程）", url: "https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-procurement/posting-a-goods-receipt" }
  - { title: "SAP Learning – Entering an Invoice（Business Processes in SAP S/4HANA Sourcing & Procurement 课程）", url: "https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-procurement/entering-an-invoice" }
  - { title: "SAP Learning – Working with Logistics Invoice Verification（Invoice Verification in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/invoice-verification-in-sap-s-4hana/working-with-logistics-invoice-verification" }
  - { title: "SAP Learning – Parking of Documents（Invoice Verification in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/invoice-verification-in-sap-s-4hana/parking-of-documents" }
  - { title: "SAP Help – Displaying Invoices in the Purchase Order History（R/3 4.6C）", url: "https://help.sap.com/SAPHelp_46c/helpdata/EN/6e/121bd09f0411d189b80000e829fbbd/content.htm" }
  - { title: "SAP PRESS Blog – How to Create an Invoice Receipt in SAP S/4HANA", url: "https://blog.sap-press.com/how-to-create-an-invoice-receipt-in-sap-s4hana" }
---
## 生活类比

你在网上给社团订了 100 个小风扇，商家分两次发货。订单详情页上有一栏“物流和账单记录”：

- 3 月 1 日：签收 60 个；
- 3 月 5 日：签收 40 个；
- 3 月 8 日：收到发票，100 个，共 1000 元。

你不用翻快递单和发票，看这一栏就知道：订了 100 个，全到了，发票也全来了，没有什么还差着的。

SAP 里这一栏就是 {{采购订单历史}}（Purchase Order History）：订单本身写“打算买什么”，历史记“后来实际发生了什么”。

## 在 SAP 里怎么体现

### 谁往里写

不用人手工记，业务一过账系统就自动写：

- **收货**：针对订单收货后，相关订单行的采购订单历史自动更新 [src:2]。
- **发票**：发票过账时，采购凭证和财务里的信息都会更新 [src:3]。
- **暂存的发票**：{{暂存}} 的发票也会更新采购订单历史 [src:5]。{?在历史里它单独记为一类（VGABE = P，系统描述 “Invoice Parking”）。?}

每一笔在 [[table-EKBE]] 里是一行，用 {{EKBE-VGABE}} 区分是什么业务。入门常见的几个（取值已在系统核对）：

| VGABE | 系统描述 | 人话 |
|---|---|---|
| 1 | Goods Receipt | 收货 |
| 2 | Invoice Receipt | 发票 |
| 3 | Subseq. Debit/Credit | 后续借/贷 |
| 9 | Service Entry Sheet | 服务确认 |
| P | Invoice Parking | 暂存的发票 |

### 用例子看一遍

订单一行：100 个 × 10 元 = 1000 元（不算税）。分两次收货、一张发票之后，这一行的历史大致是：

| 业务（VGABE） | 数量 {{EKBE-MENGE}} | 金额 {{EKBE-DMBTR}} |
|---|---|---|
| 收货（1） | 60 | 600 |
| 收货（1） | 40 | 400 |
| 发票（2） | 100 | 1000 |

把它当成一张“对账表”来读：

- **已到货** = 收货行合计 = 100；
- **已开票** = 发票行合计 = 100；
- **还能开票的数量** = 已收货 − 已开票 = 0。

最后这个数正是发票校验比数量时用的“还可以开票的数量”，见 [[concept-three-way-match]]。

### 谁来读它

- **采购员**：在 ME23N（Display Purchase Order）里打开订单行的“采购订单历史”页签，看到这一行的收货和发票历史；双击某一行可以打开对应的物料凭证或发票 [src:1]。从发票再选“后续凭证 → 会计凭证”，可以看到财务那张 {{会计凭证}} [src:6]。
- **财务做发票校验**：在 [[tcode-MIRO]] 输入订单号后，系统按每个订单行的采购订单历史带出建议的数量和金额 [src:4]；已经收货但还没完全开票的行会被选出来 [src:4]。
- **财务看 GR/IR**：事务码 MB5S（Display List of GR/IR Balances）按采购订单查每一行收了多少、开票多少 [src:7]，背后的道理见 [[concept-grir]]。

### 冲销和退货怎么体现

{?收货或发票被冲销、或者退货时，历史里原来那一行不会被删掉，而是再加一行方向相反的记录（{{EKBE-SHKZG}} 和原来那行相反）。?}所以算“已到货”“已开票”时要看 {{EKBE-SHKZG}}，不能不看借贷标识就把数量直接相加。

## 技术细节

- 表：[[table-EKBE]]（字段细节、主键含义随 VGABE 变化等，都在那一页）。
- 查看：ME23N 订单行的“采购订单历史”页签 [src:1]。
- 对账：MB5S 查 GR/IR 余额 [src:7]。
- 写程序时：先按 {{EKBE-VGABE}} 过滤出要的业务类型，再按 {{EKBE-SHKZG}} 区分加减；不要用界面上显示的字母或简称来过滤，要用表里的内部取值（如 1、2、P）。
