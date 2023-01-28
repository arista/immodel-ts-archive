// An iterator that iterates over a nested set of iterators
export class NestedIterator<E> implements Iterator<E> {
  nestedIter: Iterator<E> | null

  constructor(public iter: Iterator<Iterable<E>>) {
    const {done, value} = iter.next()
    this.nestedIter = done ? null : value[Symbol.iterator]()
  }

  next(): IteratorResult<E, any> {
    while (true) {
      if (this.nestedIter == null) {
        return {done: true, value: undefined}
      }
      {
        // See if the current iterator still has values
        const {done, value} = this.nestedIter.next()
        if (!done) {
          return {done: false, value}
        }
      }
      {
        // Otherwise move on to the next iterator
        const {done, value} = this.iter.next()
        this.nestedIter = done ? null : value[Symbol.iterator]()
      }
    }
  }
}
