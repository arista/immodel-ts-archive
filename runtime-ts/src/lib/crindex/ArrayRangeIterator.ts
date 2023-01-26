import {Integer} from "./Integer"

// IterableIterator that iterates over the elements of an index, from
// startIx to endIx inclusive.  If reverse is true, then the iteration
// happens in reverse, but it still runs from startIx to endIx, so
// startIx should be greater than or equal to endIx in that case.
//
// Type parameters:
//   T - the Array element type
//
export class ArrayRangeIterator<T> implements IterableIterator<T> {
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
