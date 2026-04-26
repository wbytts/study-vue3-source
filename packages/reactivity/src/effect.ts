import { Link } from "./system";

// 用来保存当前正在执行的 effect fn
export let activeSub;

export class ReactiveEffect {

  /**
   * 依赖项链表的头节点
   */
  deps: Link | undefined
  /**
   * 依赖项链表的尾节点
   */
  depsTail: Link | undefined

  constructor(public fn) {}

  run() {
    // 将当前的 activeSub 保存起来, 用来处理 effect 嵌套的逻辑
    let prevSub = activeSub;

    // 每次执行fn之前，把 this 放到 activeSub 上面
    activeSub = this;

    this.depsTail = undefined

    try {
      return this.fn();
    } finally {
      // 执行完之后, 把 activeSub 恢复成之前的值
      activeSub = prevSub;
    }
  }

  /**
   * scheduler 原型方法
   * 默认调用 run, 如果用户传了 scheduler, 则执行用户传的
   */
  scheduler() {
    this.run()
  }

  /**
   * 通知更新的方法，如果以来的数据发生了变化，会调用这个函数
   */
  notify() {
    this.scheduler()
  }
}

export function effect(fn, options) {
  const e = new ReactiveEffect(fn);
  // scheduler
  Object.assign(e, options)
  e.run();

  // 创建新函数, 注意this绑定, 使用 bind方法 或 箭头函数
  const runner = e.run.bind(e) // 或 () => e.run()
  runner.effect = e
  return runner
}
