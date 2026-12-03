---
id: enh-MB_DOCUMENT_BADI
type: enhancement
title: "MB_DOCUMENT_BADI 物料凭证创建时的 BAdI (BAdIs During Creation of a Material Document)"
summary: MB_DOCUMENT_BADI 是 SAP 标准提供的 BAdI，在物料凭证（例如收货）生成的过程中被调用，让客户拿到凭证数据做后续处理；它的参数只能读，不能用来改凭证。
aliases: [MB_DOCUMENT_BADI, IF_EX_MB_DOCUMENT_BADI, 物料凭证 BAdI, 收货 BAdI]
prereqs: [obj-goods-receipt]
related: [tcode-MIGO, table-MATDOC, bapi-BAPI_GOODSMVT_CREATE]
verified:
  release: "S/4HANA 2020 (S4CORE 105)"
  date: "2026-12-02"
  items: [MB_DOCUMENT_BADI, IF_EX_MB_DOCUMENT_BADI, "IF_EX_MB_DOCUMENT_BADI 方法 MB_DOCUMENT_BEFORE_UPDATE", "IF_EX_MB_DOCUMENT_BADI 方法 MB_DOCUMENT_UPDATE", "IF_EX_MB_DOCUMENT_BADI~MB_DOCUMENT_BEFORE_UPDATE 参数 XMKPF/XMSEG/XVM07M/XDM07M", "IF_EX_MB_DOCUMENT_BADI~MB_DOCUMENT_UPDATE 参数 XMKPF/XMSEG/XVM07M", MB_MIGO_BADI, MIGO, BAPI_GOODSMVT_CREATE, MKPF, MSEG, MATDOC]
---
## 触发时机

MB_DOCUMENT_BADI 是一个 {{BAdI}}，在系统中的描述是 “BAdIs During Creation of a Material Document”（物料凭证创建过程中的 BAdI）。它的接口是 IF_EX_MB_DOCUMENT_BADI，只有两个方法：

| 方法 | 参数（系统中核对过） | 从名字看的时机 |
|---|---|---|
| MB_DOCUMENT_BEFORE_UPDATE | XMKPF、XMSEG、XVM07M、XDM07M（都只能导入） | {?凭证数据写入数据库之前?} |
| MB_DOCUMENT_UPDATE | XMKPF、XMSEG、XVM07M（都只能导入） | {?在更新任务里、凭证写入数据库时?} |

不论是在 [[tcode-MIGO]] 里收货，还是程序调用 [[bapi-BAPI_GOODSMVT_CREATE]]，{?只要生成 {{物料凭证}}，都会经过这个 BAdI。?}

## 典型用途

- **把收货信息传给别的系统或写进自建的表**：例如收货过账后通知外部仓库系统。拿到的凭证数据在 XMKPF（抬头）和 XMSEG（行项目）里。{?做法是在 MB_DOCUMENT_BEFORE_UPDATE 里用 CALL FUNCTION … IN UPDATE TASK（或 IN BACKGROUND TASK）登记处理逻辑，这样凭证真正提交后才执行，不要在方法里直接写表或调外部系统。?}
- **不能用来改凭证**：系统中这两个方法的参数都是 importing（只读），没有可以改回去的参数。想在收货时改数据或加检查，要找别的增强点。
- {?两个方法里都不能 COMMIT WORK / ROLLBACK WORK，也不要发 E/A 消息或弹窗：BEFORE_UPDATE 时凭证还没提交，UPDATE 运行在更新任务里，出错会导致更新中断。?}

## 小心

- 参数名 XMKPF、XMSEG 沿用了老表名 MKPF / MSEG。{?在 S/4HANA 里物料凭证实际存在 [[table-MATDOC]]，但这个 BAdI 仍按 MKPF / MSEG 的格式把数据传给你。?}
- 想在 MIGO 界面上加自己的子屏幕，用的是另一个 BAdI MB_MIGO_BADI（系统描述 “BAdI in MIGO for External Detail Subscreens”），不是这个。
