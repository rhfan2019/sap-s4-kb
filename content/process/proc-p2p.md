---
id: proc-p2p
type: process
title: 采购到付款 (Procure-to-Pay)
summary: 采购到付款是公司“买东西”的完整一圈：需求部门提采购申请 → 采购部下采购订单 → 仓库收货 → 财务核对并登记发票 → 财务付款。主数据（物料、供应商、采购信息记录）主要在前两步被带入单据；从收货开始，每一步都会留下凭证，GR/IR 科目在收货和发票之间临时“记着这笔账”。
aliases: [Procure-to-Pay, Procure to Pay, P2P, 采购到付款, 采购流程, 采购付款流程]
prereqs: [basics-documents, basics-org-structure, basics-double-entry]
related: [proc-p2p-tables, obj-purchase-requisition, obj-purchase-order, obj-goods-receipt, obj-supplier-invoice, obj-payment-run, obj-business-partner, obj-material, obj-info-record, obj-accounting-document, concept-grir, concept-three-way-match, concept-price-variance-block, concept-po-history]
diagram: p2p-flow
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [ME51N, ME21N, MIGO, MIRO, MRBR, F110, BP, MM01, ME11, EBAN, EKKO, EKPO, EKBE, MATDOC, RBKP, RSEG, BKPF]
sources:
  - { title: "SAP Learning – Outlining a General Procurement Process（Business Processes in SAP S/4HANA Sourcing and Procurement 课程）", url: "https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-and-procurement/outlining-a-general-procurement-process_dfbc33f8-72f1-4d30-a4cd-bd63d48d7a70" }
  - { title: "SAP Learning – Understanding Purchasing (MM Integration)（Configuring Additional Settings in Financial Accounting in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/configuring-additional-settings-in-financial-accounting-in-sap-s-4hana/understanding-purchasing-mm-integration" }
  - { title: "SAP Learning – Discovering Financial Basics（Handling Accounting in SAP Business One 课程）", url: "https://learning.sap.com/courses/handling-accounting-in-sap-business-one/discovering-financial-basics-1" }
  - { title: "SAP Learning – Running the Payment Program（Configuring Additional Settings in Financial Accounting in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/configuring-additional-settings-in-financial-accounting-in-sap-s-4hana/running-the-payment-program" }
  - { title: "SAP Learning – Posting a Goods Receipt（Business Processes in SAP S/4HANA Sourcing & Procurement 课程）", url: "https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-procurement/posting-a-goods-receipt" }
  - { title: "SAP Learning – Entering an Invoice（Business Processes in SAP S/4HANA Sourcing & Procurement 课程）", url: "https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-procurement/entering-an-invoice" }
  - { title: "SAP Learning – Creating a Purchase Order（Business Processes in SAP S/4HANA Sourcing & Procurement 课程）", url: "https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-procurement/creating-a-purchase-order" }
  - { title: "SAP Learning – Creating Business Partners（Purchasing in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/purchasing-in-sap-s-4hana/creating-business-partners" }
---
<!-- diagram -->

## 一句话 + 类比

**一句话**：采购到付款（Procure-to-Pay，常写作 P2P）就是“从有人说要买，到把钱付清”的整条流程。本页只画地图、讲每一步之间怎么衔接；每一步的细节都在对应的页面里。

还是社团办活动、买 100 个小风扇的例子（每个 10 元，共 1000 元，不算税）：

1. 干事填一张需求单：要 100 个小风扇，周五前送到活动室；社长签字同意。
2. 负责采购的同学挑好商家，正式下单。
3. 快递到了，同学点数、签收，在物资登记本上记一笔。
4. 商家寄来发票。财务同学先拿订单和签收记录比一比，对得上才记“欠商家 1000 元”。
5. 每周五，财务同学把到期的账单一起付掉，在账本上打勾“已付”。

| 社团 | SAP 里的步骤 | 详见 |
|---|---|---|
| 需求单 + 社长签字 | {{采购申请}}，需要时先审批（{{下达}}） | [[obj-purchase-requisition]] |
| 正式下单 | {{采购订单}} | [[obj-purchase-order]] |
| 点数、签收、登记 | {{收货}}，生成 {{物料凭证}} | [[obj-goods-receipt]] |
| 比一比再记账 | {{发票校验}}，登记 {{供应商发票}} | [[obj-supplier-invoice]] |
| 周五统一转账、打勾 | {{付款运行}}，把发票 {{清账}} | [[obj-payment-run]] |

## 在 SAP 里怎么体现

### 五个步骤，各由谁来做

SAP 的采购课程把一般的采购流程讲成这样一串：先用采购申请告诉采购部“需要买什么”；找到供应商后，把采购申请转成采购订单；货到后参照采购订单过账收货；发票同样参照采购订单登记并核对；最后付清这张发票带来的、欠供应商的钱 [src:1]。

| 步骤 | 谁来做 | 在系统里的动作 | 留下什么 |
|---|---|---|---|
| 1. 采购申请 | 需求部门 [src:1] | **保存**一张内部申请 | 采购申请（不发给供应商） |
| 2. 采购订单 | 采购部 [src:1] | **保存**订单，再输出发给供应商 [src:7] | 采购订单 |
| 3. 收货 | 仓库 [src:1] | 参照订单**过账**收货 | 物料凭证；如果这次收货要计价（算钱、计入库存价值），还有一张 {{会计凭证}} [src:5] |
| 4. 发票校验 | 财务 [src:1] | 参照订单登记发票，核对后**过账** | 发票凭证和会计凭证 [src:6] |
| 5. 付款 | 财务 [src:1] | 付款运行生成付款凭证，把发票清账 [src:4] | 付款的会计凭证 |

注意动词：采购申请和采购订单是“约定”，说**保存**；收货、发票、付款是已经发生的事，说**{{过账}}**（正式记进系统，留下凭证，见 [[basics-documents]]）。{?采购申请和采购订单保存时不生成会计凭证，账上的钱要到收货那一步才开始动。?}

### 主数据在哪一步被用到

{{主数据}} 是录一次、反复引用的资料。P2P 里最常用的三种，主要在前两步被带入单据：

- **{{物料}}**（[[obj-material]]）：采购申请、采购订单、收货单据上都写着物料号。有物料主数据时，下采购订单会自动带出物料短文本、订单单位和物料组 [src:7]。
- **供应商**（S/4HANA 里供应商是带供应商角色的 {{业务伙伴}} [src:8]，见 [[obj-business-partner]]）：下采购订单时从供应商主数据带出订货地址、付款条件等 [src:7]；发票和付款也都记在这个供应商名下。
- **{{采购信息记录}}**（[[obj-info-record]]）：系统里已有“某供应商 + 某物料”的信息记录时，可以给采购订单建议价格 [src:7]。

### 钱在哪几步记账：三张会计凭证

用同一个例子（100 个 × 10 元 = 1000 元，不算税，假设发票价格和订单价格一样，物料按移动平均价计价；计价方式见 [[obj-goods-receipt]]）。三张凭证的来龙去脉在 [[concept-grir]] 和 [[obj-accounting-document]] 里，这里只把它们排在流程上：

**收货**

| | 科目 | 金额 |
|---|---|---|
| {{借方}} | 库存（存货科目） | 1000 |
| {{贷方}} | {{GR/IR}} | 1000 |

库存是资产，增加记借方；发票还没来，先记在 GR/IR 的贷方，等发票到了再抵平。收货时系统借记库存科目、贷记 GR/IR [src:2]。

**发票校验**

| | 科目 | 金额 |
|---|---|---|
| 借方 | GR/IR | 1000 |
| 贷方 | 供应商（{{应付账款}}） | 1000 |

发票来了，借记 GR/IR 把收货时那笔贷方抵掉；公司欠供应商的钱（负债）增加，记贷方。发票过账时借记 GR/IR、贷记供应商 [src:2]。GR/IR 上这笔一贷一借，就抵平了；GR/IR 是一个按{{未清项}}管理的过渡科目，用来确认每张发票都有对应的收货、每次收货也都等到了发票 [src:2]。

**付款**

| | 科目 | 金额 |
|---|---|---|
| 借方 | 供应商（应付账款） | 1000 |
| 贷方 | 银行存款 | 1000 |

负债减少记借方，资产减少记贷方 [src:3]。{?实际付款运行常常先贷记一个银行清账科目，再转到银行存款科目，见 [[obj-payment-run]]。?}付款运行把选中的发票（未清项）清账 [src:4]：付款行和发票的供应商行正好抵平，系统把它们标为已清，见 [[obj-payment-run]] 和 [[basics-double-entry]]。

三步走完：GR/IR 余额为零，供应商余额为零，库存多了 1000，银行存款少了 1000。

### 单据怎么串起来：采购订单历史

收货和发票都参照同一张采购订单，系统会自动把它们记进订单行的 {{采购订单历史}}：收货过账后历史自动更新 [src:5]，发票过账时采购凭证也会更新 [src:6]。所以看一张订单的历史，就知道这一行到了多少、开票多少、还差多少，见 [[concept-po-history]]；表层面见 [[table-EKBE]]。

### 什么时候会卡住

- **核对对不上**：登记发票时，系统把发票和订单、收货比一比，这就是 [[concept-three-way-match]]。发票和订单或收货对不上时，系统会提示；按系统设置，还可能冻结这张发票，让它不能被付款 [src:6]。
- **冻结之后**：冻结原因记在哪里、怎么在 [[tcode-MRBR]] 里解除，见 [[concept-price-variance-block]]。
- **付款是单独的一步**：发票校验本身不负责付款 [src:6]；付款运行按参数挑出该付的发票再付 [src:4]，见 [[obj-payment-run]]。


## 技术细节

每一步最常用的事务码和存数据的表（点进去看各自的页面）。这些表之间靠哪些字段连起来，见 [[proc-p2p-tables]]。

| 步骤 | 事务码 | 主要的表 |
|---|---|---|
| 物料 / 供应商 / 信息记录 | [[tcode-MM01]] / [[tcode-BP]] / [[tcode-ME11]] | 见各自的对象页 |
| 采购申请 | [[tcode-ME51N]] | [[table-EBAN]] |
| 采购订单 | [[tcode-ME21N]] | [[table-EKKO]]（抬头）、[[table-EKPO]]（行项目） |
| 收货 | [[tcode-MIGO]] | [[table-MATDOC]] |
| 发票校验 | [[tcode-MIRO]]；解除冻结 [[tcode-MRBR]] | [[table-RBKP]]（抬头）、[[table-RSEG]]（行项目） |
| 付款 | [[tcode-F110]] | 付款生成的会计凭证，抬头在 [[table-BKPF]] |
| 把收货和发票挂在订单行下 | — | [[table-EKBE]] |

建议的阅读顺序：先读 [[basics-documents]] 和 [[basics-double-entry]]，再按流程顺序读五个步骤的对象页，最后读 [[concept-grir]]、[[concept-three-way-match]]、[[concept-price-variance-block]] 三个概念页。
