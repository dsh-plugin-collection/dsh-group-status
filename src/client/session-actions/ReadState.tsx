/**
 * The read-state row (#65): one `sidebar.workspaces.session.menu.item` entry,
 * no hover button — the official 0.3.0 line carries 已读/未读 as a menu entry only.
 *
 * Mirrors the official gate chain, in the order the Host enforces it:
 *
 *  1. a host without the reading service (0.2.x) renders nothing;
 *  2. an archived row renders nothing (no unread reminder there);
 *  3. until the reading baseline has arrived the row stays visible but disabled,
 *     with the reason in `disabledReason` (the row keeps its tooltip);
 *  4. success is silent — the badge/dot simply moves — and only a refused mark
 *     raises the `readingFailed` notice (see the injected `markSession`).
 *
 * The unread predicate is `completionUnread === true`, the same field the
 * collapsed-group badge already reads, so the row and the badge can never
 * disagree about one Session.
 */
import {
  IconMailReadOutlineRegular, IconMailUnreadOutlineRegular, MenuItemButton,
} from '@deepseek-ai/dsh-client-ui-primitives'
import type { ReadStateInjected, SessionMenuItemProps } from '../contract/slots.ts'

/**
 * Menu row (order 250, between rename and fork): mark read or unread by the
 * row's current state; absent on archived rows and on hosts without reading.
 * @param props - owner share, the read-state share, and the menu open state.
 * @returns the row, or null when it has nothing to offer.
 */
export function ReadStateMenuItem(props: SessionMenuItemProps<ReadStateInjected>) {
  const {
    sessionId, useMenuOpenState, useReadingAvailable, useSessionStatus,
    useReadingReady, useArchived, markSession, t,
  } = props
  const [, setMenuOpen] = useMenuOpenState()
  const available = useReadingAvailable(value => value)
  const ready = useReadingReady(value => value)
  const archived = useArchived(set => set.has(sessionId))
  const unread = useSessionStatus(table => table.get(sessionId)?.completionUnread === true)
  if (!available || archived) return null
  return (
    <MenuItemButton
      icon={unread ? <IconMailReadOutlineRegular /> : <IconMailUnreadOutlineRegular />}
      disabled={!ready}
      disabledReason={ready ? undefined : t('shortcut.readingUnavailable')}
      onSelect={() => {
        setMenuOpen(false)
        markSession(sessionId, !unread)
      }}
    >
      {t(unread ? 'menu.markRead' : 'menu.markUnread')}
    </MenuItemButton>
  )
}
