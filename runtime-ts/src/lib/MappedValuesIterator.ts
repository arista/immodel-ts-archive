import {Mapped} from "./Mapped"

// Iterator that takes an underlying iterator of keys and a Mapped,
// and returns the values associated with each key as read from the
// Mapped.
//
// Type parameters:
//   IK - the key type
//   V - the value type
//

export class MappedValuesIterator<IK, V> implements IterableIterator<V> {
  constructor(public mapped: Mapped<IK, V, any>, public keys: Iterator<IK>) {}

  next(): IteratorResult<V, any> {
    const {done, value} = this.keys.next()
    if (done) {
      return {done: true, value: undefined}
    } else {
      const v = this.mapped.get(value)
      return {done: false, value: v}
    }
  }

  [Symbol.iterator]() {
    return this
  }
}
