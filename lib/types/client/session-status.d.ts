/**
 * 宿主 Session 状态表的**结构声明** —— 一份跨代次都编译得过的收窄面。
 *
 * ## 为什么不是 `import type { … } from '<宿主包>'`
 *
 * 这张表在 0.3.0 换了宿主包，而换过去的名字**只在 0.3.0 存在**：
 *
 * | 代次 | `SessionStatusSnapshot` / `useSessionStatus` 的宿主 |
 * |---|---|
 * | ≤ 0.2.2-rc.5 | `@deepseek-ai/dsh-client-ui-session/client` |
 * | ≥ 0.3.0-alpha.1 | `@deepseek-ai/dsh-client-ui-session-status/client`（新拆的包） |
 *
 * 直接 import 新包，0.2.x 那些代次的类型面当场断（`Cannot find module`）—— 而本包声明
 * 支持到 0.2.1-rc.2，那不是「可以不管」的代次。直接 import 旧包则在 0.3.0 上断
 * （`has no exported member 'SessionStatusSnapshot'`，2026-12-14 实测 9 条红）。
 * 两头堵，所以照本仓已有的先例（`src/client/index.ts` 的 `ConfigFormsLike`、
 * `src/client/plugin-manager-slot.d.ts`）**按结构声明而不是导入该包**：本插件只读这张表的
 * 三个字段，窄化的形状让两代通吃，也不必为一个类型面新增一条依赖。
 *
 * ## 这份声明的边界（改这里之前先读）
 *
 * - **只声明读得到的字段**。多认一个宿主没有的字段不会报错，只会让徽标画出一个宿主
 *   侧栏不画的事实 —— 那是 `docs/upgrading.md` 反复强调的「两套事实」。
 * - **少认一个宿主有的字段同样不报错**，这是本文件唯一会静默坏掉的方向。宿主已经有的
 *   漏读实例：0.3.0 的 `SessionStatus` 多了 `completionFailed`（「未读完成以执行错误收尾」），
 *   本包至今没读它 —— 不是缺陷，是**未实现**，登记在 `docs/upgrading.md` 的 0.3.0 一节。
 *   要跟上就在 `HostSessionStatus` 加字段、在 `tree.ts` 的 `sessionNode` 里消费，
 *   并同步 `docs/facet-protocol.md` 的状态口径。
 * - 字段改名的守卫不在这里，在 `src/host-contract.ts` + `tests/host-pending-kinds.node.test.mjs`：
 *   它们直接读宿主**发布产物**的文本，比对 `visiblePendingKind` 的 kind 集合与
 *   `completionUnread` / `pendingInteraction` 两个事实名。改名时那里红，不是这里。
 *
 * @module dsh-group-status/client/session-status
 */
import type { SessionPendingInteraction } from '@deepseek-ai/dsh-client-ui-session/client';
import type { SessionId } from '@deepseek-ai/dsh-session/types';
import type { SnapshotSelectorHook } from '@deepseek-ai/dsh-client-ui-slots';
/**
 * 一个 Session 身份上的独立 UI 状态事实。
 *
 * 逐字段对齐宿主 `SessionStatus`（0.2.2-rc.5 与 0.3.0-rc.1 两代的同名接口，
 * 除 0.3.0 多出的 `completionFailed` 外逐字相同）。
 */
export interface HostSessionStatus {
    /** 最近已知的运行状态；基线或事件确立之前缺席。 */
    readonly running: boolean | undefined;
    /** 当前正等用户交互的最高优先级领域请求。 */
    readonly pendingInteraction: SessionPendingInteraction | undefined;
    /** 主视图外观察到的停止是否仍待确认（侧栏那枚「已完成」绿点）。 */
    readonly completionUnread: boolean;
}
/** 当前 UI 状态，按 Session 身份索引。与宿主同名类型结构等价。 */
export type SessionStatusSnapshot = ReadonlyMap<SessionId, HostSessionStatus>;
/** 状态表的选择器 hook。宿主经 `GlobalStandardProps` 把它交给每个槽位。 */
export type UseSessionStatus = SnapshotSelectorHook<SessionStatusSnapshot>;
/**
 * 把 `useSessionStatus` 补进槽位的标准 props 面。
 *
 * 宿主两代各自声明这一条（0.2.x 在 `dsh-client-ui-session`，0.3.0 在
 * `dsh-client-ui-session-status`），两处都合并进同一个 `GlobalStandardProps`；
 * 本声明与它们**结构等价**，所以合并成立（TS 对同名成员要求类型同一，这里靠的正是
 * 结构等价而非同名引用）。删掉它的话，`PropsRuntime<'sidebar.workspaces'>` 会失去这个键，
 * 于是 `contract/slots.ts` 的 `WorkspaceBrowserProps` 少一个成员、
 * `rows/ListView.tsx` 与 `rows/SessionTree.tsx` 里 `Pick<…, 'useSessionStatus'>` 直接
 * TS2344/TS2339 —— 2026-12-14 实测 9 条红全在这里。
 */
declare module '@deepseek-ai/dsh-client-ui-slots' {
    interface GlobalStandardProps {
        useSessionStatus: UseSessionStatus;
    }
}
//# sourceMappingURL=session-status.d.ts.map