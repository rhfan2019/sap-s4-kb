---
id: table-BUT000
type: table
title: "BUT000 业务伙伴一般数据 (BP: General data I)"
summary: BUT000 是业务伙伴的“身份证主表”：每个业务伙伴一行，记着编号、是个人还是组织、名称、分组等不分公司、不分采购组织的通用资料。
aliases: [BUT000, 业务伙伴一般数据, BP General Data]
prereqs: [obj-business-partner]
related: [proc-p2p-tables, table-LFA1, tcode-BP]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [BUT000, "BUT000 fields", "BUT000-TYPE 域值 1/2/3", "BUT000-PARTNER 数据元素 BU_PARTNER", "BUT000-PARTNER_GUID 数据元素 BU_PARTNER_GUID", BUT100, CVI_VEND_LINK, "CVI_VEND_LINK-PARTNER_GUID", "CVI_VEND_LINK-VENDOR 数据元素 LIFNR", LFA1, "LFA1-LIFNR", "BUT100-PARTNER", "BUT100-RLTYP", "BUT100-DFVAL", BP]
sources:
  - { title: "SAP Learning – Creating Business Partners（Purchasing in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/purchasing-in-sap-s-4hana/creating-business-partners" }
fields:
  - { name: CLIENT, desc: "集团号（三位数字）。用来区分是哪个集团的数据", key: true }
  - { name: PARTNER, desc: "业务伙伴编号（10 位）。在 BP 界面上看到的就是这个号", key: true }
  - { name: TYPE, desc: "业务伙伴类别：1 = 个人，2 = 组织，3 = 组（伙伴创建后不能再改）" }
  - { name: BPKIND, desc: "业务伙伴类型：企业自己定义的进一步分类（取值由配置决定）" }
  - { name: BU_GROUP, desc: "分组：创建伙伴时必须选，它决定伙伴编号从哪个号段里取" }
  - { name: BU_SORT1, desc: "检索项 1：一个便于查找的简称" }
  - { name: NAME_ORG1, desc: "组织名称第 1 行（类别是组织时填）" }
  - { name: NAME_LAST, desc: "姓（类别是个人时填）" }
  - { name: NAME_FIRST, desc: "名（类别是个人时填）" }
  - { name: CRUSR, desc: "创建人（用户名）" }
  - { name: CRDAT, desc: "创建日期" }
  - { name: PARTNER_GUID, desc: "业务伙伴的全局唯一 ID（一串 16 字节的内部编码）。有些关联表（如 CVI_VEND_LINK）用它而不是 PARTNER 来连接" }
---
## 用途

BUT000 存的是 {{业务伙伴}} 最基本、和组织单元无关的资料。打个比方：学校的“学籍总表”里每个学生一行，记学号、姓名、性别；至于你在哪个社团、哪个实验室，记在别的表里。BUT000 就是业务伙伴的学籍总表。

SAP 把业务伙伴的资料分成几层：名称、地址、银行等一般数据在集团层面维护，对所有公司代码都有效；会计数据按公司代码维护，采购数据按采购组织维护 [src:1]。BUT000 只装最上面那一层里的核心字段。

## 读懂 TYPE 和 BU_GROUP

- {{BUT000-TYPE}}（业务伙伴类别）：取值写在 SAP 标准域 BU_TYPE 里（已在系统核对），1 = 个人、2 = 组织、3 = 组。类别决定界面上能填哪些字段（个人有姓和名，组织有组织名称），而且伙伴创建后不能再改 [src:1]。
- {{BUT000-BU_GROUP}}（分组）：创建伙伴时必须选，它决定伙伴号从哪个号段里取；分组本身在配置里定义 [src:1]。

## 与其他表的关系

- **BUT100**（系统描述 “BP: Roles”）：一个伙伴有哪些 {{业务伙伴角色}}，主键是 PARTNER + RLTYP（角色）+ DFVAL，同一个伙伴的每个角色各一行，按 PARTNER 挂在 BUT000 下面。
- **LFA1**：传统的供应商主数据表，见 [[table-LFA1]]。BUT000 和 LFA1 是两张表、两个编号：两者靠表 CVI_VEND_LINK（系统描述 “Assignment Between Vendor and Business Partner”）对上——它的主键是 PARTNER_GUID，另一列 VENDOR 存供应商号。所以从伙伴找供应商的路线是：BUT000-PARTNER_GUID → CVI_VEND_LINK-PARTNER_GUID → CVI_VEND_LINK-VENDOR → LFA1-LIFNR。

## 小心

- 业务伙伴号（PARTNER）和供应商号（LFA1-LIFNR）**不一定相同**：配置里有个“相同编号”的选项，决定两者是否用同一个号 [src:1]。写程序时不要假设两个号相等，要经过 CVI_VEND_LINK 去对应。
- 不是每个业务伙伴都有供应商号：只有给伙伴加了供应商相关角色，系统才会在后台建出对应的供应商主数据 [src:1]。
