# 上游升级手册（rebase runbook）

本仓库是 `@deepseek-ai/dsh-client-ui-workspace` 的 **fork 覆盖包**：同一个侧栏槽位再注册一份，并把官方那一行 disable。
上游一换代，本包就得手工 rebase 一次。这份手册写清楚基线从哪来、本地改了哪几处、下一代怎么合、怎么验证。

> 目标读者：维护者。使用与安装请看 [README](../README.md)。

**本文分两半**：前半是每次换代要照着做的操作步骤（基线从哪来 → 本地改动清单 → rebase 步骤 →
测试基线 → 核对清单 → 验证 → 回滚）；后半是**台账**，只登记事实与判断（兼容声明为什么长这样 →
上游代次跟踪 → 各轮真 GUI 验收记录 → 已知限制）。改一处代码只需要读前半；判断"要不要升基线"读后半。
0.3.0 那一轮的真 GUI 验收记在「0.3.0 换线记录」的 3b 小节里，没有另起顶层节。

## 基线从哪来

- **基线版本**：`@deepseek-ai/dsh-client-ui-workspace 0.2.2-rc.1`（DSH `0.2.2-rc.1` 的发布产物与类型契约；2026-11-11 从 `0.2.1-rc.2` 升上来）。
- **来源**：`src/` 与 `tests/` 原从上游 `0.2.0-rc.2` 源码树拷入。`0.2.1-rc.2` 与 `0.2.2-rc.1` 两代的发布包都只带 `lib/`，同步以官方 `.d.ts`、`lib/client.js`、官方 README 为对照基线，并按本地 `src/` 结构逐项移植。
- **不要再 diff `lib/`**：`lib/client.js` 是 tsdown 产物（`window.__ModuleLoader__.load({ id: 'dsh-group-status', factory })` 闭包工厂），不是可 diff 的官方复制品；npm 上发布的上游包同样只带构建产物。**rebase 对象永远是 `src/`。**
- **构建链**：`build/tools/` 是上游 tsdown 客户端预设拉平后的自包含副本（自解析 manifest、扁平导入、不扫 monorepo 路径）；`tsconfig.json` 是独立客户端配置，去掉了 monorepo base 与 project references。
- **宿主契约有守卫**：`src/client/tree.ts` 是宿主 workspace 投影的 fork，其中 `pendingInteraction.kind` 与两个状态事实（`completionUnread` / `pendingInteraction`）是**会静默失效**的契约点 —— 宿主改了它们的形状，我们照样编译通过、测试照样全绿，只是徽标从此少画一类状态。`tests/host-pending-kinds.node.test.mjs` 直接读**锁定版本**宿主的实现来比对，宿主一改就红；人看的版本是 `pnpm check-upstream`（见 rebase 步骤第 0 步）。
- **产物要提交**：`lib/` 随仓库提交，`dsh plugin --profile web add "github:dsh-plugin-collection/dsh-group-status"` 直接吃它。**改完 `src/` 必须 `pnpm build` 并一并提交 `lib/`**，否则从 GitHub 安装的人拿不到新行为。
- **发布面由 `package.json` 的 `files` 白名单决定**：仓库里有的不等于包里有。当前白名单只放 `lib/index.js`、`lib/client.js`、`lib/client.js.map` 与 `lib/types/**/*.d.ts`，`lib/types` 下的 `.js` / `.js.map` / `.d.ts.map` 与 `tsbuildinfo` 一律不出包（它们只服务本地构建与 `node --test`），`docs/` 只放 `docs/media`。**往 `lib/` 里加新的顶层产物时，要同时决定它进不进包**：清单由 `npm pack --dry-run` 实测，改完顺手核对文件数（0.5.3 基线 182 文件，收白名单后 56）。README 里指回本仓库的文档链接因此一律写成绝对地址：`docs/` 整目录不在包里，包内视角的相对链接是死链。
- **产物不是逐字节可复现的**：`lib/client.js` 里 CSS Modules 的类名哈希（如 `.eCE9Ta_…`）与 `//#region` 注释路径都跟**构建时的绝对路径**有关。同一份 `src/` 在不同 checkout（比如 issue worktree）里构建，`lib/` 会有几十行「只有哈希和路径不同」的 diff——那是噪声，不是功能差异。所以：**谁改 `src/` 谁重建并提交**，review 时不要把这种 diff 当行为变更。
- **`tsc` 的增量缓存会静默漏产物**（2026-10-16 踩过）：`tsconfig.json` 开了 `incremental` + `composite`，缓存默认跟着 `outDir` 走（曾经是 `lib/tsconfig.tsbuildinfo`，已被 `.gitignore` 忽略，不入库）。但**本地那份会陈旧**：`tsc` 认为源文件没变就跳过输出，产物于是停在旧版本，而它**退出码仍是 0、一行错误都不报**。这次是 `lib/types/index.js`（`tsdown.config.ts` 的打包入口）比 `src/index.ts` 少 6 个配置项，`lib/index.js` 里的 `Config` 只剩 1 个字段，**设置界面因此只画得出 1 个开关**。彻底修复要**全量**重建，只删 `lib/types` 不够。

  缓存位置见 `tsconfig.json` 的 `tsBuildInfoFile`：现在是 `node_modules/.cache/tsconfig.tsbuildinfo`（Issues #47 从 `lib/` 挪出来的，理由是 `lib/` 曾被整目录收进发布白名单，缓存跟着进了 tarball）。所以全量重建要连**缓存所在的位置**一起删，别只删 `lib/`：

  ```bash
  rm -rf lib/types node_modules/.cache/tsconfig.tsbuildinfo && pnpm build
  ```

  换过 `tsBuildInfoFile` 的 checkout 里可能还留着旧位置那份 `lib/tsconfig.tsbuildinfo`，它已无人读取，顺手删掉即可。`.gitignore` 收 `*.tsbuildinfo`，它不会进 git；`files` 白名单也不再整目录收 `lib/`，所以它只污染本地 `lib/`、不影响 tarball，但留着会让「`lib/` 里有什么」说不清。`incremental` / `composite` 不是这起事故的原因，**不许**用关掉它们来"修"。

  `tests/artifacts.node.test.mjs` 已锁住这条（产物存在性 + `Config` 字段对齐），改完 `src/` 跑 `pnpm test` 就能拦住。

## 本地改动清单（rebase 时逐条重新施加）

| # | 文件 / 符号 | 改了什么 |
|---|---|---|
| 1 | `src/client/tree.ts` — `GroupNode.liveStatus`（**可选字段**）+ `GroupLiveStatus` 类型 re-export | 只留类型面：`liveStatus?` 供渲染层读取，`GroupLiveStatus` 从 `group-status.ts` 转出给 `Rows.tsx` 用。**计算不在此文件**（见 #21、#22） |
| 2 | `src/client/rows/GroupBadge.tsx`（画）+ `src/client/badge-labels.ts`（说） | **本仓库新增文件**（上游没有）：前者在折叠且有活时画徽标（点 + 图标 + 数字，`role="img"` + `aria-label`），后者是纯函数文案面（`groupLiveLabel` / `hoverStatusLines` / `facetLines` / `facetDetailLines` / `facetPulseClass`）。文案拆开的唯一理由：GroupBadge 引入宿主图标集，其 `require` 图只在 DSH 应用内解析（见 `vitest.config.ts` 排除理由 (b)），留在原地等于跨插件状态永远测不到。`Rows.tsx` 只剩 import 与两个调用点 |
| 3 | `src/client/rows/Rows.tsx` — `WorkspaceHoverContent` 的 `status` prop | 折叠时在 hover 卡里追加聚合明细行 |
| 4 | `src/client/rows/Rows.module.css` — `.groupBadge*` / `.groupLive*` | 徽标与数字的样式 |
| 5 | `src/client/facets.ts`（登记面）+ `src/client/facet-store.ts` / `use-registered-facets.ts`（消费面）+ `SessionTree.tsx` 的调用点 | 登记面挂在 `globalThis.__dshGroupStatusFacetRegistry__` 上以便跨换代存活（换代语义见 `docs/facet-protocol.md`），消费面经 `facetStore()` + `useRegisteredFacets()` 只订阅一次，与来源数量无关；本包**不 require 任何具体来源**（`require('dsh-later/client')` 与 `require('dsh-gitea-dispatch/client')` 曾在 `WorkspaceBrowser.tsx` 里，逐家适配已删除，见 `docs/facet-protocol.md` 的迁移史） |
| 6 | `src/client/cross-plugin-summary.ts` | **本仓库新增文件**（上游没有）：provider 侧摘要骨架，导出 `createSummaryStore` / `createSummaryRegistry` / `defaultCanPoll` / `entryFor` / `mapEquals` / `normalizeSessionId` / `summarizeGroup` |
| 7 | `src/client/locales.ts` | 复用上游文案键；新增本插件自己的 `status.compact.*`、`status.needsAttention`（外部来源没交 `label` 时的兜底措辞）与设置卡片的 `settings.*` 文案（中 / 英，两侧键集由 `satisfies Record<WorkspaceKey, string>` 强制对齐）。**不留任何来源专用键**：`status.waitingReview` 一组与 `status.scheduled` 随逐家适配一起删除 |
| 8 | `package.json` | `dsh.bundle.patch` 与 `dsh.client`（`inject` 12 个包、`platform: web`）；`icon` 字段；`test` / `test:node` / `test:spec` / `test:watch` 脚本与测试用 devDependencies；`@deepseek-ai/schemastery` 依赖（宿主侧 `Config` 用）。**没有 `dsh.client.external`**：那条半已随代管适配器一起删除，本包不预载任何来源的模块表行 |
| 9 | `vitest.config.ts`、`tests/support/`、`tests/group-status.client.spec.ts` | **本仓库新增**：让上游 spec 在独立仓库可跑（见下节），加一份属于本包的折叠聚合 spec |
| 10 | `tests/cross-plugin-summary.node.test.mjs` | **本仓库新增**：模板模块的 13 条 `node --test` 用例（import 编译产物 `lib/types/client/cross-plugin-summary.js`，所以 `test:node` 先跑 `types`） |
| 11 | `src/index.ts` — `name` / `Config` / `apply()` | **本仓库新增**：上游宿主侧是空 `apply()`；这里加 `Config`（schemastery `.volatile()`，5 个字段：3 个按状态显隐 + 悬停明细 + 数字样式）供宿主投影成设置页。这是宿主侧唯一的面，不承载行为。⚠️ **只允许出现本插件自己的语义**：曾有 `showScheduledInBadge` / `showWaitingReviewInBadge` 两个替别人家写死的字段，已删除（外部来源的显隐归来源自己，见 `docs/facet-protocol.md`「显隐归谁」） |
| 12 | `src/client/badge-settings.ts` | **本仓库新增文件**（上游没有）：设置面快照 → 标准 props 源的适配、派生与引用稳定记忆 |
| 13 | `src/client/index.ts` — `ConfigFormsLike` / `createBadgeSettingsSource()` / `ctx.inject(['configForms'], …)` / `GlobalStandardProps.useBadgeSettings` | 挂一个**恒在**的 `useBadgeSettings` 标准 props 源，再非阻塞地等 `configForms` 就绪并推入快照。寻址键是**条目 id**（`dsh-group-status`），不是 settings namespace；同一块里再用 `forms.whileServed([ENTRY_ID], …)` 把下面的配置卡片注册进 `plugins.bundle.config` |
| 14 | `src/client/rows/Rows.tsx` — `ProjectRowItem.settings` / `groupLiveBadge(group, t, settings)` | 按设置决定各来源是否画点/图标、是否计入数字、是否参与「显示徽标」判断 |
| 15 | `src/client/rows/WorkspaceBrowser.tsx` — `SessionTreeProps` 增 `useBadgeSettings`、`ProjectRowItem` 增 `settings` | 把设置 hook 从浏览器根透传到折叠行（完整 `ResolvedBadgeSettings` 对象，不再是单个布尔） |
| 16 | `tests/badge-settings.client.spec.ts` | **本仓库新增**：解析与源契约用例（显式 false 才隐藏、引用稳定、无关变更不通知、设置面收回回落默认） |
| 17 | `src/client/badge-field.ts` | **本仓库新增**：卡片字段的官方规格（`SettingsFieldSpec`：`format` 缺失值读成默认、`parse` 只收 `'true'`/`'false'`，其余草稿判非法挡住保存）。纯逻辑、无 React 依赖，单独可测。⚠️ `ALL_BADGE_FIELDS` 的**顺序就是徽标画点顺序**（单一事实来源），新增档位请按 `rows/GroupBadge.tsx` 的顺序插入 |
| 18 | `src/client/BadgeSettingsCard.tsx` + `BadgeSettingsCard.module.css` | **本仓库新增**：插件详情页（插件 → dsh-group-status）的配置卡片。**为什么必需**：宿主只把 `Config` 投影成 `configForms` 表音，页面要插件自己注册卡片才画得出来——没有它 README「设置项」描述的 UI 不存在。外观与交互**不自造**：框架用官方 `SettingsForm`、草稿与保存用官方 `SettingsFormModel`、开关用官方 `Switch`（与「设置 → 内置插件 → 子智能体」同一套）；CSS 只写 section/heading 与开关行，取值逐条照抄 `ui-settings-subagent` 的 `SubagentCard.module.css` / `SubagentModelSelectionFields.module.css` |
| 19 | `src/client/plugin-manager-slot.d.ts` | **本仓库新增**：`plugins.bundle.config` 的本地 `SlotMap` 声明（按包名寻址）。手写而非 `import type` 插件管理器：该包不进 devDependencies；若哪天进了，删掉本文件 |
| 20 | `tests/badge-settings-card.client.spec.tsx` | **本仓库新增**：字段规格用真实现测；卡片接线用契约等价桩（官方 `SettingsForm` / `SettingsFormModel` / `Switch`）测——那个包的 bundle 依赖宿主应用预载的整棵依赖闭包，独立仓库跑不起来（见 `vitest.config.ts` 头部） |
| 21 | `src/client/group-status.ts` | **本仓库新增文件**（上游没有）：徽标数字的全部计算——`GroupLiveStatus` / `EMPTY_LIVE_STATUS` / `mergeLiveStatus` / `summarizeGroupStatus`，加上多层聚合三件套 `directStatusesForGroups` → `aggregateGroupStatuses` → `withAggregatedStatus`，与渲染契约类型 `StatusedGroupNode`（`liveStatus` 必填）。纯函数、无 React 依赖，所以整条管线可脱离渲染测 |
| 22 | `src/client/rows/WorkspaceBrowser.tsx` — 聚合管线三个 memo | `childrenByParentForAggregation`（父→子树）→ `directStatusesForGroups`（每组直接成员）→ `withAggregatedStatus`（上卷成子树合计），渲染行类型为 `StatusedGroupNode`。**两条铁律**：① 展开的分组同样必须被测量——「不画徽标」是 `groupLiveBadge` 的渲染决定，把 `expanded` 短路成 `EMPTY_LIVE_STATUS` 会让每个折叠父级按展开后代的规模少算（曾以此形态发布）；② 上游 `deriveGroups` 已不再算 `liveStatus`，若上游重新加回，本行与 #23 一起撤 |
| 23 | `src/client/tree.ts` — `deriveGroups()` 契约变更 | 三处：不再接收 `waitingReviewSummary` / `scheduleSummary` 入参；不再给 `liveStatus` 赋值（留空由 #22 填）；**`sessions` 恒为全量成员**，折叠时不再置空。第三条最危险——渲染层必须自己按 `expanded` 决定画不画会话行与溢出按钮，漏一处就是「折叠的工作区里会话还在列」 |
| 24 | `src/client/rows/WorkspaceBrowser.tsx` — `AnimatedRows` 的 `resetKey` | 上游用独立的 `watermarkMotionKey` 区分“水位线变化”和“视图替换”；本包同步该机制，折叠与展开都能保留淡出 |
| 25 | `src/client/index.ts`、`navigation.ts`、`shortcuts.ts`、`Rows.tsx`、`contract/toast.ts`、`toast/` | 同步 `0.2.1-rc.2` 上游能力：Workspace access keyed hook、Session ID 菜单、草稿与 Agent preset、Fork 迁移提示、会话水位线、共享 `workspace.toast` 架构、HoverCard group 与 Tooltip portal；徽标聚合、facet 协议和设置卡片仍按本仓库原有规则运行 |

`cordis.patch.yml` 只有两条：`insert` 本包、`ui-workspace` `disabled: true`。升级不动它。

## rebase 步骤

0. **先看契约有没有漂移**：`pnpm check-upstream --latest` —— 它比对我们认的待处理 kind
   集合与宿主实现是否一致，以及宿主是否还带着 `completionUnread` / `pendingInteraction`
   这两个状态事实。**这是唯一能自动发现"宿主换了代"的地方**：这两个契约点一旦变了，我们的
   fork 会**静默**地再也不画某一类状态（不报错、不红测试），只有这道检查会说话。
   > 老版本这里有个 `check-upstream` 脚本，比的是"vendored 上游源码目录"与 npm 最新版的
   > 哈希。它**从来没有工作过**：本地那份 pristine 副本在 `src/vendor/`（早就不存在了，
   > vendored 的上游源码直接摊在 `src/` 下），而上游发布包里**没有 `src/`**（只有 `lib/`），
   > 于是脚本一跑就 `ENOENT: scandir 'src/vendor/src'`。文档却还让人照着它 rebase —— 一条
   > 指着不存在目录的命令比没有更糟：它让人以为"没红就是没漂移"。现在它比的是**契约点**，
   > 离线可跑、且同一份实现也进了 `npm test`（`tests/host-pending-kinds.node.test.mjs`）。
1. **取新基线源码**：优先从新一代 DSH 源码树取 `@deepseek-ai/dsh-client-ui-workspace` 的 `src/` 与 `tests/`。发布包不含 `src/` 时，用 `lib/types/**/*.d.ts`、`lib/client.js` 与包内 README 对照移植；不要只看类型就认定行为一致。
2. **先看上游动了什么**：把新基线的 `src/` 与本地 `src/` 逐个 diff，重点看第 1 到 5 条与第 7 条改动落点周围有没有结构变化，以及槽位名 / 组件签名是否变了（见下节）。
3. **覆盖再施加**：用新基线覆盖 `src/`、`tests/`，然后按上表逐条把本地改动重新施加（不要直接 `git merge` 整棵源码树之外的东西）。
4. **补跨插件接入**：第 5、6、10 条属于本仓库新增能力，覆盖后要确认 facet 登记面与消费接线还在（`SessionTree.tsx` 仍经 `facetStore()` + `useRegisteredFacets()` 订阅）、`src/client/cross-plugin-summary.ts` 未被删、模板用例仍全绿。
5. **类型检查**：`npx tsc --noEmit -p tsconfig.json` 必须干净（上游严格选项不变）。
6. **构建**：`pnpm build`（= `pnpm types` + `tsdown`）→ 产出 `lib/index.js`、`lib/client.js`、`lib/types/`。
7. **跑测试**：`pnpm test` 必须全绿；看到跳过的 spec 数变了要回头核对下节。
8. **重装重启**：
   ```sh
   dsh plugin --profile web remove dsh-group-status
   dsh plugin --profile web add "link:$PWD"    # 或 github: 装法
   # 重启 dsh web
   ```
9. **验证**（见下节），然后提交：commit 信息写清新基线版本，`lib/` 一起提交；tag 带基线，如 `v0.2.1-rc.2-fork1`。

## 测试基线

`pnpm test` = `test:node`（`npm run types && node --test`，78 用例）→ `test:spec`（`vitest run`，jsdom，16 个文件 / 205 用例）。除「开发依赖线必须等于宿主线」那条随宿主换代必红外，其余应全绿。README 里的这两个数字由 `tests/readme-facts.node.test.mjs` 对齐实跑值看守。下表列出与 `navigation.ts`、聚合、设置与悬停卡相关的文件；表内的数字是静态可数的用例声明数，与实跑一致：

| 文件 | 来源 | 覆盖 |
|---|---|---|
| `tests/artifacts.node.test.mjs` | **本仓库** | 构建产物存在性、`Config` 字段对齐、依赖基线 —— 27 个宿主包必须等于 `generations.mjs` 的 `DEV_KERNEL_VERSION`，`engines.dsh` 与 12 条 peer 必须由 `KERNEL_LINES` 推导且与 `package.json` 一致（6 用例，`node --test`）|
| `tests/host-pending-kinds.node.test.mjs` | **本仓库** | **宿主契约守卫**：我们认的待处理 kind 必须与锁定版宿主实现一致；宿主认的状态事实（`completionUnread` / `pendingInteraction`）不能消失；两代真产物形状（rc.1 多行双引号 / rc.2 单行反引号）必须解析出同一个 kind 集合；外加"守卫自己不是摆设"的三条反例（增删 kind、解析不了、default 泄漏）（6 用例，`node --test`）|
| `tests/cross-plugin-summary.node.test.mjs` | **本仓库** | provider 侧模板：store 订阅、迟到登记自愈、分组折叠、id 归一、帧等值（13 用例，`node --test`）|
| `tests/declaration-ceiling.node.test.mjs` | **本仓库** | 顶段上界的三处对齐 + 换线信号（4 用例，`node --test`）：① 台账末代、`engines.dsh` 末段、peer 尾段三处的上界都等于钉住的 `0.5.0-0`（**有意会被打破**的那一条，报错文案直接指向换线清单）；② 12 枚 dsh-* peer 的尾段 caret 与 engines 末段展开成**同一组比较符**（用宿主自己那份 semver 做结构比对，只比末段 —— 低段两侧故意不相等）；③ 宿主闸门放行 0.3.x 补丁线（`0.3.0-rc.1`/`rc.2`/`0.3.0`/`0.3.1`/`0.3.9`）与 0.4 线（`0.4.0-alpha.1`/`0.4.0-rc.1`/`0.4.0`/`0.4.1`），照旧拒 0.5 线与 `0.4.0-0` 哨兵；④ 三条注入各点亮一条判据、原样注入全绿（闸不是摆设）。分工：`artifacts` 管声明与台账是否一致，本条管顶段那个**值**有没有被悄悄改掉 |
| `tests/engines-coverage.node.test.mjs` | **本仓库** | 声明面与 registry 的对齐（1 用例，`node --test`，需网络）：`engines.dsh` 必须放行 npm 上 `latest` / `next` 指向的版本与**已发布的最高版**。判据用宿主自己的 `evaluatePluginCompatibility`（从本仓 devDependencies 的 `dsh-app-boot` 取，不是 PATH 上的 CLI —— 后者在 CI 容器里不存在）。`alpha` 只报不判：它可以合法地指着一个已被同线更新预发布取代的版本（实测 `alpha=0.3.0-alpha.1` 而线入口是 rc.1）。断网时记未判定，不算通过 |
| `tests/hover-card-contrast.node.test.mjs` | **本仓库** | 悬停卡的颜色契约（3 用例，`node --test`）：`.hoverContent` 必须把 `--dsw-alias-label-primary/secondary/tertiary` 钉成宿主暗色主题取值；悬停卡里用到的 label alias 必须全在被钉的三个之内；三个钉值对宿主实测底色 `#2c2c2e` 的对比度 ≥ 4.5:1。**只在亮色主题显形**的缺陷，没有别的看守会拦它被改回去 |
| `tests/facets.node.test.mjs` | **本仓库** | facet 协议：校验、来源决胜、注销、排序、重入合并、缺省合并与非法色档护栏（14 用例，`node --test`）|
| `tests/fork-surface.node.test.mjs` | **本仓库** | fork 面看守（#66，3 用例，`node --test`）：产物里必须带着官方 0.3.0 read-state 的六个标记（`read-state` / `session.toggleRead` / `menu.markRead` / `menu.markUnread` / `shortcut.toggleRead` / `toast.readingFailed`）；八个新词典键必须 zh + en 各一份；`docs/fork-surface.md` 必须在且列着三类面。compat 升级只验「编译得过、装得上」不验「内联面跟没跟迁」，就是 #65 那次缺项的根因 |
| `tests/read-state.client.spec.tsx` | **本仓库** | 行菜单 read-state 项的契约（#65，6 用例）：0.2.x 宿主（无阅读服务）与归档行整行让位；未读 / 已读两种文案与图标；`readingReady` 未到时行可见但禁用、理由进 `disabledReason`；点击后 `markSession` 收到翻转值并收菜单 |
| `tests/tree.client.spec.ts` | 上游 | 分组派生、排序、会话行与搜索 |
| `tests/browser-styles.client.spec.ts` | 上游 | 侧栏样式契约（直接读 CSS 文件） |
| `tests/animated-rows.client.spec.tsx` | 上游 | 行动画 |
| `tests/session-watermarks.client.spec.ts` | **本仓库** | 0.2.1 起的会话水位线：空白行、基线、活动行抬升、自动上限、搜索揭示与 stored marks 身份稳定 |
| `tests/badge-settings.client.spec.ts` | **本仓库** | 设置源、默认值回落与引用稳定 |
| `tests/badge-labels.client.spec.ts` | **本仓库** | 徽标文案、明细顺序、来源图标与脉冲规则 |
| `tests/badge-settings-card.client.spec.tsx` | **本仓库** | 设置字段规格与插件详情页卡片接线 |
| `tests/navigation-draft-blank.client.spec.ts` | **本仓库** | Issues #43 前瞻适配：空白复用的 preset 感知（无 preset 请求跳过列 preset 的空白、命名 preset 命中同值或无 preset 空白、全部不匹配时新建），以及 `startSession` 草稿意图判定（`whenDraftExists` 单独出现也初始化草稿、`prompt`/`clearPreviousDraft: true` 照旧、`clearPreviousDraft: false` 与仅 `agentPreset` 不碰草稿）。纯对象 stub 驱动真实 `UiWorkspaceService`，运行期只依赖 `cordis`（8 用例）|
| `tests/group-status.client.spec.ts` | **本仓库** | 折叠聚合：计数、待处理类互斥、子智能体、空白/归档跳过、定时任务与等待评审聚合、未安装时降级；**多层聚合**（展开的中间层必须计入折叠祖先、任意深度、父子环不死循环）；聚合路径全折叠 / 全展开两侧的 perf 护栏。注意 `groupOf()` 走的是真实管线，**不要**再在测试里手工赋 `liveStatus`——那样测试只能证明副本自己 |
| `tests/factory-threading.client.spec.tsx` | **本仓库** | Issues #50 决策 (c) 的**运行时面**（8 用例，vitest）：`renderFactorySlot` 沿 WorkspaceBrowser→SessionTree/FlatList→ProjectRowItem/SessionNodeItem 透传到行、分组/扁平两视图行组件拿到的就是根上传入的那一个；本包整树 + 两个菜单都不调用工厂（把工厂换成"被调用就抛"的实现照样绿）；行菜单仍是本包自绘 Menu，条目来自 `sidebar.workspaces.session.menu.item` |
| `tests/factory-threading.node.test.mjs` | **本仓库** | 同一决策的**类型面与已发布产物面**（4 用例，`node --test`）：`lib/types` 里 `WorkspaceBrowserProps` 仍含 `PropsRenderFactories`、`SlotFactoryMap` 仍声明 `contextMenu.button`（保留不消费）、行组件与两个列表体产物仍带 `renderFactorySlot`、产物 JS 里 `renderFactorySlot(` 调用只出现在 toast（rows 一律只透传）。行为 spec 抓不到声明被上游 rebase 静默抹掉，故锁已提交产物 |

**9 个上游 spec 被显式跳过**（`vitest.config.ts` 顶部的 `MONOREPO_ONLY_SPECS`），因为它们在独立仓库里无解：

- `rows` / `workspace-browser` / `workspace-picker`：`@deepseek-ai/dsh-client-test-runtime` 深导入 `dsh-client-ui-renderer`、`dsh-api-session-controller` 的**源码**（`…/src/client/bind.ts`、`scoped-slots.tsx`、`scope.ts`）。这些包不发布 `src/`（`0.2.1-alpha` 也没有），产物里也没有导出 `bindSnapshotSelector` / `createSlotRenderer`。
- `apply` / `shortcuts` / `workspaces-service` / `session-actions` / `host-home-staleness` / `rename-assembly`：从已发布的 `…/client` 产物里取**运行期值**（`SlotRegistry`、`LocaleRuntime`、`LayoutController`、各种 `*Error`）。这些产物是闭包工厂，`require` 图假定宿主已预载外部依赖——例如 `dsh-client-ui-primitives` 自己**一个依赖都不声明**，却 require 了 shiki / katex / micromark 全家桶。要在本地跑就得把 DSH 应用整棵依赖树装成插件 devDependencies。

> 底线：不要给这两类写假实现让它们变绿——那测的是假实现。上游哪天开始发布 `src/` 或宿主无关的测试运行时，删掉对应条目即可。

`vitest.config.ts` 还负责四件让上游 spec 保持原样的接线：把 `@deepseek-ai/dsh-client-ui-workspace/client` 指到本仓库 `src/client/index.ts`；把 `@deepseek-ai/dsh-client-locale/src/locales/{en,zh}.ts` 指到 `tests/support/common-locale.ts`（该包只发布类型，没有运行期字典）；把 `../../shortcuts/src/client/registry.ts` 指到 `@deepseek-ai/dsh-client-shortcuts/client`；给测试模块真实的 `file:` URL（有一个 spec 用 `new URL(..., import.meta.url)` 读文件）。`tests/support/setup.ts` 每个用例前清 `localStorage`——viewing store 会从 `dsh.workspace.view.v5` 水合，不清就会串上一条用例的排序状态。

依赖说明：`vitest` / `jsdom` / `@testing-library/react` 是测试运行的直接依赖；`react-dom` 显式钉在 `18.3.1`（与 `react` 同主号）—— 它只是 `@testing-library/react` 的 peer，不写死就会随 registry 漂到 19 而把 5 个 `.tsx` spec 打红，详见「升基线的清单」末尾；`zustand` 与 `immer` 是给 `@deepseek-ai/dsh-client-store` 补的——该包**没有声明**这两个依赖，它假定宿主提供（版本对齐宿主：`zustand@5.0.10`、`immer@10.2.0`）。

## 核对清单：上游换代时最容易踩的两类东西

**槽位名是否改名**（本包注册 / 消费的）：

- `sidebar.workspaces`
- `sidebar.workspaces.session.menu.item`
- `sidebar.workspaces.session.row.action`
- `sidebar.session.row.leading` / `sidebar.session.row.hover`
- `conversation.hero.workspace`
- `shell.overlay`
- `workspace.toast`（`shell.overlay` 的 row-toast 注册项声明）
- `workspace.toast.content`（全局共享 Factory）
- `plugins.bundle.config`

**组件签名是否变化**（本包改过的两处所在）：

- `ProjectRowItem`：`group, containsCurrentDescendant, onToggle, onCreate, actions, drag, home, newShortcut, t`
- `WorkspaceHoverContent`：`label, cwd, createdAt, status, t`

**行级行为面是否跟迁**（#65 / #66 之后新增的第三类）：

- 本包内联 / 替换了官方 workspace 包的行菜单、快捷键注册与词典键集；清单与核对步骤在
  [`docs/fork-surface.md`](fork-surface.md)。上游加一行级动作时（0.3.0 的已读 / 未读就是
  一例），compat 升级必须按清单逐行核对，而不只是 dev deps 与类型面。
- 看守：`tests/fork-surface.node.test.mjs`（产物面 / 词典面 / 清单面三条判据）。它红而
  `pnpm test` 其余全绿时，缺的不是编译，是内联面。

**跨插件接口是否搬家**：

- **facet 协议是本包对外的契约**（[`docs/facet-protocol.md`](facet-protocol.md)）。改它的任何必填成员或语义都要升 `GROUP_STATUS_FACET_PROTOCOL_VERSION` 并在文档变更记录里写迁移；provider 侧只认 `require('dsh-group-status/client')` 的运行时符号，类型抄结构声明，不 import 本包。
- 聚合与渲染**按协议工作，不按来源分支**：新状态源接入不应改动 `group-status.ts` / `badge-labels.ts` / `rows/GroupBadge.tsx`。上游换代若要求这三处重新施加，检查点是没有把来源名写回去。
- 本插件**不代管任何来源**：不要为了「方便」重新引入 `legacy/` 式适配器，两家现有接入方各自注册（见 [`facet-protocol.md`](facet-protocol.md) 的迁移史一节)。
- provider 侧模板的导出面（`createSummaryStore` / `createSummaryRegistry` / `summarizeGroup` / `mapEquals` / `entryFor` / `normalizeSessionId` / `defaultCanPoll`）——它被别的插件**复制**走，改名会静默影响它们的调用点；设计说明与「复制、不要 import」的实测依据写在 [`src/client/cross-plugin-summary.ts`](../src/client/cross-plugin-summary.ts) 文件头

## 关账与对账（防「活干完了、issue 还挂着」）

**症状登记**：#56 的活在 PR #57（2026-12-14）就做完并评论「做完了」，但 #57 正文没写
`Closes #56` —— Gitea 只在合并时扫 PR 正文与合并提交的关键词，没扫到就不关 —— 于是 issue
挂了九天，直到人肉想起来。对照组：#67 正文带 `Closes #65` / `Closes #66`，合并即关。

三条约定，都是这次或上一次攒出来的：

1. **PR 正文必带 `Closes #N`**（一行一个）。换线、登记、回移植这类「做完即完」的活尤其要写：
   它们的完成定义就是 issue 关闭，而 Gitea 不会替你想起来。
2. **issue 的验收项写成勾选清单**，做一项勾一项；评论「做完了」必须指向清单的落点（PR / 台账
   小节），指不出就视为没做完。散文式的验收标准是「挂九天」的温床。
3. **用户可见缺项成对出现**：issue + 看守测试。只有 issue 没有看守，缺口会在下一次升级里再攒
   一遍（#65 之前行菜单缺已读/未读就是攒出来的）；只有看守没有 issue，后来人不知道它防的是什么。
   `tests/fork-surface.node.test.mjs` 是成对模式的样板。

**对账**：换线或发版收尾时扫一遍 open issues，凡「活已干完但 issue 还开着」的，补一条关账评论
或当场关掉。本仓的 open issue 不多（#53 代际 tag 体系、#54 被排除的 spec），扫得过来。

## 兼容声明为什么长这样（12 条 peer 不是元数据）

README 只给结论（声明 `>=0.2.1-rc.2 <0.2.2-0 || >=0.2.2-alpha.2 <0.2.3-0 || >=0.3.0-rc.1 <0.4.0-0`，另有 12 条 peer），机制记在这里。

> **这份范围串只有一处事实来源**：[`scripts/cross-kernel/generations.mjs`](../scripts/cross-kernel/generations.mjs)
> 的 `KERNEL_LINES`。`package.json` 的 `engines.dsh` 与 12 条 peer 都由它推导，
> `tests/artifacts.node.test.mjs` 反向断言两者一致。加一条线只改那一个文件；
> 下面的散文解释**为什么**是这个形状，不是第二份清单。

peer 里那 12 条**不是元数据**：≤0.2.0 的内核不读 `engines.dsh`，只按 `@deepseek-ai/dsh*` peer 的范围判兼容。不逐条声明时，0.2.0 会把本包判成「兼容」并装进去 —— 而那一代没有 `@deepseek-ai/dsh-api-remote-access`，客户端 `inject` 的 `remoteAccess` 永远拿不到，fiber 永久 pending，`uiWorkspace` 不再被提供，`ui-sidebar` / `ui-conversation` / `ui-chat` 等 12 条一起不激活，**整页 "Failed to load plugins"，用户失去整个侧栏**。声明之后，0.2.0-rc.2 实测是内核直接 `skipping profile bundle`，宿主不受损；而 0.2.1 起 `engines.dsh` 命中即返回、peer 不参与判定，窗口内代次不受影响。

**这条链上有两个静默点**，所以换代时两处都要人看着：

- 漏写一条 peer 不会立刻报错，只会在**旧内核**上炸，而旧内核根本不在 CI 矩阵里；
- `engines.dsh` 与 peer 下界必须同一条线（`tests/artifacts.node.test.mjs` 锁住），只改一边等于声明面失效。

**预发布版匹配不上 caret 范围，这是 semver 规则而不是破口**（Issues #43 §3，2026-11-02 复核；
Issues #45，2026-11-06 定稿）：12 条 peer 的 `^0.2.1-rc.2` 按预发布规则**不匹配** `0.2.2-alpha.x`
与 `0.2.2-rc.1`（预发布只对同 `[major,minor,patch]` 元组的范围可见）。`engines.dsh` 同样如此：
`>=0.2.1-rc.2 <0.3.0-0` 匹配不到 `0.2.2-rc.1`，因为 `0.2.2-rc.1` 的元组 `[0,2,2]` 没有对应的
预发布限定入口。

所以 0.2.2 线起，`engines.dsh` 与 peer 都改为**按 tuple 显式分条款**，一条线一对：

| 线 | `engines.dsh` 的那一条 clause | peer 的那一条 caret |
|---|---|---|
| 0.2.1 | `>=0.2.1-rc.2 <0.2.2-0` | `^0.2.1-rc.2` |
| 0.2.2 | `>=0.2.2-alpha.2 <0.2.3-0` | `^0.2.2-rc.1` |
| 0.3.0 | `>=0.3.0-rc.1 <0.4.0-0` | `^0.3.0-rc.1` |
| 0.4.0 | `>=0.4.0-alpha.1 <0.5.0-0` | `^0.4.0-alpha.1` |

每条 clause 的上界带 `-0` 锁住下一 minor 的预发布，peer 的 `^0.2.2-rc.1` 让旧内核（不读 engines.dsh）
也能放行 0.2.2 线。`tests/artifacts.node.test.mjs` 与 `tests/version-line.node.test.mjs`
的看守同步更新，接受多 clause 格式。

⚠️ **clause 的下界与 peer 的入口不必是同一个版本**，0.2.2 线就是反例：clause 写 `>=0.2.2-alpha.2`
（该线第一个能跑的代次），peer 写 `^0.2.2-rc.1`。原因是两者用的 semver 口径不同 ——
内核的 `evaluatePluginCompatibility` 传 `includePrerelease: true`，而 npm/pnpm 自己解 peer 时用
默认口径；`^0.2.2-alpha.2` 在默认口径下匹配不到 `0.2.2-rc.1`。0.3.0 线没有这个错位
（入口就是 `0.3.0-rc.1`），但**别因此以为两边恒等**：台账把两列分开写就是为了这件事。

`tests/artifacts.node.test.mjs` 不再硬编码这些串，改为从
[`scripts/cross-kernel/generations.mjs`](../scripts/cross-kernel/generations.mjs) 推导后反向比对
`package.json`；跨代矩阵（`devkit/matrix.mjs`）会把 worktree 里的 peer 改写成目标代次的精确版本，
那一种形态记 diagnostic 而不是判红。

顶段那个**值**另有一道闸钉着：[`tests/declaration-ceiling.node.test.mjs`](../tests/declaration-ceiling.node.test.mjs)
（见下面「软上限普查与换线动作清单」）。分工是：`artifacts` 管「声明与台账是否一致」，
`declaration-ceiling` 管「顶段上界这个值有没有被人悄悄改掉」。

## 软上限普查与换线动作清单（2026-12-15，Gitea #61）

### 普查：市场上大多数插件的顶段已经松到 0.4 线前

对市场索引下载量 top-120 的 npm 插件实抓 listed 版本 manifest 的 `engines.dsh`
（2026-12-15 的普查，出处是 Gitea #61；**本仓只复核自己这一份**，市场数字照抄）：

| 软上限写法 | 家数 |
|---|---|
| 不写 `engines.dsh` | 49 |
| 单松上界 `<0.4.0-0` | 34 |
| 只有下界、无上限 | 16 |
| 停在 0.2 / 0.3 线 | 13（其中 10 家在当代内核 `0.3.0-rc.2` 上门禁不过） |
| 其余零散单上界 / 逐段多 clause | 8 |

在当代内核 `0.3.0-rc.2` 上判门禁：**pass 61 / fail 10 / 未声明 49**——fail 的 10 家全部停在 0.2/0.3 线。

org `dsh-plugins` 内：单子里写的是「除 dsh-later 外，其余四仓顶段都已对齐」，
**那句在登记时已经过期** —— dsh-later 的 [#257](http://192.168.4.77:3000/dsh-plugins/dsh-later/issues/257)
当天 11:10 就合并了（其 PR #258，把 `<0.3.1-0` 放宽到 `<0.4.0-0`）。逐仓 `git show HEAD:package.json`
实测，org **五仓**的顶段现在**全部**是 `>=0.3.0-rc.1 <0.4.0-0`：dsh-later `1.19.0`、
dsh-suggest-ghost `0.13.0`、dsh-group-status `0.5.5`、dsh-gitea-dispatch `0.1.0`、dsh-wakatime `1.3.1`。

### 本仓复核：两侧实际都松到 0.4 线前，无需改范围

- `engines.dsh` 的末段：`>=0.3.0-rc.1 <0.4.0-0`（三段里的最后一段；前两段是 0.2.1 / 0.2.2 线，
  逐 tuple 收紧，拦的是真没跑过的 tuple）。
- peer：⚠️ **单子写的是 13 枚，实测 12 枚**。`peerDependencies` 共 13 条，但其中 12 条是
  `@deepseek-ai/dsh-*` 的代次并集（`^0.2.1-rc.2 || ^0.2.2-rc.1 || ^0.3.0-rc.1`，12 条逐字相同），
  第 13 条是 `@deepseek-ai/cordis`（`^4.1.0`）—— 它跟的是 cordis 自己的版本线，不是代次并集，
  不在此列（理由见 `generations.mjs` 的 `HOST_LIB_RANGES`）。12 这个数与 `dsh.client.inject`
  的条数一致，`tests/artifacts.node.test.mjs` 锁着两者一一对应。
- **两侧的末段展开成同一组比较符**（实测 semver 7.8.5，即门禁自己用的那一份）：
  `^0.3.0-rc.1` → `[[">=0.3.0-rc.1","<0.4.0-0"]]`，与 `>=0.3.0-rc.1 <0.4.0-0` 逐字相同。
  所以「两侧都松到 0.4 线前」不是比喻，是结构相等。

门禁实测（`evaluatePluginCompatibility`，同一份 manifest 逐个版本判）：

| 版本 | 判定 | 说明 |
|---|---|---|
| `0.2.0-rc.2` | reject | 那条线没有 `dsh-api-remote-access`，故意的 |
| `0.2.1-rc.2` / `0.2.2-rc.5` | pass | 前两条线照旧放行 |
| `0.3.0-rc.1` / `0.3.0-rc.2` / `0.3.0` | pass | 当代内核 |
| `0.3.1` / `0.3.9` | pass | **`<0.4.0-0` 把 0.3.x 补丁线一次收掉** —— 这一刀的全部意义 |
| `0.4.0-0` / `0.4.0` / `1.0.0` | reject | 0.4 线照旧拦在门外 |

⇒ **结论：无需改范围。** 本条只做登记备查 + 挂下面这份换线动作清单。

### 换线动作清单（0.4.0 来临时）

顶段一旦要换成 `<0.5.0-0`，[`tests/declaration-ceiling.node.test.mjs`](../tests/declaration-ceiling.node.test.mjs)
会**先红**（它把 `PINNED_CEILING` 钉住了），红就是提醒走这份清单：

1. `scripts/cross-kernel/generations.mjs` 的 `KERNEL_LINES` **追加**一条线（`entry` / `engines` /
   `peer` / `verified` 四个字段）。它是 `engines.dsh` 与 12 条 peer 的**唯一**事实来源；
2. **追加，不改上一段的上界**（姊妹仓 dsh-suggest-ghost #241 的判据：改上界会把从未发布也
   从未验过的版本一起放行）。低段逐 tuple 收紧的部分一律不动；
3. 27 个 `@deepseek-ai/dsh-*` devDependencies 一起改，并重新 `pnpm install`；
4. `.github/workflows/ci.yml` 的 `DSH_RUNTIME_VERSION` 同改 —— 它与 devDependencies 不一致时
   `tests/version-line.node.test.mjs` 第 4 条会红（2026-11-11 漏过一次，CI 当场红）；
5. `@deepseek-ai/cordis` 与 `@deepseek-ai/schemastery` 两条线**跟着内核走**，三个值都锁在
   `generations.mjs` 的 `HOST_LIB_RANGES` 里；schemastery 与内核线不同版会让 `tsc` 报 TS2742；
6. 跑四面：`npx tsc -p tsconfig.json --noEmit`、`node --test tests/*.node.test.mjs`、
   `vitest run`、以及 `pnpm build` 后确认 `lib/` 无 drift（CI 的 `artifact-drift` job 会拦）；
7. 真 GUI 验收：`devkit/instance.mjs create --plugin <worktree> --dsh <新代>` 起隔离实例，
   判据与截图口径照「0.3.0 换线记录」§3b；
8. `CHANGELOG.md` 一条 + 中英两份 README 的兼容性表 + 本文件的代次台账各加一行；
9. 回来改 `tests/declaration-ceiling.node.test.mjs` 的 `PINNED_CEILING` 与 `GATE_PASS` /
   `GATE_REJECT` 探针，并把本节改写成新一轮的登记。

### 换线执行记录（2026-12-25，Gitea #69）

上面这份清单第一次整单执行。触发点：npm `alpha` 移到 `0.4.0-alpha.1`，而 `engines.dsh`
的顶段 `<0.4.0-0` 把它拦在门外 —— `tests/engines-coverage.node.test.mjs` 先红
（「已发布最高版」判据），与 dsh-later [#17](https://github.com/dsh-plugin-collection/dsh-later/issues/17)
同一形态。逐条执行结果：

1. **追加一条线**：`KERNEL_LINES` 增 `0.4.0-alpha.1`（`engines: '>=0.4.0-alpha.1 <0.5.0-0'`、
   `peer: '^0.4.0-alpha.1'`）。顶段由此抬到 `<0.5.0-0`，即 issue 建议的形态；
2. **0.3 段的上界没动**（仍是 `<0.4.0-0`）：`0.4.0-0` 哨兵落在两条 clause 的接缝外，
   见「0.4.0-alpha.1 换线记录」的专节；
3. **27 枚 devDependencies → `0.4.0-alpha.1`**，重新 install；
4. **CI `DSH_RUNTIME_VERSION` 同改**。注意本机 PATH 上的 `dsh` CLI 停在 `0.3.0-rc.4`，
   `version-line` 判据 4 本地跑要 `DSH_RUNTIME_VERSION=0.4.0-alpha.1`（CI 一直注入，无此问题）；
5. **cordis / schemastery 跟内核抬**：`HOST_LIB_RANGES` 三值全动（cordisPeer 并上
   `^4.2.2-alpha.3`、cordisDev `~4.2.2-alpha.3`、schemastery `~3.20.2-alpha.3`），理由逐条
   写在该常量的注释里；
6. **四面**：tsc 零错；`node --test` 78/78；`vitest` 16 文件 / 205 例；`pnpm build` 后
   `lib/` 仅版本横幅与一条上游 JSDoc 删除的差异（随提交一并入库）；
7. **真 GUI**：隔离实例**部分通过**（行接管 / 展开折叠 / 控制台零错）；徽标与悬停明细
   两面因账号配额耗尽未判，见换线记录的「没验的」一节；
8. **CHANGELOG + 两份 README 兼容表 + 代次台账**：本轮一并改；
9. **`declaration-ceiling` 翻面**：`PINNED_CEILING` `0.4.0-0` → `0.5.0-0`，探针与三条注入
   重定向（③ 改为「顶段缩回 `<0.4.1-0` ⇒ `0.4.1` 从 pass 变 reject」）。

顺带落地 issue #69 的第三点：新增 `pnpm sync:peers`
（[`scripts/cross-kernel/sync-peers.mjs`](../scripts/cross-kernel/sync-peers.mjs)），
`engines.dsh`、12 条 peer 与 cordis / schemastery 四值全部由台账推导，「改一次要改十二处」
的手抄就此关闭。dev 线的精确版本**不**代改（缺失或范围串才写）：那是显式决策，忘了改
`artifacts` / `version-line` 会红。

**下一轮换线信号**：npm `next` 或 `latest` 出现 `0.5.0-*`（或内核开 0.5 线）时，
`declaration-ceiling` 会再红一次 —— 那时顶段 `0.5.0-0` 是有意被打破的下一个。

### 已知取舍（本次不动）

**caret 并集在同 minor 内会放行未验证的 rc**：`^0.3.0-rc.1` 对 `0.3.0-rc.9` 判真（实测），
而 peer 是 ≤0.2.0 内核唯一的门。此松是既定风格（dsh-later #257 与 dsh-suggest-ghost #246
同判）；换线时若决定收紧，**另开 issue**，不在本条里顺手改。

**0.3.1 及以上的预发布，两侧口径分叉**（实测，扫了 0.3.0–0.3.3 的 alpha/rc 全组合）：
`0.3.1-rc.1` 这类版本在 npm/pnpm 解 peer 的默认口径下**不匹配** `^0.3.0-rc.1`，而内核的
`evaluatePluginCompatibility`（`includePrerelease: true`）**匹配**。这不是破口，是
tuple 可见性规则的另一面 —— 预发布只对同 `[major,minor,patch]` 元组的范围可见，而
`0.3.1-rc.1` 的元组 `[0,3,1]` 上没有预发布限定入口；与 0.2.2 线那处
「clause 下界 alpha.2 / peer 入口 rc.1」的错位同源（见上面「兼容声明为什么长这样」）。
影响面也小：`engines.dsh` 存在时内核只认它、忽略 peer，所以分叉只落在安装侧的告警上。
`0.3.0-rc.x` 与全部正式版两侧同判，不分叉。

## 上游代次跟踪（2026-10-27 实测）

本包声明 `engines.dsh: >=0.2.1-rc.2 <0.2.2-0 || >=0.2.2-alpha.2 <0.2.3-0 || >=0.3.0-rc.1 <0.4.0-0 || >=0.4.0-alpha.1 <0.5.0-0`，
peer 侧另有 12 条 `@deepseek-ai/dsh-*`（`^0.2.1-rc.2 || ^0.2.2-rc.1 || ^0.3.0-rc.1 || ^0.4.0-alpha.1`，用于让不读
`engines.dsh` 的旧内核拒绝装载）。两个串都由 [`scripts/cross-kernel/generations.mjs`](../scripts/cross-kernel/generations.mjs)
推导（`pnpm sync:peers` 机械写回 `package.json`），这里是复述。

**已验代次共五代**：`0.2.1` 线的 `0.2.1-rc.2`（本包声明的下界）/ `rc.3` / `rc.4`，`0.2.2` 线的
`0.2.2-rc.1`（0.2.2 线入口；**2026-11-11 起也是开发依赖线**）与 `0.2.2-rc.2`（见下节）。
`0.2.1` 线这三代做过门禁（本运行时 + 0.2.1+ 语义双判）、冷启动装配、`dsh.client.inject` 12 个包可解析、
`tsc`（**对着该代次真实的 `.d.ts`**，不是对着基线猜）、`vitest 183` + `node 41` 全部通过（这两个数字是
2026-10-27 那天实跑的数，用例数此后长过，历史记录不改写；当前实跑数见「测试基线」）。
`0.2.1-rc.2` 上另做了真 GUI 功能验收：分组行 / 会话行 / 视图菜单 / 扁平列表 / 搜索命中与无匹配 /
折叠徽标（「1 进行中 · 1 已完成」两枚点并存）/ 悬停明细两行。证据（JSON 明细 + real-gui 截图）
在 workspace 的 `devkit/results/dsh-group-status-cross-kernel-2026-10-27.json` 与
`devkit/results/screens/`，不在本仓库内。

**`0.2.2-rc.2` 是验过类型面、spec 面与契约守卫的一代**（2026-11-12 一次性隔离跑，见下节）：`tsc` 对该代次
真实的 `.d.ts` 全绿、`vitest` 全套全绿、宿主契约守卫 `host-pending-kinds` 全绿。同日再用隔离实例把
**门禁 / 冷启动装配 / 真 GUI** 也补验完（见文末「真 GUI 验收记录（2026-11-12）」）。写台账要把两件事分开：
**验过什么面**与**没验什么面**。

**开发依赖线曾是 `0.2.2-rc.1` 而宿主已到 `0.2.2-rc.5`**（2026-12-01 实测 `dsh --version` 与
`npm view @deepseek-ai/dsh dist-tags`）。那不是文档问题而是一条真红：
`tests/version-line.node.test.mjs` 的「开发依赖线必须等于宿主线」会因此失败，`tsc` 与全部用例
校验的仍是旧一代契约。**2026-12-14 已升到 `0.3.0-rc.1`**（Issues #56，见下节），那条红随之换了
方向而不是消失 —— 当时本机 `dsh --version` 是 `0.2.2-rc.5`，开发依赖线是 `0.3.0-rc.1`，同一条看守
照样红。CI 与跨代矩阵各自注入被测代次（`DSH_RUNTIME_VERSION`）后为绿；**没做完升线之前这条红
应当留着，不要用改断言的方式抹掉**。

> **后续（2026-12-14 晚些时候）**：宿主的 `latest` 移到了 `0.3.0-rc.1`，本机 `dsh --version`
> 也是它 —— 这条红**自己消失了**，不是被改断言抹掉的。当前 `npm test` 全绿（70 例）。
> 它下一次变红仍会是同一件事：宿主换代而开发依赖线没跟上。

**2026-12-17**：宿主 `latest` 与 `next` 同移到 `0.3.0-rc.3`，开发依赖线当轮同升，那条红第三次
自己出现又自己消失（同一条看守）。逐面结论见「0.3.0-rc.3 换线记录」。

**2026-12-22**：宿主再移到 `0.3.0-rc.4`，开发依赖线同轮同升（第四次）。这一代**一条升级指南
都没有**，逐面结论见「0.3.0-rc.4 换线记录」。

**2026-12-25**：宿主 `alpha` 移到 `0.4.0-alpha.1` —— **换线**（0.3.x 之后的第一条新线；
`latest` 仍是 `0.3.0-rc.4`、`next` 是 `0.3.0-rc.5`），开发依赖线同轮同升（第五次）。
与前四次不同，这轮**声明面也动了**：`engines.dsh` 与 12 条 peer 各增一条
`0.4.0` 线 clause，cordis / schemastery 声明随宿主抬（`HOST_LIB_RANGES` 三值全改），
并新增 `pnpm sync:peers` 把推导变成命令。逐面结论见「0.4.0-alpha.1 换线记录」。

**0.2.2-rc.1 的契约面复核**（2026-11-11，逐文件 diff 两份发布包的 `lib/types`）：

| 上游改动 | 对本包的影响 |
|---|---|
| `tree.d.ts`：`WorkspaceSnapshot` 新增可选 `cwd?: string` | 纯增量，本包不读该字段，无需跟改 |
| `tree.d.ts`：pin 排序不再把 fork 源排在其源会话之前 | 排序由宿主 `tree.ts` 计算，本仓库 fork 只投影；`tests/tree.client.spec.ts` 全绿 |
| `navigation.d.ts`：`UiWorkspaceService` 新增 `whenAccess(workspaceId, action, callback)` | 新增方法，本包 fork 未实现也不报错（没有人调它）；实现与否记在下方待办 |
| `navigation.d.ts`：`StartSessionOptions.whenDraftExists` 三态定稿 | 本仓库 Issues #43 已前瞻对齐 |
| `contract/slots.d.ts`：会话行菜单改走结构化 `ctx.contextMenus`，新增 `ContextMenuTargetMap`，新增 `sidebar.session.row.trailing` 座位 | **需要人看**：本包注册的是 legacy MenuItem 列表（`sessionMenu`），上游保留适配层故仍可用；`trailing` 是新座位，本包未用 |
| `session-actions/`：`ForkSession.d.ts` / `SessionId.d.ts` 消失，新增 `SessionMenu` / `context-menus` | 本包 `session-actions/` 下的 Fork / SessionId 是**本仓库自己的组件**（vendored 覆盖），不 import 上游同名模块，不受影响 |
| `locale/` 新增 de/es/fr/ja/pt/ru | 本包只装中英，无影响 |

**契约面没变**：rc.4 的 `dsh-client-ui-workspace/lib/client.js` 相比 rc.2 有 15 行差异
（231 078 → 231 234 字节；这一句里的 rc.2 = `0.2.1-rc.2`，2026-10-27 那轮的对照基线），但 `visiblePendingKind` 认的 kind 仍是 `approval` / `plan-review` /
`question`，`completionUnread` 与 `pendingInteraction` 两个事实也都还在 ——
所以 `src/host-contract.ts` 那道守卫在 rc.4 上是绿的，**不需要跟着改**。

**但行为面漂了，漂的正是本仓库 fork 的那块**。rc.4 在 `UiWorkspaceService` 上改了三处，
`src/client/navigation.ts` 是它的 fork，此前仍是 rc.2 写法（2026-10-27 登记；2026-11-02 按 Issues #43
对 `0.2.2-alpha.2` 复核后更新下表）：

| rc.4 的改动 | `navigation.ts` 现状（2026-11-02） |
|---|---|
| 删掉 `connectBlank` 里的 `if (reuse === undefined) return this.sessions.create({ workspaceId })` 早退 | 未跟：`connectWorkspace` 恒传 `{}`，该早退不可达，无行为差 |
| 空白会话复用改为 **preset 感知**（比较 `summary.projectionValues?.agentPreset`） | **已对齐**（Issues #43）：`createInWorkspace` 挑选复用候选时跳过列出其它 preset 的空白；无 preset 的空白对任何请求仍可复用。`0.2.2-alpha.2` 的定稿措辞与此一致 |
| 草稿初始化 `clearPreviousDraft: boolean` → `whenDraftExists: 'replace' \| 'keep'`（旧字段降级为别名；`0.2.2-alpha.2` 定稿为三态 `replace \| append \| keep`） | **已对齐**（Issues #43）：`StartSessionOptions` 前瞻声明三态并原样透传给 `requestDraftInitialization`（旧宿主忽略、新宿主生效）；`initializeDraft` 判定同时识别 `prompt` / `clearPreviousDraft: true` / `whenDraftExists`，两字段语义分叉后导航层不再漏判 |

这件事**不会**自动修好：`cordis.patch.yml` 把官方 `ui-workspace` 行 `disabled: true`，`uiWorkspace`
由本插件自己提供 —— 所以在 rc.4 上跑的时候，**rc.4 的这三处改进根本到不了用户**，用户拿到的是 fork 里
那份 rc.2 行为。**能跑 ≠ 行为一致**，这是"全绿"之外必须单独记一笔的差别。

**本仓库的约定**：容器服务（`navigation.ts`）以**基线代次**为准，不逐 rc 跟。此前的理由：这块没有任何本地
用例覆盖（`tests/workspaces-service.client.spec.ts` 在 `MONOREPO_ONLY_SPECS` 里，从未在 CI 跑过），
改 inflight 复用与草稿保留语义无法证明没坏，而收益只是三处细节 UX。该前提在 Issues #43 后**已经不成立**：
新增的 `tests/navigation-draft-blank.client.spec.ts` 用纯对象 stub 驱动真实 `UiWorkspaceService`
（运行期只依赖 `cordis`，本仓库可跑），preset 感知复用与草稿意图判定两侧共 8 用例看守。此后逐 rc 跟改
按这份形状补用例即可；但**前瞻适配不等于基线迁移**，升基线仍按下面的触发清单与迁移步骤走。

**什么时候必须动**（任一触发即升基线，别拖）：

1. npm 的 `latest` 移到基线之后的代次 —— 用户会自动装上，漂移立刻变成用户可见行为；
2. `devkit/matrix.mjs` 的 `gate` 或 `boot` 在某个代次变红；
3. `tests/host-pending-kinds.node.test.mjs` 变红（kind 集合或两个事实名漂移）；
4. `tsc` 对着新代次的 `.d.ts` 变红。

**升基线的清单**（漏一项 CI 就红，2026-10-27 实测踩过）：

- `scripts/cross-kernel/generations.mjs` 的 `KERNEL_LINES` 加一条线（`entry` / `engines` / `peer`），
  它是 `engines.dsh` 与 12 条 peer 的**唯一**事实来源；
- 27 个 `@deepseek-ai/dsh-*` devDependencies 一起改（`tests/artifacts.node.test.mjs` 逐个断言，
  期望值取该模块的 `DEV_KERNEL_VERSION`）；
- `@deepseek-ai/cordis` 与 `@deepseek-ai/schemastery` 两条线**跟着内核走**：0.2.2-rc.1 把 cordis 抬到
  `~4.1.0`、schemastery 抬到 `~3.19.0`（0.2.1-rc.2 那代是 `~4.0.5` / `~3.18.5`）；0.3.0-rc.1 再抬到
  cordis `~4.2.0`、schemastery `~3.20.0`。peer 上的 cordis 比内核自己用的小一代时，装进去会出现
  两份 cordis 实例，DI 边静默断开。三个值都锁在 `generations.mjs` 的 `HOST_LIB_RANGES` 里，
  `tests/artifacts.node.test.mjs` 从它取。

  ⚠️ **schemastery 与内核线不同版会让 `tsc` 报 TS2742**（`Config` 的推断类型指到嵌套那一份），
  2026-12-14 两个方向都实测过，见「0.3.0 换线记录」第 1 条。

  **cordis 这条 peer 不参与内核兼容判定**：`dsh-app-boot` 的 `evaluatePluginCompatibility` 只看
  `@deepseek-ai/dsh*` 前缀的 peer（`lib/index.js` 里那句 `if (name !== "@deepseek-ai/dsh" &&
  !name.startsWith("@deepseek-ai/dsh-")) continue`），cordis 直接被跳过。所以把 cordis 抬到 `~4.1.0`
  不会让旧内核（0.2.1 代）拒载，npm 侧也只是 `Conflicting peer dependency` 警告、不中断安装（2026-11-11
  实测：往 cordis 4.0.5 的树里装一个 peer 要 `~4.1.0` 的包，EXIT 0，树里仍是 4.0.5）。真正的风险是
  **运行期出现两份 cordis 实例**，那是行为问题而不是安装问题，只能靠人工验收；
- `peerDependencies` 里那 12 条的范围必须是台账推导出的那条串（同文件另一条用例锁住）；
- **`.github/workflows/ci.yml` 的 `DSH_RUNTIME_VERSION`**（2026-11-11 漏过一次，CI 当场红）：CI 容器里
  没有 dsh CLI，`tests/version-line.node.test.mjs` 的宿主版本从这条 env 来。它和 devDependencies
  不一致时「开发依赖线必须等于宿主线」会红——这是有意的，但很容易只改了 package.json 就以为完事；
- 本文件「基线从哪来」「本地改动清单」两节里的版本号；
- 重新 `pnpm install` 并重建 `lib/`（产物随源码提交）。

  ⚠️ **`pnpm install` 会顺带重解一批与本次改动无关的传递依赖**，2026-12-14 实测撞到一次：
  `react-dom` 从 `18.3.1` 被解到 `19.3.1`，而 `react` 仍是 `18.3.1`，于是 5 个 `.tsx` spec
  在 `react-dom/client` 里抛 `TypeError: Cannot read properties of undefined (reading 'S')`
  （`react-dom@19` 的 client 入口读不到 `react@18` 的内部槽）。仓库此前没声明 `react-dom`，
  它只是 `@testing-library/react` 的 peer，解析结果全凭当时 registry 的最新值。
  现在的处置是**把 `react-dom: 18.3.1` 显式写进 devDependencies**，与 `react` 同主号 —— 让
  「用哪个渲染器跑 spec」成为声明而不是巧合。下次升 React 19 时这两个值要一起改。

### 0.2.2-rc.2 的逐符号核对与「不消费工厂」决策（2026-11-12）

宿主 `0.2.2-rc.2` 新引入的 `renderFactorySlot` / `contextMenu.button` 语义，逐边证据链与方案比较记在
[`docs/research/0.2.2-rc.2-renderFactorySlot.md`](research/0.2.2-rc.2-renderFactorySlot.md)（Issues #50 的研究台账，
其 4.2 / 4.3 两节是本节结论与措辞的来源）。本节只登记**核对结论、本次改动、验证记录与差异**。

**逐符号核对**（对照两代发布产物的 `lib/types/**/*.d.ts` 与 `lib/client.js`）：

| rc.1 → rc.2 的改动 | 对本包的影响 |
|---|---|
| `contract/slots.d.ts`：`WorkspaceBrowserProps` 的交集新增 `PropsRenderFactories`，宿主注入面从此含 `renderFactorySlot`（必填） | **要跟**：本包类型面与 props 透传链已对齐 —— `WorkspaceBrowser` → `SessionTree` / `FlatList`(`ListView`) → `ProjectRowItem` / `SessionNodeItem` 四条边。`SearchResults` 与 hover 卡两代都不穿工厂，本包同构不穿 |
| 宿主分组行与会话行改渲共享工厂：`renderFactorySlot('contextMenu.button', …)`，`target` 分别是 `kind: 'workspace'` 与 `kind: 'session'` | **不跟**，取决策 (c)，理由见下 |
| 注入面删掉 `openWorkspaceMenu` / `openSessionMenu`（rc.2 改走 `useContextMenu` / `useContextMenuTarget`） | 本包 `src/` 对这两个名字**零命中**，不受影响 |
| `navigation.d.ts` 的 `DraftInitializationOptions` | rc.1 与 rc.2 逐字节相同，**无差异**，不跟 |
| `@deepseek-ai/dsh-client-ui-primitives` 的 `Menu`：props 里的 `getAnchorRect` 被移除，换成 `anchorRef` / `anchorPoint` | **已修复并复验**（见下「两处漂移的发现 → 修复 → 复验」A）：`src/client/WorkspacePicker.tsx` 把两个座位打包成一份 `MenuAnchorThread` 一次 spread 双穿，rc.2 类型面下 `tsc` 全绿 |
| 发布产物形态：rc.2 的 `lib/client.js` 压成单行、字符串改用反引号 | **已修复并复验**（见下 B）：`src/host-contract.ts` 的 `visiblePendingKind` 闭合正则改成两代形状通吃（`}\s*}` 非贪婪，不再要求换行），case 字面量认双引号 / 单引号 / 反引号三种，另加一条 **default 泄漏**判据；`tests/host-pending-kinds.node.test.mjs` 从 3 例扩到 6 例，rc.2 树下全绿 |

**两处漂移的发现 → 修复 → 复验**（Issues #50 的逐符号核对只核了 browser 注入面，这两处是**类型面真验才挖出来的**：
一处落在 `dsh-client-ui-primitives` 的 `Menu`，一处落在宿主产物的压缩形态，都不在那份核对的覆盖面里）：

- **A · `Menu` 锚定座位搬家**。发现：rc.2 树下 `tsc` 报 `WorkspacePicker.tsx(200,9) TS2375`，宿主
  `ui-primitives` 的 `Menu` 把 portal 模式的锚定从 `getAnchorRect`（owner 量出矩形）换成 `anchorRef`
  （直接交元素，列表用 CSS anchor positioning 定位）。修复：两个座位**一起穿**——`MenuAnchorThread`
  把 `{ getAnchorRect, anchorRef }` 打包成一个带类型的对象，`<Menu {...anchorThread} />` 一次 spread。
  spread 属性**跳过 excess-property 检查**，于是每代各自校验自己认识的那个键、运行期忽略陌生键：
  只传一个键会在另一代上要么 `TS2375`、要么锚定静默失效。`anchorRef` 的类型写成
  `RefObject<HTMLElement | null> | undefined`，是为了在 `exactOptionalPropertyTypes: true` 下也诚实。
- **B · 产物压缩形态把契约守卫打哑**。发现：rc.2 的 `lib/client.js` 压成单行零空白、字符串换反引号，
  原 `VISIBLE_PENDING_KIND` 正则要求 switch 收尾**必须换行**（`\n\s*}`），整条不匹配 →
  `host-pending-kinds` 三例真红。注意这**不是语义漂移**：kind 集合两代都是 `approval` / `plan-review` /
  `question`，红的是解析面。修复：闭合改用 `}\s*}` 非贪婪（switch 的收尾 `}` 后紧跟函数自己的 `}`，两代都成立），
  case 字面量三种引号都认（`\1` 保证左右配对）；顺带补一条**第四判据 default 泄漏**
  （`PENDING_KIND_DEFAULT_LEAKS`）：整套"读 case 表"的口径只在 default 丢弃未认出来的 kind 时成立，
  宿主若改成 `default: return kind;`，逐符号比对会给出一个半真的"一致"，所以必须响。
  只在 default 自己那一段里判（下一个 `case` 之前），否则 default 排在前面的写法会把 case 分支的
  `return kind` 误读成漏值。已知边界也写进了注释：非贪婪停在哪儿就吃进多深，宿主把 `case` 写成块体且
  default 之后还排 kind 时，截到的函数体会缺后半段 —— 少读到的 kind 让集合比对**变红**，不会静默绿。
- 复验：见下「类型面真验记录（第 2 轮）」，rc.2 树下 `tsc` / `host-pending-kinds`（6 例）/ vitest 全绿；
  还原线上 `npm run test` 也全绿，两代行为一致。

**决策 (c)：透传 `renderFactorySlot`，但不消费 `contextMenu.button` 工厂**（Issues #50 建议 1 明文允许的路径之一）：

1. 本包的安装形态把宿主 `ui-workspace` **整包 disable**（`cordis.patch.yml` 只有 insert 本包 + `ui-workspace` `disabled: true` 两条）。被禁用 ⇒ 它的 apply effects 根本不执行 ⇒ 该包注册的 `workspace.rename` / `workspace.delete` 与 `session.*` 两组 `contextMenus.register` 贡献**不存在**于宿主的 `registeredKinds`；
2. rc.2 上共享工厂 `contextMenu.button` 的 definition 由 context-menu 包**恒常登记**，而 `FactoryOutlet` 只在 definition 缺失时才咨询 `options.fallback`；
3. 两条叠加：若本包消费该工厂，工厂组件对 `{kind: 'workspace'}` 与 `{kind: 'session'}` 一律 `return null`，`options.fallback` 又**救不回来**，分组行与会话行的「…」触发器整体消失。这是**确定性回归**，不是概率性风险；
4. 即便补齐 kind，共享菜单的内容也是宿主 `contextMenus` 贡献集合，不含本包自带的行内 Menu 与私有槽 `sidebar.workspaces.session.menu.item` 语义（pin / rename / fork / archive / session-id）。

所以本包**收下并透传** `renderFactorySlot`（类型面 + props 四条边，contract 里保留 `SlotFactoryMap['contextMenu.button']` 的结构性镜像声明），行上继续自绘 Menu。行为面两代逐像素一致。看守分两份：`tests/factory-threading.client.spec.tsx`（8 例，运行时：透传到位、工厂一次都没被调用、菜单仍是本地面）与 `tests/factory-threading.node.test.mjs`（4 例，锁已提交产物 `lib/types/`：`PropsRenderFactories` 还在组合里、`contextMenu.button` 仍声明、行组件带 prop 且产物 JS 里 `renderFactorySlot(` 调用只出现在 toast）。

**类型面真验记录**（两轮都用同一套一次性隔离流程，仓库用 `pnpm`；事后完整还原）：

隔离流程（两轮相同）：`package.json` 的 devDependencies 里 26 个 `@deepseek-ai/dsh-*` 临时改 `0.2.2-rc.2`。`@deepseek-ai/cordis`（`~4.1.0`）与 `@deepseek-ai/schemastery`（`~3.19.0`）**不动**：rc.2 线宿主包声明的仍是 cordis `~4.1.0`，没有换代，跟随会引入无关变量。一次 `pnpm install --no-frozen-lockfile` 装全，解析干净（`npm ls` 确认 `dsh-client-ui-workspace` / `-slots` / `-renderer` / `-primitives` 等全部落到 rc.2）。

**第 1 轮（2026-11-12，发现）**：

1. `npm run types` → 非零退出（复跑 `npx tsc -p tsconfig.json` 实测退出码 2），1 条错误，原文：`src/client/WorkspacePicker.tsx(200,9): error TS2375: Type '{ … getAnchorRect: () => DOMRect | null; … }' is not assignable to type 'IntrinsicAttributes & { open: boolean; contextual?: boolean; isExternalTrigger?: … }' … Property 'getAnchorRect' does not exist on type 'IntrinsicAttributes & …'`；
2. `node --test tests/*.node.test.mjs` → 64 例：57 通过 / 7 红。其中**真红 1 处 = `tests/host-pending-kinds.node.test.mjs` 3 例**，原文：`宿主契约解析失败：VISIBLE_PENDING_KIND 不匹配 —— `visiblePendingKind` 这个名字还在，但它不再是 `function visiblePendingKind(…) { switch (…) { … } }` 这个形状。`（另两条是该守卫自带的反例用例：「这份反例没改成 —— case 的写法变了，先改守卫」「这份反例没改成 —— 宿主的 bundle 形状变了，先改守卫」）；其余 4 条红与 rc.2 无关：`artifacts`「包依赖与 DSH 0.2.2-rc.1 基线一致」与 `version-line`「开发依赖线必须等于宿主线」本来就锁着基线号与宿主 CLI 版本，临时改线必然红；`readme-facts`「版本徽章」是当时的既有红（`0.5.3` 对 `0.5.4`），同文件「用例数」在内层 `node --test` 非零时拿不到 `# tests` 汇总，属级联；
3. `npx vitest run` → 15 文件 / 199 例全绿（退出码 0），含 `factory-threading.client.spec.tsx` 8 例。

**第 2 轮（同日，A / B 修复后复验）**：

1. `npm run types` → **退出码 0，零输出，全绿**（A 的锚定双穿生效；rc.2 的 `Menu` 类型面下 `exactOptionalPropertyTypes` 也不再报错）；
2. `node --test tests/*.node.test.mjs` → **66 例：63 通过 / 3 红**，3 红全是必然项：`artifacts`「包依赖与 DSH 0.2.2-rc.1 基线一致」、`version-line`「开发依赖线必须等于宿主线」（这两条守卫锁的就是基线号与宿主 CLI 版本，临时改线必红），以及 `readme-facts`「用例数」——内层 `node --test` 因前两条非零退出而拿不到 `# tests` 汇总，属级联，原文：`AssertionError [ERR_ASSERTION]: node --test 没能给出 # tests 汇总，本条看守失去依据`。**第 1 轮的两处真红全部消失**：`host-pending-kinds` 单跑 **6 例全绿**（含新增的「每种真产物形状都解析出同一个 kind 集合（rc.1 多行双引号 / rc.2 单行反引号）」与「锁定版 bundle 上的反例同样必须失配（样本与真产物不能脱节）」），`readme-facts`「版本徽章」绿；
3. `npx vitest run` → **15 文件 / 199 例全绿**（退出码 0），与第 1 轮一致；
4. 还原：`git checkout -- package.json pnpm-lock.yaml && pnpm install --frozen-lockfile`，`git status` 只剩代码 / 文档改动与 `lib/` 产物，且 `lib/` 全部 167 个文件与隔离前**逐字节相同**（真验没有把 rc.2 的产物形态带回来）。附带一笔：`pnpm@12` 会在首次 install 时生成一份未跟踪的 `pnpm-workspace.yaml`（内容是 `minimumReleaseAgeExclude` 列出整批 rc.2 包），它不属于仓库文件，删掉即可；
5. 还原线上复跑 `npm run test`：node **66** / vitest **199**，`readme-facts` 按第 3 步的数字同步后全绿。

**差异明示**（README 兼容性段同步的就是这三句）：

1. 其它插件经宿主**共享 context-menu 体系**登记的贡献 —— `contextMenus.register` 的动作、`contextMenu.content` 自定义内容、`contextMenu.button` 工厂 occurrence —— **不会出现在本包的分组行与会话行菜单里**；
2. 经 `sidebar.workspaces.session.menu.item` 槽注册的菜单项在本包的行菜单里**照常出现**（本包渲染的就是这个槽）；
3. 差异只在 `0.2.2-rc.2` 一代显形（rc.1 没有这个工厂，调用只会拿到 fallback）。**完整迁移到共享菜单体系是后续可选项**：那要先把 pin / rename / fork / archive / session-id 迁成 `contextMenus.register` 贡献、补上被 disable 的官方包留下的 kind 空洞、行上挂 `useContextMenu().getTriggerProps`，再切工厂按钮，届时 null 门与内容源才同时成立。

### 0.3.0 换线记录（2026-12-14，Issues #56）

**结论先行**：`0.3.0-rc.1` 是 npm 的 `next`（`latest` 仍是 `0.2.2-rc.5`），本包放开上界接住它，
**代码适配只有一处**，其余全是声明面。任务书（Issues #56）判「代码零适配」，那句话对**投影面**
成立、对**类型面**不成立 —— 下面第 2 条就是它漏掉的那处。

**内核现状**（2026-12-14 实测 `npm view @deepseek-ai/dsh dist-tags` 与逐包 `npm view`）：

```
latest = 0.2.2-rc.5    next = 0.3.0-rc.1    alpha = 0.3.0-alpha.1
```

`0.2.3` 线只发到 `alpha.4` 就被整体改叫 `0.3.0`，所以 `<0.2.3-0` 这个上界挡住的不是"下一版"
而是**一条被跳过的线** —— 这正是必须显式追加 `|| >=0.3.0-rc.1 <0.4.0-0` 的原因。
`0.3.0-rc.1` 相对 `0.2.2-rc.5` 的依赖面 91 → 99 个包（新增 10、移除 2）。

#### 1 · 声明面（唯一的破坏点是上界）

`engines.dsh` 追加 `|| >=0.3.0-rc.1 <0.4.0-0`，12 条 peer 追加 `|| ^0.3.0-rc.1`。
两串都改由 `scripts/cross-kernel/generations.mjs` 推导（见「兼容声明为什么长这样」）。

cordis 与 schemastery 跟着内核走，但**两个方向的取值不同**，别当成笔误统一掉：

| 位置 | 值 | 为什么 |
|---|---|---|
| `peerDependencies['@deepseek-ai/cordis']` | `^4.1.0` | peer 的职责是**别造出两份 cordis 实例**。cordis 是 `PLATFORM_MODULES` 之一，运行期由宿主模块表提供，所以 peer 要的是下界：`^4.1.0` 同时干净地覆盖 0.2.2 线的 4.1.0 与 0.3.0 线的 4.2.0，两条线都不触发 `Conflicting peer dependency` |
| `devDependencies['@deepseek-ai/cordis']` | `~4.2.0` | 开发依赖的职责正相反：它是 `tsc` 看见的那一份，必须等于本仓要对齐的那一代内核所用的版本 |
| `dependencies` / `devDependencies` 的 schemastery | `~3.20.0` | 本包唯一的真依赖，随内核走。实测 3.19.0 与 3.20.0 的 `lib/` 与 `src/` **逐字节相同**（只有 package.json 不同），本包只用到 `Schema.object` / `.boolean()` / `.number()` / `.default()`，两代都在 —— 零 API 风险 |

⚠️ **schemastery 的版本必须与内核线一致，否则 `tsc` 报 TS2742**。实测两个方向都验过：
仓库声明 `~3.19.0` 而宿主包用 `~3.20.0` 时，`src/index.ts` 的 `Config` 推断类型指到嵌套那一份，
`error TS2742: The inferred type of 'Config' cannot be named without a reference to
'.pnpm/@deepseek-ai+schemastery@3.20.0/…'`；反过来声明 `~3.20.0` 而矩阵 worktree 里的宿主包是
`~3.19.0` 时同样报。也就是说**一份 manifest 服务两条线时，总有一条线的类型面会撞上它** ——
见下面第 4 条的处置。

#### 2 · 代码适配：Session 状态表换了宿主包

`SessionStatusSnapshot` / `useSessionStatus` 在 0.3.0 从 `dsh-client-ui-session/client` 拆到新包
`@deepseek-ai/dsh-client-ui-session-status/client`，而**后者只在 0.3.0-alpha.1 起发布**
（`0.2.1-rc.2` / `0.2.2-rc.1` / `0.2.2-rc.5` 三棵实测树里都没有）。两头直接 import 都堵：

- import 新包 → 0.2.x 的类型面断（`Cannot find module`）；
- import 旧包 → 0.3.0 断（`has no exported member 'SessionStatusSnapshot'`，实测 9 条红）。

处置照本仓已有先例（`ConfigFormsLike`、`plugin-manager-slot.d.ts`）：**按结构声明而不导入该包**。
新增 [`src/client/session-status.ts`](../src/client/session-status.ts)，只声明本包读得到的三个字段
（`running` / `pendingInteraction` / `completionUnread`），两代通吃且不新增依赖。
`lib/client.js` 与 `lib/index.js` **逐字节不变**（类型导入被抹掉），变的只有 `.d.ts`。

⚠️ 这份声明是本次适配唯一会**静默**坏掉的地方，边界写在它的头注释里。已经存在的漏读实例：
0.3.0 的 `SessionStatus` 多了 `completionFailed`（「未读完成以执行错误收尾」），本包至今没读 ——
**不是缺陷，是未实现**。要跟上就在 `HostSessionStatus` 加字段、在 `tree.ts` 的 `sessionNode` 里
消费，并同步 `docs/facet-protocol.md` 的状态口径。

#### 3 · 验证

| 面 | 手段 | 结果 |
|---|---|---|
| 门禁 gate | 每代自己的 `evaluatePluginCompatibility`（`includePrerelease: true`）+ 用 `0.2.2-rc.5` 的 app-boot 复判 | `0.2.1-rc.2` / `0.2.2-rc.5` / `0.3.0-rc.1` 三代**全过** |
| 类型 type | `devkit/matrix.mjs --steps typecheck`（worktree 里把 38 个宿主范围改写成目标代次后跑 `tsc`） | `0.3.0-rc.1` 绿；两条 0.2.x 线见下面第 4 条 |
| 用例 | `npm run test:node` + `npx vitest run` | node **65/66**、vitest **15 文件 / 199 例全绿** |
| 真 GUI | 隔离实例 + Playwright（见下「0.3.0-rc.1 的真 GUI 验收」） | **PASS**，控制台零错误 |

唯一那条 node 红是 `version-line` 第 4 条（开发依赖线 `0.3.0-rc.1` ≠ 当时本机宿主 `0.2.2-rc.5`），
与升线前那条红同源。CI 注入 `DSH_RUNTIME_VERSION: "0.3.0-rc.1"`、矩阵注入被测代次后为绿。
**那条红后来自己消失了** —— 宿主的 `latest` 移到了 `0.3.0-rc.1`，本机 `dsh --version` 也是它，
当前 `npm test` 全绿；见上节「开发依赖线曾是…」那段末尾的后续说明。

#### 3b · `0.3.0-rc.1` 的真 GUI 验收（2026-12-14）

`devkit/instance.mjs create --plugin <worktree> --dsh 0.3.0-rc.1` 起隔离实例
（`DSH_HOME=/home/wujue/dsh-instances/0.3.0-rc.1`，profile `dev`，端口 3111，插件**实体副本**
所以宿主包全部解析到该代自己的树），`check` 判定「在册（2 行）｜本运行时: 通过 ｜ 参照 0.2.1+: 通过」，
再用 Playwright + Chromium 真跑。

**全部 real-gui**（真内核 + 真会话 + 真模型 DeepSeek-V4.1-Flash），逐图说明与「没验的」写在
`devkit/results/screens/2026-12-14-group-status-0.3.0/README.md`（不在本仓库内）。判据读 DOM
属性，不靠肉眼：

| 判据 | 实测 |
|---|---|
| 侧栏被本包接管 | `Workspaces` 区出现分组行与其下会话行；官方 `ui-workspace` 整行 disable |
| 分组展开 / 折叠 | `div[role="treeitem"][aria-expanded]` 在 `true` / `false` 间往返，行面照常渲染 |
| 聚合徽标 · 进行中 | `[role="img"][aria-label]` = **`1 Running`**（`title` 同值） |
| 聚合徽标 · 已完成 | 同一枚徽标 = **`1 Completed`** |
| 悬停明细卡 | `.hoverContent` / `.hoverTitle` / `.hoverPath` / `.hoverStatus` 四节点同时可见，末行「● 1 Completed」 |
| 控制台 | `console` error 与 `pageerror` 计数 **0** |

⚠️ 一条会误判的地方：**明细卡里的状态行只在分组收起时才有**（`Rows.tsx` 的
`GroupHoverContent` 收的 `status` 注释写明 "supplied only while the group is folded"）。
展开态去悬停，卡片只有标题 / 路径 / 时间三行 —— 第一轮就是这么误判成"明细卡不渲染"的。

⚠️ `renderFactorySlot` 透传链**没有**在这一轮单独取证：行上的「…」触发器在截图里存在，
但那是本包自绘的行内 Menu，不是工厂 outlet。这一面仍由
`tests/factory-threading.client.spec.tsx`（8 例，含"工厂换成被调用就抛的实现照样绿"）与
`tests/factory-threading.node.test.mjs`（4 例，锁已提交产物）看守，两者本轮全绿。

#### 4 · 一处**工具形态**造成的假红，记在这里免得下次重新查

`devkit/matrix.mjs` 的 `typecheck` 步骤在两条 0.2.x 线上报 TS2742，**不是代次不支持**：
它把 worktree 里 38 个 `@deepseek-ai/dsh-*` 范围改写成目标代次，却**不动** schemastery / cordis
（`rewritePeers` 只认 `@deepseek-ai/dsh*`），于是仓库的 `~3.20.0` 与该代宿主包的 `~3.19.0` /
`~3.18.5` 同时在树里，`Config` 的推断类型指到嵌套那一份。

对照实验（同一个 worktree，只改 schemastery 一个值）：

| worktree 里的 schemastery | 该代宿主包用的 | `tsc` |
|---|---|---|
| `~3.20.0`（仓库声明） | `~3.19.0`（0.2.2-rc.5） | **TS2742** |
| `~3.19.0` | `~3.19.0` | **绿** |
| `~3.18.5` | `~3.18.5`（0.2.1-rc.2） | **绿** |

所以**两代 0.2.x 的类型面是绿的**，红的是"仓库声明与目标代次的 schemastery 不同版"这一件事。
修在 `devkit/matrix.mjs` 里更合适（`installPeerKit` 的注释本来就写着"cordis / schemastery /
cosmokit 取目标版本树里那一份的实际版本对齐"，但那个函数是死代码，活着的 `rewritePeers` 没做）；
本轮**没改工具**，只把结论与对照实验记在这里。

#### 5 · 没验的

- **0.3.0 正式版**：`0.3.0-rc.1` 是 rc，不构成对正式版的承诺；正式版发布后要另登一条重跑。
- **0.2.2-rc.3 / rc.4 / rc.5 的真 GUI 面**：登记时只有门禁与类型面。
- **`completionFailed`**：宿主有、本包没读（见第 2 条）。
- **待审批（黄点）与外部来源图标**：0.3.0 这一轮没有制造出待审批会话，实例 profile 也只挂了
  本包一个插件（没挂 dsh-later / dsh-gitea-dispatch 这类来源）。
- **设置卡片 / 搜索 / 扁平列表 / picker 菜单锚定**：沿用 2026-11-12 那轮的结论，本轮未重跑。

### 0.3.0-rc.3 换线记录（2026-12-17）

**结论先行**：`0.3.0-rc.3` 是同元组换 rc，**声明面与代码一行没改**；花的只有「登记 + 升开发
依赖线 + 重跑」。本轮同时把 0.2.2-rc.2 之后一直欠着的**真 GUI 面**补上。

触发点是一条真红，不是巡检：`tests/version-line.node.test.mjs` 第 4 条报「开发依赖停在
`0.3.0-rc.2`，而宿主是 `0.3.0-rc.3`」（该判据要求**整号相等**）；同一轮 `readme-facts` 还报
README 徽章停在 `0.5.5`。两条都在升线当轮修掉。

| 面 | 手段 | 结果 |
|---|---|---|
| 门禁 gate | rc.2 与 rc.3 两代 app-boot 的 `evaluatePluginCompatibility` 各判 8 个代次 | `0.2.1-rc.2` … `0.3.0-rc.3`、`0.3.1` 全 pass；`0.4.0-0` 照旧 reject ⇒ **声明面未改** |
| 升级指南 | `docs/upgrade-guide/v0.3.0-rc.2/` 四条（chat 预设工具 / computer-use skill 默认 / CUA 默认开 / CUA 原生清理） | 全在 chat 与电脑操作面，不碰本包任何消费面 ⇒ 零迁移项 |
| 类型 type | rc.2 vs rc.3 的 25 个消费包 `lib/types/**/*.d.ts` 逐文件 diff | **0 处差异** |
| 契约 | `pnpm check-upstream --latest`（对 npm 已发布最高版 rc.3） | 契约一致：kind 仍是 approval / plan-review / question |
| 基线 | fork 源 `dsh-client-ui-workspace` 的 `lib/client.js` rc.2 vs rc.3 | 逐字节相同 ⇒ **无需 rebase** |
| 行为增量 | 同上两包的 `lib/client.js` | `dsh-api-remotes` 的 userQuestions 新增 `holdTimeout` / `watchTimeout`（additive，本包不消费）；`dsh-client-ui-sidebar` 只差构建版本串 |
| 用例 | `pnpm test` | node **74/74** + vitest **15 文件 / 199 例**全绿 |
| 产物 | 全量清缓存重建（`rm -rf lib/types node_modules/.cache/tsconfig.tsbuildinfo`） | 绿；`lib/client.js` 的 diff 只有内联依赖路径 rc.2/cordis4.2.0 → rc.3/cordis4.2.1 |

#### 升线时改了什么

- 台账 `KERNEL_LINES` 的 0.3.0 线 `entry` → `0.3.0-rc.3`（并修掉该条的缩进）。⚠️ 登记时把
  `entry` 的语义写进字段说明：0.3.0 线上它**不是线入口**（线入口是 `engines` 下界的
  `0.3.0-rc.1`），而是「开发依赖线末代」—— `DEV_KERNEL_VERSION` 与 `VERIFY_VERSIONS` 都由它推导。
  0.2.1 / 0.2.2 两条线上两者恰好同值，所以这个分叉以前看不见。
- 27 个 `@deepseek-ai/dsh-*` devDependencies → `0.3.0-rc.3`；CI `DSH_RUNTIME_VERSION` 同改。
- `HOST_LIB_RANGES.cordisDev` `~4.2.0` → `~4.2.1`、`schemastery` `~3.20.0` → `~3.20.1`。
  schemastery 这一抬是**修红**：rc.3 的宿主（`dsh-settings` 等）peer 要 `~3.20.1`，本包停在
  `~3.20.0` 时 pnpm 同时装两棵，`tsc` 给 `Config` 出声明报 TS2742 —— 与上面第 4 条那个假红
  同源（仓库声明与目标代次不同版），只是方向相反：那次是矩阵工具没对齐，这次是仓库声明没跟上内核。
  实测 3.20.0 与 3.20.1 的 `lib/`、`src/` 逐字节相同，零 API 风险。
- README 中英两份的版本徽章 `0.5.5` → `0.6.0`（0.6.0 发版时漏改）。

#### 真 GUI 验收（2026-12-17，内核 0.3.0-rc.3）

⚠️ **来源**：本机 `web` profile 的**真实例**（插件以 symlink 挂在本仓，内核 0.3.0-rc.3）
+ Playwright/Chromium，**不是** devkit 隔离实例 —— 本仓没有 `devkit/`。证据是 real-gui 截图，
只对这一代、这一次的输出成立。

| 判据 | 实测 |
|---|---|
| 折叠分组徽标 | `dsh-plugins` 行 `aria-expanded="false"` 后，行内 `[role="img"][aria-label="1 进行中"]` 出现（14×14） |
| 悬停明细卡 | `.hoverContent` 打开，末行聚合明细「○ 1 进行中」；标题 / 路径 / 创建时间三行照旧 |
| 插件详情页设置卡片 | 插件 → dsh-group-status：悬停明细开关、数字显示阈值（读 profile 的 `countThreshold: 4`）、「包含的组件」行、来源信息（当前版本 0.6.0）全在 |
| 控制台 | error 计数 0 |

截图在 workspace 的 `.artifacts/sessions/session-2ceb9901-ed0d-4a1b-9804-150cebb8a8a8/`
（`rc3-PASS-group-badge.png` / `rc3-PASS-hover-details.png` / `rc3-PASS-settings-card.png`，
不在本仓库内；目录里另有一份 `README.md` 说明每类图与判定）。

#### 没验的

- **0.3.0 正式版**：rc.3 仍是 rc，不构成对正式版的承诺；正式版发布后要另登一条重跑。
- **待审批（黄点）与外部来源图标**：这一轮没制造出待审批会话，实例 profile 的分组里也没有来源插件的会话。
- **0.2.1 / 0.2.2 两条线的真 GUI**：仍停在 2026-10-27 / 2026-11-12 那两轮。
- **`completionFailed`**：宿主有、本包没读（见 0.3.0 换线记录第 2 条）。

### 0.3.0-rc.4 换线记录（2026-12-22）

**结论先行**：这是三代里最轻的一次 —— 同元组换 rc，**升级指南一条都没有**（`upgrade-guide/`
下没有 `v0.3.0-rc.3/` 目录），声明面、代码、fork 基线全不动；只花「登记 + 升开发依赖线 + 重跑」，
外加在 rc.4 实例上复跑真 GUI 面。

| 面 | 手段 | 结果 |
|---|---|---|
| 门禁 gate | rc.3 与 rc.4 两代 app-boot 的 `evaluatePluginCompatibility` 各判 4 个代次 | `0.3.0-rc.3` / `rc.4` / `0.3.1` 全 pass，`0.4.0-0` 照旧 reject ⇒ **声明面未改** |
| 升级指南 | `docs/upgrade-guide/README.md` 的章节表 | 最新一节仍是 `v0.3.0-rc.2` ⇒ rc.3 → rc.4 **零迁移项** |
| 类型 type | rc.3 vs rc.4 的 25 个消费包 `lib/types/**/*.d.ts` 逐文件 diff | **0 处差异**（含只在 devDependencies 里的 `dsh-client-store` / `dsh-client-test-runtime`，经 npm tarball 比对） |
| 基线 | fork 源 `dsh-client-ui-workspace` 的 `lib/client.js` | 逐字节相同 ⇒ **无需 rebase** |
| 行为增量 | 14 个 client/api 包的 `lib/client.js` | 唯一差异在 `dsh-client-ui-sidebar`，且只是构建版本串 `0.3.0-rc.3-4dc8703` → `0.3.0-rc.4-63fc956` |
| 宿主库声明 | rc.4 的 cordis / schemastery | 仍是 `~4.2.1` / `~3.20.1` ⇒ `HOST_LIB_RANGES` 不动 |
| 契约 | `pnpm check-upstream --latest`（对 npm 已发布最高版 rc.4） | 契约一致：kind 仍是 approval / plan-review / question |
| 用例 | `pnpm test` | node **74/74** + vitest **15 文件 / 199 例**全绿 |

#### 升线时改了什么

- 台账 `KERNEL_LINES` 的 0.3.0 线 `entry` → `0.3.0-rc.4`（`DEV_KERNEL_VERSION` 由它推导）。
- 27 个 `@deepseek-ai/dsh-*` devDependencies → `0.3.0-rc.4`；CI `DSH_RUNTIME_VERSION` 同改。
- 其余一行没动：cordis / schemastery 范围、`engines.dsh`、12 条 peer、`cordis.patch.yml`。

#### 真 GUI 复跑（2026-12-22，内核 0.3.0-rc.4）

本机 `web` profile 的真实例（当日 09:37 以 `@deepseek-ai/dsh@latest` 重启，即 rc.4）+ Playwright：
折叠的 `dsh-plugins` 行徽标 `aria-label="2 进行中"`、悬停卡末行聚合明细「○ 2 进行中」，
与 rc.3 那轮同形。截图 `rc4-PASS-group-badge.png` / `rc4-PASS-hover-details.png`，
在 workspace 的 `.artifacts/sessions/session-2ceb9901-…/`（不在本仓库内）。

#### 没验的

与 rc.3 那轮相同：0.3.0 正式版；待审批（黄点）与外部来源图标；0.2.1 / 0.2.2 两线的真 GUI；
`completionFailed`。设置卡片这一轮没重截（rc.3 那轮已判过，且本包代码未动）。

### 0.4.0-alpha.1 换线记录（2026-12-25，Gitea #69）

**结论先行**：第一次**换线**（0.3.x 之后的第一条新线）。npm `alpha` 指向它（`latest` 仍是
`0.3.0-rc.4`、`next` 是 `0.3.0-rc.5`）；semver 里 `0.4.0-alpha.1 > 0.4.0-0`，旧顶段
`<0.4.0-0` 恰好把 0.4 线的第一个预发布关在门外 —— `engines-coverage` 看守先红（「已发布
最高版」被拒），与 dsh-later #17 同形。与前四次同元组换 rc 不同，这轮**声明面也动**：
`engines.dsh` 与 12 条 peer 各增一条 clause、`HOST_LIB_RANGES` 三值随宿主抬、新增
`pnpm sync:peers` 机械推导。**`src/` 一行没动** —— tsc 对着新契约零错，宿主契约的三种
kind（approval / plan-review / question）与两个状态事实全部照旧。

| 面 | 手段 | 结果 |
|---|---|---|
| 声明 | `pnpm sync:peers` 由台账推导写回 `package.json` | `engines.dsh` 增 `>=0.4.0-alpha.1 <0.5.0-0`、peer 增 `^0.4.0-alpha.1`；0.3 段的 `<0.4.0-0` **不动**（清单第 2 步） |
| 门禁 | `evaluatePluginCompatibility` 判 9 个代次 | `0.4.0-alpha.1` / `0.4.0-rc.1` / `0.4.0` / `0.4.1` 全 pass；`0.4.0-0`（哨兵）/ `0.5.0-*` / `1.0.0` reject；0.3.x 补丁线照旧 pass |
| registry | npm dist-tags + `engines-coverage` 看守 | `latest`=0.3.0-rc.4 / `next`=0.3.0-rc.5 / `alpha`=0.4.0-alpha.1；latest / next / 已发布最高版全放行 —— 这条看守换线前是红的（已发布最高版 0.4.0-alpha.1 被拒），正是 issue #69 的症状 |
| 类型 | `tsc --noEmit`（27 包 + cordis `~4.2.2-alpha.3` / schemastery `~3.20.2-alpha.3`） | **零错**。0.4 线是换线（dsh-later 同日实测 381 个共有包 326 个有实质差异），但本包消费面没被改到 |
| 契约 | `pnpm check-upstream`（锁定版）与 `--latest`（npm 已发布最高版，已是 0.4.0-alpha.1） | 均判契约一致：kind 仍是 approval / plan-review / question |
| 用例 | `node --test` + `vitest run` | node **78/78** + vitest **16 文件 / 205 例**全绿 |
| 产物 | `pnpm build` | `lib/` 差异仅打包版本横幅与一条上游 JSDoc 删除（`dsh-util-workspace-path` 模块注释），无行为差异 |

#### 换线时改了什么

- 台账 `KERNEL_LINES` 追加第四条线：`entry: '0.4.0-alpha.1'`、
  `engines: '>=0.4.0-alpha.1 <0.5.0-0'`、`peer: '^0.4.0-alpha.1'`（`DEV_KERNEL_VERSION` 由它推导）。
- `HOST_LIB_RANGES` 三值全动：`cordisPeer: '^4.1.0 || ^4.2.2-alpha.3'`（默认口径 semver 里
  `^4.1.0` 盖不住 `4.2.2-alpha.3`，实测 `satisfies === false`；不并第二条，0.4 宿主会多一棵
  嵌套 cordis）、`cordisDev: '~4.2.2-alpha.3'`、`schemastery: '~3.20.2-alpha.3'`（实测
  `~3.20.1` 不满足 `3.20.2-alpha.3`，不抬会装两棵并复发 TS2742）。
- 27 枚 `@deepseek-ai/dsh-*` devDependencies → `0.4.0-alpha.1`；CI `DSH_RUNTIME_VERSION` 同改。
- `declaration-ceiling` 的 `PINNED_CEILING` `0.4.0-0` → `0.5.0-0`，探针与三条注入重定向
  （③ 改为「顶段缩回 `<0.4.1-0` ⇒ `0.4.1` 从 pass 变 reject」）。
- dev 线的精确版本**不**由 `sync:peers` 代改（缺失或范围串才写）：那是显式决策，忘了改
  `artifacts` / `version-line` 会红。

#### `0.4.0-0` 哨兵落在接缝里

0.3 段的 `<0.4.0-0` 与 0.4 段的 `>=0.4.0-alpha.1` 都不收 `0.4.0-0` 本身：数值标识符排在
字母标识符之前，`0.4.0-0 < 0.4.0-alpha.1`。这是有意的 —— 挡的是哨兵值，不是代次（npm
从未发布过 `0.4.0-0`；0.4 线第一个可发布版本是 `0.4.0-alpha.1`）。`declaration-ceiling`
的 `GATE_REJECT` 里留着它并附了注释。

#### 真 GUI（2026-12-25，部分通过）

`devkit/instance.mjs create --plugin <worktree> --dsh 0.4.0-alpha.1`（端口 3191，插件实体副本，
宿主包全解析到该代自己的树）：`check` 判「在册（2 行）｜本运行时: 通过 ｜参照 0.2.1+: 通过」。
Playwright 实测：

| 判据 | 实测 |
|---|---|
| 侧栏被本包接管 | 分组行与会话行是本包 `Rows.tsx` 的 fork 行（`projectRow` + 本包词典键 `actions.workspace.aria` / `actions.newSession.aria`） |
| 分组展开 / 折叠 | `aria-expanded` 在 `true` / `false` 间往返，会话行随之显隐 |
| 会话与轮次生命周期 | 建会话、发消息、轮次执行与失败渲染（Failed + QUOTA 提示）全部正常 |
| 控制台 | `console` error 计数 **0** |

截图 `0.4.0-alpha.1-gui-fork-rows.png` 在 workspace 的
`.artifacts/sessions/session-ba1f041e-…/`（不在本仓库内）。

#### 没验的

**徽标聚合与悬停明细卡**：账号配额当日耗尽（四轮全 `Request quota exhausted`，含第一轮），
没有「进行中 / 已完成」的会话可聚合，§3b 的 `1 Running` / `1 Completed` 与明细卡状态行
判不了。配额恢复后按「0.3.0 换线记录」§3b 同口径补跑（收起分组读
`[role="img"][aria-label]`，悬停读 `.hoverContent` 四节点）。声明面与看守面都齐了，
欠的只是这一面真 GUI。

### 0.4.0-rc.2 换线记录（2026-12-30）

**结论先行**：同线 rc 抬，`engines.dsh` 与 12 条 peer 照旧不动；但这一代**不是零迁移代** ——
类型面整体移动，tsc 四条红全是官方改名/搬家，修完四面重跑、真 GUI 复核。

| 面 | 手段 | 结果 |
|---|---|---|
| 门禁 gate | rc.2 app-boot 的 `evaluatePluginCompatibility` | `0.4.0-alpha.1` / `rc.1` / `rc.2` / `0.4.0` 全 pass，`0.5.0-0` 照旧 reject ⇒ 声明面未改 |
| 升级指南 | v0.4.0-alpha.1→alpha.3 三节 | 合计约二十条；唯一可能命中本包的是 cordis 关联服务键 `.`→`:`，而新 cordis 有无告警兼容层（P19）、旧键仍可解析 ⇒ **inject 保持 `.` 形态**（老线的 cordis 不认 `:`，改了反而让 0.2/0.3 线停摆）；迁移推迟到兼容层移除 |
| 类型 type | rc.2 契约下 `tsc` | **四条红，全是改名/搬家**：`SessionSearchResultItem`→`SessionSearchItem`（tree.ts / browser-shared.ts / slots.ts）；`ISessions.search`→`searchStream`（流式帧）⇒ 适配器在 `searchSessions` 里收 matches 帧、保持 settled 的 `{ items, hasMore }` 契约，列表体一行没动 |
| 宿主库 | rc.2 的声明 | cordis `~4.3.0`、schemastery `~3.21.0`（此前 `~4.2.2-alpha.3` / `~3.20.2-alpha.3`）⇒ `HOST_LIB_RANGES` 跟随，cordisPeer 并上 `|| ^4.3.0`；install 后仓库只剩一棵树 |
| fork 基线 | 官方 rc.2 产物抽查 | 槽位名、read-state 注册（order 250）、搜索契约都在；无需 rebase |
| 用例 | `pnpm test` | node **78/78** + vitest **16 文件 / 205 例**全绿 |

#### 升线时改了什么

- 台账 0.4 线 `entry` → `0.4.0-rc.2`；27 枚宿主 dev 与 CI `DSH_RUNTIME_VERSION` 同改。
- `HOST_LIB_RANGES`：`cordisPeer '^4.1.0 || ^4.2.2-alpha.3 || ^4.3.0'`、`cordisDev '~4.3.0'`、`schemastery '~3.21.0'`。
- `src/client/index.ts`：`searchSessions` 改收 `sessions.searchStream` 的帧；类型名 `SessionSearchItem`。
- README 中英 DSH 徽章 → `0.2.1-rc.2 → 0.4.0-rc.2`（看守 `readme-facts` 要求徽章等于台账首末代）。

#### 真 GUI 复核（2026-12-30，内核 0.4.0-rc.2）

本机 `web` profile 真实例（当日 16:27 以 rc.2 启动）+ Playwright：行菜单实测为
置顶 / 重命名 / **标为未读** / 分叉 / 归档 / 复制 Session ID（read-state 仍在 order 250），
控制台零错误。折叠徽标这一轮没亮 —— 分组里恰无进行中/未读会话，不是缺陷（徽标判据是
活状态；判据本身在 rc.4 那轮已取证）。截图 `rc2-session-menu.png` 在 workspace 的
`.artifacts/sessions/session-2ceb9901-…/`（不在本仓库内）。

#### 没验的

- **0.4.0 正式版**：rc.2 仍是 rc；正式版发布后另登一条重跑。
- **待审批（黄点）与外部来源图标**：与前几轮同。
- **`:` 形态服务键**：保持 `.` 直到 cordis 兼容层移除；移除时 inject 要一次改完
  （`remote:directoryPicker`、`uiSession:sessionStatus`），看守不在，靠这条记录提醒。

## 验证

1. 找一个有进行中 / 待审批会话的分组 → 收起 → 文件夹名后出现徽标；
2. 悬停文件夹行 → 明细行出现，文案与徽标 `aria-label` 一致；
3. 展开分组 → 徽标消失，子行自带状态；
4. 组内有定时任务 / 等待评审时，徽标各多一枚图标，且明细与 `aria-label` 带上 `#PR` 与剩余时长；等待窗口到期后 `aria-label` 换成该来源的超窗文案（当前是「已超窗，仍在等待」），**徽标不闪动**（`pulse: false` 由来源声明，与 dsh-gitea-dispatch 那条会话行的静止图标同一口径）。⚠️ **别在这里核对形状与颜色**：图标由来源自己的 `renderIcon` 交出，形状还跟随该插件自己的风格档位（dsh-gitea-dispatch 的 `waitingIconStyle` 三档），本插件无权决定，写死成"时钟/沙漏"的清单会指着一个不存在的形状验收；
5. 临时卸掉 dsh-later / dsh-gitea-dispatch → 图标消失但**不报错**、不空转；本插件的设置卡片上**不应出现**任何提供方名字或它的图标名（回归用例：`tests/badge-settings-card.client.spec.tsx`）；
6. 提供方缺席（未安装 / 未启用）时它那份 `fold` 根本不在登记面上，徽标少一项、其余照常（`tests/group-status.client.spec.ts` 与 `tests/facets.node.test.mjs` 锁住）；
7. **设置项**：侧栏 **插件** → dsh-group-status（bundle 详情页，描述与「包含的组件」之间）→ 卡片分 3 个 section（折叠徽标 **3** 个开关，顺序与徽标画点一致：待审批 → 进行中 → 已完成 / 悬停明细 1 个开关 / 数字显示 1 个数字）→ 关掉某个开关 → 保存 → 对应档位的点从徽标与悬停明细中消失、数字相应减少；再打开 → 回来。**外部来源在这一页没有开关**（显隐归来源自己：不注册就是不显示）。改完**无需刷新**；刷新页面后设置仍在（宿主把它写进 profile patch 的 `dsh-group-status` 条目 `config`）。表单外观应与「插件 → 官方 → 子智能体」同款：section 标题 13px/600、开关行 label 左 + switch 右、说明 12px 次级灰度、保存按钮在内容列左缘（官方 `SettingsForm` 的定位）；
8. **设置面缺失时**（把 `Config` 临时去掉再构建）→ 插件照常加载，徽标按默认「显示已完成」；console 无 `cannot get property … without inject` 一类报错；
9. 浏览器 console 无本插件错误；
10. 中 / 英界面语言切换后文案跟随。
11. 会话行的 `...` 菜单末尾有「复制 Session ID」；点击后菜单关闭，成功与失败各出现一次全局提示，且不会打开会话或加载历史。
12. 组内第 6 条之后的会话进入水位线规则：运行中、子智能体运行中、等待用户、未读完成、当前打开或搜索揭示的会话自动抬高水位线；折叠父组或列表卸载时水位线回落，不写入持久化 store。
13. 无权限 Peer 不显示 fork 菜单项；有权限但源会话需要迁移时，菜单提示提供「打开原会话」，只导航、不自动重试 fork。快捷键失败通过共享 `workspace.toast` 显示，不再由 `WorkspaceBrowser` 自己挂旧 Toast。

## 回滚

```sh
dsh plugin --profile web remove dsh-group-status
# 两条补丁一起撤，官方行自动回来；重启 dsh web 生效
```

## 真 GUI 验收记录（2026-11-11，内核 0.2.2-rc.1）

发布面收紧（Issues #47）与内核线升到 `0.2.2-rc.1` 之后，按跨内核验收的口径补了一轮真 GUI 回归。
环境是**隔离**的：临时 `DSH_HOME`、插件走 tarball 实体副本（56 个文件）、独立安装的
`@deepseek-ai/dsh@0.2.2-rc.1` 依赖树（`pi-ai@1.5.2` 配套），全程冷启动。真实 `~/.dsh` 零写入。

| 面 | 结果 | 判据 |
|---|---|---|
| 装配 | ✅ | 服务端 `apply called`；`__DSH_BOOT__.entries` 的 73 条含 `dsh-group-status` |
| client 解析 | ✅ | `missed the module table` / `cannot resolve` / `Failed to load plugins` 均 0 次 |
| inject | ✅ | `pending (waiting for service)` 0 次 |
| 徽标出现 | ✅ | 会话执行 `Bash: Sleep 120s` 期间，分组行 `aria-label="1 Running"`，行尾环形转圈 |
| 悬停明细 | ✅ | tooltip 显示 `1 Running`，与徽标文案一致 |
| 徽标消失 | ✅ | 任务完成（`1 turns 2 steps`）后徽标撤下 |
| 设置卡片 / 会话行菜单 | **未判定** | 本轮未点验（这两块不在 #47 的改动面内，由 spec 看守） |

**这一轮踩过的坑，写下来省下一次**：

1. **`llm-pi-ai` 有两份副本**（内核树与 profile 各一份）。给「不被加载的那份」加探针，会得出
   「apply 从未被调用」的假结论。要探针，先 `createRequire(profile/...).resolve(pkg)` 确认实际加载路径。
2. **默认模型不在 provider 的直觉位置**：`agent-default-model` 的默认值曾是
   `provider: deepseek-official`。同一个模型名（`DeepSeek-V4.1-Flash`）在多 provider 下都存在时，
   请求会落到默认那家——看起来像「配置没生效」，实际是**默认模型没换**。
   `model.id` / `baseUrl` / `provider` 三者一起打出来，比读 YAML 快得多。
3. **`pgrep -f "port 3199"` 会抓到外层 shell 而不是 dsh 进程**，据此判断「`DSH_HOME` 被覆盖、
   隔离失效」是误判。核对隔离要 `tr '\0' '\n' < /proc/<pid>/environ | grep DSH_HOME`，
   并且先确认 `<pid>` 是那棵树里的 `node .../bin/dsh`。
4. **杀进程别用 `pgrep ... | xargs kill`**：匹配到自己的 shell 时会把整个命令带崩，
   表现为「服务没起来、日志文件不存在」——很容易被当成插件问题。

## 真 GUI 验收记录（2026-11-12，内核 0.2.2-rc.2 为主、rc.1 对照）

PR #51（Issues #50 的 renderFactorySlot 对齐 + 两处 rc.2 真漂移修复）合并进 `main`（`b610ed2`）后，
按跨内核验收口径补了这轮真 GUI。环境**隔离**：`devkit/instance.mjs` 实例（临时 `DSH_HOME`、插件走
实体副本且 `lib/client.js` 与仓内 md5 逐字节一致、`@deepseek-ai` 整目录软链到被测版本树、凭据软链），
全程冷启动；实例 profile 补了与 web profile 同款 `llm-pi-ai` provider 块（默认模型 qoder-route/qfmodel），
否则会撞 deepseek 侧额度耗尽（`Request quota exhausted` 是**环境**，不是插件——首轮就把它误读过一次，
判据必须先证「状态源真的处于该状态」再断言徽标）。真实 `~/.dsh` 越界自检：实例 9 个会话 id 与真实
1082 个会话目录**交集 0**。

| 面 | rc.2 | 判据（real-gui 截图在 `devkit/results/screens/2026-11-12-group-status-gui/`，含逐图 README） |
|---|---|---|
| 门禁 | ✅ | `instance.mjs check` 两代「本运行时: 通过 \| 参照 0.2.1+: 通过」；`devkit/verify.mjs` 期望表 rc.1/rc.2 均绿（gate/host/client 三面） |
| 冷启动装配 | ✅ | 宿主日志 `[dsh-group-status] apply called; artifact mtime=…`（横幅自证）；client 解析/inject pending 0 次 |
| 徽标·进行中 | ✅ | Bash `sleep` 真跑期间收起分组行 `aria-label="1 Running"` + 环形转圈（`rc2-running-badge.png`）；rc.1 对照 2.5s 内出徽标（`rc1-running-badge.png`） |
| 徽标·已完成 | ✅ | 完成且未读：收起分组行绿点 + 悬停明细「● 1 Completed」与徽标同帧一致（`rc2-completed-tooltip.png`） |
| 徽标·待审批 | ✅ | 越权写触发宿主 `Allow once` 交互挂起时，收起分组行 `aria-label="1 Waiting for approval"`（`rc2-approval-badge.png`）；批准后会话恢复、徽标撤下 |
| 徽标撤下 | ✅ | 已读 + 空闲后徽标消失（观察于 running→完成→已读全过程） |
| picker 菜单锚定（修复 A 运行时面） | ✅ | hero workspace picker 菜单 trigger (x=473, bottom=435) → menu (x=473, y=439)，4px 下挂（`rc2-picker-menu-anchored.png`）；rc.1 的 `getAnchorRect` 座位同锚定（`rc1-picker-menu-anchored.png`） |
| 本地 kebab 语义（决策 (c) 保护面） | ✅ | 会话行「…」出 Pin/Rename/Fork/Archive/Copy Session ID 五条（`rc2-session-kebab.png`）；分组行「…」出 Rename/Delete（`rc2-group-kebab.png`），删除二次确认走通 |
| 视图菜单 / 扁平列表 / 搜索 | ✅ | Group by/Order by/Filter 全渲染；「In one list」4 行扁平（`rc2-flat-list.png`）；搜索命中带分组名、无匹配「No matching sessions」（`rc2-search-miss.png`） |
| 设置卡片 | ✅ | Plugins 面板出现本包卡片与中文描述，展开含徽标/悬停设置字段（`rc2-settings-card*.png`）——2026-11-11 那轮的「未判定」本轮判定通过 |

**未判定面（如实）**：定时任务聚合、归档过滤、多账号排序本轮未点验（spec 看守面覆盖）；
rc.2 上其它插件经共享 context-menu 体系注册的贡献不出现在本包行菜单——这是决策 (c) 的**声明差异**，
不是缺陷（见上文逐符号核对与差异明示）。

**环境噪音记录**：rc.1 控制台 1 条 404（`/open-in-app/icon/filemanager`，宿主端点探针，非本插件路由）；
rc.1 devkit 实例 profile 缺 `agent-default-model` 行（生成物差异），模型需手选。

## 已知限制

- 本包 vendored 上游源码，不是公共 API 消费方：上游重构时 rebase 成本可能不止「重新施加 25 条」。
- 设置卡片依赖宿主的 `configForms.whileServed`（0.1.7 settings rewrite 一代，`0.2.1-rc.2` 仍在）。更早一代拿不到它时只跳过插件页卡片，折叠徽标读取设置面与其余功能不受影响。
- 聚合计数与展开态共用同一份派生，超大分组（数百会话）每次状态变更多一次全量 traverse，与展开渲染同量级。
- 定时任务按「组内有」计 1，不按任务条数累计，也不占 hover 明细行。
