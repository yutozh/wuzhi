type EventHandler<T = any> = (data: T) => void;

class EventBus {
  private events: Record<string, EventHandler[]> = {};

  /** 监听事件 */
  on<T = any>(event: string, handler: EventHandler<T>) {
    if (!this.events[event]) {
      this.events[event] = [];
    }
    this.events[event].push(handler as EventHandler);
  }

  /** 取消监听 */
  off<T = any>(event: string, handler?: EventHandler<T>) {
    if (!this.events[event]) return;
    if (handler) {
      this.events[event] = this.events[event].filter((h) => h !== handler);
    } else {
      delete this.events[event];
    }
  }

  /** 触发事件 */
  emit<T = any>(event: string, data: T) {
    (this.events[event] || []).forEach((handler) => handler(data));
  }
}

// 导出单例
export const eventBus = new EventBus();
