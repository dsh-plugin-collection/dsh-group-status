# 更新日志

本文件记录面向使用者的重要变更。细粒度提交历史见 git log。

文中 `Issues #NN` 指向本项目内部 Gitea 跟踪器上的条目（该跟踪器不对外，故不附链接）。

## 未发布

### 变更

- **chore** 开发依赖线升到 `0.4.0-rc.2`（npm `latest` / `next`）。**不是零迁移代**：类型面整体
  移动，四条 tsc 红全是官方改名/搬家（`SessionSearchResultItem`→`SessionSearchItem`；
  `ISessions.search`→流式 `searchStream`，适配器收帧、保持 settled 契约，列表体未动）。
  宿主库声明抬到 cordis `~4.3.0`、schemastery `~3.21.0`（`HOST_LIB_RANGES` 跟随，cordisPeer
  并上 `|| ^4.3.0`）。cordis 关联服务键 `.`→`:` 的改动命中本包，但新 cordis 有无告警兼容层、
  旧键仍可解析，而老线 cordis 不认 `:` —— inject 保持 `.` 形态，迁移推迟到兼容层移除。
  README 中英 DSH 徽章同步为 `0.2.1-rc.2 → 0.4.0-rc.2`。node 78/78 + vitest 205 例全绿；
  真 GUI 在 rc.2 实例复核 read-state 菜单与控制台零错误。见 `docs/upgrading.md`
  「0.4.0-rc.2 换线记录」。

- **chore** **换线登记 `0.4.0-alpha.1`：顶段上界抬到 `<0.5.0-0`，peer 改由代次台账机械推导**（Gitea #69）。npm `alpha` 通道指向 `0.4.0-alpha.1`（`latest` 仍是 `0.3.0-rc.4`、`next` 是 `0.3.0-rc.5`），而 semver 里 `0.4.0-alpha.1 > 0.4.0-0`，旧顶段恰好把 0.4 线的第一个预发布关在门外 —— `engines-coverage` 看守先红（「已发布最高版被拒」）。按 `docs/upgrading.md` 的换线清单执行：`engines.dsh` 追加 `>=0.4.0-alpha.1 <0.5.0-0`（0.3 段的 `<0.4.0-0` **不动**，清单第 2 步），12 条 peer 追加 `^0.4.0-alpha.1`，27 枚 devDependencies 与 CI 的 `DSH_RUNTIME_VERSION` 同升 `0.4.0-alpha.1`；`HOST_LIB_RANGES` 随宿主抬三值（`cordisPeer: ^4.1.0 || ^4.2.2-alpha.3`、`cordisDev: ~4.2.2-alpha.3`、`schemastery: ~3.20.2-alpha.3` —— 默认口径的 semver 里 `^4.1.0` 盖不住 `4.2.2-alpha.3`、`~3.20.1` 不满足 `3.20.2-alpha.3`，均实测）。新增 `pnpm sync:peers`：engines、12 条 peer 与 cordis / schemastery 四值全部由 `generations.mjs` 推导，「改一次要改十二处」的手抄就此关闭；dev 线的精确版本不代改（那是显式决策，忘了改 `artifacts` / `version-line` 会红）。`declaration-ceiling` 翻面（`PINNED_CEILING` `0.4.0-0` → `0.5.0-0`，探针与三条注入重定向）；`0.4.0-0` 哨兵落在两条 clause 的接缝外（数值标识符排在字母标识符前），留在 reject 并附注释。四面：tsc 零错、`node --test` 77/77、vitest 16 文件 / 205 例、`check-upstream`（离线与 `--latest`）判契约一致（kind 仍是 approval / plan-review / question）；devkit 隔离实例（`0.4.0-alpha.1`）门禁通过，fork 的分组行 / 会话行 / 展开折叠在真内核上实测。顺带修 README 中英版本徽章 `0.6.0` → `0.7.0`（0.7.0 发版时漏改，`readme-facts` 看守红）。
### English

- **chore** Development line to `0.4.0-rc.2` (npm `latest` / `next`). Not a zero-migration
  generation: the type surface moved across the board and all four tsc errors were official
  renames/moves (`SessionSearchResultItem` → `SessionSearchItem`; `ISessions.search` → the
  streamed `searchStream`, with the adapter collecting frames so the settled
  `{ items, hasMore }` contract and every list body stay untouched). Host library floors rose
  to cordis `~4.3.0` and schemastery `~3.21.0` (`HOST_LIB_RANGES` follows; the cordis peer
  union gains `|| ^4.3.0`). The cordis associated-service-key change (`.` → `:`) hits this
  package, but the new cordis keeps a warning-free compatibility layer for the old keys while
  the older lines' cordis does not know `:`, so `inject` keeps the dotted form and the
  migration is deferred until that layer is removed. README DSH badges follow to
  `0.2.1-rc.2 → 0.4.0-rc.2`. node 78/78 plus vitest 205/205 green; the real GUI re-check on
  an rc.2 instance confirms the read-state menu and a clean console. See the
  "0.4.0-rc.2 换线记录" section of `docs/upgrading.md`.

- **chore** **Register the `0.4.0-alpha.1` generation: the top ceiling widens to `<0.5.0-0`, and the peer ranges are now derived mechanically from the generation ledger** (Gitea #69). npm `alpha` points at `0.4.0-alpha.1`, and in semver `0.4.0-alpha.1 > 0.4.0-0`, so the old ceiling excluded exactly the first 0.4 prerelease — the `engines-coverage` guard went red on it first. Following the line-switch checklist: `engines.dsh` gains `>=0.4.0-alpha.1 <0.5.0-0` (the 0.3 clause keeps `<0.4.0-0`), the 12 peers gain `^0.4.0-alpha.1`, and the 27 dev dependencies plus CI `DSH_RUNTIME_VERSION` move to `0.4.0-alpha.1`; `HOST_LIB_RANGES` follows the host (cordis `~4.2.2-alpha.3`, schemastery `~3.20.2-alpha.3`, and the cordis peer union `^4.1.0 || ^4.2.2-alpha.3`, because default-semver `^4.1.0` cannot cover a `4.2.2` prerelease). New `pnpm sync:peers` derives engines, peers and the host-lib values from `generations.mjs`; the dev line's exact versions are deliberately not auto-moved. `declaration-ceiling` flips (`0.4.0-0` → `0.5.0-0`); the `0.4.0-0` sentinel stays rejected by design. Four faces green: tsc clean, `node --test` 77/77, vitest 205/205, `check-upstream` contract-consistent on both locked and latest; the isolated devkit instance admits the plugin and renders the forked rows on the real kernel. Also fixes the README version badges (`0.6.0` → `0.7.0`, missed at the 0.7.0 release).

## 0.7.0 — 2026-12-23

### 发布摘要

- **feat** **行菜单补「标为已读／标为未读」，快捷键 `session.toggleRead`**。官方 0.3.0 线有、本 fork 的内联行菜单停在 0.2 代；菜单项 order 250（重命名之后、分叉之前），归档行与无阅读服务的宿主整行让位，阅读基线未到时行可见但禁用。快捷键 Cmd/Ctrl+Shift+U（desktop 与 web 的 macOS/Windows 四键，Linux 不绑，与官方一致）。

- **chore** **开发依赖线升到 `0.3.0-rc.4`**（npm `latest` / `next`）。三代里最轻的一次：rc.3 → rc.4 没有一条升级指南，25 个消费包的 `lib/types` 逐字节相同，fork 基线也逐字节相同 ⇒ 无需 rebase；唯一行为差异是 `dsh-client-ui-sidebar` 的构建版本串。

- **test** **真 GUI 面在 `0.3.0-rc.3` 上补跑**（本机 web profile 真实例 + Playwright）：折叠分组徽标、悬停卡聚合明细行、插件详情页设置卡片三面全过，控制台零错误。0.2.2-rc.2 之后每一代都欠着的那一面，从这一代起不再欠。

### 变更

- **feat** 行菜单补「标为已读／标为未读」与 `session.toggleRead` 快捷键（对应提交 [`a7481ec`](https://github.com/dsh-plugin-collection/dsh-group-status/commit/a7481ec)）。官方
  0.3.0 线有、本 fork 的内联行菜单停在 0.2 代：菜单项 order 250（重命名之后、分叉之前），
  归档行与 0.2.x 宿主（无阅读服务）整行让位；阅读基线未到时行可见但禁用、理由进
  `disabledReason`；成功静默、失败成 `toast.readingFailed`。快捷键 Cmd/Ctrl+Shift+U
  （desktop 与 web 的 macOS/Windows 四键，Linux 不绑，与官方一致），模态或侧面板打开时
  blocked。状态表读面照本仓先例做**结构声明**（`sessionStatusService()` 探测 + 形状校验），
  不 import 只在 0.3.0 存在的 `dsh-client-ui-session-status`。
- **feat** `docs/fork-surface.md`：fork 面清单（内联/替换了官方哪些 client 面、各跟到哪代、
  怎么复核）+ compat 升级核对步骤；加 `tests/fork-surface.node.test.mjs` 看守产物面 /
  词典面 / 清单面（对应提交 [`a7481ec`](https://github.com/dsh-plugin-collection/dsh-group-status/commit/a7481ec)）。
- **chore** 开发依赖线升到 `0.3.0-rc.4`（npm `latest` / `next`）。三代里最轻的一次：
  rc.3 → rc.4 **没有一条升级指南**，25 个消费包的 `lib/types` 逐字节相同，fork 基线
  `dsh-client-ui-workspace/lib/client.js` 逐字节相同 ⇒ 无需 rebase；唯一行为差异是
  `dsh-client-ui-sidebar` 的构建版本串。cordis / schemastery 声明与 rc.3 相同，不动。
  真 GUI 面在 rc.4 实例上复跑过（折叠徽标「2 进行中」+ 悬停聚合明细行）。见 `docs/upgrading.md`
  「0.3.0-rc.4 换线记录」。
- **chore** 开发依赖线升到 `0.3.0-rc.3`（与宿主 / npm `latest`、`next` 对齐）。同元组换 rc：
  `engines.dsh` 与 12 条 peer 条款不动，只花「登记 + 重跑」（台账 `0.3.0-rc.3` 条目）；
  CI 的 `DSH_RUNTIME_VERSION` 同改。rc.2 → rc.3 的四条升级指南全在 chat 预设工具与电脑操作面，
  不碰本包消费面；25 个消费包的 `lib/types` 逐字节相同；`check-upstream --latest` 判契约一致；
  fork 基线 `dsh-client-ui-workspace/lib/client.js` 逐字节相同 ⇒ **无需 rebase**。
  唯一行为增量是 `dsh-api-remotes` 的 userQuestions 新增 `holdTimeout` / `watchTimeout`
  （additive，本包不消费）。逐面结论见 `docs/upgrading.md`「0.3.0-rc.3 换线记录」。
- **chore** **cordis / schemastery 的开发声明跟着内核抬**：`~4.2.0` → `~4.2.1`、
  `~3.20.0` → `~3.20.1`。schemastery 这一抬修掉一条真红：rc.3 的宿主 peer 要 `~3.20.1`，
  本包停在 `~3.20.0` 时 pnpm 同时装两棵，`tsc` 给 `Config` 出声明报 TS2742（与 0.3.0 换线记录
  第 4 条同源、方向相反：那次是矩阵工具没对齐，这次是仓库声明没跟上内核）。两档的 `lib/` 与
  `src/` 逐字节相同，零 API 风险。
- **fix** README 中英两份的版本徽章 `0.5.5` → `0.6.0`（0.6.0 发版时漏改，`readme-facts` 看守红）。
- **test** 真 GUI 面在 `0.3.0-rc.3` 上补跑（本机 web profile 真实例 + Playwright）：折叠分组徽标
  （`[role="img"][aria-label="1 进行中"]`）、悬停卡聚合明细行、插件详情页设置卡片三面全过，
  控制台零错误。0.2.2-rc.2 之后每一代都欠着的那一面，从这一代起不再欠。

### English

- **feat** **Row menus gain "Mark as read / unread", with the `session.toggleRead` shortcut**. The official 0.3.0 line has it; this fork's inline row menu was still on the 0.2 generation. Archived rows step aside, and the item stays disabled until the reading baseline arrives.

- **chore** **The dev dependency line moves to `0.3.0-rc.4`** (npm `latest` / `next`). The lightest of the three: rc.3 → rc.4 ships no upgrade guide and `lib/types` across 25 consumer packages is byte-identical, so no rebase is needed.

- **test** **The real-GUI surface was re-run on `0.3.0-rc.3`** (a live web-profile instance plus Playwright): the collapsed-group badge, the hover-card aggregate row, and the plugin-detail settings card all pass with a clean console.

## 0.6.0 — 2026-12-16

### 发布摘要

- **fix** **悬停卡在亮色主题下不再读不出来**。标题 `#0f1115` 压在宿主卡壳的固定深底上，对比度近乎零。新增 `tests/hover-card-contrast.node.test.mjs` 三条判据看守。
- **fix** **`react-dom` 显式钉在 `18.3.1`**。它此前只是 `@testing-library/react` 的 peer、没被声明，渲染器版本会随 registry 漂。
- **chore** **接住内核 `0.3.0` 线**（开发依赖线 `rc.1`→`rc.2`）。`engines.dsh` 追加条款、12 条 peer 同步；`SessionStatusSnapshot` / `useSessionStatus` 换了子路径入口。真 GUI 验收已过。
- **feat** **代次台账落到 `scripts/cross-kernel/generations.mjs`**。它成为 `engines.dsh` 与 12 条 peer 的单一来源，不再两处手抄。

- **chore** **顶段软上限普查登记 + 0.4.0 换线动作清单**（Gitea #61）。市场普查（top-120）确认顶段 `<0.4.0-0` 是主流口径；新增 `declaration-ceiling` 看守把顶段钉住，内核出 0.3.x/0.4.x 时不再靠人记。

### 变更


- **chore** 开发依赖线升到 `0.3.0-rc.2`（与本机宿主线对齐）。同元组换 rc：`engines.dsh`
  与 peer 条款不动，只花「登记 + 重跑」（台账 `0.3.0-rc.2` 条目）；CI 的
  `DSH_RUNTIME_VERSION` 同改。四面重跑全绿，真 GUI 面未跑（台账已标）。
- **chore** **软上限普查登记 + 0.4.0 换线动作清单**（Gitea #61）。市场普查（2026-12-15，
  top-120 下载量的 npm 插件实抓 listed 版本 manifest 的 `engines.dsh`：49 不写 / 34 单松上界
  `<0.4.0-0` / 16 只有下界 / 13 停在 0.2/0.3 线（其中 10 家在当代内核 `0.3.0-rc.2` 上门禁不过）
  / 8 零散；当代内核判定 pass 61 / fail 10 / 未声明 49）与本仓复核指向同一结论：
  **engines 与 peer 两侧实际都松到 0.4 线前，无需改范围**。登记进 `docs/upgrading.md`
  「软上限普查与换线动作清单」，并挂一份九步换线清单。
  ⚠️ 复核纠正了单子的一处计数：代次并集的 dsh-* peer 是 **12 枚**不是 13 枚
  （`peerDependencies` 共 13 条，第 13 条是 `@deepseek-ai/cordis`，它跟 cordis 自己的版本线，
  不是代次并集）。
  ⚠️ dsh-later 的 [#257](http://192.168.4.77:3000/dsh-plugins/dsh-later/issues/257) **当天已合并**
  （其 PR #258）⇒ org 五仓的顶段现已**全部**是 `>=0.3.0-rc.1 <0.4.0-0`，单子里"除 dsh-later 外"
  的表述在登记时已过期。
  另测出一条**两侧口径分叉**并记进台账：`0.3.1-rc.1` 这类版本在 npm/pnpm 解 peer 的默认口径下
  不匹配 `^0.3.0-rc.1`，而内核的 `evaluatePluginCompatibility`（`includePrerelease: true`）匹配 ——
  与 0.2.2 线那处「clause 下界 alpha.2 / peer 入口 rc.1」的错位同源，不是破口。
- **test** 新增 `tests/declaration-ceiling.node.test.mjs`：顶段上界的**三处对齐 + 换线信号**
  （4 用例）。① 台账末代、`engines.dsh` 末段、peer 尾段三处的上界都等于钉住的 `0.4.0-0` ——
  这是**有意会被打破**的那一条，报错文案直接指向换线清单；② 12 枚 peer 的尾段 caret 与 engines
  末段展开成**同一组比较符**（用宿主自己那份 semver 做结构比对，比"挑几个版本试 satisfies"更强；
  ⚠️ 只比末段，低段两侧故意不相等）；③ 宿主闸门放行 `0.3.0-rc.1`/`rc.2`/`0.3.0`/`0.3.1`/`0.3.9`
  且照旧拒 `0.4.0-0`/`0.4.0`；④ 三条注入各点亮一条判据、原样注入全绿。
  与 `tests/artifacts.node.test.mjs` 的分工：后者管「声明与台账是否一致」，本条管「顶段那个**值**
  有没有被人悄悄改掉」。
- **docs** 「26 个宿主包」的 5 处现在时陈述改为 **27**：第 27 个是
  `@deepseek-ai/dsh-app-boot`（`8cdbdee` 为 `engines-coverage` 看守新增），此后没跟着改计数。
  带日期的历史记录（0.5.5 / 0.5.4 两处）不改写。
- **test** 新增 `tests/engines-coverage.node.test.mjs`：`engines.dsh` 必须放行 npm 上
  `latest` / `next` 指向的版本与**已发布的最高版**。2026-12-14 真出过一次事故 ——
  主检出停在落后 main 7 个提交的分支上，那份 manifest 没有 0.3.0 条款，而宿主的 `latest`
  已经移到 `0.3.0-rc.1`：插件管理器说"不兼容"，仓库里 `npm test` 却是绿的，因为没有任何
  一条看守去问"registry 上的版本被覆盖了吗"。判据用宿主自己的 `evaluatePluginCompatibility`，
  且从**本仓 devDependencies** 的 `@deepseek-ai/dsh-app-boot` 取（新增这条 devDependency，
  钉在开发依赖线上）—— 不是 PATH 上的 CLI，后者在 CI 容器里不存在，那样这条看守会在 CI 里
  静默跳过，而 CI 恰恰是最该拦得住的地方。`alpha` 只报不判：实测它可以合法地指着
  `0.3.0-alpha.1`，比线入口 `0.3.0-rc.1` 更旧，被拒是对的。断网时记未判定，不算通过。
- **fix** 悬停卡在**亮色主题**下几乎读不出来 —— 标题 `#0f1115` 压在宿主卡壳的固定深底
  `rgb(44,44,46)` 上，对比度只有 **1.36:1**（WCAG 正文要 4.5:1），路径 / 时间 2.40:1、
  状态行 3.76:1 也都不达标。`Rows.module.css` 的注释本来就写着「dark surface, **fixed colors
  both themes**」，实现却用 `var(--dsw-alias-label-*)` —— 那三个 alias 跟主题走。修法是在
  `.hoverContent` 上把三个 alias 就地钉成宿主暗色主题的取值，四个子类继续写 `var(...)` 靠继承
  拿到；这样将来新增的悬停卡子类自动落在同一套颜色上。修后两个主题实测**逐字相同**：
  标题 13.34:1、路径 / 时间 9.25:1、状态行 6.53:1。
  **这个缺陷只在亮色主题显形**，而 CI 与截图跑的都是系统主题，所以一直没人看见；
  也不是 0.3.0 的回归 —— 2026-11-12 那轮 0.2.2-rc.2 的卡壳取样是同一个 `(44,44,46)`。
  修前 / 修后对照图与逐行判据在 `devkit/results/screens/2026-12-14-hover-card-contrast/`。
- **test** `tests/hover-card-contrast.node.test.mjs`（3 例）看守上面这条，读 CSS 文本断言：
  `.hoverContent` 确实钉了那三个 alias；悬停卡里用到的 `--dsw-alias-label-*` 全在被钉的三个之内
  （新增一个用了 `caption` / `dimmed` 的子类就会红）；CSS 里**实际钉的**值对宿主实测底色
  `#2c2c2e` 的对比度 ≥ 4.5:1。三条都验过"有牙"（删钉值 / 换没钉过的 alias / 钉一个暗值，
  各自点亮一条）。
- **chore** 接住内核 `0.3.0-rc.1`（npm `next`；`latest` 仍是 `0.2.2-rc.5`）。`engines.dsh` 追加
  `|| >=0.3.0-rc.1 <0.4.0-0`，12 条 `@deepseek-ai/dsh-*` peer 追加 `|| ^0.3.0-rc.1`；开发依赖线
  `0.2.2-rc.1` → `0.3.0-rc.1`，cordis 与 schemastery 跟随内核换代。`0.2.3` 线只发到 `alpha.4` 就被
  整体改叫 `0.3.0`，所以上界挡住的不是"下一版"而是一条被跳过的线 —— 必须显式追加条款。
  **为什么 cordis 的 peer 与 dev 取不同值**：peer 的职责是别造出两份 cordis 实例，而 cordis 是
  `PLATFORM_MODULES` 之一、运行期由宿主模块表提供，所以 peer 要的是下界 `^4.1.0`（同时干净地覆盖
  0.2.2 线的 4.1.0 与 0.3.0 线的 4.2.0，两条线都不触发 `Conflicting peer dependency`）；dev 的职责
  正相反，它是 `tsc` 看见的那一份，必须等于本仓要对齐的那一代内核所用的版本（`~4.2.0`）。
  schemastery 实测 3.19.0 与 3.20.0 的 `lib/` 与 `src/` 逐字节相同，这一跳零 API 风险。
- **fix** 0.3.0 把 `SessionStatusSnapshot` / `useSessionStatus` 从 `dsh-client-ui-session/client`
  拆到新包 `dsh-client-ui-session-status/client`，而后者**只在 0.3.0-alpha.1 起发布**。两头直接
  import 都堵：import 新包则 0.2.x 的类型面断（`Cannot find module`），import 旧包则 0.3.0 断
  （`has no exported member`，实测 9 条红）。改用**结构声明**接住这张表 —— 新增
  `src/client/session-status.ts`，只声明本包读得到的三个字段，两代通吃且不新增依赖；
  `lib/client.js` 与 `lib/index.js` 逐字节不变（类型导入被抹掉），变的只有 `.d.ts`。
  ⚠️ 宿主同代新增的状态事实 `completionFailed`（「未读完成以执行错误收尾」）**尚未消费** ——
  不是缺陷，是未实现，边界写在 `src/client/session-status.ts` 的头注释里。
- **compat** `0.3.0-rc.1` 的真 GUI 验收（2026-12-14）：隔离实例（`devkit/instance.mjs`，插件实体
  副本，宿主包全部解析到该代自己的树）+ Playwright 真跑 —— 加工作区、建会话、跑真模型回合，
  折叠分组行上的聚合徽标实测到 `aria-label="1 Running"` 与 `1 Completed` 两种状态，悬停明细卡
  的 `.hoverContent` / `.hoverTitle` / `.hoverPath` / `.hoverStatus` 四节点同时可见，控制台
  **零错误**。判据读 DOM 属性，逐图说明与「没验的」在
  `devkit/results/screens/2026-12-14-group-status-0.3.0/README.md`。
  ⚠️ `renderFactorySlot` 透传链**没有**在这一轮单独取证（行上的「…」是本包自绘 Menu，不是工厂
  outlet），仍由 `factory-threading` 那两份看守覆盖，本轮全绿。
- **feat** 代次台账落到 `scripts/cross-kernel/generations.mjs`，成为 `engines.dsh` 与 12 条 peer 的
  **唯一**事实来源；`tests/artifacts.node.test.mjs` 改为从它推导后反向比对 `package.json`，
  并新增一条反向断言（peer 里的 `dsh-*` 条目必须与 `dsh.client.inject` 一一对应）。加一条线从此
  只改一个文件；跨代矩阵把 peer 改写成目标代次精确版本的那种形态记 diagnostic，不判红。
- **fix** `react-dom` 显式钉在 `18.3.1`。它此前只是 `@testing-library/react` 的 peer、没被声明，
  解析结果全凭当时 registry 的最新值；本轮 `pnpm install` 把它解到 `19.3.1` 而 `react` 仍是
  `18.3.1`，5 个 `.tsx` spec 在 `react-dom/client` 里抛 `TypeError: Cannot read properties of
  undefined (reading 'S')`。写死之后「用哪个渲染器跑 spec」成为声明而不是巧合。
- **docs** `docs/upgrading.md` 新增「0.3.0 换线记录」：内核现状、声明面的三处取值理由、唯一的代码
  适配、验证表，以及一处**工具形态造成的假红**的对照实验（`devkit/matrix.mjs` 的 `typecheck`
  在两条 0.2.x 线上报 TS2742，实测把 schemastery 对齐到该代即绿 —— 不是代次不支持）。
  升基线的清单同步改写（台账取代硬编码、schemastery 与内核线不同版会 TS2742、react-dom 一条）。
- **test** `version-line` 的那条红换了方向而不是消失：开发依赖线现在是 `0.3.0-rc.1`，而本机
  `dsh --version` 是 `0.2.2-rc.5`。CI 注入 `DSH_RUNTIME_VERSION: "0.3.0-rc.1"`、跨代矩阵注入
  被测代次后为绿；本地裸跑 `npm test` 时这条红照旧保留，不用改断言的方式抹掉。
- **docs** 修正文档与实现不一致的六处：`docs/facet-protocol.md` 把必填成员写成"三个"（实现校验五项）；
  提供方示例缺 `try/catch`（对端缺席时 `require` 抛错，正是 README 自己要求的兜底）；README 用「沙漏」
  承诺了 `dsh-gitea-dispatch` 的图标形状，而该来源自其 #60 起跟随自己的 `waitingIconStyle`（沙漏 / 三点 /
  像素图）；README 版本徽章停在 0.5.4；悬停明细与 `aria-label` 的格式被同一句话说成两种；两张预览截图的
  分组不同没有交代。示例代码同时补上版本握手：`protocol` 填自己实现的版本，不再回声对端声明。
- **docs** `docs/upgrading.md` 的「本地改动清单」删掉三类已不存在的东西：逐家适配的
  `require('dsh-later/client')` / `summarizeWaitingGroup()`、`package.json` 的 `dsh.client.external` 两条、
  以及 `status.waitingReview` 一组的来源专用文案键；`tests/` 里两个文件的用例数按实跑改成 13 / 14；补一段
  说明开发依赖线仍停在 `0.2.2-rc.1` 而宿主已到 `0.2.2-rc.5`，那条守卫红是应当保留的。
- **test** `readme-facts` 的用例数比对不再因内层 `node --test` 非零退出而作废：汇总行在有用例失败时照样
  打印，一条与数量无关的红（如宿主换代后的版本线守卫）不该把这条看守一并打成 null。失败数改为写进 stderr。

### English

- **The soft-ceiling survey is registered, with a line-switch checklist for 0.4.0** (Gitea #61). The top clause already reaches `<0.4.0-0` on both sides, so no range change is needed.
- **The hover card is legible in the light theme again**. Three assertions in `tests/hover-card-contrast.node.test.mjs` guard it.
- **`react-dom` is pinned to `18.3.1`**. It was an undeclared peer, so the renderer drifted with the registry.
- **The kernel's `0.3.0` line is supported** (dev line moved `rc.1`→`rc.2`). Same-tuple rc switch: clauses unchanged, four faces re-run green.
- **The generation ledger now lives in `scripts/cross-kernel/generations.mjs`**. Single source for `engines.dsh` and the 12 peers.

## 0.5.5 — 2026-11-13

- **compat** 真 GUI 验收补全（2026-11-12，台账见 `docs/upgrading.md`「真 GUI 验收记录（2026-11-12，内核
  0.2.2-rc.2 为主、rc.1 对照）」）：`0.2.2-rc.2` 一代把**门禁、冷启动装配与真 GUI** 也验完——隔离实例
  （`devkit/instance.mjs`，插件实体副本与仓内产物逐字节一致、真实 `~/.dsh` 越界自检交集 0）真跑
  `sleep` 回合，徽标三源「进行中 / 已完成 / 待审批」、悬停明细、徽标撤下、picker 菜单锚定（PR #51
  修复 A 的运行时面）、本地 kebab 菜单（决策 (c) 的保护面）、搜索 / 扁平列表 / 设置卡片全过；
  rc.1 做对照回归同过。证据（real-gui 截图 + 逐图 README）在 `devkit/results/screens/`，不在本仓库内。
  中英 README 的已验代次口径同步升级；定时任务、归档过滤与多账号排序仍未点验（spec 看守面），
  开发依赖线维持 `0.2.2-rc.1` 的原因改为纯发布事实（rc.2 的 npm `latest` 未切换）。
- **fix** 对齐宿主 `0.2.2-rc.2` 的 `renderFactorySlot` 注入面（Issues #50 建议 1）：宿主 rc.2 把
  `PropsRenderFactories` 合成进 `WorkspaceBrowserProps`，`renderFactorySlot` 从此是槽位组件 props 的
  **必填项**（研究台账核过：rc.1 的类型面与运行时其实也已经在注入，只是宿主自家契约没声明、行组件没消费），
  并沿 `WorkspaceBrowser` → `SessionTree` / `FlatList`(`ListView`) → `ProjectRowItem` / `SessionNodeItem`
  四条边穿到行。本包跟着把这条链补齐：`contract/slots.ts` 的 props 组合加 `PropsRenderFactories` 并结构性镜像
  声明 `'contextMenu.button'` 工厂，四条透传边逐个对齐（`SearchResults` 与 hover 卡两代都不穿工厂，本包同构不穿）。
  **为什么要现在对**：不然是拿本包的 props 形状去替宿主做声明，上游 rebase 时会把这处对齐静默冲掉。
- **fix** 跟住 rc.2 真验挖出的**两处类型面 / 解析面漂移**（Issues #50。这两处不在建议 1 的逐符号核对覆盖面里：
  那份核对核的是 `WorkspaceBrowser` 注入面，而下面 A 落在 `dsh-client-ui-primitives` 的 `Menu`、B 落在宿主
  **产物的压缩形态**上 —— 只有把 26 个 devDependencies 真升到 `0.2.2-rc.2` 跑一遍才看得见）：
  - **A · `Menu` 锚定双穿**：宿主 rc.2 的 `Menu` 删掉 `getAnchorRect`（owner 量矩形）换成 `anchorRef`
    （直接交元素，列表用 CSS anchor positioning 定位），本包 vendored 的 `WorkspacePicker.tsx` 因此
    `TS2375`。修法不是二选一：**只传一个键，另一代要么编译红、要么运行期锚定静默失效**。改成把
    `{ getAnchorRect, anchorRef }` 打包成一个带类型的对象再一次 spread 穿过去（spread 不做 excess-property
    检查，每代各读自己认识的键、忽略陌生键），两代通吃且锚定行为不变。
  - **B · 宿主契约守卫认两代产物形状**：rc.2 的 `lib/client.js` 压成单行零空白、字符串换反引号，
    `host-contract.ts` 里抠 `visiblePendingKind` 的正则要求 switch 收尾**必须换行**，整条不匹配 →
    `tests/host-pending-kinds.node.test.mjs` 三例真红。**kind 集合本身没变**（仍是 `approval` /
    `plan-review` / `question`），红的是解析面：守卫读不到宿主实现就等于「没人在看」。闭合改用 `}\s*}`
    非贪婪（两代都成立），case 字面量双引号 / 单引号 / 反引号三种都认；并补一条**第四判据 default 泄漏**
    （`default: return kind;` 会让「case 表就是宿主可见集合」这条口径当场失效，给出半真的"一致"，所以必须响；
    只在 default 自己那一段里判，避免把 case 分支的 `return kind` 误读成漏值）。该守卫 3 例 → 6 例，
    新增两例分别钉「两代真产物形状解析出同一集合」与「锁定 bundle 上的反例照样失配」。
- **compat** 决策 (c)：**透传但不消费** `contextMenu.button` 工厂，差异记入兼容台账（Issues #50）。
  理由不是"还没做"，是消费它**必然回归**：本包的安装形态用 `cordis.patch.yml` 把官方 `ui-workspace`
  **整包 disable**，该包里 `workspace` / `session` 两个 kind 的 `contextMenus.register` 贡献随之不注册；
  而 rc.2 上工厂 definition 恒在，`FactoryOutlet` 只在 definition 缺失时才咨询 `options.fallback`
  （组件自己 `return null` 兜不住），于是行上那个「…」触发器会渲染成 null。共享菜单的内容也不含本包
  自带的行内 Menu 与私有槽 `sidebar.workspaces.session.menu.item` 语义。**用户可见差异**：在 rc.2 宿主上，
  其它插件经共享 context-menu 体系登记的贡献不出现在本包的分组行与会话行菜单；经
  `sidebar.workspaces.session.menu.item` 注册的条目照常出现；完整迁移共享菜单体系是后续可选项。
  行为面两代逐像素不变，看守落在新增的 `tests/factory-threading.client.spec.tsx`（8 例，运行时：透传到位、
  工厂零调用、菜单仍是本地面）与 `tests/factory-threading.node.test.mjs`（4 例，锁已提交产物 `lib/types/`
  的声明面，防上游 rebase 把透传静默抹掉）。
- **compat** 兼容台账加 `0.2.2-rc.2` 一代（Issues #50 建议 2）：`docs/upgrading.md`「上游代次跟踪」新增该代次的
  逐符号核对（注入面扩 `PropsRenderFactories`、宿主行改渲共享工厂、被删的 `openWorkspaceMenu` /
  `openSessionMenu` 在本包零命中、`DraftInitializationOptions` 两代逐字节相同）与一次性隔离的类型面真验记录
  （两轮：第 1 轮发现 A / B，第 2 轮修复后复验）。第 2 轮的结果：`npm run types` 全绿、`node --test` 66 例中
  除两条「锁基线号 / 锁宿主线」的必然红与一条级联外全绿（含 `host-pending-kinds` 6 例全绿）、
  `npx vitest run` 15 文件 199 例全绿，且还原后 `lib/` 与隔离前逐字节相同。**已验面因此是「类型面 + spec 面 +
  契约守卫」**；**门禁 / 冷启动装配 / 真 GUI 未在该代次验过**，开发依赖线也仍停在 `0.2.2-rc.1` —— 中英 README
  兼容性表按这个口径写，没验的面不写成已验。顺带修 release 遗留：版本徽章 `0.5.3` → `0.5.4`，
  Node / spec 用例数按实跑改为 66 / 199。

## 0.5.4 — 2026-11-11

- **chore** 开发依赖线升到 `0.2.2-rc.1`（26 个 `@deepseek-ai/dsh-*`）：`0.2.2-rc.1` 早已是 npm `latest`，
  而本包仍对着 `0.2.1-rc.2` 的类型契约编译，`tests/version-line.node.test.mjs` 因此一直在红（它断言
  开发依赖线必须等于宿主线）。同时把 `@deepseek-ai/cordis` 与 `@deepseek-ai/schemastery` 两条线跟着
  内核换代：`~4.0.5` → `~4.1.0`、`~3.18.5` → `~3.19.0`（0.2.2-rc.1 的宿主包都声明 cordis `~4.1.0`，
  peer 停在旧一代会让运行期出现两份 cordis 实例，DI 边静默断开）。`tests/artifacts.node.test.mjs`
  的依赖断言同步。上游契约面逐文件 diff 复核（`lib/types` 全部差异）记在
  [`docs/upgrading.md`](https://github.com/dsh-plugin-collection/dsh-group-status/blob/main/docs/upgrading.md)
  的「0.2.2-rc.1 的契约面复核」；结论是纯增量（`WorkspaceSnapshot.cwd`、`UiWorkspaceService.whenAccess`、
  新座位 `sidebar.session.row.trailing`），本仓库 fork 不需要跟改。重建的 `lib/` 与升级前**逐字节等价**：
  `client.js` 只有两行 `//#region` 里的 pnpm store 路径带了版本号，gzip 同为 77,347 B。
  `engines.dsh` 与 12 条 peer 范围**不变**，旧内核（0.2.1 代）仍照常放行。
- **fix** 内核 `0.2.2-rc.1` 已是 npm `latest`，但 `engines.dsh` 的 `>=0.2.1-rc.2 <0.3.0-0` 按
  node-semver 预发布规则匹配不到 `0.2.2-rc.1`（预发布只对同 `[major,minor,patch]` 元组的范围可见），
  导致声明兼容却被闸门拒载（Issues #45）。`engines.dsh` 改为按 tuple 显式分条款：
  `>=0.2.1-rc.2 <0.2.2-0 || >=0.2.2-alpha.2 <0.2.3-0`；12 个 `^0.2.1-rc.2` 型 peer 全部追加
  `|| ^0.2.2-rc.1`，让不读 `engines.dsh` 的旧内核也能放行 0.2.2 线。相关测试看守同步更新：
  `tests/artifacts.node.test.mjs` 的 peer 范围断言、`tests/version-line.node.test.mjs` 的
  `engines.dsh` 形状正则。
- **chore** 收紧发布面（Issues #47）：`package.json#files` 从「`lib` + `docs` 整目录」改为显式白名单，
  发布物 **529.7 kB / 182 文件 → 333.3 kB / 56 文件**（体积 −37%）。333.3 kB 是 `files` 这一项
  改动的实测值；本版文档同步会让包内的 `README.en.md` / `LICENSE` 等单文件跟着变，届时
  `npm pack` 显示的 kB 会随之浮动，所以判据看**文件数 56** 与包内清单，不要对着 kB 末位数校。
  挡在包外的是构建中间产物与
  增量缓存，它们只服务本地构建与 `node --test`：`lib/types/**/*.js`、`*.js.map`、`*.d.ts.map`，
  以及 `tsc` 增量缓存 `lib/tsconfig.tsbuildinfo`（此前它紧挨着 `outDir`，被整目录条目一并兜进了
  tarball，`.gitignore` 管不到 npm）。包内保留 `lib/index.js`、`lib/client.js` 与其 sourcemap、
  41 个 `.d.ts` 类型入口、`docs/media` 与四份单文件，运行时加载面一字未动。**tsconfig 的
  `tsBuildInfoFile` 迁到 `node_modules/.cache/tsconfig.tsbuildinfo`**，从源头让缓存不再落在
  `lib/` 下（`incremental` / `composite` 保持开启，改动原因与全量重建步骤见
  [`docs/upgrading.md`](https://github.com/dsh-plugin-collection/dsh-group-status/blob/main/docs/upgrading.md)）；
  顺带删掉 `exports` 里的 `"./src/*"`：`src/` 从来不在 `files` 里，这条映射对包消费者永远是
  空指针，删掉后解析报 `ERR_PACKAGE_PATH_NOT_EXPORTED` 而不是找不到文件。`docs/` 整目录退出
  tarball，README 里指向两份文档的 7 处相对链接因此改成指向本仓库 `main` 的绝对地址（指向
  `docs/media/*` 的图片链接保持相对，它们仍在包内）。

## 0.5.2 — 2026-11-05

- **fix** 内核 `0.2.2` 线前瞻适配（Issues #43，经 `0.2.2-alpha.2` 发布产物对照，无破坏性变更）：
  ① `startSession` 的草稿意图判定不再只看 `prompt` / `clearPreviousDraft: true` —— `whenDraftExists`
  （`replace | append | keep`，`DraftInitializationOptions` 在 0.2.2 新增的三态）单独出现时同样初始化
  草稿，并把两代字段一并原样透传给 `requestDraftInitialization`（旧宿主忽略、新宿主生效），两字段语义
  分叉后导航层不再漏判；② 空白会话复用改为 preset 感知（与 rc.4→alpha.2 定稿措辞一致）：列出其它
  preset 的空白不再被无 `agentPreset` 的请求复用，命名 preset 的请求只命中列同值或无 preset 的空白；
  ③ peer 的 `^0.2.1-rc.2` 按 semver 预发布规则匹配不到 `0.2.2-alpha.x`（`0.2.2` 正式版会自动纳入），
  alpha 线提前验证需临时补 `|| ^0.2.2-alpha.2` 且**不入仓** —— 不变式与原因见升级手册「兼容声明
  为什么长这样」一节。新增本仓库 spec `tests/navigation-draft-blank.client.spec.ts`（8 用例，纯对象
  stub 驱动真实 `UiWorkspaceService`）看守 ①②；spec 实跑数 183 → 191，README 数字同步。
- **docs** 升级手册「上游代次跟踪」的漂移表按 2026-11-02 复核更新：两处已对齐、一处（`connectBlank`
  的不可达早退）确认无行为差不跟；「约定」一节的前提修正 —— `navigation.ts` 从此有本地用例覆盖，
  逐 rc 跟改不再受「无法证明没坏」约束，但升基线仍按触发清单走。「测试基线」的合计数改为可核实的
  实跑值，跳过的上游 spec 数 7 → 9（与 `vitest.config.ts`、README 对齐）。
- **docs** 中英两份 README 按「装 → 认徽标 → 配 → 出问题查什么」重排：安装回到使用之前，新增
  「徽标不出现时」排错表（没重启、内核在窗口外、四档计数全为 0、低于 `countThreshold`、搭档
  插件未注册），并补上此前只写在代码注释里的两条用户可见事实：计数超过 99 显示 `99+`、外部
  来源之间的次序由各方的 `order` 决定。本机 `link:` 安装从用户路径移进「开发」。
  同时修掉与实现不符的陈述：设置项是 5 个（曾写「7 个」）、外部来源在本页没有专用开关
  （同篇另一处曾说「两个来源各有一个专用设置项」）、Node 与 spec 用例数按实跑值、跳过的上游
  spec 是 9 个（曾写 7）、`status.waitingReview` / `status.scheduled` 等 5 个文案键已随
  `legacy/` 删除不再列为本包新增、`rc.4` 的用例通过不等于行为一致（差异见升级手册）。
- **docs** 一处事实一个家：facet 契约细节归 [`docs/facet-protocol.md`](docs/facet-protocol.md)，
  README 只留方向、最小注册示例与指针；12 条 peer 的因果链归 [`docs/upgrading.md`](docs/upgrading.md)
  新增的「兼容声明为什么长这样」一节，README 兼容性段只给结论。
- **test** 新增 [`tests/readme-facts.node.test.mjs`](tests/readme-facts.node.test.mjs)（8 例）：
  README 的版本徽章 == `package.json` 的 `version`；设置表的字段与默认值 == `src/index.ts` 的
  `Config`；用例数 == 实跑数量（Node 侧静态计数再用 `node --test` 交叉验证，Vitest 侧读 JSON
  reporter）；用户文档不含工单号、已删除的实现名与内网地址；相对引用存在且图片落在 `files`
  白名单内；`extract-notes.mjs` 依赖的特性小节仍在。
- **chore** `package.json`：`description` 不再把「定时任务」「等待评审」列成本插件的档位
  （它们是提供方注册的状态源，本包不含对应字段）；`files` 白名单补 `docs`，此前发布 tarball 里
  没有截图与两份文档，README 的图片在包内视角是断链。

- **docs** 徽标读法表加「图标」列：三枚 SVG（待审批黄点、进行中转圈、已完成绿点）按
  `StateDot` 的几何复刻（实心点是 10px 槽位里的 6px 圆，转圈是 14px 的环 + 约 72° 的弧、
  轨道 25% 不透明度），颜色取自仓库自带实机截图的像素（`#F59E0B` / `#9AA0A5` / `#22C55E`），
  与截图同为暗色主题。产物由 [`scripts/make-badge-glyphs.mjs`](scripts/make-badge-glyphs.mjs)
  生成，形状与取色的出处写在脚本头注释里。「叫法」列保留黄点/转圈/绿点这些说法，图标不做
  唯一信息源（纯文本视图与读屏都还要能读）。外部来源的图标不复刻：形状归提供方，本包不替别家存资产。
- **test** `tests/readme-facts.node.test.mjs` 加一条：README 用到的三枚 SVG 必须能由脚本逐字节
  复现（比对后无论是否一致都把工作区还原，`npm test` 不留改动）。手改 SVG 会让图标与组件脱钩，
  这条把它挡在提交前。Node 用例数 49 → 50。

## 0.5.1 — 2026-10-27

- **refactor** 会话列表面板拆成四个组件文件：`rows/WorkspaceBrowser.tsx` 从 1562 行降到 685 行，
  树体、扁平列表、搜索结果、视图选项菜单、空态占位各自独立（`SessionTree.tsx` / `ListView.tsx` /
  `ViewOptionsMenu.tsx` / `EmptySessions.tsx`），三类共享件（搜索 wire 常量、拖拽状态机、树体的 prop
  契约）收进 `browser-shared.ts`。三个列表体本来就是**互斥渲染**的分支，拆开后仍互不 import；成环由
  `browser-shared.ts` 单向下指挡掉。行为不变：切分是逐段搬移，没有改写判定、排序或动画时序。

- **perf** 空闲分组不再产生新的状态对象：`summarizeGroupStatus` 对「六项全零且没有来源贡献」的组
  交回冻结的 `EMPTY_LIVE_STATUS`，`mergeLiveStatus` 把「加一份零」实现为**原样返回入参**。多层折叠
  里每层都会把子树重滚一遍，此前每滚一次都为每个空闲组造一份等值新对象；下游按引用判等的选择器于是
  每轮重渲染，而它读到的数字一个没变。合并仍不修改任何入参。

- **perf** `watermarkRows` 在第一个被截断的行处提前退出（空行必然排在组首，由 `tree.ts` 的
  `sectionMembers` 保证，这条例外前提写进了它的 JSDoc）；`raiseWatermarks` 整趟只拷贝一次对象，
  不再为每个抬升的分组各展开一次；`WorkspaceBrowser` 与三个列表体共用的「主视图保留了哪个会话」
  扫描改为按 list 身份记忆，不再每轮渲染各 `Object.values()` 一次（`browser-shared.ts` 的
  `mainViewSessionId`）。

- **fix** `derive()` 用模块私有 Symbol 代替 `undefined` 表示「尚未投影」：投影**合法地**可能返回
  `undefined`（"此刻没有待处理请求"就是一次正常的空结果），旧写法让每次 `getSnapshot()` 都重跑投影；
  投影若新建 `Set`/数组，消费者每次读都拿到新引用，选择器永不收敛 —— 正是这个投影器要避免的事。

- **a11y** 徽标设置卡片的数字增减按钮不再硬编码中文 `aria-label`（`settings.count.decrease` /
  `settings.count.increase` 进 zh/en 两份字典）；搜索结果区补 `aria-busy`，并给「无匹配」与
  「仅显示前 N 条」加上 `role="status"`，屏幕阅读器能从"正在搜索"读到终止结果。徽标自身的
  `aria-label` 与 `title` 经复核同源、且逐项覆盖可见状态点与数字，无需改动。

- **test** 补上此前**从未在本仓库跑过**的契约：`tests/apply-smoke.client.spec.ts`（宿主半边
  `apply()` 不读 `ctx`、banner 仍报得出产物与进程）、`tests/facet-lifecycle.client.spec.tsx`
  （登记面 → 消费存储 → React 的迟到登记 / 快照推送 / 同 id 热替换 / 注销 / dispose）、
  `tests/derive.client.spec.ts`（投影身份稳定，含"返回 `undefined` 也只算一次"）与
  `tests/locale-keys.client.spec.ts`（中英字典键必须同集合）。`group-status` 那条「空闲组是全零」
  改为同时断言**引用**就是哨兵；`cross-plugin-summary` 补了「store 迟到注册后 hook 自愈」。
  每条新用例都做过反向验证：改坏被保护的行为即失败，改回即通过。

- **fix** 把客户端运行时依赖**逐条写进 `peerDependencies`**（12 个 `@deepseek-ai/dsh-*`，
  范围 `^0.2.1-rc.2` = `engines.dsh` 下界），闭合"声明说不支持、内核照样装"的洞。
  **为什么必须这么做**：≤0.2.0 的内核**不读 `engines.dsh`**，只按 `dsh-*` peer 的范围判兼容
  （0.2.1 起反过来——`engines.dsh` 单独决定，peer 不参与判定）。此前 peer 里只有
  `@deepseek-ai/cordis`，于是 0.2.0 把本插件判成"兼容"并装载；而那一代没发布
  `@deepseek-ai/dsh-api-remote-access`，客户端 `inject` 的 `remoteAccess` 永远拿不到 →
  fiber 永久 pending → `uiWorkspace` 不再被提供 → **`ui-sidebar` / `ui-conversation` /
  `ui-chat` 等 12 条一起不激活，整页 "Failed to load plugins"，用户失去整个侧栏**。
  现在 0.2.0-rc.2 实测：内核打印 `skipping profile bundle "dsh-group-status": … peerDependencies {...}`，
  插件不装载，**控制台 0 错误、宿主自带侧栏照常工作**；而 0.2.1-rc.2 / rc.3 / rc.4 三代
  `engines.dsh` 命中即返回，peer 不参与判定，仍全部判过、真 GUI 里分区正常渲染。
  新增用例 `tests/artifacts.node.test.mjs`「每个客户端注入包都声明为 peer，且范围等于
  `engines.dsh` 的下界」把这条不变量钉住（反向验证：把任一 peer 改成 `*` 即红）。

- **docs** 跨代次验证记录（2026-10-27，`devkit/results/dsh-group-status-cross-kernel-2026-10-27.json`
  与 `devkit/results/screens/`）：0.2.1-rc.2 上 gate / peer / tsc / test / 冷启动装配全绿，
  真 GUI 里分组行、会话行、View options 菜单、扁平列表、搜索命中与无匹配态均正常，
  搜索区的 `aria-busy` 与 `role="status"` 在真机可见。**0.2.0-rc.2 实测会把整个侧栏拖下去**：
  该代次没发布 `@deepseek-ai/dsh-api-remote-access`，客户端 `inject` 的 `remoteAccess` 拿不到
  → fiber 永久 pending → `uiWorkspace` 不再被提供 → 侧栏 / 对话 / chat 共 12 条一起不激活，
  页面直接 "Failed to load plugins"。所以 `engines.dsh >=0.2.1-rc.2` 是**硬下界**，不是保守估计；
  0.1.7/0.2.0 的内核也不读 `engines.dsh`（只卡 `dsh-*` peer，而本包的 `dsh-*` peer 只有
  `@deepseek-ai/cordis`），因此这两代上它**能被装进去**——装进去就会坏，别手工降级。
  折叠分组的活状态徽标这一轮**未判定**：隔离实例里宿主没有上报会话活状态，新/旧构建 A/B 均为空，
  故不能算通过（对照记录见 `devkit/results/screens/README.md`）。

- **chore** 构建与守卫：CI 新增 `lib/client.js` 的 gzip 体积预算（当前 77,312 字节 / 上限 84,000，
  `release-invariants` job，纯 shell）；`parseHostPendingKinds` 解析不到时改为抛出**点名是哪一条正则
  破了**的错误，不再静默返回空集合 —— 空集合会让"集合相等"永远成立，或退化成一条误导性的
  "我们多认了 kind"漂移；`build/tools/experimental-package-policy.ts` 删掉本仓库结构上不可能走到的
  分支（没有 `packages/experimental/` 树，十个保留名在 264 个已装包里一个都不出现）；产物可复现性
  检查排除被 `.gitignore` 的增量缓存 `tsconfig.tsbuildinfo`（它记的是上次构建动过哪些文件，与被比较的
  编译输出无关）。


## 0.5.0 — 2026-10-22

- **fix** 宿主契约漂移**从此有人看着了**：`pendingInteraction.kind` 是开放集合
  （`SessionPendingInteractionMap` 靠声明合并扩展，任何宿主包都能贡献自己的 kind），而本仓库的
  `src/client/tree.ts` 是宿主 workspace 投影的 fork。宿主新增一种 kind 时本插件**不会**自动跟上，
  于是宿主侧栏与折叠徽标会**一起不显示**它 —— 两边口径一致所以不是"谁错了"，但用户只会觉得
  "这俩对不上"。而"宿主换了代"本来该由 `scripts/check-upstream.ts` 提醒，**那个脚本从来没有工作过**：
  它比对的 `src/vendor/src` 目录早就不存在了（vendored 的上游源码直接摊在 `src/` 下），上游发布包里
  也没有 `src/`（只有 `lib/`），于是它一跑就 `ENOENT: scandir 'src/vendor/src'`；而 `docs/upgrading.md`
  还让人照着它 rebase —— 一条指着不存在目录的命令比没有更糟：它让人以为"没红就是没漂移"。
  现在：同一份比对实现（`src/host-contract.ts`）被两处调用 —— `npm test` 里的
  `tests/host-pending-kinds.node.test.mjs`（离线，读锁定版宿主的实现，CI 会跑）与
  `pnpm check-upstream`（人看的；`--latest` 还能查 npm 上**已发布的最高版**，注意该包的 `latest`
  标签是旧的、还指着 0.0.1-rc.1，不能直接用 `npm view <pkg> version`）。守卫覆盖三件事：我们认的
  kind 集合必须与宿主一致、宿主不能把我们要读的两个状态事实改名、以及"守卫自己不是摆设"（拿真实
  bundle 的改造副本当反例）。另加类型层一道：`Rows.tsx` 的 `assertNever` 让"新增 kind 却没给行内
  表现"直接编译不过。

- **breaking** 删除设置项 `showScheduledInBadge` 与 `showWaitingReviewInBadge`：**外部来源的显隐不再由本插件管**。
  这两个字段把别人家的域名（定时任务 / 等待评审）、来源名（dsh-later / dsh-gitea-dispatch）连图标形状
  （"时钟" / "沙漏"）全都写死在**消费方**的 `Config`、设置卡片与文案里，与本插件「不认识任何具体来源」的
  立身之本直接矛盾 —— facet 协议把适配方向翻正了，配置面却没跟着翻。而且它**已经是错的**：dsh-gitea-dispatch
  自其 #60 起让徽标跟随自己的 `waitingIconStyle`，三档里两档不是沙漏，卡片却仍在承诺"沙漏"；对方没装时，
  那句"关闭后不再画"更是空话。
  现在的规则只有一条：**登记即显示，不注册即不显示**。要给用户一个"关掉它"的开关，请加在**你自己的**
  配置卡片里。协议成员 `settingKey` 同时废弃（v1 仍接受、不报错，但本插件不再读取）。
  **升级影响**：profile 里残留的这两个旧值不再被读取，等同回到默认「显示」（默认全开，最坏情况是某个来源
  重新出现，不会留下坏数据）。曾考虑的另一种收口（消费方保留 `disabledFacets: string[]` + 卡片遍历登记面）
  只是把来源名从文案换成 id，机制仍长在消费方身上，故未采用；取舍过程写进 `docs/facet-protocol.md`。
- **refactor** 徽标设置卡片的开关顺序改为**与徽标画点一致**（待审批 → 进行中 → 已完成）。此前是
  进行中 → 待审批 → 已完成，而徽标与悬停明细都是待审批在前；用户的操作场景恰是"我看到徽标第 N 个图标，
  想关掉它"。同一族毛病 #25① 已在点行与明细之间修过一次，卡片是当时漏掉的第三个面。单一事实来源是
  `badge-field.ts` 的 `ALL_BADGE_FIELDS`，并由 `tests/badge-settings-card.client.spec.tsx` 钉住
  （含"卡片文案里不得出现任何提供方名字与形状词"）。
- **refactor** 删除 `facetVisibleBySettings` 与 `facet-visibility.ts`；`useVisibleFacets` 更名
  `useRegisteredFacets`（它不再筛任何东西，只负责"订阅 + 读登记面"，见下一条目为何必须收进一个 hook）。

- **fix** 提供方**晚于首渲染**注册的状态源永远进不了折叠徽标：`WorkspaceBrowser` 订阅了
  facet 存储，却把 `useSyncExternalStore` 的返回值丢掉，`useMemo` 的依赖里只有设置项——
  于是登记面变化只换来一次重渲染，渲染算的仍是**上一次**的登记面。表现是「徽标少一家、
  无任何报错、刷新页面就好了」，而刷新只是碰巧让注册赶在了首渲染之前。宿主不保证插件
  `apply` 与侧栏挂载的先后，所以这条按加载时序随机命中。修法是把订阅 + 读表 + 按设置筛
  收进 `use-visible-facets.ts` 一个 hook，让"只用信号、不用值"在结构上写不出来。这条接缝
  此前测不到（能渲染整条路径的 `tests/workspace-browser.client.spec.tsx` 在本仓库是跳过的），
  新增 `tests/use-visible-facets.client.spec.tsx` 5 例覆盖，并用变异测试验过非空洞性：把依赖
  里的版本号拿掉，「晚到的注册」与「晚到的注销」两条会红。
- **fix** 登记面从**模块级**单例改为挂在 `globalThis` 上的**进程级**共享表。宿主热替换只
  换代被替换的那个模块（`dsh-client-modules` 的 `invalidate()` 不级联到依赖方，也不重跑
  别人的 `apply`），于是本插件一旦被换成新实例就持有一张**空表**：提供方那一次性登记留在
  被丢弃的旧表上，徽标从此少一家，且只有刷新页面才好。开发环境用 `link:` 装插件、反复
  重建 `lib/`，这条几乎必然发生。现在换代只是"再拿一次同一张表"；`registerGroupStatusFacet`
  也改为**现取**当前那张表，而不是用模块加载时抄下的引用。那把全局键同时是现场诊断入口：
  `globalThis.__dshGroupStatusFacetRegistry__.list()` 一眼看出注册到底落没落，判据写进
  `docs/facet-protocol.md` 新增的「登记面的生命周期」一节。
- **test** `tests/facets.node.test.mjs` 补 3 例：共享表重复取不新建、模块级 `registry` 常量
  就是那张共享表、换代后新注册只落新表不落被丢弃的旧表。

## 0.4.0 — 2026-10-20

- **upgrade** 依赖基线从 DSH `0.2.0-rc.2` 升到 `0.2.1-rc.2`：Cordis peer 改为 `~4.0.5`，Schemastery 与全部 `@deepseek-ai/dsh-*` 开发依赖升到对应版本；客户端 `dsh.client.inject` 加入 `@deepseek-ai/dsh-api-remote-access`。`tsc`、`tsdown`、27 个 Node 用例与 165 个 Vitest 用例全绿。
- **feat** 同步上游 `dsh-client-ui-workspace 0.2.1-rc.2` 的会话行「复制 Session ID」菜单项（`order: 450`）和成功 / 失败全局提示；复制不打开会话、不 retain reference、不加载历史。
- **feat** 同步上游 Workspace 权限面：注册并对外提供 keyed hook `useWorkspaceAccess(workspaceId, action)`，注入 `remoteAccess` 服务；fork 菜单项改由 `useSessionAccess(sessionId, 'session/fork')` 决定是否出现。
- **feat** 同步上游 New Session 语义：`startSession` / `openWorkspace` / `connectWorkspace` 接受 `agentPreset`、`prompt` 与 `clearPreviousDraft`；启动恢复读取已保存空白会话日志记录的 preset，preset 失效时回退 Host 默认；添加工作区保留现有空白会话草稿。
- **feat** 同步上游会话水位线：基础仍为 5 条非空白会话，但运行中、子智能体运行中、等待用户、未读完成、当前打开与搜索揭示的会话会自动抬高水位线；搜索揭示可超过 50 条上限，手动展开或收起按上游规则重置；水位线不写入 viewing store。
- **refactor** 同步上游 Toast 架构：`workspace.toast` 按 notice kind 分派，共享 Factory 为 `workspace.toast.content`；归档动作、筛选动作与 fork 迁移提示回到各自业务注册项。旧 `WorkspaceBrowser` 内联 fork 错误条随之删除。
- **feat** 同步上游 fork 迁移处理：会话行 fork 以 `allowMigration: false` 请求 Host；源会话需要迁移时提示「打开原会话」，用户确认只导航，不自动重试 fork。
- **style** 同步上游侧栏弹层细节：Workspace / Session hover card 加入 `HoverCardGroup` 和 `grouped`，共享首张卡片的 800ms 停留计时；新建会话、置顶、归档、搜索恢复等按钮 Tooltip 经 body portal 绘制，避免被侧栏层叠上下文裁切。
- **docs** README、升级手册与依赖表统一改为 DSH / 上游基线 `0.2.1-rc.2`；验证清单补复制 Session ID、权限 fork、水位线和共享 Toast 四项。

## 0.3.0 — 2026-10-20

- **refactor** 删除过渡适配器 `src/client/legacy/`（5 个文件）、`package.json` 的两条 `dsh.client.external` 声明，以及只为它们存在的 5 个文案键（`status.waitingReview` / `...Overdue` / `...Imminent` / `...Left`、`status.scheduled`）。两家已各自注册同名 facet：dsh-gitea-dispatch 走其 PR #51（Issues #47），dsh-later 走其 PR #40（Issues #36）。
- **refactor** `visibleFacets` 从 `legacy/store-source.ts` 移到 `src/client/facet-visibility.ts`：它是徽标自己的可见性规则，不是某个来源的适配。移进 `legacy/` 只是当初为了让它能被测试，现在它本来就该在核心侧。
- **test** 核心用例不再引真实适配器，改用测试自己声明的合成来源。**这是一次所有权校正，不是减少覆盖**：用真实适配器测聚合，等于把「本插件不认识任何来源」这条断言悄悄写成「认识两个」。文案用例改为断言「来源交出的句子逐字呈现、无 label 时兜底且绝不读出来源 id」。删除 `tests/legacy-bridge.client.spec.ts`（被测对象已不存在）；其"store 迟到"与"设置过滤"两条不变量分别由 `tests/facets.node.test.mjs`（登记面语义）与 `tests/badge-labels.client.spec.ts`（过滤后不残留）继续覆盖。
- **docs** `facet-protocol.md` 的过渡一节改写为迁移史，并补两条提供方必读：`require` 只能用工厂注入的那个（全局 `require` 缺席且静默失败）；`protocol` 必须**比对**而不是回声对端版本（回声会关掉版本闸门，使 v1 形状的 facet 能声称 v2 并被接受，之后按错的语义静默渲染）。

### 由 dsh-gitea-dispatch 提出的四个问题（#22 / #23 / #24 / #25）

- **fix** 脉冲作用在**整只**徽标上，同组里任何一家声明 `pulse: true` 就让别家本该静止的图标跟着呼吸（Issues #22）。此前只把**判据**交出去了（`fold.pulse`），**作用对象**仍留在徽标容器上，于是 `pulse: false` 是否生效取决于同组里恰好有没有别人开闪——「等待评审超时不闪」这条承诺（README 与 `badge-labels.ts` 注释都写着）会悄悄失效，而提供方无从发现：它交出了 `pulse: false`、自己的 CSS 里零 `animation`，失效完全发生在本仓库的容器 class 上。现在判据与作用对象一起下沉到**声明它的那个元素**（`facetPulseClass` 取代 `groupBadgeIsUrgent`），计数数字与宿主会话状态点任何时候都不再继承来源的紧急程度。`docs/facet-protocol.md` 同步改写 `pulse` 的语义。
- **fix** 悬停明细不渲染 provider 的图标，只画一个统一 `StateDot`，而写着这件事的注释理由是「紧急程度由文案与**图标色**表达」——明细里根本没有图标色，这个前提不存在（Issues #24）。结果是同一条状态、同一次悬停里，徽标上是红色沙漏、明细里是黄点：徽标与明细是**同一行的两个视图**却各说一套。宿主 `StateDot` 只有 warning / ongoing / done 三档、没有 error 档，所以色档只能由来源自己的图标表达；现在明细行与徽标用**同一个** `facetGlyph` 元素（`HoverStatusLine` 新增可选 `glyph`，provider 未交 `renderIcon` 时两处同款退回通用点）。`docs/facet-protocol.md` 的「已知取舍」改写成与实现一致。
- **refactor** 同一事实两份实现，四处（Issues #25）：
  - **点行顺序 ≠ 明细顺序**，而注释声称两者「完全一致」。徽标是 pending → active → **done** → facet，明细是 pending → active → **facet** → done。点行按明细对齐，注释与实现从此同一条来源。
  - **状态优先级两份实现，结果不同**。徽标计数在 pending 分支里 `continue` 掉 `subagents += n.runningSubagentCount`（行内却给两个点），且未运行但已完成 + 有运行中子智能体时两处判断相反（徽标凭空多一枚绿点并计入数字）——`GroupBadge.tsx` 里「数字 = 进行中（**含子智能体**）」此前是空头承诺。计数判据改为与行内 `sessionStatuses()` 同一套规则，两处分歧各配一条回归测试。**这是行为变更**：折叠徽标的数字可能变大。
  - **一次渲染两个时钟**。`groupLiveBadge` 与 `hoverStatusLines` 各走 `Date.now()` 默认参数，而聚合用一次读数——跨分钟边界时同一行的徽标文案与明细文案可能差 1 分钟，正是 `group-status.ts` 那条不变式想防的事。`ProjectRowItem` 现接收 `now`，由 `WorkspaceBrowser` 统一的读数下发到徽标与明细。
  - `FACET_TONE_RANK` 仍是对外导出的名字但仓库内零使用（真正生效的是 `TONE_ORDER`）——**本次不动，且留作待决**。原先记的理由**经核实不成立**：「删除可能影响 dsh-gitea-dispatch 的产物断言」是错的，对方那条断言是**负向**的（其 `tests/group-status-facet.test.mjs:707`：`assert.equal(built.includes('… FACET_TONE_RANK'), false)`），它只要求「对方的内部件没被打进包」，本仓库删掉这个导出它照样通过。剩下的真实情况是：它从 `src/client/index.ts:157` 导出、第三方技术上能 import，但 `docs/facet-protocol.md` 与两份 README 都没提它，仓库内也没有任何实现读它。所以三选一：让 `defaultMergeFold` 真正用它、删掉这个导出、或把它写进契约文档承认是公共 API。判定过程见 Issues #25 的评论。
  - **后续已收口，选第一项**：`defaultMergeFold` 改读对外的 `FACET_TONE_RANK`，私有的 `TONE_ORDER` 删除（它只有这一个使用者）。两份表的顺序逐项相同，所以对合法色档**零行为变更**（64 种组合逐一比对，0 处分歧）。非法档位靠 `FACET_TONE_RANK[tone] ?? -1` 保住旧性质——`facetRejection` 只校验 protocol / id / 三个方法，**不校验 `fold()` 返回的 `tone`**（那是跨插件边界、运行时才产出的东西），少了这个 `?? -1`，坏 provider 的非法档位会被传播而不是被另一侧的合法档压掉。护栏是 `tests/facets.node.test.mjs` 的两条 #25③ 用例，并已用变异测试验过其非空洞性：删掉 `?? -1` 后「非法色档」那条会红。
- **docs** 设置项标签与 hint（中 / 英）、字段注释、`Config` 注释、`README.md` 两处表格、`README.en.md` 两处表格（图标对照表 + 设置项表）、`docs/upgrading.md` 的升级验收清单里对「等待评审」图标的描述改回与屏幕一致：dsh-gitea-dispatch 自其 #56/#60 起交出自绘沙漏，不再是「列表笔」（Issues #23）。英文表格与升级验收清单是第一轮漏掉的，漏法与它自己要修的那条毛病同一种：zh 改了，而「照着核的人读的那份」没跟上。验收清单里写着一个已经不存在的形状，照它核的人只会得出「插件没生效」。`legacy/register-legacy-facets.tsx` 的 pen 保留为**兜底形状**并注明「仅 provider 缺席时现形，形状不一致是有意接受的」——provider 缺席时让形状与行内不一致，好过「等待评审彻底不进徽标」。
- **test** 新增 5 条用例：脉冲逐来源判定（含邻居开闪不影响 `pulse: false`）、明细取来源图标及其缺省兜底、点行与明细同序、同一 `now` 决定倒计时读数、#25② 的两处优先级分歧各一条 + 一条「无子智能体的已完成仍照常计入」的反向保护。

- **fix** 入库的构建产物比源码陈旧：`lib/types/index.js`（`tsdown` 的打包入口）比 `src/index.ts` 少 6 个配置项，导致发布出去的 `lib/index.js` 里 `Config` 只有 `showCompletedInBadge` 一个字段——**设置界面因此只画得出 1 个开关**，其余 6 项（进行中 / 待审批 / 定时任务 / 等待评审 / 悬停明细 / 数字阈值）在界面上无法配置。徽标行为不受影响（客户端对这些字段有「缺失即回落默认」的兜底），受影响的是可配置性。根因是 `tsc` 的 `incremental` 缓存（`lib/tsconfig.tsbuildinfo`）陈旧后**静默跳过输出且退出码为 0**，产物便一直停在旧版本。已全量重建 `lib/`，并新增 `tests/artifacts.node.test.mjs` 锁住「产物存在性 + `Config` 字段与源码对齐」，同时把全量重建的写法补进 `docs/upgrading.md`。
- **feat** 跨插件状态改为**协议**：本插件不再逐家适配，改由状态所有者注册 facet。新增 `src/client/facets.ts`（协议 v1 + 登记面）与 `docs/facet-protocol.md`（契约文档），client 入口导出 `registerGroupStatusFacet` / `GROUP_STATUS_FACET_PROTOCOL_VERSION`。加一个新状态源，本插件**零改动**。
- **refactor** 聚合与渲染去掉所有按来源写死的分支：`GroupLiveStatus` 不再有 `scheduled*` / `waitingReview*` 具名字段，改持 `facets: Map<id, {facet, fold}>`；徽标的数字取各来源自报的 `count` 之和，图标取来源自带的 `renderIcon`（缺则按 `tone` 退通用点），文案取 `label`（缺则「N 需要关注」，绝不把内部 id 念给用户），脉冲取 `pulse`。
- **refactor** 消费侧不再逐个调提供方 hook。facet 运行时可增删，而同一组件的 hook 序列必须恒定，逐个调会在注册面变化时直接抛 "Rendered more hooks than during the previous render"。改为订阅一个聚合外部存储 + 读版本号，与来源数量无关。
- **feat** 同 id 冲突由**来源**决胜而非注册顺序（宿主不保证 apply 先后）：`provider` 恒胜过渡适配器 `legacy`，低一方的登记被拒并在 console 点名。
- **fix** 登记面的通知改为**合并补跑**而非递归：订阅者在回调里再登记会嵌套递归（两个互相触发的订阅者即无界），且中间那轮看到的登记面是改到一半的。
- **fix** 未声明 `order` 的来源排在所有声明过之后（彼此按注册先后）。原先缺省为 `0`，新接入的陌生来源会插到既有状态前面抢视觉位置。
- **refactor** 过渡适配器的可测部分拆到 `src/client/legacy/store-source.ts`（纯函数）：与图标同文件的逻辑在本仓库根本 import 不动（`vitest.config.ts` 排除理由 (b)），"store 迟到"和"设置关掉哪个来源"这两处真会咬人的逻辑此前测不到。
- **test** 新增协议契约用例：`tests/facets.node.test.mjs`（校验、决胜、注销语义、排序、重入合并、缺省合并）与 `tests/legacy-bridge.client.spec.ts`（设置过滤、store 迟到与替换、提供方缺席、订阅接线）；`tests/badge-labels.client.spec.ts` 改为经真实适配器驱动，锁住"陌生来源不写分支也能读出来"。
- **chore** 新增文案键 `status.needsAttention`（中 / 英）。

- **fix** 对 dsh-gitea-dispatch 的适配只做了一半：徽标只消费它发布的 `state`，其余字段全丢。提供方按 issue #16 发布的条目是 `{ prNumber, state, startedAt?, waitMaxSec?, deadline? }`，本插件的接收类型只声明 `{ prNumber, state }`，于是「在等哪个 PR」「还要等多久」「窗口缺失」三件事到不了界面。现在悬停明细与 `aria-label` 带上 PR 号与剩余时长（分钟粒度：徽标只在提供方 store 通知时重渲染，秒级读数会停在旧值上撒谎），窗口缺失时照实说「等待评审」，不编造倒计时。实测：注入一条 `PR #990002` 的等待登记后，折叠的 `dsh-plugins` 徽标由 `1 进行中 · 1 等待评审 · 1 定时任务` 变为 `1 进行中 · 1 等待评审（剩 2分钟） · #990002 · 1 定时任务`；把等待窗口改成已过期则变为 `…（已超时）…`。
- **fix** `waiting` 与 `overdue` 此前只有颜色不同，文案都是「等待评审」。这与本插件自己为定时任务与等待评审选用不同图标的理由（只靠颜色区分对色盲用户不可用）自相矛盾，也丢掉了提供方算出来的状态。现在两者各有一句文案：`等待评审` 与 `等待评审（已超时）`。
- **fix** 等待评审超时不再触发徽标脉冲。数据所有者把 `overdue` 的会话行图标画成静止（其 `lib/waiting-glyph.js` 写明「超时后停动画：静止即不再期待，比继续闪动更能表达已经结束」），且其 `overdue` 只代表 CI 的等待窗口到期、不代表评审失败。同一条等待在行内静止、在父级徽标闪动，就是同一事实的两种说法。红色不变。判据抽成纯函数 `groupBadgeIsUrgent()`，定时任务的 overdue/urgent 仍脉冲。（该判据已在上面的 #22 条里进一步下沉到单个元素，`groupBadgeIsUrgent` 由 `facetPulseClass` 取代。）
- **refactor** 分组折叠交给提供方：能用到 `summarizeWaitingGroup()` 就用它（id 口径、状态排序、截止时刻算法都归它所有），缺失时才退回本仓库的等价实现 `summarizeWaitingGroupLocally()`。此前本插件自己重写了一遍查表，且比提供方少两条兜底（`session-` / `webhook-` 前缀形态），只会静默 miss；现在与 `cross-plugin-summary.ts` 的 `entryFor()` 共用同一条四形态规则。
- **refactor** 徽标文案拆到 `src/client/badge-labels.ts`（纯函数，零运行时 import）。`rows/GroupBadge.tsx` 引入宿主图标集，其 `require` 图只在 DSH 应用内解析得到（`vitest.config.ts` 排除理由 (b)），文案留在原地等于这批跨插件状态永远测不到。新增 `tests/badge-labels.client.spec.ts` 11 例锁住文案与脉冲判据。
- **feat** 等待评审的事实随多层聚合正确上卷：PR 号取并集、去重、升序，倒计时取组内最早的未到期截止（一侧无窗口不会抹掉另一侧的）。多个会话等同一个 PR 时，明细只写一次 `#15`。

## 0.2.2 — 2026-10-15

- **feat** 多层聚合：父分组折叠时，徽标聚合所有后代分组的会话状态，不再只看直接成员。嵌套的 workspace 目录结构现在能正确反映整棵子树的活动。
- **fix** 上面这条「多层聚合」交付时是坏的：折叠的父文件夹会**漏算处于展开状态的中间层文件夹**的会话。`directStatusesForGroups` 沿用了「展开即 `EMPTY_LIVE_STATUS`」的占位写法，而聚合器把这个值当输入消费，于是展开的中间层对祖先贡献 0。现在展开的分组同样被测量，「不画徽标」退回渲染层决定。实测：dsh-group-status 展开且 1 个运行中、dsh-gitea-dispatch 1、dsh-later 3 时，dsh-plugins 的折叠徽标由 `4` 修正为 `5`。
- **fix** 折叠文件夹时完全没有淡出动画。`AnimatedRows` 的 `resetKey` 混入了 `sessionLimits`，而上游在折叠时会把该组的 limit 重置回默认值 → `resetKey` 变化 → 动画被整个跳过。属上游行为（vendor 基线 `d70ad82`），非本仓库引入。副作用：「展开其余 N 个会话」现在也会淡入而非瞬时呈现。
- **test** 徽标管线的测试此前是**自欺**的：`groupOf()` 在测试里手工赋值 `group.liveStatus`，而那份手工副本编码的正是上面第一个错误语义——所以少算 bug 能一路绿灯合入。改为走真实管线 `deriveGroups → directStatusesForGroups → aggregateGroupStatuses`，并给聚合路径补上全折叠 / 全展开两侧的 perf 护栏。变异验证：把 bug 塞回去，红 6 个测试（此前 0 个）。
- **refactor** 未经聚合的行现在在类型上不可表示：`StatusedGroupNode`（`liveStatus` 必填）+ `withAggregatedStatus` 生产者。上游的 `GroupNode.liveStatus?` 与 vendored 文件的签名均未改动。
- **refactor** 删掉 `tree.ts` 里无人使用的 re-export（两个值只有测试在用，4 个跨插件 summary 类型零消费方）。`tree.ts` 相对上游基线的新增分歧 31 → 18 行。
- **docs** 修正 README 的徽标数字公式：漏了「运行中的子智能体」一项，且「有徽标就带数字」与 `countThreshold` 默认值 2 自相矛盾。
- **perf** 代价说明：为正确性放弃了「展开的分组跳过聚合计算」这一优化，展开分组现在也会被测量（折叠祖先需要它的数字）。该成本由新增的 perf 用例守住。
- **feat** 设置项从 1 个扩展到 7 个：5 个按状态显隐（进行中 / 待审批 / 已完成 / 定时任务 / 等待评审）+ 悬停明细开关 + 数字显示阈值。设置卡片分 3 个 section，每个开关独立控制对应来源的点/图标是否出现在折叠徽标、悬停明细与计数中。
- **feat** 数字显示阈值（`countThreshold`）：取代原来的布尔开关 `alwaysShowCount`。现在可以设置一个数字阈值，只有当聚合数量 >= 该阈值时才在徽标上显示数字。默认 2（即 count=1 时省略，因为状态点已表达"有东西"）；设为 1 则始终显示；设为 3 则 count=1 和 count=2 时都不显示。
- **fix** 设置项 `showCompletedInBadge` 在 GUI 里根本没有入口：宿主只把 `Config` 投影成客户端表单，插件页要插件自己往 `plugins.bundle.config` 注册卡片才画得出来。现在侧栏 **插件** → dsh-group-status 的 bundle 详情页有这张卡片，保存后写进 profile patch 并即时生效。外观与交互不自造——用官方 `SettingsForm` / `SettingsFormModel` / `Switch`，与「插件 → 官方 → 子智能体」同一套框架与取值。README 此前描述的路径是文档超前于实现，文案与升级手册已同步。
- **test** 新增字段规格（真实现）与卡片接线（官方组件契约等价桩）用例。

## 0.2.1 — 2026-10-15

与 0.2.2 同一分钟内发布（npm `08:02:01Z` / `08:02:48Z`），**仓库里没有对应提交，也没有 tag**：
`git log -S'"version": "0.2.1"' -- package.json` 零命中。两个版本的 tarball 也不同（unpacked 1390616 vs
1244786 字节），所以 0.2.1 的确切内容无法从仓库重建 —— 此处只如实记录这个缺口，不据猜测填写条目。

## 0.2.0 — 2026-10-12

首个正式发布。内容与下面的 `0.2.0-rc.2-fork1` 相同（unpacked 1269018 vs 1269025 字节，差值即版本号本身；
`files` 字段一致），特性清单见该小节。

## 0.2.0-rc.2-fork1

- **feat** 折叠分组聚合徽标：收起的文件夹行显示进行中（转圈）、待审批（黄点）、已完成（绿点）的聚合状态，带数字与悬停明细。
- **feat** 跨插件聚合（可选）：接入 dsh-later 定时任务（时钟图标）与 dsh-gitea-dispatch 等待评审（列表笔图标），未安装时静默降级。
- **feat** 设置项 `showCompletedInBadge`：可关闭折叠徽标上的「已完成」绿点，默认开启。
- **feat** 无障碍：徽标带 `role="img"` + 本地化 `aria-label`，悬停 `title` 同文案。
- **refactor** 拆分 `badge-settings` / `group-status` 模块，新增 `GroupBadge` 组件。
- **refactor** 上游 `tree.ts` / `Rows.tsx` 代码下沉，侧栏展开态与官方版本逐像素一致。
- **docs** 中英双语 README + 上游升级手册 + 跨插件摘要模板说明。
- **test** 上游 spec 本地可跑（vitest + jsdom），新增折叠聚合用例（计数、待处理类互斥、子智能体、空白/归档跳过、跨插件来源）。
