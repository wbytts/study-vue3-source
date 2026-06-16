# Dep 和 Sub 的作用

## 一句话理解

- `Dep` 表示“可被依赖的源”
- `Sub` 表示“订阅这个源的副作用”
- `Link` 表示一条具体的依赖关系记录

在当前这套实现里：

- `Dep` 基本对应 `ref` 这类响应式数据
- `Sub` 基本对应 `ReactiveEffect`

## Dep 是什么

`Dep` 定义在 `packages/reactivity/src/system.ts`：

```ts
export interface Dep {
  subs: Link | undefined;
  subsTail: Link | undefined;
}
```

它只保存一件事：**有哪些订阅者依赖了我**。

所以可以把它理解成：

```txt
Dep = 某个响应式数据对应的订阅者列表
```

比如一个 `ref` 被多个 `effect` 读取过，那么这些 `effect` 都会被挂到这个 `ref` 对应的 `Dep` 上。

在当前项目中，`RefImpl` 上就有这两个字段：

```ts
subs: Link;
subsTail: Link;
```

这说明 `ref` 实际上就扮演了 `Dep` 的角色。

## Sub 是什么

`Sub` 也定义在 `packages/reactivity/src/system.ts`：

```ts
export interface Sub {
  deps: Link | undefined;
  depsTail: Link | undefined;
}
```

它保存的是另一件事：**我当前依赖了哪些响应式源**。

所以可以把它理解成：

```txt
Sub = 某个 effect 自己的依赖列表
```

在当前项目中，`ReactiveEffect` 上也正好有这两个字段：

```ts
deps: Link | undefined
depsTail: Link | undefined
```

所以这套实现里，`Sub` 基本就是 `ReactiveEffect`。

## 两者分别记录什么

可以用一句对照来记：

- `Dep` 记录“谁依赖我”
- `Sub` 记录“我依赖谁”

这两个方向都要保存，原因是：

- 从 `Dep -> Sub`，可以在数据变化时通知所有相关 effect
- 从 `Sub -> Dep`，可以在 effect 重新执行时复用、清理、更新依赖关系

## 它们是怎么串起来的

真正把 `Dep` 和 `Sub` 连起来的不是它们本身，而是 `Link`：

```ts
export interface Link {
  sub: Sub;
  nextSub: Link | undefined;
  prevSub: Link | undefined;
  dep: Dep;
  nextDep: Link | undefined;
}
```

一条 `Link` 同时记录：

- 它属于哪个 `dep`
- 它属于哪个 `sub`
- 它在 `dep` 的订阅者链表里的前后位置
- 它在 `sub` 的依赖链表里的后继位置

也就是说，一条 `Link` 同时服务两条链：

- 站在 `Dep` 角度，是“订阅者链”
- 站在 `Sub` 角度，是“依赖链”

## 依赖收集链路

当代码执行：

```ts
effect(() => {
  console.log(a.value)
})
```

流程大致是：

1. `ReactiveEffect.run()` 执行，把当前 effect 放到 `activeSub`
2. 读取 `a.value`
3. `trackRef(a)` 发现当前有 `activeSub`
4. 调用 `link(a, activeSub)` 建立关系
5. 创建或复用 `Link`
6. 同时把这条 `Link` 挂到：
   - `a.subs` 链上
   - `effect.deps` 链上

## 触发更新链路

当代码执行：

```ts
a.value = 2
```

流程大致是：

1. `triggerRef(a)` 被调用
2. 从 `a.subs` 开始遍历所有订阅者
3. `propagate()` 按 `nextSub` 找到所有 `sub`
4. 调用每个 `sub.notify()`
5. 对 `ReactiveEffect` 来说，`notify()` 最终会再次执行 `run()`

## 总结

可以把这三个概念记成下面这句话：

```txt
Dep 管“谁依赖我”
Sub 管“我依赖谁”
Link 是 Dep 和 Sub 之间的一条依赖记录
```

如果只从“数据变化通知 effect”这个角度看，`Dep` 已经够用了；但为了让 effect 重跑时能复用旧依赖、移除失效依赖，还必须让 `Sub` 也保存“我依赖过谁”。
