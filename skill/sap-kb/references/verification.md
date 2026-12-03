# verification.md — 系统核对与出处

两类事实，两种保证：
- **技术事实**（表、字段、数据元素、域固定值、BAPI/功能模块参数、BAdI、事务码、BOR 对象类型）→ 用 `abap-adt` **只读**核对。
- **业务说法**（记账分录、流程规则、过账/冻结/清账条件、默认行为）→ 必须有公开出处；没有就标 `{?…?}`。
- **配置决定的取值**（付款冻结码、容差码、凭证类型、移动类型的含义等）→ 不能在系统核对（配置不可读），按 §3.3 处理。

## 1. 允许使用的 abap-adt 工具

> **【硬性】每条消息最多一个 abap-adt 调用；并行调用会被系统拒绝（session busy）。**
> 等上一个调用的结果返回后，再在下一条消息里发下一个调用。已有两次运行违反此规则（一次在同一条消息里发了 7 个调用）。

只有这些：`tableContents`（仅 CVERS）、`ddicElement`、`searchObject`、`getObjectSource`、`runQuery`（**仅** §1a 的字典元数据查询（Q1–Q4 和“需人工核对”时查 SAP 结构字段的那条）），加上 `readResultPage`（**只**用于翻阅上述允许调用的分页结果）和 `login`（会话过期时）。

| 要核对的 | 调用 | 看什么 |
|---|---|---|
| 系统版本（每次运行先做） | `mcp__abap-adt__tableContents`，`ddicEntityName: "CVERS"`，`sqlQuery: "SELECT * FROM CVERS WHERE COMPONENT = 'S4CORE'"`，`rowNumber: 5` | `RELEASE`（如 `105`） |
| 表是否存在 + 英文描述 | `mcp__abap-adt__searchObject`，`query: "EKBE"`，`objType: "TABL"`，`max: 5` | `adtcore:type` = `TABL/DT`、`adtcore:description` |
| 表的字段、主键、字段的数据元素 | `mcp__abap-adt__ddicElement`，`path: "EKBE"`（可能分页，见 §1.2） | `children` 中每个字段的 `name`、`ddicIsKey`、`ddicDataElement`、类型长度 |
| 数据元素 | `mcp__abap-adt__getObjectSource`，`objectSourceUrl: "/sap/bc/adt/ddic/dataelements/<小写名>"` | 描述、域名（`typeName`）、字段标签。（`ddicElement` 对数据元素返回空，用这个） |
| 域固定值（如 VGABE 1/2） | `mcp__abap-adt__getObjectSource`，`objectSourceUrl: "/sap/bc/adt/ddic/domains/<小写名>"` | `fixValues` 的 `low` / `text`；`valueTableRef`（有值表 = 取值由配置决定，见 §3.3） |
| BAPI / 功能模块参数 | 先 `searchObject`（`query: "BAPI_PO_CREATE1"`，`objType: "FUNC"`）取 `adtcore:uri`（结果类型 `FUGR/FF`），再 `getObjectSource`，`objectSourceUrl: "<uri>/source/main"`，`maxLines: 80` | 签名中 IMPORTING / EXPORTING / TABLES / CHANGING 的参数名与 `LIKE`/`TYPE` 结构；只读签名部分 |
| BAdI / 增强点 | `searchObject`，`query: "MB_DOCUMENT_BADI"`，`objType: "SXSD"`（经典 BAdI 定义）；找不到再试 `objType: "ENHS"`（增强点 / 新 BAdI 所在的增强点） | 类型 `SXSD/XD` 或 `ENHS/XS` 及描述 |
| 事务码 | `searchObject`，`query: "MIGO"`，`objType: "TRAN"` | 类型 `TRAN/T`、描述（如 MB5S = “Display List of GR/IR Balances”） |
| BOR 对象类型 | `searchObject`，`query: "BUS2012"`，`objType: "SOBJ"` | 类型 `SOBJ/MO`、描述（如 Purchase Order） |

### 1a 表的全部字段（DD03L / DD04T，用户 2026-12-03 允许）

table 页的“全部字段”来自系统字典元数据。`runQuery` **只能**用下面四条 SQL（外加本节末尾核对 SAP 结构字段的那条），只替换表名 X（必须是本站要写的 SAP 标准表）；不能改成查别的表，更不能查业务数据或配置表。**不要加 ORDER BY**（这个接口加了会报语法错）；`rowNumber: 1000`；结果分页就按 §1.2 翻完。

```sql
-- Q1 字段
SELECT position, depth, leng, decimals, fieldname && ';' && keyflag && ';' && rollname && ';' && checktable && ';' && datatype && ';' && precfield AS r FROM dd03l WHERE tabname = 'X' AND as4local = 'A' AND as4vers = '0000'
-- Q2 中文短文本（Q3 英文：把 '1' 换成 'E'）
SELECT rollname && ';' && ddtext AS r FROM dd04t WHERE ddlanguage = '1' AND as4local = 'A' AND as4vers = '0000' AND rollname IN ( SELECT rollname FROM dd03l WHERE tabname = 'X' AND as4local = 'A' )
-- Q4 行数核对（可一次列多张表）
SELECT tabname, COUNT(*) AS n FROM dd03l WHERE tabname IN ('X','Y') AND as4local = 'A' AND as4vers = '0000' GROUP BY tabname
```

这个接口会把很长的 SQL 折行，单条 SQL 超过约 255 个字符时可能报“text literal is longer than 255 characters”或“INTO is invalid here”：一次少列几张表。

结果**逐字**写进临时目录（不进仓库）：`X.fields.tsv`（每行 `POSITION<TAB>DEPTH<TAB>LENG<TAB>DECIMALS<TAB>R`）、`X.zh.txt`、`X.en.txt`（每行一个 R）。写完用 `wc -l` 核对行数，再由主会话用 Q4 核对每张表的 `X.fields.tsv` 行数等于系统行数（子代理如果是手抄结果而不是原样写入，这一步尤其不能省；不一致就重抽那张表）。大表的结果很大：交给一个子代理做（一次 3–4 张表，子代理之间**串行**，因为 abap-adt 会话不能并发），主会话不要把结果读进上下文。

然后生成 `content/table-fields/X.json`：

```bash
node build/src/cli.mjs import-fields --raw <临时目录> --release "S/4HANA 2020 (S4CORE 105)" X …
```

脚本按位置排序、去掉 `.INCLUDE`/`.APPEND` 标记行、**过滤客户字段**（字段名 ZZ/YY 开头、数据元素 Z/Y 开头、非 SAP 命名空间、Z/Y/CI_ 结构里的字段），说明取中文短文本、没有中文用英文。它会打印被过滤的字段名：逐个看一眼，确认没有误删 SAP 标准字段（误删时在 `build/src/importfields.mjs` 里修规则，不要手改 JSON）。注意：DD03L 把嵌套的 include 摊平了（DEPTH 都是 0），脚本只能按位置认为“某个客户 append 标记之后、下一个标记之前”的字段属于这个 append；所以排在客户 append 后面的标准字段也可能被一起去掉。宁可少列、不可混进客户字段：这类拿不准的字段保持过滤，并在对话里告诉用户。脚本还会打印“需人工核对”：紧跟在客户结构后面的 SAP 结构里保留下来的字段（客户 append 里嵌套了 SAP 结构时，摊平后看起来一样）。用一条只读查询 `SELECT tabname, fieldname FROM dd03l WHERE tabname IN ('<SAP 结构>', …) AND as4local = 'A'` 确认这些字段属于 SAP 标准结构（只查 SAP 结构，不查客户结构）；查不到的字段再按名字和数据元素判断，拿不准就在脚本里过滤掉并告诉用户。SAP 命名空间（如 `/CWM/`、`/DSD/`、`/VSO/`、`/CPD/`）被当成“非 SAP 命名空间”误删时，把它加进脚本的 `SAP_NAMESPACES`。被过滤的客户字段名只在对话里出现，绝不写进知识库。临时目录用完删除。

生成后，`fields`（重点字段）里的每个字段名都必须在 `X.json` 里，否则构建报错。`X.json` 自身就是这些字段存在性的系统核对，`verified.items` 照旧写 `"X fields"`。

### 1.1 searchObject 参数

- `query`：对象名（前缀/模糊匹配）。只认 `adtcore:name` **完全等于**目标名的结果。
- `objType`：类型过滤，用主类型：`TABL`（表）、`TRAN`（事务码）、`FUNC`（功能模块/BAPI；注意 **`FUGR`、`FUGR/FF` 过滤会返回空**）、`SXSD`（经典 BAdI 定义）、`ENHS`（增强点）、`SOBJ`（BOR 对象类型）。
- `max`：最多返回条数，核对单个对象用 `5`。

### 1.2 分页结果与 readResultPage

大表的 `ddicElement`（如 EKPO 约 98 KB）会返回 `"status": "paged"`，只含前约 16000 字符，并给出 `resultId` 和 `nextOffset`。继续读：

`mcp__abap-adt__readResultPage`，`resultId: "<resultId>"`，`offset: <nextOffset>`，`maxCharacters: 16000`

重复直到没有 `nextOffset` 或已找到需要的所有字段。`resultId` 约 5 分钟过期，过期就重新调用原来的读取。`readResultPage` 只用于翻阅允许调用的结果，不能用于其他用途。同一工具的同一调用有时分页、有时不分页（如 RBKP 一次返回约 40 KB），两种情况都要能处理。

### 1.3 只核对一个或几个字段的做法

`ddicElement` 的 `path` 写成 `"RBKP-ZLSPR"` 时，`-ZLSPR` 会被**忽略**，返回的是整张表。核对单个字段：

1. `ddicElement`，`path: "<表>"`；有分页就按 §1.2 翻页，**找到需要的字段即停**。记下该字段的 `ddicDataElement`。
2. 需要描述或取值时：`getObjectSource /sap/bc/adt/ddic/dataelements/<数据元素>` → 得到域名 → `getObjectSource /sap/bc/adt/ddic/domains/<域>` → 固定值。

大结果很占上下文：**只核对页面实际写到的字段**，不要为“顺便看看”翻完整张大表。table 页的全部字段走 §1a，不要用 `ddicElement` 翻整张表。

### 1.4 其他注意

- **逐个串行调用**，不要并行发出（并行会报 `SAP session is busy`）。
- 报 `Session timed out` / `CSRF token expired` 时调用 `mcp__abap-adt__login` 后重试同一调用。

### 1.5 版本换算（S4CORE RELEASE → 产品版本）

| S4CORE | 100 | 101 | 102 | 103 | 104 | 105 | 106 | 107 | 108 |
|---|---|---|---|---|---|---|---|---|---|
| S/4HANA | 1511 | 1610 | 1709 | 1809 | 1909 | 2020 | 2021 | 2022 | 2023 |

`verified.release` 写成 `"S/4HANA <版本> (S4CORE <RELEASE>)"`，如 `"S/4HANA 2020 (S4CORE 105)"`。表外的新 RELEASE 写成 `"S/4HANA (S4CORE <RELEASE>)"`，不要猜版本号。`verified.date` 写当天日期。

## 2. 禁止与客户对象

- **禁止**调用任何写入/改变系统状态或执行代码的工具，包括但不限于：`setObjectSource`、`createObject`、`deleteObject`、`lock`/`unLock`、`activateObjects`/`activateByName`、所有 `transport*`/`createTransport*`、所有 `debugger*`、`runClass`、`runQuery`（§1a 的字典查询除外）、`unitTestRun`、`createAtcRun`、`git*`/`pushRepo`/`stageRepo`、`publishServiceBinding`、`traces*`、`renameExecute`、`extractMethodExecute`。
- **禁止**对 `CVERS` 以外的任何表/视图调用 `tableContents`（不读业务数据表，如 EKKO、EKBE、MATDOC、BKPF、LFA1 的内容；也不读配置表，如 T001、T008、T163B、T169G 的内容）。
- **禁止**读客户配置、客户对象，以及 BAdI **实现**（只看 SAP 的 BAdI **定义**）。

**什么是客户对象**：
- 名称以 `Z` 或 `Y` 开头的对象（程序、表、数据元素、BAdI 实现、增强实现等）；
- 表中以 `ZZ` / `YY` 开头的字段，以及客户 append 结构（append 名以 Z/Y 开头）中的字段；
- 客户命名空间（客户自己注册的 `/XXX/` 命名空间，包名以 Z/Y/$ 开头的对象）。

**不是客户对象**：SAP 命名空间对象（如 `/ILE/…`、`/CWM/…`、`/SAPNEA/…`）是 SAP 标准。来自 SAP 命名空间 append 的字段即使以 Z 开头（如 RBKP 的 `ZVAT_INDC`，数据元素 `/ILE/TVAT_INDC`）也是标准字段 —— 但这类本地化/行业字段对新生没有价值，不写进内容。

系统里得到的任何客户相关信息（用户名、客户包名、客户字段、系统号）都不写进 `content/`。

## 3. 核对结果怎么落到页面

### 3.1 统一的 `verified.items` 格式

`verified.items` 是字符串列表（schema 只要求 `verified` 是对象；每项都写成字符串）。**含空格或 `/` 的项加双引号。**

| 核对了什么 | 写法 | 例子 |
|---|---|---|
| 对象存在（表、事务码、BAPI、BAdI、增强点、BOR） | 对象名原样 | `EKBE`、`MIRO`、`F.13`、`BAPI_PO_CREATE1`、`MB_DOCUMENT_BADI`、`BUS2012` |
| 值表 / 检查表本身（`searchObject` `objType: "TABL"` 确认存在） | 表名原样 | `T008`、`TTYP` |
| 表的某个字段存在（含主键/数据元素） | `表-字段` | `EKPO-WEBRE` |
| table 页 `fields` 里的全部字段 | `表 fields` | `"EKBE fields"` |
| 字段的域固定值（写出页面用到的值） | `表-字段 域值 v1/v2` | `"EKBE-VGABE 域值 1/2"` |
| 没有对应字段的域固定值 | `域 名 域值 v1/v2` | `"域 SHKZG 域值 S/H"` |
| 字段的域只有值表（取值由配置决定，只核对值表名） | `表-字段 值表 名` | `"EKBE-BEWTP 值表 T163B"` |
| BAPI 结构字段的检查表（检查表本身用 `searchObject` `objType: "TABL"` 核对存在） | `结构-字段 检查表 名` | `"BAPI2017_GM_ITEM_CREATE-MOVE_TYPE 检查表 T156"` |
| 数据元素（字段→数据元素的对应） | `表-字段 数据元素 名` | `"EKBE-BELNR 数据元素 MBLNR"` |
| 结构的字段 | `结构-字段` | `BAPIMATHEAD-MATERIAL` |
| 功能模块/BAPI 参数（写出页面用到的参数） | `名称 参数 P1/P2` | `"BAPI_PR_CREATE 参数 PRHEADER"`、`"BAPI_PO_CREATE1 参数 POHEADER/POITEM"` |
| BAdI 接口方法 | `接口 方法 名` | `"IF_EX_ME_PROCESS_REQ_CUST 方法 CHECK"` |

样板：`content/concept/concept-grir.md` 的 `verified.items`。

### 3.2 规则

- **本页 `verified.items` 的每一项都必须在本次运行中核对过**，或是本页已有、由以前的运行在**同一 release** 上核对并记录在本页的项。不能因为别的页面核对过就写进本页 —— 要么本次重新核对，要么不写。release 变了（CVERS 不同）时：只有本次修改涉及本页**技术内容**（正文中的技术对象、字段、取值、参数，或 `fields`/`verified`）时，才重新核对本页全部项并更新 `verified.release`/`date`；只改 `related`/`prereqs`/`aliases` 或纯文字措辞时不需要重新核对。
- 核对不通过（不存在、只在 ECC 存在、名称不确定）→ **不写**；正文非提不可（如解释 ECC 差异中的 `MKPF`）时，名称列入 `unverified`，或句子放进 `{?…?}`。
- 正文里出现的每个技术对象名，都必须出现在本页的 `verified.items` 或 `unverified` 中。
- 字段的业务含义（`fields.desc`）不能靠系统核对：系统只证明“字段存在、是主键、用哪个数据元素/域”，人话解释来自数据元素描述、域固定值和出处。数据元素描述只有德文时也可作为字段含义的依据，在页面中译成中文。
- **BOR 方法 ↔ BAPI 的对应**（如“BUS2012.CreateFromData1 = BAPI_PO_CREATE1”）用允许的工具核对不了：只在有出处时写（加 `[src:n]`），否则 `{?…?}`；永远不进 `verified.items`。
- **事务码对应的程序**用允许的工具核对不了：不写程序名；需要时写“可用 SE93 查看该事务码对应的程序”。
- 字段存在 ≠ 业务映射已核对：例如 RBKP-ZLSPR 存在可以核对，但“MIRO 抬头上选的付款冻结码存在这里”是业务说法，需要出处或 `{?…?}`。

### 3.3 配置决定的取值

付款冻结码（如 `R`）、容差码、凭证类型、移动类型含义、冻结原因等由配置表定义，配置不可读，所以**不能**系统核对：

- 有出处时可以写，措辞用“标准系统中通常…”“SAP 预置了…”，并加 `[src:n]`；
- 无出处时整句 `{?…?}`；
- **永远不进 `verified.items`**（也不列入 `unverified`，那是给技术对象名用的）。
- 值表/检查表（如 T008、TTYP、T156、T163B）的**名字和存在**可以核对，并作为独立对象（表名原样）或按 §3.1 的“值表/检查表”格式记录；它们里面的**内容**（具体取值及含义）是配置，按本节处理（出处或 `{?…?}`），绝不用 `tableContents` 读。
- 域固定值（域里直接写死的值，如 VGABE）不是配置，按 §3.1 核对后可进 `verified.items`。域只有值表（`valueTableRef`）没有固定值时，取值就是配置决定的。

## 4. 业务说法的出处

优先级：
1. **SAP Help Portal**（help.sap.com，优先 S/4HANA 版本的文档；旧版 R/3/ECC 文档可用于不变的基础概念）
2. **SAP 官方的其他公开资料**：SAP Learning（learning.sap.com）、SAP Community（community.sap.com）的 SAP 员工或高质量文章；SAP KBA/Note **只有在无需登录即可公开阅读时**才算出处（`userapps.support.sap.com`、`me.sap.com` 上需要登录的不算）
3. 出版物网站（如 SAP PRESS blog）—— 只在上面找不到时用

**通用会计知识**（借贷规则、T 型账户等，与 SAP 无关的基础）找不到可公开阅读的 SAP 出处时，可以用可信的非 SAP 教学资料（大学公开课、开放教材），也可以用 SAP 其他产品的文档（如 SAP Business One）。**SAP 特有的行为**（系统怎么记账、怎么冻结、怎么清账）仍须 SAP 出处，优先 S/4HANA 文档。

规则：
- **只摘要转述**，用自己的话写，不大段复制；可引用不超过一句短语。每条出处在 `sources` 写 `title`（来源 – 标题（版本））与 `url`，正文 `[src:n]` 紧跟在被支撑的句子后。
- **URL 必须百分号编码**：空格写 `%20`、中文等非 ASCII 字符编码后再写（如 `.../1610%20002/...`）。写完确认 URL 不含空格。
- 出处必须真的支持那句话；只“相关”不算。打不开、需要登录、找不到原文的不能当出处。
- 旧版（如 R/3 4.6C）帮助页描述借贷时可能站在不同的角度（例如从供应商或另一个科目的角度说“借/贷”）：按**具体那句话**判断它是否支持本页的说法，不按页面标题判断；拿不准就用 `{?…?}`。
- 系统中的英文描述（事务码、表、数据元素等）有 SAP 自己的拼写错误时，原文照引并加“（原文如此）”，不要擅自改正。
- **取不到页面时的替代顺序**：help.sap.com 的 `/docs/…` 页面对抓取工具常常是空白，SAP Community 可能返回 403。遇到时依次尝试：① SAP Learning（learning.sap.com）页面；② SAP S/4HANA Simplification List（PDF）；③ help.sap.com 旧版静态页（如 `/saphelp_…/helpdata/…`）；④ SAP PRESS 的试读章节（reading sample）。都不行才用 `{?…?}`。在运行记录/收尾说明里列出尝试过哪些地址、结果如何。
- 找不到出处的业务说法：要么不写，要么整句 `{?…?}`（会进入抽查清单）。
- 高风险说法（记账方向；过账/冻结/清账条件；S/4 与 ECC 差异）**一定**要出处或 `{?…?}`，绝不裸写。
- 外部资料中的客户案例、截图中的公司名不转述。
