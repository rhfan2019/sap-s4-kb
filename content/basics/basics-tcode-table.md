---
id: basics-tcode-table
type: basics
title: 事务码与表：界面 → 程序 → 表 (Transaction Code and Table)
summary: 在 SAP 里你看到的每个界面都有一个事务码（如 ME23N），事务码背后是一个 ABAP 程序，程序再去读写数据库里的表（如 EKKO、EKPO）；顾问说“看一下 EKKO”，就是在说界面背后的那张表。
aliases: [事务码与表, Transaction Code, T-Code, Table, 界面与表, SE11, SE16N, SE93]
prereqs: [basics-sap-client, basics-documents]
related: [basics-org-structure, table-EKBE, tcode-MIRO]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [ME21N, ME23N, SE11, SE16N, SE93, EKKO, EKPO, EKKO-MANDT, EKKO-EBELN, EKPO-MANDT, EKPO-EBELN, EKPO-EBELP, "EKKO-BUKRS 数据元素 BUKRS", "EKPO-WERKS 数据元素 EWERK"]
sources:
  - { title: "SAP Help – transaction code（SAP Library 术语表，R/3 4.6C）", url: "https://help.sap.com/saphelp_46c/helpdata/en/35/26b274afab52b9e10000009b38f974/content.htm" }
  - { title: "SAP Help – Dialog Transactions（SAP NetWeaver 7.3）", url: "https://help.sap.com/saphelp_nw73/helpdata/en/43/0f94d6c2086ff3e10000000a422035/content.htm" }
  - { title: "SAP Help – ABAP Dictionary (BC-DWB-DIC)（SAP 术语表）", url: "https://help.sap.com/doc/saphelp_glossary/latest/en-US/35/26b1a3afab52b9e10000009b38f974/content.htm" }
  - { title: "ABAP Keyword Documentation 7.51 – Database Tables", url: "https://help.sap.com/doc/abapdocu_751_index_htm/7.51/en-US/abenddic_database_tables.htm" }
---
## 生活类比

想象你在用外卖 App：

- 你点开“我的订单”这个**页面**；
- 页面背后有一段**程序代码**在跑，负责去后台取数据、显示出来；
- 数据真正存在后台**数据库的表**里：一张“订单表”，每行一张订单，每列是订单号、下单时间、金额……

SAP 一模一样，只是多了一个“页面编号”：

| 外卖 App | SAP |
|---|---|
| “我的订单”页面 | 界面，用 {{事务码}} 打开，如 ME23N |
| 页面背后的代码 | {{ABAP 程序}} |
| 后台的订单表 | {{数据库表}}，如 EKKO、EKPO |

## 事务码：打开界面的“门牌号”

事务码是一串字符，用来标识系统里的一个事务（可以理解为“一个功能界面”）；在命令框里输入它、按回车，就打开对应的界面 [src:1]。它最长 20 个字符 [src:1]。

采购里最常用的一对例子（事务码与描述已在系统核对）：

- ME21N —— Create Purchase Order（创建采购订单）
- ME23N —— Display Purchase Order（显示采购订单）

## 事务码背后是程序

事务码只是个“门牌号”，真正干活的是它背后的程序 —— 多数事务码挂着一个 ABAP 程序：在维护事务码的事务码 SE93（Maintain Transaction Codes）里，开发人员给一个事务码指定程序名和起始屏幕号 [src:2]。所以反过来，在 SE93 里显示某个事务码，就能看到它背后挂的是哪个程序 [src:2]。

## 程序读写的是表

程序处理的数据，最终存放在数据库表里。SAP 的表在 {{ABAP 字典}}（ABAP Dictionary）里统一定义：字典里登记了表的结构，以及每个{{字段}}的类型和长度 [src:4]；表在字典里激活后，数据库里才真正建出这张表 [src:4]。查看字典用事务码 SE11（ABAP Dictionary Maintenance）[src:3]。

一张表就像一个 Excel 工作表：

- 每**一列**是一个字段，例如 BUKRS（公司代码）、WERKS（工厂）；
- 每**一行**是一条记录，例如一张订单的一个行项目；
- 能唯一确定一行的那几个字段叫 {{主键}}。

用采购订单举例（表名、字段已在系统核对）：

| 表 | 系统中的描述 | 一行代表什么 | 主键 |
|---|---|---|---|
| EKKO | Purchasing Document Header | 一张采购凭证（如采购订单）的{{抬头}} | MANDT + EBELN（集团 + 订单号） |
| EKPO | Purchasing Document Item | 订单的一个{{行项目}} | MANDT + EBELN + EBELP（集团 + 订单号 + 行号） |

订单抬头的公司代码记在 EKKO-BUKRS（数据元素 BUKRS，即公司代码），每一行的工厂记在 EKPO-WERKS（数据元素 EWERK，即工厂）。主键第一个字段 MANDT 就是 [[basics-sap-client|集团号]]。

想直接看表里的数据，常用事务码 SE16N（General Table Display）。{?在大多数 SAP 界面上，把光标放在输入框里按 F1，再点“技术信息”，就能看到这个框对应的表名（或屏幕结构名）和字段名。注意这里显示的有时是界面用的结构，不一定是数据库表。?}这两招是顾问和开发人员把“界面”对到“表”的日常方法；实际能不能用，取决于你账号的权限。

## 一句话记住

界面（事务码）→ 程序（ABAP）→ 表（ABAP 字典里定义）。业务人员说“在 ME23N 里看订单”，开发人员说“查 EKKO/EKPO”，说的是同一份数据。

下一步：知识库里专门讲单张表、单个事务码的技术参考页，就是按这个思路写的 —— 例如 [[table-EKBE]] 讲一张表，[[tcode-MIRO]] 讲一个事务码。
