/**
 * Fork-owned coverage for **构建产物与源码的一致性**。
 *
 * 为什么需要这一份：`lib/` 随仓库提交（见 `docs/upgrading.md`），而安装方直接吃它。
 * 2026-10-16 发现入库的 `lib/types/index.js`（tsdown 的打包入口）比 `src/index.ts`
 * 少 6 个配置项，导致发布出去的 `lib/index.js` 里 `Config` 只有 1 个字段——
 * 设置界面因此只画得出 1 个开关。根因是 `lib/tsconfig.tsbuildinfo` 是**增量**状态：
 * `tsc` 认为源文件没变就跳过输出，产物于是停在旧版本，而 `tsc` 退出码仍是 0，
 * 没有任何一步会报错。全量重建（删掉 tsbuildinfo + lib/types）即可修复。
 *
 * 所以这里锁两件事：
 *   1. 产物的**存在性**——每个实现源文件都该有对应的 `lib/types` 产物；
 *   2. 产物的**内容新鲜度**——`Config` 的字段集合必须与 `src/index.ts` 逐一对齐。
 *
 * 第 2 条是这次真出事的地方，也是唯一能抓住「少字段」的门禁。
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import {
  DEV_KERNEL_VERSION, HOST_LIB_RANGES, enginesDshRange, peerRange,
} from '../scripts/cross-kernel/generations.mjs'

/** cordis / schemastery 的声明值，取自代次台账（见该模块的 `HOST_LIB_RANGES`）。 */
const { cordisPeer: CORDIS_PEER, cordisDev: CORDIS_DEV, schemastery: SCHEMastery } = HOST_LIB_RANGES

/** 仓库根：本文件在 `tests/` 下。 */
const root = new URL('../', import.meta.url)

const read = (p) => readFileSync(new URL(p, root), 'utf8')

/** 从源码里取 `Config` 的字段名——只认 schema 定义行，不认注释与类型声明。 */
const configFieldsInSource = () => {
  const src = read('src/index.ts')
  const start = src.indexOf('export const Config')
  assert.ok(start >= 0, 'src/index.ts 里应当有 `export const Config`')
  // 截到该声明结束（下一个顶层 `export` 或文件尾），避免把别处的同名字段算进来。
  const rest = src.slice(start)
  const next = rest.indexOf('\nexport ', 1)
  const body = next >= 0 ? rest.slice(0, next) : rest
  const names = [...body.matchAll(/^\s{2,}([A-Za-z_$][\w$]*)\s*:/gm)].map((m) => m[1])
  return [...new Set(names)].sort()
}

test('Config：产物的字段集合与 src/index.ts 逐一对齐', () => {
  const fromSource = configFieldsInSource()
  assert.ok(fromSource.length > 1, `源码 Config 应当不止 1 个字段，实际 ${fromSource.length}`)

  const artifact = read('lib/types/index.js')
  const start = artifact.indexOf('const Config = Schema.object(')
  assert.ok(start >= 0, 'lib/types/index.js 里应当有 `const Config = Schema.object(`')
  const rest = artifact.slice(start)
  const end = rest.indexOf('}).volatile()')
  const body = end >= 0 ? rest.slice(0, end) : rest
  const fromArtifact = [...new Set([...body.matchAll(/^\s*([A-Za-z_$][\w$]*)\s*:/gm)].map((m) => m[1]))].sort()

  assert.deepEqual(
    fromArtifact,
    fromSource,
    'lib/types/index.js 的 Config 字段与 src/index.ts 不一致——产物陈旧，跑 `pnpm build` 并提交 lib/',
  )
})

test('发布产物 lib/index.js 里的 Config 带着全部字段', () => {
  // 这是安装方真正加载的文件；它与 lib/types/index.js 之间隔着一个 tsdown。
  for (const field of configFieldsInSource()) {
    assert.match(
      read('lib/index.js'),
      new RegExp(`\\b${field}\\s*:`),
      `lib/index.js 的 Config 缺字段 \`${field}\`——设置界面会少一个开关`,
    )
  }
})

test('包依赖与代次台账的末代一致（cordis / schemastery 跟随内核换代）', () => {
  const pkg = JSON.parse(read('package.json'))
  // cordis 与 schemastery 跟内核走，两条都写在这里而不是散在断言里：
  // 0.2.2-rc.1 把 cordis 抬到 ~4.1.0、schemastery 抬到 ~3.19.0（0.2.1-rc.2 那代是
  // ~4.0.5 / ~3.18.5）；0.3.0-rc.1 再抬到 cordis ~4.2.0、schemastery ~3.20.0。
  // 详见 docs/upgrading.md 的升基线清单。
  assert.equal(pkg.peerDependencies['@deepseek-ai/cordis'], CORDIS_PEER)
  assert.equal(pkg.dependencies['@deepseek-ai/schemastery'], SCHEMastery)
  assert.equal(pkg.devDependencies['@deepseek-ai/cordis'], CORDIS_DEV)
  assert.equal(pkg.devDependencies['@deepseek-ai/schemastery'], SCHEMastery)

  for (const [name, version] of Object.entries(pkg.devDependencies ?? {})) {
    if (name.startsWith('@deepseek-ai/dsh-')) {
      assert.equal(version, DEV_KERNEL_VERSION, `${name} 未对齐开发依赖线 DSH ${DEV_KERNEL_VERSION}`)
    }
  }

  assert.ok(
    pkg.dsh?.client?.inject?.includes('@deepseek-ai/dsh-api-remote-access'),
    '客户端注入缺少 remote-access：上游 0.2.1 的 Workspace access hook 无法声明依赖',
  )
})

test('engines.dsh 与 12 条 peer 都由代次台账推导（三份声明不许各写一遍）', (t) => {
  const pkg = JSON.parse(read('package.json'))
  const peers = pkg.peerDependencies ?? {}
  const inject = pkg.dsh?.client?.inject ?? []

  // 为什么必须逐条声明：**≤0.2.0 的内核不读 engines.dsh**，只按 `@deepseek-ai/dsh*`
  // peer 的范围判兼容（0.2.1 起才由 engines.dsh 单独决定，且此时 peer 根本不参与判定）。
  // 只写 engines.dsh 的话，0.2.0 会把本插件判成"兼容"并装进去；而那一代没发布
  // dsh-api-remote-access，客户端 inject 的 remoteAccess 永远拿不到 → fiber 永久
  // pending → uiWorkspace 不再被提供 → ui-sidebar / ui-conversation / ui-chat 一起
  // 不激活。实测 0.2.0-rc.2 真 GUI 是整页 "Failed to load plugins"。
  assert.ok(inject.length > 0, 'dsh.client.inject 不能为空')

  // 两条都从台账推导，于是「加一条线只改 generations.mjs 一处」成为可能，而漏改
  // package.json 的任何一半都会在这里红：
  //  1. 只改 engines 不改 peer → 旧内核（不读 engines.dsh）误判兼容；
  //  2. 只改 peer 不改 engines → 新代次被硬 skip。
  assert.equal(pkg.engines?.dsh, enginesDshRange(), 'engines.dsh 与代次台账不一致')

  const expected = peerRange()
  // 跨代矩阵（devkit/matrix.mjs）会把 worktree 里的宿主范围**改写成目标代次的精确版本**，
  // 那时这份 package.json 描述的是矩阵形态而不是仓库声明。两种形态都合法，但只有一种
  // 能用来判「声明与台账一致」—— 精确版本那一种记 diagnostic，别让它冒充成声明缺陷。
  const EXACT = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/
  const rewritten = inject.length > 0 && inject.every((name) => EXACT.test(String(peers[name] ?? '')))
  if (rewritten) {
    t.diagnostic(`peer 范围都是精确版本（${inject.length} 条）—— 这是跨代矩阵的 worktree 形态，本条只比对仓库声明`)
  } else {
    for (const name of inject) {
      assert.equal(peers[name], expected, `${name} 未声明为 peer，或其范围与代次台账不一致`)
    }
  }
  // 反向：peer 里不该有台账之外的 dsh-* 条目（例如某个代次删掉了又没跟着删）。
  const declared = Object.keys(peers).filter((name) => name.startsWith('@deepseek-ai/dsh'))
  assert.deepEqual(
    declared.sort(),
    [...inject].sort(),
    'peer 里的 dsh-* 条目必须与 dsh.client.inject 一一对应',
  )
})

test('每个实现源文件都有对应的 lib/types 产物', () => {
  /** 递归收集 `src/` 下的实现文件（`.ts`/`.tsx`）。手写 `.d.ts` 不产 `.js`，跳过。 */
  const walk = (dir) => {
    const out = []
    for (const e of readdirSync(new URL(dir, root), { withFileTypes: true })) {
      const p = `${dir}${e.name}`
      if (e.isDirectory()) out.push(...walk(`${p}/`))
      else if (/\.tsx?$/.test(e.name) && !e.name.endsWith('.d.ts')) out.push(p)
    }
    return out
  }

  const missing = []
  for (const src of walk('src/')) {
    const base = src.replace(/^src\//, '').replace(/\.tsx?$/, '')
    for (const ext of ['.js', '.d.ts']) {
      const artifact = `lib/types/${base}${ext}`
      if (!existsSync(new URL(artifact, root))) missing.push(artifact)
    }
  }

  assert.deepEqual(
    missing,
    [],
    '以下产物缺失——`tsc` 的增量缓存会静默跳过输出，跑全量构建：rm -rf lib/types node_modules/.cache/tsconfig.tsbuildinfo && pnpm build（缓存位置见 tsconfig.json 的 tsBuildInfoFile）',
  )
})

/**
 * 卡片预览与徽标必须说同一件事。
 *
 * 卡片里给每行画的预览点，用的是官方 `StateDot`，状态取自 `badge-field.ts` 的
 * `BADGE_FIELD_DOT_STATE`；折叠徽标画的那三枚点也必须取自**同一张表**。两处各写一套
 * 的话，早晚漂成"卡片预览与徽标说的不是一回事" —— 而那正是本仓库反复要消灭的那类失败
 * （#25① 修过点行与明细的顺序，#37 发现配置面里混着别人家的语义）。
 *
 * 这条锁的是**源码形状**：徽标那三枚点必须从共享表里取，不能又写死一遍字面量。
 */
test('徽标的三枚点与卡片预览共用 BADGE_FIELD_DOT_STATE', () => {
  const badge = read('src/client/rows/GroupBadge.tsx')
  const field = read('src/client/badge-field.ts')

  for (const key of ['showPendingInBadge', 'showRunningInBadge', 'showCompletedInBadge']) {
    assert.ok(
      field.includes(`${key}: '`),
      `badge-field.ts 的 BADGE_FIELD_DOT_STATE 里应当有 ${key}`,
    )
    assert.ok(
      badge.includes(`BADGE_FIELD_DOT_STATE.${key}`),
      `GroupBadge.tsx 画 ${key} 那一枚点时必须取 BADGE_FIELD_DOT_STATE.${key}，不能另写字面量`,
    )
  }

  // 徽标里不该再出现写死的状态字面量（三枚点各一处）。
  const hardCoded = badge.match(/state="(warning|ongoing|done)"/g) ?? []
  assert.equal(
    hardCoded.length,
    0,
    `GroupBadge.tsx 里还有写死的状态：${hardCoded.join(', ')} —— 状态要从共享表取`,
  )
})
