---
id: tcode-BP
type: tcode
title: BP 维护业务伙伴 (Maintain Business Partner)
summary: BP 是 S/4HANA 里新建、修改、查看业务伙伴的界面，供应商主数据也在这里维护：建伙伴、加上供应商角色、再补公司代码和采购组织的资料。
aliases: [BP, Maintain Business Partner, 维护业务伙伴]
prereqs: [obj-business-partner]
related: [table-BUT000, table-LFA1]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [BP, XK01, BUT000, LFA1]
sources:
  - { title: "SAP Learning – Creating Business Partners（Purchasing in SAP S/4HANA 课程）", url: "https://learning.sap.com/courses/purchasing-in-sap-s-4hana/creating-business-partners" }
  - { title: "SAP Learning – Working with Business Partners（Functions and Innovations in SAP S/4HANA Sales 课程）", url: "https://learning.sap.com/courses/functions-innovations-in-sap-s-4hana-sales/working-with-business-partners_a6b68cce-1d88-41a5-b2c4-513775c98be6" }
---
## 用途

BP 在系统中的描述是 `Maintain Business Partner`（维护业务伙伴）。

在 SAP GUI 里维护业务伙伴、也就是维护供应商，用的就是事务码 BP [src:1]。

建一个供应商的大致步骤 [src:1]：

1. 选伙伴类别（个人 / 组织 / 组）和分组（决定编号）；
2. 填名称、地址、银行等一般数据；
3. 选供应商相关的 {{业务伙伴角色}}，再按公司代码补财务资料、按采购组织补采购资料。

## 对应的业务动作

BP 处理的对象是 [[obj-business-partner]]。它不产生凭证，只维护 {{主数据}}；保存后，系统会自动把供应商部分同步进传统的供应商表 [src:2]。

## 相关事务码

- 以前（ECC）维护供应商用的老事务码，在 S/4HANA 里会被自动转到 BP [src:2]。{?XK01（系统中仍存在，描述 `Create Vendor (Centrally)`）就是这类老事务码之一，调用它会被转到 BP。?}

## 技术提示

- 伙伴的一般数据存于 [[table-BUT000]]；同步出来的供应商一般数据存于 [[table-LFA1]]。
