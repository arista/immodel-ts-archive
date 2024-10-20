import {Integer} from "./Integer"
import {ChainableIterable} from "./ChainableIterable"

// Implementation of ChainableIterable that takes an Iterator in the
// constructor.  All methods should be treated as if they consume the
// iterator.
export class ChainableIterableImpl<E> implements ChainableIterable<E> {
  public constructor(public iter: Iterator<E>) {}

  [Symbol.iterator](): Iterator<E> {
    return this.iter
  }

  toIterator(): Iterator<E> {
    return this.iter
  }

  get first(): E | null {
    const {done, value} = this.iter.next()
    return done ? null : value
  }

  get count(): Integer {
    let ret = 0
    while (true) {
      const {done, value} = this.iter.next()
      if (done) return ret
      ret++
    }
  }

  get isEmpty(): boolean {
    const {done, value} = this.iter.next()
    return done == true
  }

  map<R>(f: (value: E) => R): ChainableIterable<R> {
    const source = new MapIterator(this.iter, f)
    return new ChainableIterableImpl(source)
  }

  filter(f: (value: E) => boolean): ChainableIterable<E> {
    const source = new FilterIterator(this.iter, f)
    return new ChainableIterableImpl(source)
  }

  take(count: Integer): ChainableIterable<E> {
    return this.slice(0, count)
  }

  drop(count: Integer): ChainableIterable<E> {
    return this.slice(count, null)
  }

  slice(start: Integer | null, end: Integer | null): ChainableIterable<E> {
    const source = new SliceIterator(this.iter, start, end)
    return new ChainableIterableImpl(source)
  }

  find(f: (value: E) => boolean): E | null {
    while (true) {
      const {done, value} = this.iter.next()
      if (done) return null
      if (f(value)) return value
    }
  }

  includes(testValue: E): boolean {
    while (true) {
      const {done, value} = this.iter.next()
      if (done) return false
      if (value === testValue) return true
    }
  }

  any(f: (value: E) => boolean): boolean {
    while (true) {
      const {done, value} = this.iter.next()
      if (done) return false
      if (f(value)) return true
    }
  }

  every(f: (value: E) => boolean): boolean {
    while (true) {
      const {done, value} = this.iter.next()
      if (done) return true
      if (!f(value)) return false
    }
  }

  forEach(f: (value: E) => any): void {
    while (true) {
      const {done, value} = this.iter.next()
      if (done) return
      f(value)
    }
  }

  forEachWithIndex(f: (value: E, index: Integer) => any): void {
    let index = 0
    while (true) {
      const {done, value} = this.iter.next()
      if (done) return
      f(value, index)
      index++
    }
  }

  join(separator: string = ","): string {
    let ret = ""
    let isFirst = true
    while (true) {
      const {done, value} = this.iter.next()
      if (done) return ret
      if (!isFirst) {
        ret += separator
      }
      isFirst = false
      ret = ret + String(value)
    }
  }

  reduce<T>(f: (acc: T, value: E) => T, initialAcc: T): T {
    let acc = initialAcc
    while (true) {
      const {done, value} = this.iter.next()
      if (done) return acc
      acc = f(acc, value)
    }
  }

  toArray(): Array<E> {
    return Array.from(this)
  }

  toSet(): Set<E> {
    return new Set(this)
  }

  toMap<K, V>(toKey: (value: E) => K, toValue: (value: E) => V): Map<K, V> {
    let ret = new Map()
    while (true) {
      const {done, value} = this.iter.next()
      if (done) return ret
      const key = toKey(value)
      const val = toValue(value)
      ret.set(key, val)
    }
  }
}

// Iterator implementation that handles map
export class MapIterator<E, R> implements Iterator<R> {
  constructor(public source: Iterator<E>, public f: (value: E) => R) {}

  next(): IteratorResult<R> {
    const {done, value} = this.source.next()
    if (done) return {done: true, value: null}
    return {done: false, value: this.f(value)}
  }
}

// Iterator implementation that handles filter
export class FilterIterator<E> implements Iterator<E> {
  constructor(public source: Iterator<E>, public f: (value: E) => boolean) {}

  next(): IteratorResult<E> {
    while (true) {
      const {done, value} = this.source.next()
      if (done) return {done: true, value: null}
      if (this.f(value)) return {done: false, value}
    }
  }
}

// Iterator implementation that handles slice
export class SliceIterator<E> implements Iterator<E> {
  count = 0
  constructor(
    public source: Iterator<E>,
    public start: Integer | null,
    public end: Integer | null
  ) {}

  next(): IteratorResult<E> {
    while (true) {
      const {done, value} = this.source.next()
      if (done) return {done: true, value: null}
      if (
        (this.start == null || this.count >= this.start) &&
        (this.end == null || this.count < this.end)
      ) {
        this.count++
        return {done: false, value}
      } else {
        this.count++
      }
    }
  }
}
