---
id: proc-p2p-tables
type: process
title: 采购到付款涉及的表和表关系
summary: 把采购到付款一圈里用到的 15 张表画在一张图上：每张表的主键、靠哪些字段连到别的表、一对多还是一对一。实线是系统登记了的关联，虚线是靠字段值对上的逻辑关联。
aliases: [P2P 表关系, 采购表关系, 表关系图, ERD, P2P ERD, 采购到付款表结构]
prereqs: [proc-p2p, basics-tcode-table]
related: [proc-p2p, table-MARA, table-LFA1, table-BUT000, table-EINA, table-EINE, table-EBAN, table-EKKO, table-EKPO, table-EKBE, table-MATDOC, table-RBKP, table-RSEG, table-BKPF, table-BSEG, table-ACDOCA, concept-po-history]
diagram: p2p-tables
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-03"
  items: [MARA, LFA1, BUT000, EINA, EINE, EBAN, EKKO, EKPO, EKBE, MATDOC, RBKP, RSEG, BKPF, BSEG, ACDOCA, "15 张表的主键（DD03L）", "EKPO-EBELN 检查表 EKKO", "EKPO-BNFPO 检查表 EBAN", "EKPO-MATNR 检查表 MARA", "EKPO-INFNR 检查表 EINA", "EKKO-LIFNR 检查表 LFA1", "EBAN-MATNR 检查表 MARA", "EINA-MATNR 检查表 MARA", "EINA-LIFNR 检查表 LFA1", "EINE-INFNR 检查表 EINA", "EKBE-EBELP 检查表 EKPO", "RSEG-EBELP 检查表 EKPO", "RBKP-LIFNR 检查表 LFA1", "MATDOC-EBELN 数据元素 BSTNR", "EKBE-GJAHR 数据元素 MJAHR", "EKBE-BELNR 数据元素 MBLNR", "EKBE-BUZEI 数据元素 MBLPO", "MATDOC-MJAHR 数据元素 MJAHR", "MATDOC-MBLNR 数据元素 MBLNR", "MATDOC-ZEILE 数据元素 MBLPO", "EKBE-VGABE 域值 1/2", "MATDOC-EBELN 检查表显示为 *", CVI_VEND_LINK]
sources:
  - { title: "SAP Help – Displaying the Purchase Order History（R/3 4.6C）", url: "https://help.sap.com/saphelp_46c/helpdata/en/fd/45becd9d6411d189b60000e829fbbd/content.htm" }
  - { title: "SAP PRESS Blog – What Is SAP's Universal Journal?", url: "https://blog.sap-press.com/what-is-saps-universal-journal" }
---
<!-- diagram -->

## 一句话 + 类比

**一句话**：[[proc-p2p]] 讲的是“事情按什么顺序发生”，这一页讲的是“这些事情的记录存在哪些表里、表和表之间怎么连起来”。

打个比方：每张表像一本登记册，每一行是一条记录；表和表之间靠“编号”串起来，就像快递单上写着订单号，凭订单号就能翻到那张订单。图里每条线上写的，就是靠哪几个编号字段串起来的。

## 怎么读这张图

- **四列**：从左到右是主数据（录一次、反复用）→ 采购单据 → 收货和发票 → 财务凭证，大致就是业务发生的先后。
- **每张表只画了主键和用来关联的字段**。完整字段清单在各表自己的页面里（点图上的表，再点浮窗里的“打开 X 表页”）。每张表还有一个集团字段（MANDT，ACDOCA 里叫 RCLNT，BUT000 里叫 CLIENT），所有关联都默认集团相同，图里省略了。
- **PK = 主键，FK = 外键**（系统登记了检查表、指向别的表的字段）。主键是几个字段合起来、能唯一确定一行的那组字段。比如 EKPO 的主键是 EBELN + EBELP（订单号 + 行号），一张订单有几行，EKPO 里就有几行。
- **线两头的符号 = 比例**：一条竖线是“一”，三叉的鸟爪是“多”，带小圆圈表示“可以没有”。例如 EKKO —< EKPO：一张订单抬头对应多行。
- **实线 = 系统里登记过的关联**：子表字段在系统里设了“检查表”指向对方表，或子表的主键就是父表主键再加一个行号。**虚线 = 逻辑关联**：系统没有把它登记成检查表或主键结构，靠字段的值对上，往往还要加条件。{?比如 EKBE 里只有收货的行（VGABE = 1）才对应物料凭证。?}

## 关系清单

“依据”一栏说明这条关联是怎么确认的：**系统已核对** = 在系统的数据字典里查过（检查表、主键、数据元素）；带 {?…?} 的是还没找到出处的说法，读的时候留个心眼。

| 连线 | 关联字段 | 比例 | 依据 |
|---|---|---|---|
| EKKO — EKPO | EBELN | 1 张订单 : 多行 | 系统已核对：EKPO-EBELN 的检查表是 EKKO；EKPO 主键 = EBELN + EBELP |
| EKPO — EKBE | EBELN + EBELP | 1 个订单行 : {?0～?}多条历史 | 系统已核对：EKBE-EBELP 的检查表是 EKPO；EKBE 主键以 EBELN + EBELP 开头 |
| EBAN — EKPO | EKPO-BANFN + BNFPO → EBAN 主键 | 1 个申请行 : 多个订单行{?；订单行也可以不来自申请?} | 系统已核对：EKPO-BNFPO 的检查表是 EBAN（申请号 + 行号正是 EBAN 的主键） |
| MARA — EKPO / EBAN / EINA | MATNR | 1 个物料 : 多行{?；这些单据的行也可以不填物料?} | 系统已核对：EKPO、EBAN、EINA 的 MATNR 检查表都是 MARA |
| LFA1 — EKKO / EINA / RBKP | LIFNR | 1 个供应商 : 多张单据 | 系统已核对：EKKO、EINA、RBKP 的 LIFNR 检查表都是 LFA1 |
| EINA — EINE | INFNR | 1 条信息记录 : 多条采购组织数据 | 系统已核对：EINE-INFNR 的检查表是 EINA；EINE 主键 = INFNR + EKORG + ESOKZ + WERKS |
| EINA — EKPO | INFNR | 1 条信息记录 : 多个订单行{?；订单行也可以不引用信息记录?} | 系统已核对：EKPO-INFNR 的检查表是 EINA |
| RBKP — RSEG | BELNR + GJAHR | 1 张发票 : 多行 | 系统已核对：RSEG 主键 = BELNR + GJAHR + BUZEI（RBKP 主键再加行号） |
| EKPO — RSEG | EBELN + EBELP | 1 个订单行 : 多个发票行 | 系统已核对：RSEG-EBELP 的检查表是 EKPO |
| BKPF — BSEG | BUKRS + BELNR + GJAHR | 1 张会计凭证 : 多行 | 系统已核对：BSEG 主键 = BKPF 主键 + BUZEI |
| EKPO ┄ MATDOC | EBELN + EBELP | 1 个订单行 : 多个物料凭证行{?；不是按采购订单的货物移动，这两个字段为空?} | 系统已核对：MATDOC-EBELN 的数据元素是 BSTNR（采购订单号）。它的检查表在系统字典里显示为 *{?（一般表示检查表定义在字段所在的结构里）?}，本页没有核对它指向哪张表，所以画虚线 |
| EKBE ┄ MATDOC | VGABE = 1 时：EKBE 的 GJAHR + BELNR + BUZEI 对应 MATDOC 的 MJAHR + MBLNR + ZEILE | {?1 条收货历史 : 1 个物料凭证行?} | 系统已核对：两边这三个字段用的是同样的数据元素 MJAHR / MBLNR / MBLPO，VGABE = 1 表示收货；EKBE 会记下收货和发票 [src:1]。{?VGABE = 1 的行，这三个字段就是那张物料凭证的年度、编号、行号。?} |
| EKBE ┄ RBKP | VGABE = 2 时：EKBE 的 GJAHR + BELNR | {?多条发票历史 : 1 张发票?} | {?VGABE = 2 时，EKBE 的 GJAHR + BELNR 就是 RBKP 里那张发票的年度和编号。?} |
| BKPF ┄ RBKP / MATDOC | AWTYP + AWKEY | {?1 张发票 : 0～多张会计凭证；MATDOC 一张物料凭证有多行，所以按行看是多对多?} | {?发票过账的会计凭证 AWTYP = RMRP，AWKEY = 发票号 + 年度；收货的会计凭证 AWKEY = 物料凭证号 + 年度。?}见 [[table-BKPF]] |
| BKPF ┄ ACDOCA | RBUKRS + GJAHR + BELNR | 1 张凭证 : 多行{?（有些 ACDOCA 行没有对应的 BKPF 凭证）?} | ACDOCA 是通用日记账的行项目表 [src:2]；{?ACDOCA 用 RBUKRS + GJAHR + BELNR 对应到 BKPF 的同一张凭证。?}两张表的主键都含公司代码、年度、凭证号（系统已核对），但 ACDOCA 多了分类账 RLDNR |
| LFA1 ┄ BUT000 | 经过表 CVI_VEND_LINK：VENDOR = LIFNR，PARTNER_GUID = BUT000-PARTNER_GUID | 1 个伙伴最多对应 1 个供应商（主键已核对）{?，反过来也是 1 对 1；两边都可以没有对应?} | 系统已核对：CVI_VEND_LINK 主键是 PARTNER_GUID，另一列 VENDOR 存供应商号；{?一个供应商也只对应一个业务伙伴。?} |

## 几条常用的查询路线

- **这张订单收了多少货、开了多少票**：EKKO → EKPO → EKBE，按 VGABE 分开看收货（1）和发票（2，这两个取值已在系统核对），见 [[table-EKBE]] 和 [[concept-po-history]]。
- **这张发票是哪张订单的**：RBKP → RSEG（EBELN + EBELP）→ EKPO → EKKO。
- **这次收货记了什么账**：{?MATDOC（MBLNR + MJAHR）→ BKPF（AWKEY）→ BSEG / ACDOCA。?}写程序时注意 MATDOC 的主键是 KEY1～KEY6，不是凭证号，见 [[table-MATDOC]]。
- **这个供应商是哪个业务伙伴**：LFA1-LIFNR → CVI_VEND_LINK-VENDOR → PARTNER_GUID → BUT000，见 [[table-BUT000]]。

## 技术细节

| 列 | 表 | 页面 |
|---|---|---|
| 主数据 | MARA、LFA1、BUT000、EINA、EINE | [[table-MARA]]、[[table-LFA1]]、[[table-BUT000]]、[[table-EINA]]、[[table-EINE]] |
| 采购 | EBAN、EKKO、EKPO、EKBE | [[table-EBAN]]、[[table-EKKO]]、[[table-EKPO]]、[[table-EKBE]] |
| 收货与发票 | MATDOC、RBKP、RSEG | [[table-MATDOC]]、[[table-RBKP]]、[[table-RSEG]] |
| 财务 | BKPF、BSEG、ACDOCA | [[table-BKPF]]、[[table-BSEG]]、[[table-ACDOCA]] |
