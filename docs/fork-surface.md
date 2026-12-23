# fork 面清单：本包内联/替换了官方哪些 client 面

本包是 `@deepseek-ai/dsh-client-ui-workspace` 的 **fork 覆盖包**：同一个侧栏槽位再注册一份，
官方那一行在 `cordis.patch.yml` 里 `disabled: true`。于是官方每动一行 client 面，本包就得手工
跟迁一次 —— 而 compat 升级（`docs/upgrading.md` 的换线记录）过去只验「编译得过、装得上」，
不验「内联面跟没跟迁」，#65/#66 就是这笔账到期：官方 0.3.0 的行菜单加了已读/未读与
`session.toggleRead`，本包的内联面停在 0.2 代，用户在行菜单里看见缺项。

这份清单是**核对入口**：compat 升级时逐行过一遍「跟迁了吗」，而不是等用户投诉。
看守在 `tests/fork-surface.node.test.mjs`（产物面 / 词典面 / 清单面三条判据）。

| # | 面 | 官方 owner | 本包对应 | 跟到的代次 | 怎么复核 |
|---|---|---|---|---|---|
| 1 | 侧栏工作区树与行菜单（`sidebar.workspaces` 整块；`sidebar.workspaces.session.menu.item` / `.row.action` 两个 list 槽） | `dsh-client-ui-workspace` | `src/client/rows/`（`WorkspaceBrowser` / `SessionTree` / `Rows`）+ `src/client/session-actions/` | 0.2 代菜单面 + **0.3.0 的 read-state**（order 250，#65 回移植） | 对照官方 `lib/client.js` 里 `register('…', <order>, …)` 的整张表：项 id、order、门禁条件逐个比 |
| 2 | 快捷键注册（`session.new` / `search` / `add` / `rename` / `fork` / `archive` / **`toggleRead`**） | 同上 | `src/client/shortcuts.ts` | 官方六枚 + `session.toggleRead`（Linux 不绑，与官方一致） | 同上比 `ctx.shortcuts.register` 的 `defaults` 五个平台键与 `resolve` 门禁链 |
| 3 | 词典键集（`workspace` 命名空间） | 同上（`locales.d.ts` 五语） | `src/client/locales.ts`（zh / en 两语） | 官方键集子集 + 本包自有键（徽标设置、facet 文案） | 编译期 `satisfies Record<WorkspaceKey, string>` 对齐 zh↔en；键集增删对照官方 `locales.d.ts` |
| 4 | 会话状态表读面（`completionUnread` / `pendingInteraction` / `running`；0.3.0 起另有 `readingReady` 与 `mark`） | `dsh-client-ui-session-status`（0.3.0 拆出） | `src/client/session-status.ts` 结构声明 + `sessionStatusService()` 探测 | 0.2.x 三字段；0.3.0 的阅读服务 | `tests/host-pending-kinds.node.test.mjs` 钉改名；`sessionStatusService` 的形状校验钉 0.2.x 让位路径 |
| 5 | 会话树派生（`deriveGroups`、分组聚合、折叠语义） | 同上（workspace 包） | `src/client/tree.ts` + `src/client/group-status.ts` | 0.2.2-rc.1 基线 + 本包聚合管线 | `docs/upgrading.md`「本地改动清单」#21–#24 与 `tests/tree.client.spec.ts` |
| 6 | 行级装饰槽（`sidebar.session.row.leading` / `.hover`） | 同上 | 本包消费（`use-registered-facets`、facet 协议） | 与官方同代 | `docs/facet-protocol.md` |

## compat 升级时的核对步骤

1. 跑 `node --test tests/fork-surface.node.test.mjs`：产物面 / 词典面 / 清单面三条判据。
2. 拿目标代次的 `dsh-client-ui-workspace` 发布产物，diff 两张表：
   `register(…)` 的菜单项/行按钮/快捷键清单，与 `locales` 的键集。
3. 差集非空时，逐条决定「跟迁」还是「登记为未实现」（后者写进 `docs/upgrading.md` 的
   换线记录，别留成静默缺项 —— #65 之前的缺项就是这样攒出来的）。
4. 更新上表的「跟到的代次」列与 `tests/fork-surface.node.test.mjs` 的标记集。

## 长期方向（未决）

group-status 自己的卖点（折叠聚合徽标、收起可见）并不要求 fork 整份行菜单：若上游把行菜单
开放成可组合的槽，本包可以退回「只内联差量」，上表的 1/2/3 三行随之消失。登记在 #66，
等上游槽位形态稳定再议。