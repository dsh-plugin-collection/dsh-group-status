// @vitest-environment jsdom
/**
 * 行菜单 read-state 项的契约（#65）。
 *
 * `MenuItemButton` 与两枚邮件图标用**契约等价桩**替换：官方 primitives 的 bundle 依赖
 * 宿主应用预载的整棵依赖闭包，独立仓库跑不起来（同 `badge-settings-card` spec 的理由）。
 * 桩只复刻本 spec 要断言的三个面：`disabled`、`disabledReason`、`onSelect`，以及图标身份。
 * 门禁链本身（available / archived / ready）是组件自己的纯逻辑，用真实现测。
 */
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { zh } from '../src/client/locales.ts'
import { ReadStateMenuItem } from '../src/client/session-actions/ReadState.tsx'

vi.mock('@deepseek-ai/dsh-client-ui-primitives', async () => {
  const { createElement } = await import('react')
  const MenuItemButton = (props: {
    onSelect: () => void
    icon?: unknown
    disabled?: boolean
    disabledReason?: string
    children?: unknown
  }) => createElement('button', {
    onClick: props.onSelect,
    'data-testid': 'menu-item',
    'data-disabled': String(props.disabled === true),
    'data-reason': props.disabledReason ?? '',
  },
  createElement('span', { 'data-testid': 'icon-slot' }, props.icon as never),
  createElement('span', null, props.children as never))
  const icon = (name: string) => () => createElement('span', { 'data-testid': 'icon', 'data-icon': name })
  return {
    MenuItemButton,
    IconMailReadOutlineRegular: icon('mail-read'),
    IconMailUnreadOutlineRegular: icon('mail-unread'),
  }
})

const SID = 'session-1' as never

/** 把四个 hook 与 `markSession` 摆成可断言的入参；`t` 直接用中文词典。 */
function mount(input: {
  available?: boolean
  ready?: boolean
  archived?: boolean
  unread?: boolean
}) {
  const marked: [string, boolean][] = []
  const closed: number[] = []
  const props = {
    sessionId: SID,
    useMenuOpenState: () => [false, () => { closed.push(1) }] as [boolean, () => void],
    useReadingAvailable: (select: (value: boolean) => boolean) => select(input.available ?? true),
    useSessionStatus: (select: (table: Map<string, { completionUnread: boolean }>) => boolean) =>
      select(new Map([[SID, { completionUnread: input.unread ?? false }]])),
    useReadingReady: (select: (value: boolean) => boolean) => select(input.ready ?? true),
    useArchived: (select: (set: Set<string>) => boolean) => select(new Set(input.archived ? [SID] : [])),
    markSession: (sessionId: string, unread: boolean) => { marked.push([sessionId, unread]) },
    t: (key: keyof typeof zh) => zh[key],
  } as unknown as Parameters<typeof ReadStateMenuItem>[0]
  render(<ReadStateMenuItem {...props} />)
  return { marked, closed, click: () => screen.getByTestId('menu-item').click() }
}

afterEach(cleanup)

describe('ReadStateMenuItem', () => {
  it('宿主没有阅读服务（0.2.x）时整行让位', () => {
    mount({ available: false })
    expect(screen.queryByTestId('menu-item')).toBe(null)
  })

  it('归档行让位：那里没有未读提醒', () => {
    mount({ archived: true })
    expect(screen.queryByTestId('menu-item')).toBe(null)
  })

  it('未读行给「标为已读」，点击后标已读并收菜单', () => {
    const { marked, closed, click } = mount({ unread: true })
    expect(screen.getByTestId('menu-item').textContent).toContain(zh['menu.markRead'])
    expect(screen.getByTestId('icon').getAttribute('data-icon')).toBe('mail-read')
    click()
    expect(marked).toEqual([[SID, false]])
    expect(closed).toEqual([1])
  })

  it('已读行给「标为未读」，点击后标未读', () => {
    const { marked, click } = mount({ unread: false })
    expect(screen.getByTestId('menu-item').textContent).toContain(zh['menu.markUnread'])
    expect(screen.getByTestId('icon').getAttribute('data-icon')).toBe('mail-unread')
    click()
    expect(marked).toEqual([[SID, true]])
  })

  it('阅读基线未到时行可见但禁用，理由进 disabledReason', () => {
    mount({ ready: false, unread: true })
    const item = screen.getByTestId('menu-item')
    expect(item.getAttribute('data-disabled')).toBe('true')
    expect(item.getAttribute('data-reason')).toBe(zh['shortcut.readingUnavailable'])
  })

  it('基线就绪后启用，不带理由', () => {
    mount({ ready: true, unread: true })
    const item = screen.getByTestId('menu-item')
    expect(item.getAttribute('data-disabled')).toBe('false')
    expect(item.getAttribute('data-reason')).toBe('')
  })
})