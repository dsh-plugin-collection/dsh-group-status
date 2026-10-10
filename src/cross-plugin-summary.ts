/**
 * 跨插件摘要工具函数：把「纯函数 + 可订阅 store + React hook」三件套模板化。
 *
 * ## 背景
 *
 * dsh-later 和 dsh-gitea-dispatch 都暴露了类似的跨插件摘要 API：
 * - 纯函数构建摘要（buildXxxSummary）
 * - 可订阅 store 管理数据（getXxxSummaryStore）
 * - React hook 订阅快照（useXxxSummary）
 *
 * 三者的 store 骨架和 hook 包装几乎一样，只有数据源逻辑不同。本模块把
 * "创建 store + 创建 hook" 的壳抽成通用工具，新插件想暴露跨插件状态时直接套用。
 *
 * ## 用法
 *
 * ```typescript
 * // 1. 定义摘要条目形状
 * interface MyEntry { count: number; state: 'active' | 'idle' }
 * type MySummaryMap = ReadonlyMap<string, MyEntry>
 *
 * // 2. 创建 store（在插件 apply 里调用一次）
 * const store = createCrossPluginStore<MySummaryMap>({
 *   fetch: async () => {
 *     // 从数据源（HTTP 端点、投影、RPC）拉取摘要
 *     return new Map([['session-1', { count: 3, state: 'active' }]])
 *   },
 *   intervalMs: 15_000, // 轮询间隔
 * })
 *
 * // 3. 创建 hook（在 React 组件里用）
 * const useMySummary = createCrossPluginHook(store)
 *
 * // 4. 消费方使用
 * const summary = useMySummary() // Map<SessionId, MyEntry> | undefined
 * ```
 *
 * ## 设计要点
 *
 * - store 是**唯一数据权威**，内部负责轮询/订阅，消费方只管读快照
 * - hook 用 `useSyncExternalStore`，store 迟到也能自动重渲染
 * - 容忍插件未安装：fetch 失败返回 undefined，hook 返回空 Map
 * - dispose 清理定时器，避免内存泄漏
 *
 * @module dsh-group-status/cross-plugin-summary
 */

/** 可订阅 store 的最小接口（对齐 useSyncExternalStore）。 */
export interface CrossPluginStore<T> {
  /** 当前快照（无数据时返回 undefined 或空 Map）。 */
  getSnapshot(): T | undefined
  /** 订阅快照变化，返回取消订阅函数。 */
  subscribe(listener: () => void): () => void
  /** 清理资源（定时器、订阅等）。 */
  dispose(): void
}

/** 创建 store 的配置。 */
export interface CreateCrossPluginStoreConfig<T> {
  /** 拉取摘要的异步函数。失败时返回 undefined，保留上一份快照。 */
  fetch: () => Promise<T | undefined>
  /** 轮询间隔（毫秒）。0 表示只拉一次不轮询。 */
  intervalMs: number
  /** 首次是否立即拉取（默认 true）。 */
  immediate?: boolean
}

/**
 * 创建跨插件摘要的可订阅 store。
 *
 * store 内部负责轮询数据源，消费方通过 `subscribe` 监听快照变化。
 * 首次调用 `getSnapshot` 时如果还没拉到数据，会触发一次立即拉取。
 *
 * @param config - 拉取函数和轮询间隔。
 * @returns 可订阅 store。
 */
export function createCrossPluginStore<T>(
  config: CreateCrossPluginStoreConfig<T>,
): CrossPluginStore<T> {
  const { fetch, intervalMs, immediate = true } = config
  let snapshot: T | undefined = undefined
  let listeners = new Set<() => void>()
  let timer: ReturnType<typeof setInterval> | undefined = undefined
  let disposed = false
  let fetching = false

  async function refresh() {
    if (disposed || fetching) return
    fetching = true
    try {
      const next = await fetch()
      if (disposed) return
      // 只在快照变化时通知（避免引用不同但内容相同导致无谓重渲染）
      if (next !== snapshot) {
        snapshot = next
        for (const listener of listeners) {
          listener()
        }
      }
    } catch {
      // 拉取失败保留上一份快照，不通知
    } finally {
      fetching = false
    }
  }

  function startPolling() {
    if (disposed || timer !== undefined) return
    if (immediate) {
      refresh()
    }
    if (intervalMs > 0) {
      timer = setInterval(refresh, intervalMs)
    }
  }

  return {
    getSnapshot() {
      // 首次访问时触发拉取（如果还没启动轮询）
      if (snapshot === undefined && timer === undefined && !fetching) {
        startPolling()
      }
      return snapshot
    },
    subscribe(listener: () => void) {
      listeners.add(listener)
      // 首个订阅者到来时启动轮询
      if (listeners.size === 1) {
        startPolling()
      }
      return () => {
        listeners.delete(listener)
        // 最后一个订阅者离开时停止轮询
        if (listeners.size === 0 && timer !== undefined) {
          clearInterval(timer)
          timer = undefined
        }
      }
    },
    dispose() {
      disposed = true
      if (timer !== undefined) {
        clearInterval(timer)
        timer = undefined
      }
      listeners.clear()
      snapshot = undefined
    },
  }
}

/**
 * 创建跨插件摘要的 React hook。
 *
 * hook 用 `useSyncExternalStore` 订阅 store 的快照变化，store 迟到也能自动重渲染。
 *
 * @param store - 可订阅 store（可能为 undefined，表示插件未安装）。
 * @returns React hook，返回快照或 undefined。
 */
export function createCrossPluginHook<T>(
  store: CrossPluginStore<T> | undefined,
): () => T | undefined {
  // 动态导入 React，避免在非浏览器环境报错
  // @ts-ignore - require 在浏览器环境由宿主注入
  const { useSyncExternalStore } = typeof require !== 'undefined' ? require('react') : {}

  return function useCrossPluginSummary(): T | undefined {
    if (useSyncExternalStore === undefined) {
      return undefined
    }
    return useSyncExternalStore(
      store
        ? (listener: () => void) => store.subscribe(listener)
        : () => () => undefined,
      store
        ? () => store.getSnapshot()
        : () => undefined,
      () => undefined, // getServerSnapshot
    )
  }
}

/**
 * 通用的分组聚合辅助：遍历 sessionIds，从摘要 Map 里查表，折叠出分组事实。
 *
 * 消费方可以在此基础上扩展自己的聚合逻辑（比如计算最高优先级状态）。
 *
 * @param summary - 会话 id → 条目。
 * @param sessionIds - 组内会话 id。
 * @param normalizeId - 可选的 id 归一化函数（比如剥 session- 前缀）。
 * @returns 组内有条目的会话数 + 条目列表。
 */
export function summarizeCrossPluginGroup<Entry>(
  summary: ReadonlyMap<string, Entry> | undefined,
  sessionIds: readonly string[],
  normalizeId?: (id: string) => string,
): { sessions: number; entries: Entry[] } {
  if (summary === undefined || sessionIds.length === 0) {
    return { sessions: 0, entries: [] }
  }
  let sessions = 0
  const entries: Entry[] = []
  for (const id of sessionIds) {
    const normalizedId = normalizeId ? normalizeId(id) : id
    const entry = summary.get(id) ?? summary.get(normalizedId)
    if (entry !== undefined) {
      sessions += 1
      entries.push(entry)
    }
  }
  return { sessions, entries }
}
