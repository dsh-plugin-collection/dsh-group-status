/**
 * fork 面看守（#66）：compat 升级只验「编译得过、装得上」不够 —— 本包内联/替换了官方
 * `dsh-client-ui-workspace` 的若干 client 面，官方每加一行级动作（0.3.0 的已读/未读就是
 * 一例），这里就得跟着迁。这条看守把「跟没跟迁」变成可执行判据：
 *
 *  1. **产物面**：`lib/client.js` 里必须带着官方那套 read-state 的标记（菜单项 id、
 *     快捷键 id、两个菜单键、失败 toast 键）。下一次 compat 升级若把内联面回退到旧代，
 *     这里红，而不是等用户在行菜单里发现缺项。
 *  2. **词典面**：八个新键必须同时在 zh 与 en 词典里（`satisfies Record<WorkspaceKey,
 *     string>` 已在编译期挡了一半，这里挡「编译过了但词典没加键」的另一半）。
 *  3. **清单面**：`docs/fork-surface.md` 必须还在，且列着三类面 —— 清单没了，核对就无从
 *     核对。
 *
 * 判据取自**产物与词典**，不取自源码注释：注释会过期，产物不会。
 *
 * @module tests/fork-surface
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const root = new URL('../', import.meta.url)
const read = (p) => readFileSync(new URL(p, root), 'utf8')

const BUNDLE_MARKERS = [
  'read-state',
  'session.toggleRead',
  'menu.markRead',
  'menu.markUnread',
  'shortcut.toggleRead',
  'toast.readingFailed',
]

const LOCALE_KEYS = [
  'menu.markRead',
  'menu.markUnread',
  'shortcut.toggleRead',
  'shortcut.closeDialog',
  'shortcut.closePanel',
  'shortcut.archivedReading',
  'shortcut.readingUnavailable',
  'toast.readingFailed',
]

test('行级行为面：官方 0.3.0 的 read-state 面在产物里', () => {
  const bundle = read('lib/client.js')
  for (const marker of BUNDLE_MARKERS) {
    assert.ok(bundle.includes(marker), `lib/client.js 缺 ${marker} —— 内联面回退到了旧代？见 docs/fork-surface.md`)
  }
})

test('词典面：八个新键 zh 与 en 都在', () => {
  const locales = read('src/client/locales.ts')
  for (const key of LOCALE_KEYS) {
    const escaped = key.replace('.', '\\.')
    const hits = locales.match(new RegExp(`'${escaped}':`, 'g')) ?? []
    assert.equal(hits.length, 2, `${key} 应恰好出现两次（zh + en），实际 ${hits.length}`)
  }
})

test('清单面：docs/fork-surface.md 在且三类面都列着', () => {
  const doc = read('docs/fork-surface.md')
  for (const row of ['session.menu.item', 'session.toggleRead', 'locales']) {
    assert.ok(doc.includes(row), `docs/fork-surface.md 缺 ${row}`)
  }
})