#!/usr/bin/env node
/**
 * 把代次台账写进 `package.json` —— 声明面不再手抄。
 *
 * ## 它同步什么
 *
 * 全部取自 [`generations.mjs`](./generations.mjs)（声明面的唯一事实来源）：
 *
 * - `engines.dsh` ← `enginesDshRange()`；
 * - `dsh.client.inject` 里每个 `@deepseek-ai/dsh-*` 的 peer ← `peerRange()`
 *   （12 条逐字相同；Gitea #69 之前这 12 条是手抄的，改一次要改十二处）；
 * - `@deepseek-ai/cordis` 的 peer / dev、`@deepseek-ai/schemastery` 的 dep / dev
 *   ← `HOST_LIB_RANGES`。
 *
 * ## 它不同步什么（有意）
 *
 * `devDependencies` 里 27 枚 `@deepseek-ai/dsh-*` 的**精确版本**：那是「本仓用哪一代
 * 内核的契约编译与跑测试」，换它是显式决策（重新 install + 四面重跑），不该被一条
 * 命令顺手带走 —— 与 dsh-later `sync-peer-matrix` 的同款克制（它只在值缺失或仍是
 * 范围串时才写，本脚本照搬该判据）。台账加了新线而 dev 线没跟上时，
 * `tests/artifacts.node.test.mjs` 会红，红就是提醒走 `docs/upgrading.md` 换线清单的
 * 第 3 步。
 *
 * ## 用法
 *
 * ```bash
 * pnpm sync:peers    # 幂等：无改动时打印 already in sync，退出码 0
 * ```
 *
 * 加一条代次线的完整动作（`docs/upgrading.md`「换线动作清单」）：
 * 改 `generations.mjs` → `pnpm sync:peers` → 按清单抬 dev 线与 CI → 四面重跑。
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  DEV_KERNEL_VERSION,
  HOST_LIB_RANGES,
  enginesDshRange,
  peerRange,
} from './generations.mjs'

const root = dirname(dirname(dirname(fileURLToPath(import.meta.url))))
const pkgPath = join(root, 'package.json')
const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'))

/** 改动日志；为空即「已同步」。 */
const changed = []

/** 赋值并记录变化（旧值 undefined 时打 `(absent)`）。 */
const set = (obj, key, value, label) => {
  const prev = obj[key]
  if (prev !== value) {
    obj[key] = value
    changed.push(`${label}: ${prev ?? '(absent)'} → ${value}`)
  }
}

// ── engines.dsh 与 12 条 dsh-* peer：逐字由台账推导 ──
set(pkg.engines, 'dsh', enginesDshRange(), 'engines.dsh')

const inject = pkg.dsh?.client?.inject ?? []
const peerRangeValue = peerRange()
for (const name of inject) {
  set(pkg.peerDependencies, name, peerRangeValue, `peerDependencies.${name}`)
}

// ── cordis / schemastery：跟 HOST_LIB_RANGES，不跟代次并集 ──
set(pkg.peerDependencies, '@deepseek-ai/cordis', HOST_LIB_RANGES.cordisPeer, 'peerDependencies.@deepseek-ai/cordis')
set(pkg.devDependencies, '@deepseek-ai/cordis', HOST_LIB_RANGES.cordisDev, 'devDependencies.@deepseek-ai/cordis')
set(pkg.dependencies, '@deepseek-ai/schemastery', HOST_LIB_RANGES.schemastery, 'dependencies.@deepseek-ai/schemastery')
set(pkg.devDependencies, '@deepseek-ai/schemastery', HOST_LIB_RANGES.schemastery, 'devDependencies.@deepseek-ai/schemastery')

// ── dev 线：只在缺失或仍是范围串时固定到台账末代（精确版本是有意钉的，不代改）──
const isRangeString = (v) => typeof v === 'string' && (v.includes('||') || /^[@^~>=<]/.test(v))
for (const name of Object.keys(pkg.devDependencies ?? {})) {
  if (!name.startsWith('@deepseek-ai/dsh-')) continue
  const prev = pkg.devDependencies[name]
  if (prev === undefined || isRangeString(prev)) {
    set(pkg.devDependencies, name, DEV_KERNEL_VERSION, `devDependencies.${name}`)
  }
}

if (changed.length === 0) {
  console.log('package.json 与代次台账已同步。')
  console.log(`  engines.dsh = ${pkg.engines.dsh}`)
  console.log(`  peer（${inject.length} 条）= ${peerRangeValue}`)
  process.exit(0)
}

writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`)
console.log('已按代次台账改写 package.json：')
for (const line of changed) console.log(`  ${line}`)