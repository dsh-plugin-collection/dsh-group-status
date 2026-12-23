/** Workspace command registration and browser-owned opening requests. */
import type { Context } from '@deepseek-ai/cordis';
import type { SnapshotStore } from '@deepseek-ai/dsh-client-store';
import type { SessionId } from '@deepseek-ai/dsh-session/types';
import type { UiWorkspace } from './navigation.ts';
/** Transient requests consumed by the existing workspace browser. */
export interface WorkspaceShortcutState {
    readonly searchRequest: number;
    readonly addRequested: boolean;
    readonly directoryBusy: boolean;
    readonly renameTarget: {
        readonly sessionId: SessionId;
        readonly currentTitle: string;
    } | null;
}
interface WorkspaceShortcutControls {
    state: SnapshotStore<WorkspaceShortcutState>;
    search: () => void;
    add: () => void;
    closeAdd: () => void;
    directoryBusy: (busy: boolean) => void;
    rename: (sessionId: SessionId, currentTitle: string) => void;
    closeRename: () => void;
}
/**
 * The read/unread gate behind `session.toggleRead` (#65). One place owns the
 * four questions the official resolve chain asks, so the shortcut and the menu
 * row can never disagree about whether reading is available or ready.
 */
export interface ReadStateShortcutGate {
    /** Whether the Host exposes a reading status table at all (false on 0.2.x). */
    available: () => boolean;
    /** Whether the reading baseline has arrived (marks may be sent). */
    ready: () => boolean;
    /** Whether a Session is currently unread (`completionUnread`). */
    unread: (sessionId: SessionId) => boolean;
    /** Mark one Session read or unread. */
    mark: (sessionId: SessionId, unread: boolean) => void;
}
/**
 * Create the private browser request source shared by commands and controls.
 * @returns observable state and its complete mutation callbacks.
 */
export declare function createWorkspaceShortcutControls(): WorkspaceShortcutControls;
/**
 * Register navigation commands against the existing workspace owner.
 * Rename requires a nonblank main Conversation with no modal obscuring it.
 * @param ctx - plugin context with the shortcut, locale, and model services.
 * @param navigation - session creation and forking from the pointer controls' navigation service.
 * @param controls - browser-owned opening requests.
 * @param archiveSession - shared archive action, including running-work confirmation and notices.
 * @param reportForkFailure - publish a classified failure through the frame-wide notice channel.
 */
export declare function installWorkspaceShortcuts(ctx: Context, navigation: Pick<UiWorkspace, 'startSession' | 'forkSession'>, controls: ReturnType<typeof createWorkspaceShortcutControls>, archiveSession: (sessionId: SessionId) => void, reportForkFailure: (reason: 'unavailable' | 'failed') => void, readState?: ReadStateShortcutGate | undefined): void;
export {};
//# sourceMappingURL=shortcuts.d.ts.map