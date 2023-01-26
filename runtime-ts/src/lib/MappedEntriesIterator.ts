import {Mapped} from "./Mapped"
import {MapEntry} from "./MapEntry"

// Iterator that takes an underlying iterator of keys and a Mapped,
// and returns key/value pairs corresponding to the keys as read from
// the Mapped.
//
// Type parameters:
//   IK - the key type
//   V - the value type
//

export class MappedEntriesIterator<IK, V>
  implements IterableIterator<MapEntry<IK, V>>
{
  constructor(public mapped: Mapped<IK, V, any>, public keys: Iterator<IK>) {}

  next(): IteratorResult<MapEntry<IK, V>, any> {
    const {done, value} = this.keys.next()
    if (done) {
      return {done: true, value: undefined}
    } else {
      const v = this.mapped.get(value)
      return {done: false, value: {key: value, value: v}}
    }
  }

  [Symbol.iterator]() {
    return this
  }
}
