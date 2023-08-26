import {MutableIndex} from "./MutableIndex"
import {DependencyTracker, ValueSupplier, ComputedValue} from "../DependencyTracker"

// A HashMap index in which a key can map to at most one Entity
export abstract class UniqueHashMapIndex<E, K> implements MutableIndex<E, K> {
  _count = 0
  entries = new Map<K, HashMapEntry<E, K>>()

  countValueSupplier: ValueSupplier|null = null

  constructor(public dependencyTracker: DependencyTracker) {
  }

  addEntity(entity: E, key: K): number {
    const val = this.entries.get(key)
    // If there is no entry with that key, add a new one
    if (val == null) {
      const newVal = new HashMapEntry(key, entity)
      this.entries.set(key, newVal)
      this.adjustCount(1)
      return 1
    }
    // If there is an entry with that key, and it already holds the
    // entity, that is unexpected
    else if (val.value === entity) {
      throw new Error(`Assertion failed: entity has already been added`)
    }
    // If there is an entry with that key, but it holds a different
    // entity, then that's an application error
    else {
      throw new Error(`Uniqueness constraint violated`)
    }
  }

  removeEntity(entity: E, key: K): number {
    const val = this.entries.get(key)
    if (val != null && val.value === entity) {
      this.entries.delete(key)
      this.adjustCount(-1)
      return -1
    } else {
      throw new Error(`Assertion failed: entity has not been added`)
    }
  }

  entityKeyChanged(
    entity: E,
    oldKey: K,
    oldShouldBeIndexed: boolean,
    newKey: K,
    newShouldBeIndexed: boolean
  ): number {
    let ret = 0
    if (oldShouldBeIndexed) {
      ret += this.removeEntity(entity, oldKey)
    }
    if (newShouldBeIndexed) {
      ret += this.addEntity(entity, newKey)
    }
    return ret
  }

  adjustCount(amount: number) {
    this._count += amount
    if (this.countValueSupplier != null) {
      this.countValueSupplier.notifyValueChanged()
    }
  }

  get count() {
    const computingValue = this.dependencyTracker.currentlyComputingValue
    if (computingValue != null) {
      if (this.countValueSupplier == null) {
        this.countValueSupplier = new ValueSupplier()
      }
      this.countValueSupplier.addComputedValue(computingValue)
    }
    return this._count
  }

  abstract shouldBeIndexed(entity: E): boolean
  abstract toKey(entity: E): K
}

class HashMapEntry<E, K> {
  constructor(public key: K, public value: E | null) {}
}
