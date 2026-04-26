import { activeSub } from "./effect";
import { Link, link, propagate } from "./system";

enum ReactiveFlags {
  IS_REF = "__v_isRef",
}

/**
 * Ref 类
 */
class RefImpl {
  // 保存实际的值
  _value;

  // ref 标记, 证明是一个 ref
  [ReactiveFlags.IS_REF] = true;

  /**
   * 订阅者链表的头节点 head
   * 保存和 effect 之间的关联关系
   */
  subs: Link;
  /**
   * 订阅者链表的尾节点 tail
   */
  subsTail: Link;

  constructor(value) {
    this._value = value;
  }

  get value() {
    // 收集依赖
    // console.log("有人访问我了", activeSub);
    trackRef(this);
    return this._value;
  }

  set value(newValue) {
    // 触发更新
    console.log("有人更新我了", `new Value = ${newValue}`);
    this._value = newValue;
    triggerRef(this);
  }
}

export function ref(value) {
  return new RefImpl(value);
}

/**
 * 判断是不是一个 Ref
 * @param value
 * @returns
 */
export function isRef(value) {
  return value && value[ReactiveFlags.IS_REF];
}



/**
 * 收集依赖, 建立 ref 和 effect 之间的链表关系
 * @param dep
 */
export function trackRef(dep) {
  // 如果 activeSub 有, 那就保存起来, 等我更新的时候, 触发
  if (activeSub) {
    link(dep, activeSub);
  }
}

/**
 * 触发 ref 关联的 effect 重新执行
 * @param dep
 */
export function triggerRef(dep) {
  if (dep.subs) {
    propagate(dep.subs);
  }
}

