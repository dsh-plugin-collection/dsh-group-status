# 跨插件摘要协议（Cross-Plugin Summary Protocol）

> 版本：0.1.0（事实标准，待第 3 个插件接入后考虑正式规范化）

## 背景

DSH 插件之间需要共享某些"聚合状态"——比如 dsh-later 的定时任务摘要、dsh-gitea-dispatch 的等待评审摘要，供 dsh-group-status 在折叠分组徽章里显示。

这套模式的核心是：**数据源插件内部轮询/订阅 → store 作为唯一权威 → 消费方通过 hook 读快照**。实现高度相似，因此抽象出通用工具函数和命名约定。

## 模式三件套

每个暴露跨插件摘要的插件提供三层 API：

```
纯函数（构建摘要）→ 可订阅 store（管理数据）→ React hook（订阅快照）
```

### 1. 纯函数：构建摘要

```typescript
// 从数据源构建 session id → 条目 的 Map
export function buildXxxSummary(raw: RawData): XxxSummaryMap
```

- 纯函数，无副作用
- 输入是原始数据（HTTP 响应、投影快照等）
- 输出是 `ReadonlyMap<SessionId, XxxEntry>`

### 2. 可订阅 store：管理数据

```typescript
export interface XxxSummaryStore {
  getSnapshot(): XxxSummaryMap | undefined
  subscribe(listener: () => void): () => void
  dispose(): void
}

// 全局注册表（单例）
export function getXxxSummaryStore(): XxxSummaryStore | undefined
export function subscribeXxxSummaryStore(listener: () => void): () => void
```

- store 是**唯一数据权威**，内部负责轮询/订阅
- 支持 `useSyncExternalStore` 协议（getSnapshot + subscribe）
- dispose 清理定时器/订阅，避免内存泄漏

### 3. React hook：订阅快照

```typescript
export function useXxxSummary(store?: XxxSummaryStore): XxxSummaryMap | undefined
```

- 用 `useSyncExternalStore` 订阅 store
- store 迟到（插件未安装）时返回 undefined
- 消费方无需关心数据怎么来的

## 命名约定

| 层次 | 命名规则 | 示例 |
|---|---|---|
| 纯函数 | `build{Feature}Summary` | `buildScheduleSummary` |
| 分组聚合 | `summarize{Feature}Group` | `summarizeScheduleGroup` |
| store 访问 | `get{Feature}SummaryStore` | `getScheduleSummaryStore` |
| React hook | `use{Feature}Summary` | `useScheduleSummary` |
| Entry 类型 | `{Feature}SummaryEntry` | `ScheduleSummaryEntry` |
| Map 类型 | `{Feature}SummaryMap` | `ScheduleSummaryMap` |

## 消费方接入模板

消费方（如 dsh-group-status）动态 require 插件的 client 模块，容忍未安装：

```typescript
// 1. 定义结构类型（不依赖对方插件的类型定义）
interface XxxEntry { /* 最小公共字段 */ }
type XxxSummaryMap = ReadonlyMap<string, XxxEntry>

// 2. 动态 require（运行时降级）
let useXxxSummaryHook: (() => XxxSummaryMap | undefined) | undefined
try {
  const mod = require('other-plugin/client')
  useXxxSummaryHook = mod?.useXxxSummary
} catch {
  // 插件未安装，hook 为 undefined
}

// 3. 在组件里使用
const summary = useXxxSummaryHook?.()

// 4. 分组聚合
const group = summarizeCrossPluginGroup(summary, memberIds)
```

## 插件侧声明

在 `package.json` 里声明 `dsh.client.external`，告知宿主该插件依赖其他插件的 client 模块：

```json
{
  "dsh": {
    "client": {
      "external": ["dsh-later", "dsh-gitea-dispatch"]
    }
  }
}
```

## 工具函数

`dsh-group-status/src/cross-plugin-summary.ts` 提供通用工具：

- `createCrossPluginStore<T>({ fetch, intervalMs })` — 创建可订阅 store
- `createCrossPluginHook<T>(store)` — 创建 React hook
- `summarizeCrossPluginGroup<Entry>(summary, sessionIds)` — 通用分组聚合

新插件想暴露跨插件摘要时，直接套用：

```typescript
import { createCrossPluginStore, createCrossPluginHook } from 'dsh-group-status/cross-plugin-summary'

// 创建 store
const store = createCrossPluginStore<MySummaryMap>({
  fetch: async () => {
    const res = await fetch('/api/my-plugin/summary')
    return await res.json()
  },
  intervalMs: 15_000,
})

// 创建 hook
export const useMySummary = createCrossPluginHook(store)
```

## 当前实现

| 插件 | 摘要 | 数据源 | 轮询间隔 |
|---|---|---|---|
| dsh-later | 定时任务（count/pausedCount/nextAt/state） | sessions.list 投影 + 30s tick | 30s |
| dsh-gitea-dispatch | 等待评审（prNumber/state） | HTTP 端点 `/api/gitea-dispatch/waiting` | 15s |

## 未来演进

当第 3 个插件也想暴露跨插件状态时，考虑：

1. **在 `package.json` 里加 `dsh.crossPluginAPI` 字段** — 声明暴露了哪些摘要，消费方可自动发现
2. **宿主提供注册表** — `ctx.crossPlugin.registerSummary(name, store)`，消费方通过 `ctx.crossPlugin.getSummary(name)` 查询
3. **最小公共接口** — 约定 Entry 至少包含 `state: string` 字段，便于消费方统一处理优先级

## 参考

- dsh-later 实现：`client/schedule-summary.ts`
- dsh-gitea-dispatch 实现：`client/waiting-summary.js`
- 消费方：`dsh-group-status/src/client/tree.ts`
- 工具函数：`dsh-group-status/src/cross-plugin-summary.ts`
