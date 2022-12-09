import {Integer} from "./Integer"

// Type parameters:
//   T - the Array element type
//
export class ArrayRangeIterator<T> implements Iterator<T>, Iterable<T> {
  ix: Integer
  constructor(
    public length: Integer,
    public getElem: (i: Integer) => T,
    public startIx: number | null = null,
    public endIx: number | null = null,
    public reverse: boolean = false
  ) {
    if (reverse) {
      this.ix = startIx != null && startIx < length ? startIx : length - 1
    } else {
      this.ix = startIx != null && startIx >= 0 ? startIx : 0
    }
    this.endIx = endIx
  }

  next(): IteratorResult<T, any> {
    if (this.reverse) {
      if (this.ix < 0 || (this.endIx != null && this.ix < this.endIx)) {
        return {done: true, value: undefined}
      } else {
        return {done: false, value: this.getElem(this.ix--)}
      }
    } else {
      if (
        this.ix >= this.length ||
        (this.endIx != null && this.ix > this.endIx)
      ) {
        return {done: true, value: undefined}
      } else {
        return {done: false, value: this.getElem(this.ix++)}
      }
    }
  }

  [Symbol.iterator]() {
    return this
  }
}
