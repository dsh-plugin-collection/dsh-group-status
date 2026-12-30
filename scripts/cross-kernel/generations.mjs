/**
 * 内核代次台账 —— 声明面的**唯一**事实来源。
 *
 * ## 为什么需要它
 *
 * 「本包支持哪些内核代次」这件事今天写在**三个**地方：`engines.dsh`、12 条
 * `@deepseek-ai/dsh-*` peer 的范围、以及 `tests/artifacts.node.test.mjs` 里硬编码的期望值。
 * 三份各写一遍就会漂 —— 姊妹仓 dsh-suggest-ghost 实测漂过一次（peer 枚举里有某代次而
 * 代次表里没有，两边都自称唯一真相）。加一条 `|| >=0.4.0-rc.1 <0.5.0-0` 要同时改四处，
 * 漏一处的症状还各不相同：漏 engines 是新代次被硬 skip，漏 peer 是**旧内核**误判兼容，
 * 漏测试是守卫假绿。
 *
 * 所以声明由这里推导，看守测试与文档都从这份表取。
 *
 * ## 一条「线」是什么
 *
 * 一条线 = `engines.dsh` 里的一条 clause + peer 里对应的那一条 caret 范围。两者**不是**
 * 机械对应关系，这是本表存在的主要理由：
 *
 * - `>=0.2.1-rc.2 <0.2.2-0` ↔ `^0.2.1-rc.2`：下界就是该线入口，看着像同一件事。
 * - `>=0.2.2-alpha.2 <0.2.3-0` ↔ `^0.2.2-rc.1`：**不是**。clause 的下界取 alpha.2
 *   （0.2.2 线上第一个能跑的代次），peer 的入口取 rc.1。差别在语义：`^0.2.2-alpha.2`
 *   在 node-semver 默认规则（`includePrerelease: false`，即 npm/pnpm 自己解 peer 时用的
 *   那一套）下**匹配不到** `0.2.2-rc.1` —— 预发布只对同 `[major,minor,patch]` 元组的范围
 *   可见，而 `0.2.2-rc.1` 的元组 `[0,2,2]` 上没有对应的预发布限定入口。内核自己的
 *   `evaluatePluginCompatibility` 用 `includePrerelease: true`，两者口径不同。
 *   台账里逐条写清，别在下一个代次重新推一遍。
 *
 * 上界一律带 `-0`（`<0.2.3-0` 而不是 `<0.2.3`）：不带 `-0` 时 `0.2.3-alpha.1` 会落进
 * `<0.2.3` 的补集之外……准确说是不带 `-0` 的范围匹配不到下一 minor 的预发布，
 * 于是 0.2.3 线的 alpha 全被挡在门外。
 *
 * ## 加一个代次要改什么
 *
 * 只改这里。`tests/artifacts.node.test.mjs` 的两条用例会立刻抓住 package.json 没跟上；
 * `.github/workflows/ci.yml` 的 `DSH_RUNTIME_VERSION` 与 `devDependencies` 的 27 个宿主包
 * 另有一道看守（`tests/version-line.node.test.mjs` 第 4 条），那是**另一条线**的事 ——
 * 它管「本仓用什么版本编译与跑测试」，不管「声明支持到哪儿」。
 *
 * @module dsh-group-status/cross-kernel/generations
 */

/**
 * 已声明的内核代次线，按 `engines.dsh` 里的出现顺序。
 *
 * - `entry`    该线**开发依赖线末代**的精确版本，也是 `devDependencies` 的取值来源
 *   （`DEV_KERNEL_VERSION` 由它推导）。⚠️ 它**不必等于**该线 `engines` 的下界：0.2.1 /
 *   0.2.2 两条线上两者恰好同值，0.3.0 线开始分叉 —— 线入口是 `engines` 下界的
 *   `0.3.0-rc.1`，而开发依赖线随每个同元组 rc 往上走。读表时别把它当线入口；
 *   「声明支持到哪儿」只看 `engines` / `peer` 两个字段。
 * - `engines`  `engines.dsh` 里属于这条线的那一条 clause（下界带 `-pre`，上界带 `-0`）；
 * - `peer`     peer 里属于这条线的那一条 caret 范围（**不必等于** `^${entry}`，见文件头）；
 * - `verified` 这一线上真跑过哪些面、跑到什么程度。写给人与 `docs/upgrading.md` 对齐用，
 *   不参与推导 —— 推导只看 `engines` / `peer` 两个字段。
 */
export const KERNEL_LINES = [
  {
    entry: '0.2.1-rc.2',
    engines: '>=0.2.1-rc.2 <0.2.2-0',
    peer: '^0.2.1-rc.2',
    verified: [
      '0.2.1-rc.2 / rc.3 / rc.4：门禁（本运行时 + 0.2.1+ 语义双判）、冷启动装配、'
      + '`dsh.client.inject` 12 个包可解析、`tsc`（对着该代次真实 `.d.ts`）、'
      + '`vitest` + `node --test` 全过（2026-10-27 实跑）。',
      '0.2.1-rc.2 另做过真 GUI 功能验收：分组行 / 会话行 / 视图菜单 / 扁平列表 / 搜索、'
      + '折叠徽标、悬停明细两行。',
    ],
  },
  {
    entry: '0.2.2-rc.1',
    engines: '>=0.2.2-alpha.2 <0.2.3-0',
    peer: '^0.2.2-rc.1',
    verified: [
      '0.2.2-rc.1：0.2.2 线入口，2026-11-11 起是开发依赖线；契约面逐文件复核过'
      + '（`docs/upgrading.md`「0.2.2-rc.1 的契约面复核」）。',
      '0.2.2-rc.2：2026-11-12 验过类型面、spec 面与契约守卫，同日补验门禁 / 冷启动装配 / '
      + '真 GUI（`docs/upgrading.md`「真 GUI 验收记录（2026-11-12）」）。',
      '0.2.2-rc.3 / rc.4：契约守卫绿（`visiblePendingKind` 的 kind 集合与两个状态事实未变），'
      + '未做真 GUI。',
      '0.2.2-rc.5：当时的 npm `latest`（0.3.0 线从 Gitea #56 起接棒）。'
      + '**真 GUI 面未跑** —— 登记时只有门禁与类型面。',
    ],
  },
  {
    entry: '0.3.0-rc.4',
    engines: '>=0.3.0-rc.1 <0.4.0-0',
    peer: '^0.3.0-rc.1',
    verified: [
      '0.3.0-rc.1：Gitea #56 换线目标（npm `next`）。13 个 client/api 包同时改契约面，'
      + '本仓消费面最大；`SessionStatusSnapshot` / `useSessionStatus` 从 '
      + '`dsh-client-ui-session/client` 拆到新包 `dsh-client-ui-session-status/client`，'
      + '本包改用结构声明接住（`src/client/session-status.ts`）。',
      '本代是 rc：**不构成对 0.3.0 正式版的承诺**，正式版发布后要另登一条重跑才有结论。',
      '0.3.0-rc.2（2026-12-16 起为开发依赖线）：同元组换 rc，`engines.dsh` 与 peer 条款'
      + '不动（姊妹仓 dsh-suggest-ghost #241 的判据：同元组的 rc 只花「登记 + 重跑」）。'
      + '登记时四面重跑全绿（tsc / node --test / vitest / build+drift）。'
      + '⚠️ 真 GUI 面**未跑**——与 0.2.2-rc.2/rc.3/rc.4 同口径，补跑后回填本条。',
      '0.3.0-rc.3（2026-12-17 起为开发依赖线；npm `latest` 与 `next` 同指它）：同元组换 rc，'
      + '`engines.dsh` 与 12 条 peer 条款照旧不动（判据同上一条）。rc.2 → rc.3 的四条升级'
      + '指南全在 chat 预设工具与电脑操作（CUA）面，不碰本包任何消费面；25 个消费包的 '
      + '`lib/types/**/*.d.ts` rc.2 vs rc.3 **逐字节相同**；`pnpm check-upstream --latest` '
      + '对 rc.3 判契约一致（pendingInteraction.kind 仍是 approval / plan-review / question）；'
      + 'fork 基线 `dsh-client-ui-workspace/lib/client.js` 逐字节相同 → 本轮**无需 rebase**。'
      + '唯一行为增量在 `dsh-api-remotes`：userQuestions 新增 holdTimeout / watchTimeout'
      + '（additive，无删除，本包不消费）。宿主 cordis 声明抬到 `~4.2.1`，见 HOST_LIB_RANGES。',
      '0.3.0-rc.4（2026-12-22 起为开发依赖线；登记时 npm `latest` 与 `next` 同指它，'
      + '此后 `next` 移向 rc.5、开发依赖线移向 0.4.0-alpha.1）：同元组换 rc，'
      + '`engines.dsh` 与 12 条 peer 条款照旧不动。rc.3 → rc.4 **一条升级指南都没有**'
      + '（`upgrade-guide/` 里没有 `v0.3.0-rc.3/` 目录）；25 个消费包的 `lib/types/**/*.d.ts` '
      + 'rc.3 vs rc.4 逐字节相同；`dsh-client-ui-sidebar/lib/client.js` 的唯一差异是构建版本串'
      + '（`0.3.0-rc.3-4dc8703` → `0.3.0-rc.4-63fc956`）；cordis / schemastery 声明与 rc.3 相同'
      + '（`~4.2.1` / `~3.20.1`），HOST_LIB_RANGES 不动。真 GUI 面在 rc.4 实例上复跑过'
      + '（折叠徽标 / 悬停明细 / 设置卡片，见 docs/upgrading.md）。',
    ],
  },
  {
    entry: '0.4.0-rc.2',
    engines: '>=0.4.0-alpha.1 <0.5.0-0',
    peer: '^0.4.0-alpha.1',
    verified: [
      '0.4.0-alpha.1：**换线代次**——0.3.x 之后的第一条新线，npm `alpha` 通道指向它'
      + '（`latest` 仍是 0.3.0-rc.4，`next` 是 0.3.0-rc.5）。Gitea #69 登记；'
      + 'dsh-later 同日走过同一条路（其 #277 / #279），判据与取证口径对齐。',
      '开发依赖线随之切换（2026-12-25 起）：27 枚 `@deepseek-ai/dsh-*` 升 `0.4.0-alpha.1`，'
      + 'cordis `~4.2.2-alpha.3`、schemastery `~3.20.2-alpha.3`（0.4 宿主自己的声明，'
      + '见 `HOST_LIB_RANGES`）。四面（tsc / node --test / vitest / build+drift）'
      + '在新契约上重跑，逐面结论与真 GUI 验收见 `docs/upgrading.md`'
      + '「0.4.0-alpha.1 换线记录」。',
      '声明面：`engines.dsh` 增 `>=0.4.0-alpha.1 <0.5.0-0`、peer 增 `^0.4.0-alpha.1`'
      + '（两者都由本表推导，见 `sync:peers`）。0.3 线的 `<0.4.0-0` **不动**'
      + '（换线清单「追加，不改上一段的上界」）：`0.4.0-0` 本身落在两条 clause 的'
      + '接缝外（数值标识符排在字母标识符前，`0.4.0-0 < 0.4.0-alpha.1`），'
      + 'npm 上也没有发布过这个版本——挡的是哨兵值，不是代次。',
      '0.4.0-rc.2（2026-12-30 起为开发依赖线；npm `latest` 与 `next` 同指它）：同线 rc 抬，'
      + '`engines.dsh` 与 12 条 peer 条款照旧不动。与 rc.3→rc.4 不同，这一代**类型面动了**：'
      + '25 个消费包的 `lib/types` 全有差异（primitives 245 文件 / conversation 190 / '
      + 'session-controller 116 等），tsc 四条红全是官方改名或搬家——'
      + '`SessionSearchResultItem`→`SessionSearchItem`、`ISessions.search`→`searchStream`'
      + '（流式帧），适配器在 `searchSessions` 里收帧、保持 settled 契约不变。'
      + '宿主库声明抬到 cordis `~4.3.0`、schemastery `~3.21.0`（`HOST_LIB_RANGES` 跟随，'
      + 'cordisPeer 并上 `|| ^4.3.0`）。v0.4.0-alpha.1→rc.2 的升级指南里唯一可能命中本包的是'
      + ' cordis 关联服务键 `.`→`:` 命中本包：新 cordis 有无告警兼容层（P19），旧键仍可解析；'
      + '而老线的 cordis 不认 `:`，故 inject **保持 `.` 形态**，迁移推迟到兼容层移除时。'
      + '官方 workspace 基线抽查（槽位名、read-state 注册、搜索契约）无变化，无需 rebase。'
      + '真 GUI 在 rc.2 实例复跑：行菜单 read-state（order 250）在位，控制台零错误。',
    ],
  },
]

/**
 * cordis / schemastery 的声明范围。
 *
 * 这两个库**不逐线枚举**（`KERNEL_LINES` 里没有它们）：它们跟的是自己的版本线 ——
 * cordis 4.x、schemastery 3.x —— 而 `@deepseek-ai/dsh*` 才与启动器同步打版本。
 * 把它们塞进逐线枚举会得到 `ERR_PNPM_NO_MATCHING_VERSION`（实测过）。
 *
 * 三个值都随内核换代抬（最后一次是 2026-12-30 随 0.4.0-rc.2 登记），取值方向
 * 各不相同，别当成笔误统一掉：
 *
 * - `cordisPeer` —— peer 的职责是**别造出两份 cordis 实例**。cordis 是
 *   `PLATFORM_MODULES` 之一（`build/tools/platform.ts`），运行期由宿主模块表提供，
 *   所以 peer 要的是「下界」而不是「等于某一代」。逐线看：0.2.2 线用 cordis 4.1.0、
 *   0.3.0 线用 4.2.0 / 4.2.1，`^4.1.0` 一条就够，都不触发 `Conflicting peer
 *   dependency`；写成 `~4.2.0` 的话，0.2.2-rc.5 这类落脚点会拿到一份嵌套的 4.2.0
 *   ——那是把代价从少数代次挪到多数代次，不是消除它。0.4 线用预发布 cordis：
 *   alpha.1 是 **4.2.2-alpha.3**（元组 `[4,2,2]`，在 `^4.1.0` 的比较子里没有预发布
 *   入口，实测 `satisfies('4.2.2-alpha.3','^4.1.0') === false`），rc.2 抬到
 *   **4.3.0**（元组 `[4,3,0]`，同样不被前两条认领）。所以并集每抬一次加一条：
 *   `^4.1.0 || ^4.2.2-alpha.3 || ^4.3.0`，各自认领自己元组的那一代，老线不受影响
 *   （并集对 4.1.0 / 4.2.1 / 4.2.2-alpha.3 / 4.3.0 逐一实测为真）。姊妹仓
 *   dsh-gitea-dispatch 的 `^4.0.1 || ^4.1.0 || ^4.2.0` 是同形先例。
 * - `cordisDev: '~4.3.0'` —— 开发依赖的职责正相反：它是 `tsc` 看见的那一份，
 *   必须**等于**本仓要对齐的那一代内核所用的版本。0.4.0-rc.2 的宿主包
 *   （`dsh-app-boot` / `dsh-client-ui-workspace` / `dsh-settings` 等）声明 cordis
 *   `~4.3.0`，开发线取同值；停在 `~4.2.2-alpha.3` 会让 tsc 校验旧一代契约。
 *   实测 4.2.2-alpha.3 与 4.3.0 之间 `lib/types` 无破坏性差异（换线后 tsc 零错即证据），
 *   但**实装树必须跟着换**。留范围而不钉精确版本，是因为 pnpm 按 lockfile 钉死，
 *   而范围能让「cordis 出 4.3.x 补丁」时不必改这里。
 * - `schemastery: '~3.21.0'` —— 本包唯一的真依赖（`src/index.ts` 的 `Schema`），
 *   随内核走。0.4.0-rc.2 的宿主（`dsh-client-ui-workspace` 的依赖、`dsh-settings`
 *   的 peer）声明 `~3.21.0`；实测它**不**满足旧值 `~3.20.2-alpha.3`（预发布元组
 *   可见性，同上），本包若停在旧值，pnpm 会同时装两棵，`tsc` 给 `Config` 出声明时
 *   报 TS2742（2026-12-17 在 rc.3 上实测踩过，方向相反的一次：那时是宿主声明
 *   `~3.20.1` 而本包停在 `~3.20.0`）。本包只用到 `Schema.object` / `.boolean()` /
 *   `.number()` / `.default()` / `.volatile()`，3.19.0 → 3.20.1 逐字节相同（实测），
 *   3.20.x → 3.21.0 的对应面在换线重跑里复核。
 */
export const HOST_LIB_RANGES = {
  cordisPeer: '^4.1.0 || ^4.2.2-alpha.3 || ^4.3.0',
  cordisDev: '~4.3.0',
  schemastery: '~3.21.0',
}

/**
 * `devDependencies` 里 27 个 `@deepseek-ai/dsh-*` 应当钉的精确版本。
 *
 * 取**最后一条线的 `entry`**，也就是本仓的开发依赖线末代。依据见
 * `tests/version-line.node.test.mjs` 的头注释：开发依赖线是 `tsc` 与全部用例的**类型契约
 * 来源**，它停在旧代次时「支持新代次」只有真内核证据、没有「本仓测试跑在新契约上」的证据。
 * 而该看守的判据 4 要求它**整号等于**宿主版本（不是 major.minor），所以宿主一换代这里
 * 必须跟着改并重新 install —— 2026-12-17 宿主升 0.3.0-rc.3 时它就是红的。
 * ⚠️ 这条与「声明支持到哪儿」是两件事，两边都得跟上 —— 实测漂过一次。
 * ⚠️ `entry` 在 0.3.0 线上**不是线入口**（线入口是 `engines` 下界的 `0.3.0-rc.1`），
 *   见 `KERNEL_LINES` 的字段说明；`VERIFY_VERSIONS` 由 `entry` 推导，同样会跟着漂。
 */
export const DEV_KERNEL_VERSION = KERNEL_LINES[KERNEL_LINES.length - 1].entry

/** `engines.dsh` 的完整范围串。 */
export const enginesDshRange = () => KERNEL_LINES.map((line) => line.engines).join(' || ')

/** 每条 `@deepseek-ai/dsh-*` peer 的完整范围串（12 条逐字相同）。 */
export const peerRange = () => KERNEL_LINES.map((line) => line.peer).join(' || ')

/**
 * `devkit/matrix.mjs --versions` 的默认清单：每条线的入口，外加当前 npm `latest`。
 *
 * 为什么把 latest 也放进去：`latest` 是**用户会自动装上的那一代**，而它未必是任何一条线
 * 的入口（0.2.2 线的 latest 是 rc.5，入口是 rc.1）。只测入口等于「用户正在用的那一代
 * 没有验证记录」。
 */
export const VERIFY_VERSIONS = [
  ...KERNEL_LINES.map((line) => line.entry),
  '0.2.2-rc.5',
]

/** 按入口代次取一条线；取不到返回 `undefined`（调用方自己报「未知代次」，别塞默认值）。 */
export function lineByEntry(entry) {
  return KERNEL_LINES.find((line) => line.entry === entry)
}
