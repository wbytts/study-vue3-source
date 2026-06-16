import { ReactiveEffect } from "./effect";

/**
 * 依赖项
 */
export interface Dep {
  // 订阅者链表的头节点
  subs: Link | undefined;
  // 订阅者链表的尾节点
  subsTail: Link | undefined;
}

export interface Sub {
  deps: Link | undefined;
  depsTail: Link | undefined;
}

/**
 * 链表节点
 */
export interface Link {
  // 订阅者
  sub: Sub;
  // 下一个订阅者节点
  nextSub: Link | undefined;
  // 上一个订阅者节点
  prevSub: Link | undefined;
  // 依赖项
  dep: Dep;
  // 下一个依赖项节点
  nextDep: Link | undefined;
}

/**
 * 建立链表关系
 * @param dep
 * @param sub
 */
export function link(dep, sub) {
  // 尝试复用链表节点
  const currentDep = sub.depsTail;
  /**
   * 分两种情况：
   * 1. 如果头节点有，尾节点没有，那么尝试复用头节点
   * 2. 如果尾节点还有 nextDep，尝试复用尾节点的 nextDep
   */
  const nextDep = currentDep === undefined ? sub.deps : undefined

  if (currentDep === undefined && sub.deps) {
    if (nextDep && nextDep.dep === dep) {
      console.log("相同的依赖项, 直接复用");
      sub.depsTail = nextDep;
      return;
    }
  }

  const newLink = {
    sub: sub,
    dep: dep,
    nextSub: undefined,
    prevSub: undefined,
    nextDep: undefined,
  };
  /**
   * 将链表节点和 dep 建立关联关系
   *    1. 尾节点有，则往尾节点添加
   *    2. 尾节点没有，说明是初次添加
   */
  if (dep.subsTail) {
    dep.subsTail.nextSub = newLink;
    newLink.prevSub = dep.subsTail;
    dep.subsTail = newLink;
  } else {
    dep.subs = newLink;
    dep.subsTail = newLink;
  }

  // 将链表节点和 sub 建立关联关系
  if (sub.depsTail) {
    sub.depsTail.nextDep = newLink;
    sub.depsTail = newLink;
  } else {
    sub.deps = newLink;
    sub.depsTail = newLink;
  }
}

/**
 * 传播更新的函数
 * @param subs
 */
export function propagate(subs) {
  let link = subs;
  let queuedEffect = [];
  while (link) {
    queuedEffect.push(link.sub);
    link = link.nextSub;
  }
  queuedEffect.forEach(effect => effect.notify());
}
