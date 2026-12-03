# sap-s4-kb

零基础读懂 SAP S/4HANA：业务对象、端到端流程、表字段与表关系图。

一个写给完全没接触过 SAP 的读者（比如大一新生）的中文业务知识库。每一页先用一句话和生活类比讲清楚“这是什么”，再逐步深入到单据、表、字段、BAPI、增强点。技术事实在 SAP 系统里只读核对过，业务说法附出处；没找到出处的说法会标成“待核实”。

目前覆盖 **采购到付款（P2P）** 一条主线：

- 基础概念：集团、组织结构、单据、复式记账、事务码与表
- 业务对象：物料、供应商/业务伙伴、采购信息记录、采购申请、采购订单、收货、发票、会计凭证、付款
- 端到端流程：采购到付款流程图（点节点看详情），以及 15 张表的关系图（主键、关联字段、一对多关系）
- 参考页：表（全部标准字段 + 重点字段解释）、BAPI、增强点（BAdI）、事务码

版本口径：S/4HANA on-premise / private cloud，表字段按 S/4HANA 2020（S4CORE 105）核对。

## 怎么看

- **在线**：https://rhfan2019.github.io/sap-s4-kb/
- **直接打开**：`site/index.html` 用浏览器打开即可，纯静态页面，不需要服务器。
- **本地服务**：`cd site && python3 -m http.server 8765`，然后访问 http://localhost:8765 。

## 目录

| 目录 | 内容 |
|---|---|
| `site/` | 构建好的网站（直接看这里） |
| `content/` | 页面源文件（Markdown + YAML 文件头），表字段清单在 `content/table-fields/` |
| `build/` | 构建器（Node.js），把 `content/` 生成 `site/` |
| `skill/sap-kb/` | Claude Code skill：按主题或按功能说明书补充页面、核对技术事实、构建站点 |
| `docs/` | 设计说明和实施计划 |

## 自己构建

需要 Node.js 18+。

```bash
cd build && npm install && cd ..
node build/src/cli.mjs check            # 只校验
node build/src/cli.mjs build            # 生成 site/
cd build && npm test                    # 运行测试
```

流程图和表关系图由 archify skill 渲染（构建器从 `~/.claude/skills/archify` 调用它），结果缓存在 `build/.cache/`；没有安装 archify 时可以用 `node build/src/cli.mjs build --no-diagrams` 跳过图。

## sap-kb skill

`skill/sap-kb/` 是给 Claude Code 用的 skill，写作规则、标记语法和核对规则都在 `references/` 里。把它链接到 `~/.claude/skills/sap-kb` 即可使用：

```bash
ln -s "$(pwd)/skill/sap-kb" ~/.claude/skills/sap-kb
```

核对技术事实时它通过 abap-adt MCP 只读访问 SAP 系统，只查 SAP 标准对象和标准表的字典元数据，不读业务数据、客户配置或客户对象；客户字段（ZZ/YY、Z/Y 数据元素、客户 append）在导入时就被过滤，不进知识库。

## 说明

SAP、S/4HANA 及相关产品名称是 SAP SE 的商标。本项目是个人学习资料，与 SAP SE 无关。
