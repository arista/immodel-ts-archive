import {Mapped} from "./Mapped"

// Iterator that takes an underlying iterator of keys and a Mapped,
// and yields only those keys that actually have associated values.
//
// Type parameters:
//   IK - the key type
//   V - the value type
//

export class MappedKeysIterator<IK, V> implements IterableIterator<IK> {
  constructor(public mapped: Mapped<IK, V, any>, public keys: Iterator<IK>) {}

  next(): IteratorResult<IK, any> {
    // Some entries might only exist because they were accessed when a
    // dependency tracker was in place, even if they don't contain a
    // value.  Make sure not to include those in the list of keys
    while (true) {
      const {done, value} = this.keys.next()
      if (done) {
        return {done: true, value: undefined}
      } else if (this.mapped.hasKey(value)) {
        return {done: false, value}
      }
    }
  }

  [Symbol.iterator]() {
    return this
  }
}
