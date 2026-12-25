/**
 * 顶段上界的**三处对齐 + 换线信号**（Gitea #61）。
 *
 * ## 它在拦什么
 *
 * 本仓对内核代次的声明活在**三处**，而三处说的是同一句话：
 *
 *   ① `scripts/cross-kernel/generations.mjs` 的 `KERNEL_LINES` **末代**的 `engines`
 *      与 `peer` 两个字段（台账：唯一事实来源）；
 *   ② `package.json` 的 `engines.dsh` **末段**（准入口径：内核 0.2.1 起单独读它）；
 *   ③ `package.json` 的 12 枚 `@deepseek-ai/dsh-*` peer 的**尾段** caret
 *      （安装口径：npm/pnpm 解 peer，不带 `includePrerelease`）。
 *
 * 2026-12-15 的市场普查（Gitea #61）复核完，结论是「无需改范围」—— 顶段早已是
 * `>=0.3.0-rc.1 <0.4.0-0`。但「今天对齐」不是白来的，它会漂，漂法有两种，本文件各钉一种：
 *
 *   - **漂法一（顶段被悄悄改大）**：有人把 `<0.4.0-0` 改成 `<0.5.0-0` 想"一次放行 0.4 线"，
 *     却没走 `docs/upgrading.md` 挂的那份换线动作清单。钉法：把当前顶段**钉死**，
 *     改动它必须先改这道闸 —— 而改闸的人会看到闸里写着清单的第几步。
 *   - **漂法二（两侧说两句话）**：engines 末段与 peer 尾段各自改了一半。钉法：用宿主
 *     自己那份 semver 把两者展开成**比较符集合**做结构比对（比"挑几个版本试 satisfies"
 *     更强，也不会在边界版本上漏判）。
 *
 * ## 为什么是这三条判据，不是别的
 *
 * - 判据 ② 比的是**比较符集合**而不是探针版本集：caret 的展开本来就是比较符集合。
 *   ⚠️ 返回形状跟实现走（实测 7.8.5 是 `[["<op><ver>","<op><ver>"]]`，**没有 `.set`**），
 *   所以 `comparatorSet` 走一遍 `flat()` 捞字符串，不假设形状 —— 姊妹仓 dsh-suggest-ghost
 *   的第一版按文档写 `.set.map(...)` 当场 `Cannot read properties of undefined`。
 * - **只比末段**：低段的两侧**故意不相等**（0.2.2 线 clause 写 `>=0.2.2-alpha.2`、
 *   peer 写 `^0.2.2-rc.1`，理由是两套 semver 口径不同，见 `generations.mjs` 文件头与
 *   `docs/upgrading.md`「兼容声明为什么长这样」）。拿全串去比会得到一条永远红的看守。
 * - 判据 ③ 走**宿主自己的闸门**（`evaluatePluginCompatibility`），不在本仓重写范围数学。
 *   它回答的是行为问题："0.3.x 补丁线收不收得掉、0.4 线还拦不拦得住" —— 那正是普查
 *   里 `<0.4.0-0` 这一刀的**全部意义**，也是唯一能被用户察觉的部分。
 * - 台账与 `package.json` 的一致性由 `tests/artifacts.node.test.mjs` 守着（它从
 *   `KERNEL_LINES` 推导后反向断言）；本文件不重复那一条，只钉**顶段那个值**。
 *
 * ## 为什么 semver 要从 `dsh-app-boot` 的真路径取
 *
 * 本仓不直接依赖 semver（它只是 `dsh-app-boot` 的传递依赖），而 pnpm 的严格
 * `node_modules` 下 `createRequire(<仓库根>)('semver')` 会 `MODULE_NOT_FOUND`
 * （实测）。所以先 `realpathSync` 到 `dsh-app-boot` 的真实目录再解析 —— 拿到的正是
 * **门禁自己用的那一份**，范围数学不会漂。取不到时打 diagnostic 并返回，**不算通过**。
 *
 * ## 自证（判据 ④）
 *
 * 一条闸不能被证伪就只是装饰。三条注入，各对应一条判据：
 *
 *   ① 把台账末段上界改成 `<0.4.1-0` ⇒ 顶段钉死条红；
 *   ② 把一枚 peer 的尾段改成 `^0.2.3-alpha.4` ⇒ 两侧对齐条红；
 *   ③ 把 `engines.dsh` 末段缩回 `<0.4.1-0` ⇒ 门禁行为条红（`0.4.1` 从 pass 变 reject）。
 *
 * 任何一条注入没能变红 ⇒ 当场红（"闸坏了"与"码坏了"必须区分开）。另加反向对照：
 * 原样注入三处都绿。
 *
 * @module tests/declaration-ceiling
 */
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync, realpathSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

import { KERNEL_LINES, enginesDshRange, peerRange } from '../scripts/cross-kernel/generations.mjs'

/** 仓库根：本文件在 `tests/` 下。 */
const root = new URL('../', import.meta.url)
const rootDir = fileURLToPath(root)
const read = (p) => readFileSync(new URL(p, root), 'utf8')
const pkg = JSON.parse(read('package.json'))

/**
 * 钉住的顶段上界。**这是有意会被打破的那一条** —— 0.5.0 发布、走换线清单时改它，
 * 顺手把 `docs/upgrading.md`「软上限普查与换线动作清单」里的对应条目一起更新。
 * 上一次被打破是 2026-12-25（Gitea #69）：0.4 线登记，`0.4.0-0` → `0.5.0-0`。
 */
const PINNED_CEILING = '0.5.0-0'

/**
 * 门禁行为面的探针（2026-12-25 换线后实测值，见 `docs/upgrading.md` 的复核表）。
 *
 * `0.4.0-0` 留在 reject 一侧是**有意的**：数值标识符排在字母标识符之前，
 * `0.4.0-0 < 0.4.0-alpha.1`，两条 clause（`<0.4.0-0` 与 `>=0.4.0-alpha.1`）都收不住它
 * —— 挡的是这个哨兵值本身，而 npm 上从未发布过 `0.4.0-0`，代次一个不漏。
 */
const GATE_PASS = [
  '0.3.0-rc.1', '0.3.0-rc.2', '0.3.0', '0.3.1', '0.3.9',
  '0.4.0-alpha.1', '0.4.0-rc.1', '0.4.0', '0.4.1',
]
const GATE_REJECT = ['0.4.0-0', '0.5.0-0', '0.5.0', '1.0.0']

// ── 小工具 ──

/** `||` 并集里取末段（换线就是换末段）。 */
const lastClause = (range) => String(range).split('||').pop().trim()

/** 一条 clause 的上界（`<0.4.0-0` → `0.4.0-0`）；取不到返回 `undefined`。 */
const upperBound = (clause) => /<(\S+?)\s*$/.exec(String(clause).trim())?.[1]

/** `peerDependencies` 里的代次并集条目（`@deepseek-ai/dsh-*`；cordis 不在此列）。 */
const generationPeers = (manifest) =>
  Object.entries(manifest.peerDependencies ?? {})
    .filter(([name]) => name.startsWith('@deepseek-ai/dsh-'))
    .map(([name, range]) => ({ name, range }))

/**
 * 把一个范围展开成排序后的比较符集合。
 * @param semver - 宿主自己那份 semver。
 * @param range - 范围串。
 * @returns 排序后的比较符数组；`toComparators` 缺席时抛错（不静默返回空集）。
 */
const comparatorSet = (semver, range) => {
  const raw = semver.toComparators(range)
  assert.ok(Array.isArray(raw), `semver.toComparators(${range}) 应当返回数组`)
  return [...raw.flat()].map(String).sort()
}

/** 取宿主自己那份 semver；取不到返回 `undefined`（调用方记未判定，别塞默认值）。 */
function loadSemver() {
  const candidates = [
    join(rootDir, 'package.json'),
    join(rootDir, 'node_modules', '@deepseek-ai', 'dsh-app-boot', 'package.json'),
  ]
  for (const entry of candidates) {
    try {
      const req = createRequire(realpathSync(entry))
      const mod = req('semver')
      if (mod && typeof mod.toComparators === 'function') return mod
    } catch {
      /* 试下一个 */
    }
  }
  return undefined
}

/** 宿主自己的准入闸门；取不到返回 `undefined`。 */
function loadGate() {
  try {
    const mod = createRequire(join(rootDir, 'package.json'))('@deepseek-ai/dsh-app-boot')
    return typeof mod.evaluatePluginCompatibility === 'function' ? mod : undefined
  } catch {
    return undefined
  }
}

// ── 三条判据（各自是纯函数：返回 issue 字符串，或 `undefined` 表示通过）──
//
// 写成纯函数而不是直接 assert，是为了让判据 ④ 能对**注入过**的输入复用同一份逻辑：
// 自证走的必须是真判据，不是另写一遍的近似品。

/** 判据 ①：台账末代、`engines.dsh` 末段、peer 尾段三处的顶段上界都等于钉住的那个值。 */
function ceilingIssue({ lines, manifest }) {
  const last = lines[lines.length - 1]
  if (last === undefined) return 'KERNEL_LINES 是空的'

  const ledgerUpper = upperBound(last.engines)
  if (ledgerUpper !== PINNED_CEILING) {
    return `台账末代（${last.entry}）的上界是 ${ledgerUpper}，钉住的是 ${PINNED_CEILING}`
  }

  const declaredTail = lastClause(manifest.engines?.dsh)
  if (declaredTail !== last.engines) {
    return `package.json 的 engines.dsh 末段「${declaredTail}」与台账末代「${last.engines}」不一致`
  }

  const peerTail = lastClause(peerRange())
  if (peerTail !== last.peer) {
    return `代次台账推导出的 peer 尾段「${peerTail}」与台账末代的 peer 字段「${last.peer}」不一致`
  }

  return undefined
}

/** 判据 ②：`engines.dsh` 末段与每枚 peer 的尾段 caret 展开成同一组比较符（只比末段）。 */
function alignmentIssue({ semver, manifest }) {
  const clause = lastClause(manifest.engines?.dsh)
  const peers = generationPeers(manifest)
  if (peers.length === 0) return 'peerDependencies 里没有 @deepseek-ai/dsh-* 条目'

  const want = comparatorSet(semver, clause)
  const divergent = []
  for (const { name, range } of peers) {
    const tail = lastClause(range)
    const got = comparatorSet(semver, tail)
    if (got.join() !== want.join()) divergent.push(`${name}: 尾段「${tail}」→ [${got}] ≠ [${want}]`)
  }
  return divergent.length === 0 ? undefined : divergent.join('；')
}

/** 判据 ③：宿主闸门放行 0.3.x 补丁线，且照旧把 0.4 线拦在门外。 */
function gateIssue({ gate, manifest }) {
  const wrong = []
  for (const version of GATE_PASS) {
    if (gate.evaluatePluginCompatibility(manifest, {}, version) !== undefined) {
      wrong.push(`${version} 应当 pass 却被拒`)
    }
  }
  for (const version of GATE_REJECT) {
    if (gate.evaluatePluginCompatibility(manifest, {}, version) === undefined) {
      wrong.push(`${version} 应当 reject 却放行了`)
    }
  }
  return wrong.length === 0 ? undefined : wrong.join('；')
}

// ── 用例 ──

test('顶段上界钉死：台账末代、engines.dsh 末段、peer 尾段三处一致', (t) => {
  const issue = ceilingIssue({ lines: KERNEL_LINES, manifest: pkg })
  assert.equal(
    issue,
    undefined,
    `${issue}。\n`
      + `  顶段上界是**有意会被打破**的那一条：它变了通常意味着内核跨到了 0.4 线。\n`
      + '  该做什么：照 docs/upgrading.md「软上限普查与换线动作清单（2026-12-15，Gitea #61）」\n'
      + '  走一遍 —— 往 KERNEL_LINES **追加**一条线（不要改上一段的上界），再跟开发依赖线、\n'
      + '  CI 的 DSH_RUNTIME_VERSION、CHANGELOG 与两份 README；最后回来改本文件的 PINNED_CEILING。',
  )
  t.diagnostic(
    `顶段上界 ${PINNED_CEILING}；台账末代 ${KERNEL_LINES.at(-1).entry}`
      + `；engines.dsh 末段「${lastClause(pkg.engines.dsh)}」；`
      + `peer 尾段「${lastClause(peerRange())}」—— 三处一致`,
  )
})

test('12 枚 dsh-* peer 的尾段 caret 与 engines 末段展开成同一组比较符', (t) => {
  const semver = loadSemver()
  if (semver === undefined) {
    t.diagnostic('解析不到 semver（先 pnpm install）—— 未判定，不算通过')
    return
  }
  const issue = alignmentIssue({ semver, manifest: pkg })
  const peers = generationPeers(pkg)
  assert.equal(
    issue,
    undefined,
    `安装口径与准入口径在说两句话：${issue}。\n`
      + '  engines.dsh 存在时内核只认它、忽略 peer，所以这条红不影响准入；它拦的是\n'
      + '  「≤0.2.0 内核只读 peer」与「npm/pnpm 解 peer」这两侧的口径漂移。\n'
      + '  ⚠️ 只该比末段：低段两侧故意不相等（0.2.2 线见 generations.mjs 文件头）。',
  )
  t.diagnostic(
    `${peers.length} 枚 dsh-* peer 的尾段「${lastClause(peers[0].range)}」与 engines 末段`
      + `「${lastClause(pkg.engines.dsh)}」的比较符集合逐字相同`
      + `（semver ${createRequire(realpathSync(join(rootDir, 'node_modules', '@deepseek-ai', 'dsh-app-boot', 'package.json')))('semver/package.json').version}）`,
  )
})

test('宿主闸门放行 0.3.x 补丁线与 0.4 线，且照旧把 0.5 线拦在门外', (t) => {
  const gate = loadGate()
  if (gate === undefined) {
    t.diagnostic('本仓 node_modules 里没有 @deepseek-ai/dsh-app-boot —— 先 pnpm install，否则这条不判')
    return
  }
  const issue = gateIssue({ gate, manifest: pkg })
  assert.equal(
    issue,
    undefined,
    `门禁行为与声明不符：${issue}。\n`
      + `  当前声明 ${enginesDshRange()}。\n`
      + `  ${GATE_PASS.join(' / ')} 全 pass 是「<${PINNED_CEILING} 把 0.3.x 补丁线与 0.4 线一次收掉」的意义；\n`
      + `  ${GATE_REJECT.join(' / ')} 全 reject 是 0.5 线接棒拦截（0.4.0-0 哨兵除外，见探针注释）。`,
  )
  t.diagnostic(
    `${GATE_PASS.length} 个 0.3.x / 0.4 线代次全 pass、${GATE_REJECT.length} 个 0.5 线（含哨兵）全 reject`
      + '（判据取自宿主自己的 evaluatePluginCompatibility）',
  )
})

test('守卫自己不是摆设：三条注入各点亮一条判据，原样注入全绿', () => {
  /** 深拷贝一份 manifest 再改，别污染模块级 `pkg`。 */
  const mutate = (patch) => JSON.parse(JSON.stringify(patch))
  const clone = () => JSON.parse(JSON.stringify(pkg))

  // 反向对照：原样注入三处都绿（否则下面的"变红"可能只是注入本来就不成立）。
  assert.equal(ceilingIssue({ lines: KERNEL_LINES, manifest: pkg }), undefined, '反向对照：顶段条不该红')
  const semver = loadSemver()
  if (semver !== undefined) {
    assert.equal(alignmentIssue({ semver, manifest: pkg }), undefined, '反向对照：对齐条不该红')
  }
  const gate = loadGate()
  if (gate !== undefined) {
    assert.equal(gateIssue({ gate, manifest: pkg }), undefined, '反向对照：门禁条不该红')
  }

  // 注入 ①：台账末段上界缩回 `<0.4.1-0` ⇒ 顶段钉死条必须红。
  const shrunkLedger = KERNEL_LINES.map((line, i) =>
    i === KERNEL_LINES.length - 1 ? { ...line, engines: `>=${line.entry} <0.4.1-0` } : line)
  assert.match(
    ceilingIssue({ lines: shrunkLedger, manifest: pkg }) ?? '',
    /上界是 0\.4\.1-0/,
    '注入①没能点亮顶段钉死条 —— 这条闸是空过的',
  )

  // 注入 ②：把一枚 peer 的尾段换成别的线 ⇒ 两侧对齐条必须红。
  const misaligned = mutate(pkg)
  const firstPeer = generationPeers(misaligned)[0]
  misaligned.peerDependencies[firstPeer.name] = '^0.2.1-rc.2 || ^0.2.2-rc.1 || ^0.2.3-alpha.4'
  if (semver !== undefined) {
    assert.match(
      alignmentIssue({ semver, manifest: misaligned }) ?? '',
      /在说两句话|≠/,
      '注入②没能点亮两侧对齐条 —— 这条闸是空过的',
    )
  }

  // 注入 ③：engines.dsh 末段缩回 `<0.4.1-0` ⇒ 门禁行为条必须红（0.4.1 从 pass 变 reject）。
  const shrunkRange = mutate(pkg)
  shrunkRange.engines.dsh = enginesDshRange().replace(`<${PINNED_CEILING}`, '<0.4.1-0')
  if (gate !== undefined) {
    assert.match(
      gateIssue({ gate, manifest: shrunkRange }) ?? '',
      /0\.4\.1/,
      '注入③没能点亮门禁行为条 —— 这条闸是空过的',
    )
  }
})