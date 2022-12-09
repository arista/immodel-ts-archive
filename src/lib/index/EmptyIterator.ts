// Type parameters:
//   T - the iterator element type
//
export class EmptyIterator<T> implements Iterator<T>, Iterable<T> {
  next(): IteratorResult<T, any> {
    return {done: true, value: undefined}
  }

  [Symbol.iterator]() {
    return this
  }
}
