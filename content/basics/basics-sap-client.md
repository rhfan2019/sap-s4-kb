---
id: basics-sap-client
type: basics
title: SAP 是什么，集团（Client）又是什么
summary: SAP S/4HANA 是一套把采购、仓库、财务等业务都放在同一个数据库里的企业管理系统；一套系统里可以分出几个互不相通的“集团”（Client），你登录时选了哪个集团，就只能看到那个集团里的数据。
aliases: [Client, 集团, Mandant, SAP 是什么, 客户端]
related: [basics-org-structure, basics-tcode-table, basics-documents]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [T000, SCC4, EKKO, "EKKO-MANDT 数据元素 MANDT"]
sources:
  - { title: "SAP Help – Client（Financial Accounting 通用主题，R/3 4.6C）", url: "https://help.sap.com/saphelp_46c/helpdata/en/e5/077a224acd11d182b90000e829fbfe/content.htm" }
  - { title: "SAP Learning – Client Concept（Technical Implementation and Operation II of SAP S/4HANA and SAP Business Suite 课程）", url: "https://learning.sap.com/courses/technical-implementation-and-operation-ii-of-sap-s-4hana-and-sap-business-suite/client-concept-1" }
  - { title: "ABAP Keyword Documentation 7.51 – Client-Dependence of Database Tables", url: "https://help.sap.com/doc/abapdocu_751_index_htm/7.51/en-US/abenddic_database_tables_client.htm" }
  - { title: "SAP Learning – Identifying the Organizational Units in Procurement（S/4HANA Sourcing & Procurement 课程）", url: "https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-procurement/identifying-the-organizational-units-in-procurement" }
---
## 生活类比

想象学校的教务系统：全校只有**一套**软件、一台服务器，但它给每个学院都开了一个独立的“空间”。

- 计算机学院的老师登录时选“计算机学院”，只能看到本院的学生和课程；
- 换成外语学院的账号登录，看到的是另一批完全不同的数据；
- 可是两个学院用的**界面和功能是同一套**：同样的“录成绩”页面、同样的按钮。

SAP 里的 {{集团}}（Client）就像这里的“学院空间”：同一套系统、同一套程序，数据却按集团隔开。

## SAP 是什么

SAP S/4HANA 是一套企业管理软件（通常叫 ERP）。它的特点是**所有部门共用一个数据库**：采购下了订单、仓库收了货、财务付了款，都记在同一个系统里，后一步可以直接引用前一步的记录，不用各部门互相抄数据（具体怎么引用，见 [[basics-documents]]）。这个知识库讲的“[[proc-p2p|采购到付款]]”就是在这套系统里跑的一条业务线。

## 集团（Client）是什么

**集团是系统里最高的一层。** SAP 把集团定义为一个在业务、组织和技术上都自成一体的单位，它有自己的主数据和自己的一套表数据 [src:1]。在集团这一层做的设置，对它下面所有的公司代码等组织单元都有效 [src:1]。集团用一个三位数字的代码来标识 [src:4]，例如 100、200。

**登录时要选集团。** 用户登录时要输入集团号，之后的处理、查询和权限都以这个集团为准 [src:1]。不同集团的数据其实放在同一批表里，靠每行上的集团号（MANDT 列，见下文）区分；程序读数据时，系统会自动只取当前集团的那一份 [src:2]。

**一个公司为什么要好几个集团？** 开发、测试、生产通常是不同的系统，每套系统里再按用途分集团（例如开发系统里有做配置开发的集团、做试验的沙箱集团）；真正跑业务的生产集团通常单独放在生产系统里 [src:2]。（你的公司实际怎么分，问系统管理员就知道。）

**哪些东西不分集团？** 程序本身（以及其他开发对象）是整套系统共用的，不按集团分；按集团分开的是业务数据、用户和大部分配置 [src:2]。这就是上面类比里“界面一样、数据不同”的原因。

## 在表里长什么样

对写程序的人来说，“按集团分开”落到数据库里就是一列：如果一张表的**第一列**是一个类型为 CLNT 的 {{主键}} 字段，这张表就是“按集团区分”的表 [src:3]。例如采购订单抬头表 EKKO 的第一个字段 MANDT 就是集团号（数据元素 MANDT，类型 CLNT，长度 3，已在系统核对）。所以同一个采购订单号，在 100 集团和 200 集团里可以是两张完全不同的订单。

系统里所有集团的清单存在表 T000（系统中描述为 “Clients”）；维护集团用事务码 SCC4（Client Administration）——这是系统管理员的工作，入门阶段知道有它即可。

## 一句话记住

1. SAP 是一套所有部门共用一个数据库的企业管理系统。
2. 集团（Client）是系统里最高的一层，用三位数字编号，不同集团的业务数据互不相通。
3. 程序是全系统共用的，数据是按集团分开的；表的第一列 MANDT 就是集团号。

下一步：集团下面还要再分“哪家公司、哪个工厂、谁来采购”，读 [[basics-org-structure]]。想知道“界面”和“表”是怎么连起来的，读 [[basics-tcode-table]]。
