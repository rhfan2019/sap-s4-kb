# SAP 业务知识库 + 生成 Skill — 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 建一个本地静态站构建器（Markdown 内容 → archify 风格的互链 HTML，带悬停解释、搜索、反向链接、核对标记）和一个 `sap-kb` skill，并用它生成第一批“采购到付款”内容。

**Architecture:** 内容以“一页一个 Markdown 文件 + YAML 文件头”存放在 `content/`；`build/` 是一个依赖极少的 Node 包，把内容渲染为扁平目录 `site/`（全部页面同级，便于 archify 节点链接和整包拷走）。流程图写成 archify JSON，由构建调用 archify `finalize` 生成独立 HTML，以 iframe 嵌入。skill 负责研究、写内容、用 `abap-adt` 只读核对、调用构建、输出抽查清单。

**Tech Stack:** Node ≥ 18（本机 v24）、`node:test`、依赖仅 `marked`（Markdown）与 `yaml`；archify 位于 `~/.claude/skills/archify`；SAP 核对用 `abap-adt` MCP。

**Spec:** `docs/superpowers/specs/2026-12-02-sap-business-kb-design.md`

## Global Constraints

- 目标版本：SAP S/4HANA on-premise / private cloud；ECC 只在关键差异处一句话注明；不覆盖 Cloud Public Edition。
- 产出须为纯静态 HTML，`file://` 双击即用，不需要起服务；`site/` 可整包拷走（所有链接与资源均为相对路径）。
- 正文中文；SAP 术语保留英文原名。
- `abap-adt` 只读，只核对 SAP 标准对象（表、字段、数据元素、BAPI/功能模块参数、BAdI 定义、事务码）与系统版本（`CVERS`）；不读业务数据、客户配置、Z/Y 对象。
- 客户名、Z/Y 对象、客户特有规则不进知识库；“FS 阅读路径”只在对话中给出。
- 外部资料只摘要转述并给出处；无出处的业务说法必须标“待核实”。
- 已审核的说法在重新生成时不得改动。
- 视觉与 archify 一致：暗/亮主题跟随系统（`prefers-color-scheme`，与 archify 嵌图一致，站点不做手动切换）。
- 只有用户本人运行 skill；儿子只读 `site/`。

## Review Focus

1. 引用了不存在或改名的页面/术语 → 构建必须失败并指出“哪个文件第几行引用了什么”，不能生成死链。（Task 2）
2. 把 `site/` 拷到别的路径用 `file://` 打开 → 所有 `href`/`src` 为相对路径，搜索与嵌图照常工作。（Task 4）
3. 含 `/`、`-`、中文的术语和字段（`GR/IR`、`EKBE-VGABE`、`三单匹配`）→ 悬停解析正确；搜索“采购”“ekpo”（大小写不敏感）都能命中。（Task 2、Task 4）
4. 重新生成时改动了已审核说法 → 构建失败并指出哪一条。（Task 3）
5. 本机没有 Chrome 或 archify 失败 → 文本页照常构建，图位置显示“图未生成”占位并在构建报告中列出，不中断整站。（Task 5）

---

## 文件结构

```
01.SAP入门系列/                  # git 仓库根
  content/
    basics/ process/ object/ concept/ table/ bapi/ enhancement/ tcode/   # <id>.md
    diagrams/<diagramId>.<type>.json      # archify 候选 JSON
    glossary.yaml                         # 术语表
    reviewed.json                         # 已审核说法登记（哈希锁）
  build/
    package.json
    src/
      schema.mjs      # 文件头校验、id 规则
      load.mjs        # 读取 content/ → Page[]
      markup.mjs      # 自定义标记 → HTML（链接、术语、待核实、出处、审核块）
      reviewed.mjs    # 审核锁
      diagrams.mjs    # archify 调用 + 缓存
      site.mjs        # 组装页面、首页、搜索索引、反向链接
      cli.mjs         # `node build/src/cli.mjs build|lock|check`
    templates/page.html  index.html
    assets/site.css  site.js
    test/*.test.mjs
  site/              # 构建产物（.gitignore），阅读端
  skill/sap-kb/      # skill 源（软链到 ~/.claude/skills/sap-kb）
    SKILL.md
    references/authoring.md  verification.md  markup.md  scope-p2p.md
  docs/superpowers/...
```

## 数据约定（所有任务共用）

**页面 id**：正则 `^[A-Za-z0-9][A-Za-z0-9._-]*$`，前缀表示类型：`basics-*`、`proc-*`、`obj-*`、`concept-*`、`table-<表名>`、`bapi-<名称>`、`enh-<名称>`、`tcode-<事务码>`。文件名 `<id>.md`，输出 `site/<id>.html`（满足 archify `relativeHtmlHref`：同级 `.html`）。

**文件头字段**：

| 字段 | 必填 | 说明 |
|---|---|---|
| `id` | 是 | 与文件名一致 |
| `type` | 是 | `basics/process/object/concept/table/bapi/enhancement/tcode`，须与所在目录一致 |
| `title` | 是 | 如 `采购订单 (Purchase Order)` |
| `summary` | 是 | 一句话结论（人话） |
| `aliases` | 否 | 搜索用别名，如 `[PO, BUS2012]` |
| `prereqs` | 否 | 前置页 id 列表 |
| `related` | 否 | 相关页 id 列表 |
| `bor` | object 类型选填 | 如 `BUS2012` |
| `diagram` | 否 | `content/diagrams/` 中的 diagramId |
| `verified` | 否 | `{ release: "S/4HANA 2022 (S4CORE 107)", date: "2026-12-05", items: [EKPO, BAPI_PO_CREATE1] }` |
| `unverified` | 否 | 未能在系统核对的技术对象名列表 |
| `sources` | 否 | `[{ title, url }]`，正文用 `[src:n]` 引用（1 起） |
| `fields` | table 类型 | `[{ name, desc, key?: bool, check?: 表名 }]`，同时成为 `<表>-<字段>` 悬停解释来源 |

**正文标记**（`markup.mjs` 唯一负责解析）：

| 写法 | 渲染 |
|---|---|
| `[[id]]` / `[[id\|显示文字]]` | 页面链接；id 不存在 → 构建错误 |
| `{{术语}}` | 悬停解释；查 `glossary.yaml` 的 `term`/`aliases`，或 `表-字段` 查 table 页 `fields`；找不到 → 构建错误 |
| `{?文字?}` | 黄色“待核实”标记 |
| `[src:n]` | 上标出处链接；n 越界 → 构建错误 |
| `<!-- reviewed:rid -->…<!-- /reviewed -->` | 已审核说法，渲染小“已审核”标记；受 `reviewed.json` 哈希锁保护 |

**glossary.yaml**：`- { term: "GR/IR", aliases: ["GR/IR 清账科目"], def: "…", link: concept-grir }`（`link` 可选）。

---

### Task 1: 仓库初始化 + 内容加载与校验

**Files:**
- Create: `.gitignore`（`site/`、`node_modules/`、`build/.cache/`）、`build/package.json`（`"type":"module"`，依赖 `marked`、`yaml`，脚本 `test: node --test test/`）
- Create: `build/src/schema.mjs`、`build/src/load.mjs`
- Test: `build/test/load.test.mjs`、`build/test/fixtures/basic/`（2–3 个最小页面 + glossary.yaml）

**Interfaces:**
- Produces:
  - `loadContent(contentDir: string) => { pages: Page[], glossary: GlossaryEntry[], errors: BuildError[] }`
  - `Page = { id, type, title, summary, aliases[], prereqs[], related[], bor?, diagram?, verified?, unverified[], sources[], fields[], body: string, file: string, bodyStartLine: number }`
  - `GlossaryEntry = { term, aliases[], def, link? }`
  - `BuildError = { file: string, line?: number, message: string }`

- [ ] **Step 1:** `git init`；写 `.gitignore`、`build/package.json`；`npm install --prefix build`。
- [ ] **Step 2: 写失败测试** `load.test.mjs`：
  - fixtures 正常加载：`pages.length === 3`，`pages.find(p=>p.id==='obj-po').type === 'object'`。
  - id 与文件名不一致 → `errors` 含 `{file:…/obj-x.md, message: /id .* 文件名/}`。
  - `type` 与目录不一致、缺 `title`/`summary`、id 不符合正则、id 重复 → 各一条错误。
  - `prereqs` 引用不存在的 id → 错误（文件 + 字段名）。
- [ ] **Step 3:** 运行 `npm test --prefix build`，确认失败。
- [ ] **Step 4:** 实现 `schema.mjs`（字段与规则见“数据约定”）与 `load.mjs`（递归读 `content/<type>/*.md`，`yaml` 解析文件头，记录 `bodyStartLine`）。
- [ ] **Step 5:** 测试通过。
- [ ] **Step 6:** 提交 `feat(build): content loader and schema validation`。

### Task 2: 正文标记渲染

**Files:**
- Create: `build/src/markup.mjs`
- Test: `build/test/markup.test.mjs`

**Interfaces:**
- Consumes: `Page`, `GlossaryEntry`, `BuildError`（Task 1）
- Produces: `renderBody(page: Page, ctx: { pagesById: Map<string,Page>, glossary: GlossaryEntry[] }) => { html: string, links: string[], errors: BuildError[] }`（`links` = 本页引用的页面 id，供反向链接）

- [ ] **Step 1: 写失败测试**：
  - `[[obj-po]]` → `<a href="obj-po.html">采购订单 (Purchase Order)</a>`；`[[obj-po|订单]]` 显示“订单”；`links` 含 `obj-po`。
  - `[[obj-nope]]` → 错误 `{ file, line: bodyStartLine+行偏移, message: /obj-nope/ }`。
  - `{{GR/IR}}` → `<span class="term" tabindex="0" data-def="…">GR/IR</span>`，有 `link` 时内含跳转链接；按别名也能命中。
  - `{{EKBE-VGABE}}` → 从 `table-EKBE` 的 `fields` 取 `desc`；`{{EKBE-NOPE}}` → 错误。
  - `{?收货时借存货?}` → `<mark class="unverified" title="待核实">…</mark>`。
  - `[src:2]` 在只有 1 个出处时 → 错误；合法时 → `<sup><a href="#src-2">[2]</a></sup>`。
  - reviewed 块 → 包裹 `<span class="reviewed" data-rid="rid">…</span>` 并带“已审核”标记。
  - 代码块（``` ``` ``` 与行内反引号）内的 `[[…]]`、`{{…}}` 不解析。
- [ ] **Step 2:** 运行确认失败。
- [ ] **Step 3:** 实现：先把自定义标记替换为占位符（跳过代码段），用 `marked` 渲染，再回填 HTML；行号由占位符在原文中的位置计算。
- [ ] **Step 4:** 测试通过。
- [ ] **Step 5:** 提交 `feat(build): custom markup rendering`。

### Task 3: 已审核说法的哈希锁

**Files:**
- Create: `build/src/reviewed.mjs`
- Test: `build/test/reviewed.test.mjs`

**Interfaces:**
- Consumes: `Page`（Task 1）
- Produces:
  - `extractReviewed(page: Page) => Array<{ rid: string, text: string }>`
  - `lockReviewed(pages: Page[], registryPath: string, rids: string[]) => void`（把指定 rid 的 `sha256(text 去首尾空白)` 写入 `reviewed.json`：`{ rid: { page, sha256, date } }`）
  - `checkReviewed(pages: Page[], registryPath: string) => BuildError[]`

- [ ] **Step 1: 写失败测试**：锁定后不改 → 无错误；改动块内一个字 → 错误含 rid 和页面文件；登记了但块被删除 → 错误；rid 在全站重复 → 错误；块外改动 → 无错误。
- [ ] **Step 2:** 运行确认失败。
- [ ] **Step 3:** 实现。
- [ ] **Step 4:** 测试通过。
- [ ] **Step 5:** 提交 `feat(build): reviewed-claim lock`。

### Task 4: 站点组装（模板、首页、搜索、反向链接、样式）

**Files:**
- Create: `build/src/site.mjs`、`build/src/cli.mjs`、`build/templates/page.html`、`build/templates/index.html`、`build/assets/site.css`、`build/assets/site.js`
- Test: `build/test/site.test.mjs`

**Interfaces:**
- Consumes: `loadContent`、`renderBody`、`checkReviewed`、`renderDiagrams`（Task 5；本任务先接一个返回空结果的桩）
- Produces:
  - `buildSite({ contentDir, outDir, diagrams?: boolean }) => { pages: number, errors: BuildError[], warnings: string[] }`；有 errors 时不写 `outDir`。
  - CLI：`node build/src/cli.mjs build [--no-diagrams]`（错误时退出码 1，逐行打印 `file:line message`）、`lock <rid…>`、`check`（只校验不输出）。

页面结构（`page.html`，自上而下）：类型标签 + 标题 → 核对徽标（`verified.release` + “已核对”，有 `unverified` 时列出“未核对：…”）→ “读这页之前要懂”（prereqs）→ summary 结论卡 → 正文 → 流程图 → 出处（`id="src-n"`）→ “相关页面”（related）→ “被这些页面引用”（反向链接）。首页按 L0 / L1 / 业务概念 / L2 / L3 分组列出全部页面。

- [ ] **Step 1: 写失败测试**（对 fixtures 构建到临时目录）：
  - 每个页面生成 `<id>.html`，外加 `index.html`、`assets/site.css`、`assets/site.js`、`search-index.js`。
  - 所有输出 HTML 中的 `href`/`src` 都不以 `/`、`file:`、`http://localhost` 开头（Review Focus 2）。
  - `table-EKBE.html` 的反向链接区含引用它的页面。
  - `search-index.js` 以 `window.SEARCH_INDEX =` 开头，条目含 `id,title,aliases,summary,type`。
  - 有构建错误时 `outDir` 不被创建/覆盖，CLI 退出码 1。
- [ ] **Step 2:** 运行确认失败。
- [ ] **Step 3:** 实现 `site.mjs` 与 `cli.mjs`；`site.js` 实现：
  - 搜索框：对 `SEARCH_INDEX` 做大小写不敏感的子串匹配（标题、别名、摘要），“采购”“ekpo”均可命中（Review Focus 3）。
  - 术语悬停/键盘聚焦弹框（读 `data-def`），移动端点按显示。
- [ ] **Step 4:** `site.css`：参考 `~/.claude/skills/archify/assets/template.html` 的配色、字体与卡片样式，定义 `:root` 变量并在 `@media (prefers-color-scheme: dark)` 下覆盖；`.unverified` 黄底、`.reviewed` 小标、徽标样式；手机宽度无横向滚动。
- [ ] **Step 5:** 测试通过。
- [ ] **Step 6:** 提交 `feat(build): site assembly, search, backlinks, theme`。

### Task 5: archify 流程图集成

**Files:**
- Create: `build/src/diagrams.mjs`
- Modify: `build/src/site.mjs`（替换桩）
- Test: `build/test/diagrams.test.mjs`

**Interfaces:**
- Consumes: `Page.diagram`
- Produces: `renderDiagrams(pages: Page[], { contentDir, outDir, cacheDir, runner? }) => { embeds: Map<diagramId, string /*iframe HTML 或占位 HTML*/>, warnings: string[] }`
  - 默认 `runner` 执行：`node ~/.claude/skills/archify/bin/archify.mjs finalize <type> <json> <cacheDir>/dia-<id>.html --quality showcase --json`（type 取自文件名 `<id>.<type>.json`）。
  - 按 JSON 内容 sha256 缓存，未变不重跑；产物复制为 `site/dia-<id>.html`，并在 `<head>` 注入 `<base target="_top">`，使节点点击跳转整页。
  - 节点链接在 JSON 中用 archify 的 `href: "<page-id>.html"`。

- [ ] **Step 1: 写失败测试**（注入假 runner）：缓存命中时 runner 不被调用；JSON 改动后重新调用；runner 抛错 → 返回占位 HTML（“图未生成”）+ warning，不抛出（Review Focus 5）；`--no-diagrams` 时只用缓存。
- [ ] **Step 2:** 运行确认失败。
- [ ] **Step 3:** 实现并接入 `site.mjs`。
- [ ] **Step 4:** 测试通过。
- [ ] **Step 5: 真实验证（spike）**：写一个 3 节点 workflow JSON（节点 `href` 指向 fixtures 页面），真实构建后在内置浏览器用 `file://` 打开页面，确认：图显示；点节点后**整页**跳到目标页；系统暗/亮切换时图与页面主题一致。若 `<base target="_top">` 无效，改为在图下方自动生成“图中对象”链接列表（从 JSON 节点 `href` 提取），并在本任务记录结论。
- [ ] **Step 6:** 提交 `feat(build): archify diagram embedding with cache`。

### Task 6: 样例页 + 你的外观确认（检查点）

**Files:**
- Create: `content/basics/basics-documents.md`（主数据 vs 业务单据、“凭证”是什么）、`content/table/table-EKBE.md`、`content/concept/concept-grir.md`（精简版，含一个 3 节点图）、`content/glossary.yaml`（≥ 8 条）、`content/diagrams/grir-flow.workflow.json`

- [ ] **Step 1:** 按本计划“数据约定”和 spec 5.2 的页面写法手写三页（skill 此时尚未写好）；`table-EKBE` 字段先用 `abap-adt` 的 `ddicElement` 核对后再写，`verified.release` 通过读 `CVERS` 中 `COMPONENT = 'S4CORE'` 的 `RELEASE` 得到（`107` → “S/4HANA 2022”，`108` → “2023”，依此类推）。
- [ ] **Step 2:** `node build/src/cli.mjs build` 退出码 0。
- [ ] **Step 3:** 用内置浏览器打开 `site/index.html`，截图（亮/暗各一张）。
- [ ] **Step 4:** 把截图交给用户确认外观与页面结构；按反馈调整 `site.css`/模板后再继续。**用户确认前不进入 Task 7。**
- [ ] **Step 5:** 提交 `content: pilot pages`。

### Task 7: `sap-kb` skill

**Files:**
- Create: `skill/sap-kb/SKILL.md`、`skill/sap-kb/references/authoring.md`、`references/markup.md`、`references/verification.md`、`references/scope-p2p.md`
- 软链：`ln -s "$PWD/skill/sap-kb" ~/.claude/skills/sap-kb`

内容要求（每条都来自 spec，写成 skill 的硬规则）：
- **SKILL.md**：触发描述（中文：SAP 业务知识库、生成/补充业务对象页、按 FS 生成阅读路径）；两种用法：
  - 按主题：规划所需页面 → 对照 `content/` 只补缺页 → 构建 → 输出抽查清单。
  - 按 FS：识别 FS 中的标准业务概念/对象 → 补缺页 → 构建 → 在对话中给出阅读路径（页面顺序 + 每页要关注什么）。FS 中的客户名、Z/Y 对象、客户特有规则不写入 `content/`。
  - 增量规则：不重写已有页（除非用户要求）；绝不改动 reviewed 块；纠正流程 = 用户在对话指出 → 修改 → 用户确认后 `cli.mjs lock <rid>`。
  - 收尾：`cli.mjs build` 必须退出码 0；输出抽查清单（只列高风险：记账方向、挂账/清账条件、S/4 与 ECC 差异、`{?…?}` 待核实项），按风险排序，≤ 10 条。
- **authoring.md**：spec 5.2 的页面写法顺序；面向零基础新生的“人话 + 生活类比”要求；首次出现的术语用 `{{}}`；各类型页面的必备段落（object 页：是什么 / 生命周期与状态 / 关键要素 / 事务码 / 表 / BAPI / 增强；table 页：用途 / 关键字段 `fields` / 与其他表的关系；bapi 页：用途 / 关键参数 / 调用注意；enhancement 页：触发时机 / 典型用途）；ECC 差异一句话写法。
- **markup.md**：本计划“数据约定”的标记与文件头表（skill 写内容时查阅的唯一参考）。
- **verification.md**：每类技术事实对应的 `abap-adt` 只读调用（表/字段/数据元素：`ddicElement`；BAPI/功能模块参数：`searchObject` + `getObjectSource`；BAdI：`searchObject`；事务码：`searchObject`；版本：`tableContents` 读 `CVERS`）；允许与禁止清单（禁止读业务数据表内容、客户配置、Z/Y 对象）；查不到 → 不写或列入 `unverified`；业务说法的出处优先级（SAP Help Portal > SAP Community）、无出处用 `{?…?}`；只摘要转述。
- **scope-p2p.md**：第一批范围清单（spec 5.3）与建议 id。

- [ ] **Step 1:** 写以上文件并建软链。
- [ ] **Step 2: 验证**：在新会话中让 skill 以“按主题：三单匹配”运行，检查：只新增缺页、构建退出码 0、技术对象全部出现在 `verified.items` 或 `unverified`、抽查清单 ≤ 10 条、没有读取任何业务数据表。发现偏差就改 skill 文本后重跑。
- [ ] **Step 3:** 提交 `feat(skill): sap-kb generator skill`。

### Task 8: 第一批“采购到付款”内容

- [ ] **Step 1:** 用 skill 按 `scope-p2p.md` 分批生成：L0（约 6 页）→ L1 `proc-p2p`（含端到端流程图，节点链到各 L2 页）→ L2 九个对象 → 四个概念 → 被引用到的 L3。
- [ ] **Step 2:** `node build/src/cli.mjs build` 退出码 0，构建报告无 warning（或 warning 已逐条说明）。
- [ ] **Step 3:** 浏览器抽看 `index.html`、`proc-p2p.html`、`concept-grir.html`：图可点、悬停可用、搜索“GR/IR”“EKPO”命中。
- [ ] **Step 4:** 把汇总抽查清单交给用户。
- [ ] **Step 5:** 提交 `content: procure-to-pay batch 1`。
