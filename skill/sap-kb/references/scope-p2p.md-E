# scope-p2p.md — 第一批范围：采购到付款（Procure-to-Pay）

来源：spec 5.3。本清单给出**建议 id**，写页前仍要先查 `content/` 是否已有（已有就用已有 id）。BOR 号、表名、事务码都是**候选**，写入前必须按 `verification.md` 在系统中核对，核对不通过就不写。

**不在第一批**：寻源、询报价、合同、计划协议、服务采购（服务确认单等）。遇到只用一句话带过，不建页。

## L0 基础（约 6 页，spec 5.1 / 5.3）

| 建议 id | 主题 | 状态 |
|---|---|---|
| `basics-sap-client` | SAP 是什么 / Client（集团） | 待建 |
| `basics-org-structure` | 组织结构：公司代码、工厂、库存地点、采购组织（采购组） | 待建 |
| `basics-documents` | 主数据 vs 业务单据，“凭证”是什么 | **已有（样板）** |
| `basics-tcode-table` | 事务码与表的关系（界面 → 程序 → 表） | 待建 |
| `basics-double-entry` | 复式记账入门：借贷、科目、清账 | 待建 |

以上 5 页覆盖 spec 列出的 L0 主题；如复式记账内容过多，可拆出 `basics-clearing`（清账）作第 6 页。

## L1 流程（1 页）

| 建议 id | 主题 |
|---|---|
| `proc-p2p` | 采购到付款：采购申请 → 采购订单 → 收货 → 发票校验 → 付款，主数据（供应商、物料、信息记录）在哪一步被引用 |

## L2 业务对象（9 页）

| 建议 id | 对象 | BOR 候选（须核对） | 备注 |
|---|---|---|---|
| `obj-business-partner` | 供应商（S/4 中为业务伙伴 BP） | `BUS1006` | ECC 差异：供应商主数据维护方式（一句话） |
| `obj-material` | 物料 | `BUS1001006` / `BUS1001` | |
| `obj-info-record` | 采购信息记录 | 用 `searchObject` 查 | |
| `obj-purchase-requisition` | 采购申请 | `BUS2105` | |
| `obj-purchase-order` | 采购订单 | `BUS2012` | 已核对存在（描述 Purchase Order） |
| `obj-goods-receipt` | 收货（物料凭证） | `BUS2017` | ECC 差异：MKPF/MSEG → MATDOC |
| `obj-supplier-invoice` | 供应商发票 | `BUS2081` | |
| `obj-accounting-document` | 会计凭证 | `BKPF` | S/4：通用日记账 ACDOCA（一句话 ECC 差异） |
| `obj-payment-run` | 付款运行 | 可能无 BOR，则不填 `bor` | |

## 概念（4 页）

| 建议 id | 主题 | 状态 |
|---|---|---|
| `concept-grir` | GR/IR | **已有（样板）** |
| `concept-three-way-match` | 三单匹配（订单 / 收货 / 发票） | 已有 |
| `concept-price-variance-block` | 价格差异与发票冻结 | 待建 |
| `concept-po-history` | 采购订单历史 | 待建（表层面见已有 `table-EKBE`） |

### 概念页分工（避免重复）

| 页面 | 负责讲 | 不讲（改为链接） |
|---|---|---|
| `concept-three-way-match` | 订单 / 收货 / 发票三方比什么；差异的种类（数量、价格等）；容差的作用与超出容差时的行为（提示、仍可过账、触发冻结这一结果） | 冻结原因的细分、发票上的付款冻结如何存放、如何解除（MRBR）→ 链接 `concept-price-variance-block` |
| `concept-price-variance-block` | 发票被冻结的原因（价格、数量、日期等差异原因）；发票上的付款冻结；解除冻结（手工 / 自动，事务码 MRBR） | 三方比对和容差的基本机制 → 链接 `concept-three-way-match` |
| `concept-grir` | 收货与发票的记账、GR/IR 余额与清账 | 比对与冻结 → 链接上面两页 |
| `concept-po-history` | 订单历史在业务上怎么看（已收、已开票、未清） | EKBE 字段细节 → 链接 `table-EKBE` |

两页互相链接（正文 `[[…]]` + `related`），一方已讲清的内容另一方只用一句话加链接，不再展开。已建的 `concept-three-way-match`（验证运行生成）若含超出分工的冻结/解除细节，建 `concept-price-variance-block` 时把细节写在后者，前者保持原样（不重写，除非用户要求）。

## L3 技术参考（按引用生成，不预先穷举）

只为上面页面正文**实际链接**的对象建页。已有：`table-EKBE`、`tcode-MIRO`、`tcode-MRBR`。写页前以 `ls content/*/` 为准。常见候选（仅供命名参考，用到再建、建前核对）：

- 表：`table-EKKO`、`table-EKPO`、`table-EBAN`、`table-EINA`、`table-EINE`、`table-MARA`、`table-BUT000`、`table-LFA1`、`table-MATDOC`、`table-RBKP`、`table-RSEG`、`table-BKPF`、`table-ACDOCA`、`table-REGUH`
- 事务码：`tcode-ME51N`、`tcode-ME21N`、`tcode-MIGO`、`tcode-MIRO`、`tcode-MRBR`、`tcode-F110`、`tcode-BP`、`tcode-MM01`、`tcode-ME11`、`tcode-MB5S`、`tcode-F.13`
- BAPI：`bapi-BAPI_PR_CREATE`、`bapi-BAPI_PO_CREATE1`、`bapi-BAPI_GOODSMVT_CREATE`、`bapi-BAPI_INCOMINGINVOICE_CREATE1`
- 增强：`enh-ME_PROCESS_PO_CUST`、`enh-MB_DOCUMENT_BADI`、发票校验相关 BAdI（按系统核对结果命名）

## 建议的写作顺序

术语表新条目 → L3（被引用的表/事务码）→ L0 → 概念页与 L2 → `proc-p2p`（最后写，因为它链接所有 L2 页）。
