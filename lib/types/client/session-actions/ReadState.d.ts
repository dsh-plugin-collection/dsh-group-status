import type { ReadStateInjected, SessionMenuItemProps } from '../contract/slots.ts';
/**
 * Menu row (order 250, between rename and fork): mark read or unread by the
 * row's current state; absent on archived rows and on hosts without reading.
 * @param props - owner share, the read-state share, and the menu open state.
 * @returns the row, or null when it has nothing to offer.
 */
export declare function ReadStateMenuItem(props: SessionMenuItemProps<ReadStateInjected>): import("react").JSX.Element | null;
//# sourceMappingURL=ReadState.d.ts.map