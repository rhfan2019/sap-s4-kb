# markup.md — 内容文件格式（写内容时查阅的唯一参考）

本文件描述 `build/` 构建器实际接受的格式（以 `build/src/schema.mjs`、`load.mjs`、`markup.mjs`、`diagrams.mjs`、`reviewed.mjs`、`cli.mjs` 为准）。凡下文写“构建错误”的，`build` 会失败并给出“文件:行号 原因”，且不写入任何文件。

## 1. 目录与文件

```
content/
  basics/  process/  object/  concept/  table/  bapi/  enhancement/  tcode/   ← 每页一个 <id>.md
  glossary.yaml          ← 全站术语表（悬停解释的唯一来源）
  diagrams/<diagramId>.<type>.json   ← archify 图源，如 grir-flow.workflow.json
  table-fields/<表>.json             ← 表的全部字段（import-fields 生成，不手改）
  reviewed.json          ← 已审核锁定登记，只由 `cli.mjs lock` 写，不要手改
```

- 页面文件名 = `<id>.md`，放在与 `type` 同名的目录里（目录与 `type` 不一致 → 构建错误）。
- 输出为 `site/<id>.html`。id 不得为 `index`、`search-index`，不得以 `dia-` 开头（以上均不分大小写），也不得与其他页面 id 仅大小写不同，否则构建报错。

## 2. 页面 id

正则 `^[A-Za-z0-9][A-Za-z0-9._-]*$`（不能有 `/`、空格、中文）。前缀表示类型：

| type | id 写法 | 例子 |
|---|---|---|
| basics | `basics-<英文短名>` | `basics-documents` |
| process | `proc-<短名>` | `proc-p2p` |
| object | `obj-<短名>` | `obj-purchase-order` |
| concept | `concept-<短名>` | `concept-grir` |
| table | `table-<表名，大写原样>` | `table-EKBE` |
| bapi | `bapi-<名称原样>` | `bapi-BAPI_PO_CREATE1` |
| enhancement | `enh-<名称原样>` | `enh-MB_DOCUMENT_BADI` |
| tcode | `tcode-<事务码原样>` | `tcode-MIGO`、`tcode-F.13` |

短名用小写英文加连字符。SAP 对象名保留原大小写（大写）。名称含 `/` 的对象（命名空间对象）无法做 id，正文提到即可，不建页。

## 3. 文件头（YAML，`---` 包住，放在文件第一行）

| 字段 | 必填 | 说明 |
|---|---|---|
| `id` | 是 | 与文件名一致 |
| `type` | 是 | `basics/process/object/concept/table/bapi/enhancement/tcode` 之一，须与所在目录一致 |
| `title` | 是 | 中文名 + 英文原名，如 `采购订单 (Purchase Order)`、`EKBE 采购订单历史 (History per Purchasing Document)` |
| `summary` | 是 | 一句话结论（人话），显示在标题下 |
| `aliases` | 否 | 字符串列表，搜索用别名，如 `[PO, BUS2012, 采购订单]` |
| `prereqs` | 否 | 前置页 id 列表 → 页顶“读这页之前要懂”。id 不存在 → 构建错误 |
| `related` | 否 | 相关页 id 列表。id 不存在 → 构建错误 |
| `bor` | 否（object 页填） | BOR 对象类型，如 `BUS2012`（只在 object 页显示） |
| `diagram` | 否 | `content/diagrams/` 中的 diagramId（不含 `.<type>.json`） |
| `verified` | 否 | 对象：`{ release: "S/4HANA 2020 (S4CORE 105)", date: "YYYY-MM-DD", items: [EKBE, EKPO-WEBRE, "EKBE-VGABE 域值 1/2", MIRO] }`。`items` 是字符串列表，统一格式见 `verification.md` §3.1。`release` 显示为“… 已核对”徽标，`date` 为悬停提示 |
| `unverified` | 否 | 字符串列表：未能在系统核对、但正文不得不提的技术对象名 → 显示“未核对：…”徽标 |
| `sources` | 否 | `[{ title, url }]` 列表，正文用 `[src:n]` 引用（n 从 1 起）。`url` 必须百分号编码（不含空格、中文），只用无需登录即可打开的地址（见 `verification.md` §4） |
| `fields` | table 页必填 | `[{ name, desc, key?: true, check?: 表名 }]`。渲染为“重点字段”表；`check` 若有对应 `table-<check>` 页会自动链接（没有也不报错）。同时是 `{{表-字段}}` 悬停解释的来源。有 `table-fields/<表>.json` 时，这里的每个字段名都必须在其中，否则构建错误 |

格式提示：
- 字符串含 `: `（冒号加空格，如标题 `"采购信息记录 (Purchasing Info Record: …)"`）、` #`，或以 `[`、`{`、`*`、`&`、`!`、`%`、`@`、`` ` ``、`|`、`>`、`-`、`?`、引号等特殊字符开头时，**必须**加双引号；拿不准就加。例：`release: "S/4HANA 2020 (S4CORE 105)"`。
- `sources` 每项写成一行内联对象：`- { title: "SAP Help – …", url: "https://help.sap.com/…" }`。
- `verified.items` 里含空格或 `/` 的条目加引号：`"EKBE-VGABE 域值 1/2"`、`"EKBE fields"`。
- `fields.desc` 写给零基础读者（见 `authoring.md`），不是照抄英文短描述。

## 4. 正文标记

正文是 GitHub 风格 Markdown，外加以下标记（`markup.mjs` 解析）。**行内代码 `` `…` `` 与围栏代码块里的标记不会被解析**（原样显示），所以要生效的标记不要放进反引号里。

| 写法 | 渲染 | 规则 / 构建错误 |
|---|---|---|
| `[[id]]` | 页面链接，文字为目标页 `title` | id 不存在 → 构建错误 |
| `[[id\|显示文字]]` | 页面链接，自定义文字 | 同上。可安全用于表格单元格 |
| `{{术语}}` | 悬停解释（虚线下划线） | 先按**完全一致**匹配术语表的 `term` 或 `aliases`（区分大小写）；匹配不到再按 `表-字段` 查（见下）；都找不到 → 构建错误 |
| `{{EKBE-VGABE}}` | 字段悬停解释 | 按第一个 `-` 拆成表名和字段名，先找 `table-<表名>` 页的 `fields` 中同名字段（显示人话 desc），再找 `table-fields/<表名>.json`（显示系统短文本），**大小写不敏感**。都找不到 → 构建错误 |
| `{?文字?}` | 黄色“待核实”标记 | 必须在**同一行**内闭合。内部的 `[[…]]`、`{{…}}`、`[src:n]` 照常渲染。内部不得含 reviewed 标记 → 构建错误 |
| `[src:n]` | 上标出处链接 `[n]` | n 超出本页 `sources` 数量（或 <1）→ 构建错误 |
| `<!-- reviewed:rid -->…<!-- /reviewed -->` | 已审核说法 + 小“已审核”标记 | 见第 6 节 |
| `<!-- diagram -->` | 把“流程图”区块放在这里 | 见第 5 节 |

术语使用要点：
- 术语表的悬停在**每次** `{{}}` 处都会出现；按约定只在页面中**首次出现**时用 `{{}}`，之后写普通文字。
- 术语带 `link` 时，悬停词本身也是链接（`link` 指向的页必须存在，否则构建错误）。
- 想悬停的词不在术语表里 → 先在 `glossary.yaml` 追加条目，再用。

## 5. 流程图（archify）

1. 图源：`content/diagrams/<diagramId>.<type>.json`，`type` 为 archify 原生类型（`workflow`、`dataflow`、`sequence`、`lifecycle`、`erd` 等）。同一 diagramId 只能有一个文件。diagramId 规则同页面 id。
2. 页面文件头写 `diagram: <diagramId>`。
3. 正文中单独一行写 `<!-- diagram -->`（流程页放在正文最前；其他页放在“技术细节”段之前）（顶格，最多 3 个前导空格；**不能缩进在列表项里**，否则不识别）。每页最多一次；页面必须有 `diagram` 字段；不能在 reviewed 块内 —— 否则构建错误。不写该标记时，流程图区块排在正文之后。
4. JSON 的写法按 archify 自己的文档：`~/.claude/skills/archify/SKILL.md` 的 Type router，`schemas/<type>.schema.json`，`references/authoring-contract.md`，以及 `examples/`。样板：`content/diagrams/grir-flow.workflow.json`。约定：
   - `meta.locale: "zh-CN"`、`meta.quality_profile: "showcase"`（表超过 8 张左右的 ERD 用 `"standard"`，构建按这个值调用 archify）、`meta.output: "dia-<diagramId>.html"`。
   - 节点链接写在 `drilldowns`（见 `authoring.md`“图的节点”），每个 `href` 必须是**同目录**的 `<页面id>.html`（如 `"table-EKBE.html"`），且该页存在；否则构建错误（`http(s)://` 外链除外）。构建会去掉 archify 给单链接节点加的直接跳转，所以单击总是先弹浮窗；浮窗按钮和双击在顶层窗口打开。
   - ERD：实体 id 是表名且有 `table-<表名>` 页时，构建自动加“打开表页”按钮；实体字段必须在该表的 `table-fields` 里，类型写成 `CHAR(10)` / `CURR(13,2)` 且与系统一致；`references` 必须是图中画出的字段（都由构建检查）。
   - 节点文字用中文 + 英文缩写，sublabel 一句人话。
5. 写完先单独校验：`node ~/.claude/skills/archify/bin/archify.mjs validate <type> content/diagrams/<id>.<type>.json --quality <与 meta.quality_profile 相同> --json`，通过后再构建。
6. 构建时调用 archify `finalize`（需要本机 Chrome），结果按 JSON 内容哈希缓存在 `build/.cache/diagrams/`。archify 或 Chrome 失败时**构建仍成功**，该位置显示“图未生成”占位并打印警告 —— 收尾时要把警告告诉用户。`--no-diagrams` 只用缓存、不运行 archify。

## 6. 已审核块（reviewed）

```
<!-- reviewed:grir-gr-posting -->收货时借记库存科目、贷记 GR/IR [src:2]。<!-- /reviewed -->
```

- `rid` 规则：`^[A-Za-z0-9][A-Za-z0-9._-]*$`；建议 `<页面短名>-<内容短名>`，全站唯一（重复 → 构建错误）。
- 一个块只能在**一个段落内**：不得跨空行、跨列表项、跨标题；不能嵌套；不能放进 `{?…?}`；必须有结束标记。
- 块内可以有 `[[…]]`、`{{…}}`、`[src:n]`。
- 锁定：`node build/src/cli.mjs lock <rid…>` 把块内文本（去首尾空白）的 sha256 写入 `content/reviewed.json`。之后：
  - 块内文本有任何改动 → 构建错误（“内容被改动”）。
  - 块被删除或标记损坏 → 构建错误。确需移除时须用户同意，从 `reviewed.json` 删除该条目。
- 块外的文字、`related`、反向链接可以照常改，不影响锁定。

## 7. glossary.yaml

```yaml
- { term: "GR/IR", aliases: ["GR/IR 清账科目"], def: "…一两句人话…", link: concept-grir }
```

- `term`、`def` 必填；`aliases` 为字符串列表；`link` 可选，必须是存在的页面 id（即使没有页面使用该术语，不存在也报错）。
- 追加到文件末尾；同一词（`term` 或 `aliases` 中的任一名称）不得出现在多个条目里，否则构建报错。
- 已有条目：可以补 `link`（指向新建的页），不得改 `def`（除非用户要求）。
- `link` 只在目标页**已经存在**后再加（作为构建前的最后一步），否则中途 `check` 会报错。
- `def` 写给零基础读者，一两句话，不用术语解释术语。

## 8. CLI（在仓库根目录运行）

```
node build/src/cli.mjs build [--no-diagrams] [--content <dir>] [--out <dir>]   # 构建 site/，失败退出码 1
node build/src/cli.mjs check [--content <dir>]                                  # 只校验，不写文件、不渲染图
node build/src/cli.mjs lock <rid…> [--content <dir>]                           # 锁定已审核块
```

- 默认 `--content content`、`--out site`。参数错误退出码 2。
- 构建是原子的：有任一错误就不写入 `site/`。
- 输出 `警告: …` 的行（如图未生成）不影响退出码。
