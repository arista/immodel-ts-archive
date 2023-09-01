import {KeyedIndexImpl} from "./KeyedIndexImpl"
import {Subindexes} from "./Subindexes"
import * as dt from "../DependencyTracker"

// A HashMap index in which a key can map to at most one Entity
export abstract class ManyHashMapIndexImpl<E, K, V extends Subindexes<E>> extends KeyedIndexImpl<E,K> {
  entries = new Map<K, Entry<E, K, V>>()

  constructor(dependencyTracker: dt.DependencyTracker) {
    super(dependencyTracker)
  }

  addEntityWithKey(entity: E, key: K): number {
    const val = this.getOrCreateEntryWithSubindexes(key)
    if (val.subindexes == null) {
      throw new Error(`Assertion failed: subindexes is null`)
    }
    for (const subindex of val.subindexes) {
    }

    throw new Error(`FIXME - implement this`)
    /*
    const val = this.entries.get(key)
    // If there is no entry with that key, add a new one
    if (val == null) {
      const newVal = new Entry(key, entity)
      this.entries.set(key, newVal)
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
    */
  }

  removeEntityWithKey(entity: E, key: K): number {
    throw new Error(`FIXME - implement this`)
    /*
    const val = this.entries.get(key)
    if (val != null && val.value === entity) {
      this.entries.delete(key)
      return -1
    } else {
      throw new Error(`Assertion failed: entity has not been added`)
    }
    */
  }

  getOrCreateEntry(key: K) {
    const val = this.entries.get(key)
    if (val != null) {
      return val
    }
    else {
      const newVal = new Entry<E, K, V>(key, null)
      this.entries.set(key, newVal)
      return newVal
    }
  }

  getOrCreateEntryWithSubindexes(key: K) {
    const val = this.getOrCreateEntry(key)
    if (val.subindexes == null) {
      val.subindexes = this.createSubindexes()
    }
    return val
  }

  abstract createSubindexes():V
}

class Entry<E, K, V extends Subindexes<E>> {
  constructor(public key: K, public subindexes: V | null) {}
}
