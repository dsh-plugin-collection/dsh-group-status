/**
 * 「声明支持到的代次」与「registry 上真实存在的代次」之间的看守。
 *
 * ## 它在拦什么
 *
 * `engines.dsh` 的上界挡住的不是"下一版"，而是**一条线**。0.2.3 线只发到 `alpha.4` 就被
 * 整体改叫 0.3.0，所以 `<0.2.3-0` 挡掉的是一条被跳过的线 —— 那是故意的。代价是：
 * DSH 一旦跨到下一条线（0.4.0），本包会被**整条拒掉**，而拒掉的形态很安静：
 * 启动器打一行 `skipping profile bundle`，插件管理器亮一行红字，别的一切正常。
 *
 * 2026-12-14 真发生过一次：主检出停在落后 main 7 个提交的分支上，那份 manifest 没有
 * 0.3.0 条款，而宿主的 `latest` 已经移到 `0.3.0-rc.1`。插件管理器说"不兼容"，
 * 仓库里 `npm test` 却是绿的 —— 因为没有任何一条看守去问"registry 上的版本被覆盖了吗"。
 *
 * 所以这条看守问的就是那句话：**npm 上 `latest` / `next` / `alpha` 三个 dist-tag 指向的
 * 版本，以及已发布的最高版本，本包的 `engines.dsh` 都必须放行。**
 *
 * ## 为什么用宿主自己的闸门，而不是自己解析范围
 *
 * `evaluatePluginCompatibility` 是准入的唯一权威（`includePrerelease: true`、
 * 预发布按 tuple 匹配那一套全在它里面）。自己重写一遍范围匹配就会漂 —— 实测过：
 * `0.3.1-rc.1` 按直觉"tuple 不同所以不匹配"，闸门却判 MET。所以这里不解析，只调用。
 *
 * 闸门从**本仓的 devDependencies** 取（`@deepseek-ai/dsh-app-boot` 钉在开发依赖线上），
 * 不是从 PATH 上的 `dsh` CLI —— 后者在 CI 容器里不存在，那样这条看守在 CI 里会静默跳过，
 * 而 CI 恰恰是最该拦得住的地方。`tests/version-line.node.test.mjs` 走的是 CLI 那条路
 * （它要回答的是"本机宿主是哪一代"），两者用途不同，不是重复。
 *
 * ## 未判定 ≠ 绿
 *
 * npm 查不到时（断网、registry 抖动）打 diagnostic 并返回，**不算通过**。
 * 这与 `version-line` 拿不到宿主版本时的处置一致：宁可说"没判"，不要假绿。
 *
 * ## 为什么 `alpha` 不判（这条别"修"回去）
 *
 * 2026-12-14 第一次写这条看守时判了三个 tag，当场红在一个**假阳性**上：
 * `alpha` 指着 `0.3.0-alpha.1`，而本包 0.3.0 线的入口是 `0.3.0-rc.1` —— alpha.1 比入口
 * **更旧**，被拒是对的（那条线的验证入口就是 rc.1）。也就是说 `alpha` 可以合法地指着
 * 一个"已被同线更新的预发布取代"的版本。
 *
 * 所以判的是 `latest`（用户会自动装到的那个，也是 `docs/upgrading.md` 升基线触发清单的
 * 第 1 条）、`next`（新线常常先落在这里而 `latest` 还没动 —— Issues #56 发生时正是这个
 * 形态：`next` 已是 0.3.0-rc.1 而 `latest` 还是 0.2.2-rc.5），以及**已发布的最高版**
 * （最早信号，未打标签的预发布也拦得住）。`alpha` 只在 diagnostic 里报出来。
 *
 * @module tests/engines-coverage
 */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { test } from 'node:test'

const require = createRequire(import.meta.url)
const pkg = require('../package.json')

/**
 * 逐个 dist-tag 判。**`alpha` 故意不判**，见文件头「为什么 alpha 不判」。
 */
const ASSERTED_TAGS = ['latest', 'next']

/**
 * 读 registry 上 `@deepseek-ai/dsh` 的 dist-tags 与全部已发布版本。
 * @returns `{ tags, highest }`；查不到时返回 `undefined`（调用方记未判定，不要塞默认值）。
 */
function readRegistry() {
  let raw
  try {
    raw = execFileSync('npm', ['view', '@deepseek-ai/dsh', '--json'], {
      encoding: 'utf8',
      timeout: 60_000,
      stdio: ['ignore', 'pipe', 'ignore'],
    })
  } catch {
    return undefined
  }
  let manifest
  try {
    manifest = JSON.parse(raw)
  } catch {
    return undefined
  }
  const tags = manifest['dist-tags'] ?? {}
  const versions = Array.isArray(manifest.versions) ? manifest.versions : []
  if (versions.length === 0) return undefined
  // 已发布的最高版：`latest` 标签可能落后（这个包历史上就落后过，还指着 0.0.1-rc.1
  // 而最新已是 0.2.x），所以取数组里最大的那个，别信标签。
  const highest = versions.reduce((best, candidate) => (compare(candidate, best) > 0 ? candidate : best))
  return { tags, highest }
}

/**
 * 语义化版本比较（含预发布）。只服务于"取最高版"这一件事，够用即可。
 * @param a - 版本。
 * @param b - 版本。
 */
function compare(a, b) {
  const split = (v) => {
    const [core = '', pre = ''] = String(v).split('-')
    return { core: core.split('.').map(Number), pre }
  }
  const left = split(a)
  const right = split(b)
  for (let i = 0; i < Math.max(left.core.length, right.core.length); i += 1) {
    const diff = (left.core[i] ?? 0) - (right.core[i] ?? 0)
    if (diff !== 0) return diff
  }
  if (left.pre === right.pre) return 0
  if (left.pre === '') return 1
  if (right.pre === '') return -1
  return left.pre < right.pre ? -1 : 1
}

/** 宿主自己的准入闸门；取不到时返回 `undefined`。 */
function loadGate() {
  try {
    const mod = require('@deepseek-ai/dsh-app-boot')
    return typeof mod.evaluatePluginCompatibility === 'function' ? mod : undefined
  } catch {
    return undefined
  }
}

test('engines.dsh 放行 registry 上的 latest / next 与已发布最高版', (t) => {
  const gate = loadGate()
  if (gate === undefined) {
    t.diagnostic('本仓 node_modules 里没有 @deepseek-ai/dsh-app-boot —— 先 pnpm install，否则这条不判')
    return
  }
  const registry = readRegistry()
  if (registry === undefined) {
    t.diagnostic('npm view @deepseek-ai/dsh 拿不到结果（断网或 registry 抖动）—— 未判定，不算通过')
    return
  }

  const range = pkg.engines?.dsh
  assert.equal(typeof range, 'string', 'engines.dsh 缺失：宿主闸门会退回逐条校验 peer')

  /** 一个落点 → 判一次。 */
  const check = (label, version) => {
    const issue = gate.evaluatePluginCompatibility(pkg, {}, version)
    assert.equal(
      issue,
      undefined,
      `${label} = ${version} 被本包的声明拒掉（engines.dsh: ${range}）。\n`
        + '  用户会装到 / 跑到它，而它不在放行窗口里 —— 症状是启动器打 skipping profile bundle、\n'
        + '  插件管理器亮一行红字，其余一切正常。\n'
        + '  该做什么：往 scripts/cross-kernel/generations.mjs 的 KERNEL_LINES 加一条线\n'
        + '  （entry / engines / peer 三个字段），engines.dsh 与 12 条 peer 由它推导；\n'
        + '  再按 docs/upgrading.md 的「升基线的清单」把开发依赖线与 CI 的 DSH_RUNTIME_VERSION 跟上。',
    )
  }

  for (const tag of ASSERTED_TAGS) {
    const version = registry.tags[tag]
    if (version === undefined) continue
    check(`dist-tag ${tag}`, version)
  }
  // 已发布的最高版：`latest` 标签历史上落后过，所以除了标签再判一次"registry 上最大的那个"。
  // 它也是**最早**的信号 —— 一条新线往往先以未打标签的预发布出现。
  check('已发布最高版', registry.highest)

  const alpha = registry.tags.alpha
  t.diagnostic(
    `放行窗口 ${pkg.engines.dsh}；`
      + ASSERTED_TAGS.map((tag) => `${tag}=${registry.tags[tag]}`).join(' ')
      + `；已发布最高版 ${registry.highest} —— 全部放行`
      + (alpha === undefined ? '' : `；alpha=${alpha}（不判，见文件头）`),
  )
})