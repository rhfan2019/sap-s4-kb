---
id: table-ekbe
type: table
title: EKBE 采购凭证历史
summary: 记录收货与发票等后续凭证。
fields:
  - { name: VGABE, desc: 事务/事件类型, key: true }
  - { name: EBELN, desc: 采购凭证号, check: EKPO }
---
表正文，见 {{EKBE-BELNR}}。
