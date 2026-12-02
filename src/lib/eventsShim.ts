type Listener = (...args: unknown[]) => void;

export class EventEmitter {
  private _events: Map<string | symbol, Listener[]> = new Map();
  private _maxListeners = 10;

  static defaultMaxListeners = 10;

  setMaxListeners(n: number): this {
    this._maxListeners = n;
    return this;
  }

  getMaxListeners(): number {
    return this._maxListeners;
  }

  addListener(event: string | symbol, listener: Listener): this {
    const list = this._events.get(event) ?? [];
    list.push(listener);
    this._events.set(event, list);
    return this;
  }

  on(event: string | symbol, listener: Listener): this {
    return this.addListener(event, listener);
  }

  prependListener(event: string | symbol, listener: Listener): this {
    const list = this._events.get(event) ?? [];
    list.unshift(listener);
    this._events.set(event, list);
    return this;
  }

  once(event: string | symbol, listener: Listener): this {
    const wrapper: Listener = (...args: unknown[]) => {
      this.removeListener(event, wrapper);
      listener.apply(this, args);
    };
    return this.addListener(event, wrapper);
  }

  prependOnceListener(event: string | symbol, listener: Listener): this {
    const wrapper: Listener = (...args: unknown[]) => {
      this.removeListener(event, wrapper);
      listener.apply(this, args);
    };
    return this.prependListener(event, wrapper);
  }

  removeListener(event: string | symbol, listener: Listener): this {
    const list = this._events.get(event);
    if (!list) return this;
    const idx = list.indexOf(listener);
    if (idx !== -1) {
      list.splice(idx, 1);
      if (list.length === 0) this._events.delete(event);
    }
    return this;
  }

  off(event: string | symbol, listener: Listener): this {
    return this.removeListener(event, listener);
  }

  removeAllListeners(event?: string | symbol): this {
    if (event !== undefined) {
      this._events.delete(event);
    } else {
      this._events.clear();
    }
    return this;
  }

  emit(event: string | symbol, ...args: unknown[]): boolean {
    const list = this._events.get(event);
    if (!list || list.length === 0) return false;
    for (const fn of [...list]) {
      fn.apply(this, args);
    }
    return true;
  }

  listeners(event: string | symbol): Listener[] {
    return [...(this._events.get(event) ?? [])];
  }

  rawListeners(event: string | symbol): Listener[] {
    return this.listeners(event);
  }

  listenerCount(event: string | symbol): number {
    return this._events.get(event)?.length ?? 0;
  }

  eventNames(): (string | symbol)[] {
    return Array.from(this._events.keys());
  }
}

export default EventEmitter;
