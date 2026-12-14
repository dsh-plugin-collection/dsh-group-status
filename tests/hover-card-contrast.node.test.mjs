/**
 * 悬停卡的**颜色契约**看守 —— 读 CSS 文本，不起浏览器。
 *
 * ## 它在拦什么
 *
 * 悬停卡的外壳是宿主的 `HoverCard`（实测 `.kxABTG_card`），两个主题下都是固定的
 * `rgb(44, 44, 46)` 深底；本插件只提供卡片正文。正文的颜色此前用
 * `var(--dsw-alias-label-*)`，而那三个 alias 跟主题走 —— 亮色主题下标题是
 * `#0f1115` 压深底，对比度 1.36:1，几乎看不见。修法是在 `.hoverContent` 上把三个
 * alias 就地钉成宿主暗色主题的取值，子类靠继承拿到。
 *
 * 这件事**只会在亮色主题显形**，而 CI 与截图跑的都是系统主题，所以没有别的看守
 * 会拦住它被改回去。三条判据各自独立：
 *
 *  1. `.hoverContent` 确实钉了那三个 alias，且值是宿主暗色主题的那一套；
 *  2. 悬停卡里出现的 `--dsw-alias-label-*` **全部**在那三个之内 —— 新增一个用了
 *     `caption` / `dimmed` 的子类就会红，因为那两个没被钉；
 *  3. 三个钉值对宿主实测底色的对比度都 ≥ 4.5:1（WCAG AA 正文）。宿主换调色板时
 *     这条会红，把「漂到看不见」变成有人来看，而不是等用户发现。
 *
 * ⚠️ 第 3 条里的底色是**实测的宿主事实**，不在我们的 CSS 里，所以写成常量。
 * 它变了看守不会自动知道 —— 那时该重测一次宿主（`devkit/instance.mjs` 起实例，
 * 读 `.kxABTG_card` 的 `background-color`）并更新这个常量。
 *
 * @module tests/hover-card-contrast
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const here = dirname(fileURLToPath(import.meta.url))
const CSS_PATH = join(here, '..', 'src', 'client', 'rows', 'Rows.module.css')

/** 宿主 `HoverCard` 外壳的实测底色（2026-12-14，`colorScheme` 两种取值下相同）。 */
const HOST_CARD_BG = '#2c2c2e'

/** 钉在 `.hoverContent` 上的三个 alias 与它们应有的值（宿主暗色主题取值）。 */
const PINNED = {
  '--dsw-alias-label-primary': '#f9fafb',
  '--dsw-alias-label-secondary': '#cfd3d6',
  '--dsw-alias-label-tertiary': '#adb2b8',
}

const source = readFileSync(CSS_PATH, 'utf8')

/** 去掉块注释：注释里也提到这些 alias 名，不剥掉会被第 2 条误读。 */
const withoutComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, ' ')

/**
 * 把 CSS 解析成 `{ selector, declarations }` 列表。只处理一层嵌套以内的规则
 * （本文件没有 `@media` 里的颜色声明，有也不过是漏报，不会误报）。
 * @param text - CSS 文本。
 */
function rules(text) {
  const out = []
  for (const [, selectorList = '', body = ''] of withoutComments(text).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const declarations = new Map()
    for (const part of body.split(';')) {
      const colon = part.indexOf(':')
      if (colon === -1) continue
      declarations.set(part.slice(0, colon).trim(), part.slice(colon + 1).trim().replace(/\s+/g, ' '))
    }
    for (const selector of selectorList.split(',').map((value) => value.trim())) {
      if (selector) out.push({ selector, declarations })
    }
  }
  return out
}

const parsed = rules(source)

/** 取某个选择器的声明表。 */
const declarationsOf = (selector) => parsed.find((rule) => rule.selector === selector)?.declarations

test('悬停卡正文的根（.hoverContent）把三个 label alias 钉成宿主暗色主题取值', () => {
  const declarations = declarationsOf('.hoverContent')
  assert.ok(declarations, 'Rows.module.css 里应当有 .hoverContent 规则')
  for (const [name, want] of Object.entries(PINNED)) {
    const got = declarations.get(name)
    assert.equal(
      got?.toLowerCase(),
      want,
      `.hoverContent 应当把 ${name} 钉成 ${want}（宿主暗色主题取值），实际 ${got ?? '（没钉）'}`
        + ' —— 没钉的话正文跟主题走，亮色主题下就是深字压深底',
    )
  }
})

test('悬停卡里用到的 --dsw-alias-label-* 全部已被钉过', () => {
  const pinnedNames = new Set(Object.keys(PINNED))
  const hoverRules = parsed.filter((rule) => /^\.hover[A-Za-z]*$/.test(rule.selector))
  assert.ok(hoverRules.length >= 5, `悬停卡应当至少有 5 个 .hover* 规则，实际 ${hoverRules.length}`)

  const used = new Map()
  for (const rule of hoverRules) {
    for (const [name, value] of rule.declarations) {
      const match = /var\(\s*(--dsw-alias-label-[a-z-]+)/.exec(value)
      if (match) used.set(match[1], rule.selector)
    }
  }
  const unpinned = [...used].filter(([name]) => !pinnedNames.has(name))
  assert.deepEqual(
    unpinned,
    [],
    `悬停卡用到没钉过的 label alias：${unpinned.map(([name, sel]) => `${name}（${sel}）`).join('、')}`
      + ` —— 只钉了 ${[...pinnedNames].join(' / ')}，其余 alias 仍跟主题走`,
  )
})

test('CSS 里实际钉的那三个值对宿主卡片底色的对比度都达到 WCAG AA（≥ 4.5:1）', () => {
  const declarations = declarationsOf('.hoverContent')
  assert.ok(declarations, 'Rows.module.css 里应当有 .hoverContent 规则')
  for (const name of Object.keys(PINNED)) {
    const hex = declarations.get(name)
    assert.ok(hex, `.hoverContent 少了 ${name}，对比度无从算起`)
    const ratio = contrastRatio(hex, HOST_CARD_BG)
    assert.ok(
      ratio >= 4.5,
      `${name} = ${hex} 对宿主底色 ${HOST_CARD_BG} 的对比度只有 ${ratio.toFixed(2)}:1，低于 WCAG AA 正文的 4.5:1`
        + ' —— 宿主换了调色板，还是钉值本身写错了？重测宿主后二选一',
    )
  }
})

// ── 对比度计算（WCAG 2.1）───────────────────────────────────────────────

/** `#rrggbb` → `[r, g, b]`。 */
function rgb(hex) {
  const body = hex.replace('#', '')
  assert.match(body, /^[0-9a-f]{6}$/i, `不是 #rrggbb：${hex}`)
  return [0, 2, 4].map((i) => Number.parseInt(body.slice(i, i + 2), 16))
}

/** 单个通道的线性化亮度。 */
function channel(value) {
  const c = value / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

/** 相对亮度。 */
function luminance(hex) {
  const [r, g, b] = rgb(hex).map(channel)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/**
 * WCAG 对比度。
 * @param a - `#rrggbb`。
 * @param b - `#rrggbb`。
 */
function contrastRatio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}