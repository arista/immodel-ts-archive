import {MutableIndex} from "./MutableIndex"

export abstract class HashMapIndex<E, K, V extends MutableIndex<E, K>> {
  count = 0
  entries = new Map<K, HashMapEntry<E, K, V>>()

  addEntity(entity: E): boolean {
    if (this.shouldBeIndexed(entity)) {
      const key = this.toKey(entity)
      const val = this.entries.get(key)
      if (val == null) {
      } else {
      }
    }
    throw new Error("FIXME - implement this")
  }

  removeEntity(entity: E): boolean {
    if (this.shouldBeIndexed(entity)) {
    }
    throw new Error("FIXME - implement this")
  }

  entityKeyChanged(entity: E, oldKey: K): boolean {
    throw new Error("FIXME - implement this")
  }

  abstract shouldBeIndexed(entity: E): boolean
  abstract toKey(entity: E): K
  abstract createValue(): V
}

class HashMapEntry<E, K, V extends MutableIndex<E, K>> {
  constructor(public key: K, public value: V) {}
}
