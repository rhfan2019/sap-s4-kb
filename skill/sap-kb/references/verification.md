# verification.md — 系统核对与出处

两类事实，两种保证：
- **技术事实**（表、字段、数据元素、域固定值、BAPI/功能模块参数、BAdI、事务码、BOR 对象类型）→ 用 `abap-adt` **只读**核对。
- **业务说法**（记账分录、流程规则、挂账/清账条件、默认行为）→ 必须有公开出处；没有就标 `{?…?}`。

## 1. 允许使用的 abap-adt 工具（只有这 4 个 + 登录）

| 要核对的 | 调用 | 看什么 |
|---|---|---|
| 系统版本（每次运行先做） | `mcp__abap-adt__tableContents`，`ddicEntityName: "CVERS"`，`sqlQuery: "SELECT * FROM CVERS WHERE COMPONENT = 'S4CORE'"`，`rowNumber: 5` | `RELEASE`（如 `105`） |
| 表是否存在、字段、主键、数据元素 | `mcp__abap-adt__ddicElement`，`path: "EKBE"` | `children` 中每个字段的 `name`、`ddicIsKey`、`ddicDataElement`、类型长度 |
| 表/对象的英文描述 | `mcp__abap-adt__searchObject`，`query: "EKBE"` | `adtcore:type` 为 `TABL/DT`、`adtcore:description` |
| 数据元素 | `mcp__abap-adt__getObjectSource`，`objectSourceUrl: "/sap/bc/adt/ddic/dataelements/<小写名>"` | 域名（`typeName`）、字段标签。（`ddicElement` 对数据元素返回空，用这个） |
| 域固定值（如 VGABE 1/2） | `mcp__abap-adt__getObjectSource`，`objectSourceUrl: "/sap/bc/adt/ddic/domains/<小写名>"` | `fixValues` 的 `low` / `text`；`valueTableRef`（值表） |
| BAPI / 功能模块参数 | 先 `searchObject`（`query: "BAPI_PO_CREATE1"`）取 `adtcore:uri`（类型 `FUGR/FF`），再 `getObjectSource`，`objectSourceUrl: "<uri>/source/main"`，`maxLines: 80` | 签名中 IMPORTING / EXPORTING / TABLES / CHANGING 的参数名与 `LIKE`/`TYPE` 结构；只读签名部分 |
| BAdI / 增强点 | `searchObject`，`query: "MB_DOCUMENT_BADI"` | 类型 `SXSD/XD`（经典 BAdI 定义）或 `ENHS/XS`（增强点）及描述；新 BAdI 可能出现为 `ENHS/XS` 下的 BAdI 定义 |
| 事务码 | `searchObject`，`query: "MIGO"` | 类型 `TRAN/T`、描述（如 MB5S = “Display List of GR/IR Balances”） |
| BOR 对象类型 | `searchObject`，`query: "BUS2012"` | 类型 `SOBJ/MO`、描述（如 Purchase Order） |

使用注意：
- **逐个串行调用**，不要并行发出（并行会报 `SAP session is busy`）。
- 报 `Session timed out` / `CSRF token expired` 时调用 `mcp__abap-adt__login` 后重试同一调用。
- `searchObject` 是前缀/模糊匹配：只认 `adtcore:name` **完全等于**目标名的结果。
- `adtcore:responsible` / `createdBy` 不是 SAP，或名称以 Z/Y 开头，或包名以 Z/Y/$ 开头的结果：视为客户对象，**不使用、不记录**。
- `ddicElement` 的字段列表会包含 append 结构字段：名称以 `ZZ`/`YY` 开头或来自客户 append 的字段不写进内容；行业解决方案字段（如 `/CWM/*`、`FSH_*`）入门无需列出。

### 版本换算（S4CORE RELEASE → 产品版本）

| S4CORE | 100 | 101 | 102 | 103 | 104 | 105 | 106 | 107 | 108 |
|---|---|---|---|---|---|---|---|---|---|
| S/4HANA | 1511 | 1610 | 1709 | 1809 | 1909 | 2020 | 2021 | 2022 | 2023 |

`verified.release` 写成 `"S/4HANA <版本> (S4CORE <RELEASE>)"`，如 `"S/4HANA 2020 (S4CORE 105)"`。表外的新 RELEASE 写成 `"S/4HANA (S4CORE <RELEASE>)"`，不要猜版本号。`verified.date` 写当天日期。

## 2. 禁止

- **禁止**调用任何写入/改变系统状态或执行代码的工具，包括但不限于：`setObjectSource`、`createObject`、`deleteObject`、`lock`/`unLock`、`activateObjects`/`activateByName`、所有 `transport*`/`createTransport*`、所有 `debugger*`、`runClass`、`runQuery`、`unitTestRun`、`createAtcRun`、`git*`/`pushRepo`/`stageRepo`、`publishServiceBinding`、`traces*`、`renameExecute`、`extractMethodExecute`。
- **禁止**对 `CVERS` 以外的任何表/视图调用 `tableContents`（不读业务数据表，如 EKKO、EKBE、MATDOC、BKPF、LFA1 的内容；也不读配置表，如 T001、T163B、T156 的内容）。
- **禁止**读客户配置（IMG/SPRO 相关表与视图的内容）、客户对象（Z*/Y* 程序、表、BAdI 实现、增强实现、客户 append）。
- **禁止**读 BAdI **实现**（客户写的）；只看 SAP 的 BAdI **定义**。
- 系统里得到的任何客户相关信息（用户名、包名、客户字段、系统号）都不写进 `content/`。

## 3. 核对结果怎么落到页面

- 核对通过 → 名称加入本页 `verified.items`；非对象名的核对项写成描述，如 `"EKBE 字段"`、`"域 VGABE 固定值"`、`"BAPI_PO_CREATE1 参数"`。页面会显示 `verified.release` 已核对徽标。
- 核对不通过（不存在、只在 ECC 存在、名称不确定）→ **不写**；正文非提不可（如解释 ECC 差异中的 `MKPF`）时，名称列入 `unverified`，或句子放进 `{?…?}`。
- 正文里出现的每个技术对象名，都必须出现在本页的 `verified.items` 或 `unverified` 中。
- 字段的业务含义（`fields.desc`）不能靠系统核对：系统只证明“字段存在、是主键、用哪个数据元素/域”，人话解释来自数据元素描述、域固定值和出处。

## 4. 业务说法的出处

优先级：
1. **SAP Help Portal**（help.sap.com，优先 S/4HANA 版本的文档；旧版 R/3/ECC 文档可用于不变的基础概念）
2. **SAP 官方的其他公开资料**：SAP Learning（learning.sap.com）、SAP KBA/Note 的公开摘要、SAP Community（community.sap.com）的 SAP 员工或高质量文章
3. 出版物网站（如 SAP PRESS blog）—— 只在上面找不到时用

规则：
- **只摘要转述**，用自己的话写，不大段复制；可引用不超过一句短语。每条出处在 `sources` 写 `title`（来源 – 标题（版本））与 `url`，正文 `[src:n]` 紧跟在被支撑的句子后。
- 出处必须真的支持那句话；只“相关”不算。打不开、找不到原文的不能当出处。
- 找不到出处的业务说法：要么不写，要么整句 `{?…?}`（会进入抽查清单）。
- 高风险说法（记账方向、挂账/清账条件、S/4 与 ECC 差异）**一定**要出处或 `{?…?}`，绝不裸写。
- 外部资料中的客户案例、截图中的公司名不转述。
