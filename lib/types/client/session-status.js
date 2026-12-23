/**
 * 取宿主的阅读状态服务；0.2.x 宿主（无此服务）返回 `undefined`。
 * @param ctx - 任意带 `uiSession` 的上下文切面。
 * @returns 服务本体，或宿主不支持时的 `undefined`。
 */
export function sessionStatusService(ctx) {
    const candidate = ctx.uiSession?.sessionStatus;
    if (candidate === undefined)
        return undefined;
    const shaped = typeof candidate.getSnapshot === 'function'
        && typeof candidate.subscribe === 'function'
        && typeof candidate.mark === 'function'
        && typeof candidate.readingReady?.subscribe === 'function';
    return shaped ? candidate : undefined;
}
//# sourceMappingURL=session-status.js.map