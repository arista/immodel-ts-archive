import {KeyedIndexImpl} from "./KeyedIndexImpl"
import * as dt from "../DependencyTracker"

// Base class for keyed indexes in which a key can map to at most one
// Entity
export abstract class UniqueKeyedIndexImpl<E, K> extends KeyedIndexImpl<E, K> {
  constructor(dependencyTracker: dt.DependencyTracker) {
    super(dependencyTracker)
  }

  addEntityWithKey(entity: E, key: K): number {
    const entry = this.getEntry(key)
    // If there is no entry with that key, add a new one
    if (entry == null) {
      const newEntry = new Entry(key, entity)
      this.setEntry(key, newEntry)
      // FIXME - update dependency tracker?
      return 1
    }
    // If there is an entry with that key, and it already holds the
    // entity, that is unexpected
    else if (entry.entity === entity) {
      throw new Error(`Assertion failed: entity has already been added`)
    }
    // If there is an entry with that key, but it holds a different
    // entity, then that's an application error
    else {
      throw new Error(`Uniqueness constraint violated`)
    }
  }

  removeEntityWithKey(entity: E, key: K): number {
    const entry = this.getEntry(key)
    if (entry != null && entry.entity === entity) {
      this.removeEntry(key)
      // FIXME - update dependency tracker
      return -1
    } else {
      throw new Error(`Assertion failed: entity has not been added`)
    }
  }

  abstract getEntry(key: K): Entry<E, K> | null
  abstract setEntry(key: K, entry: Entry<E, K>): void
  abstract removeEntry(key: K): void

  // Application-facing methods

  get(key: K): E {
    const ret = this.tryGet(key)
    if (ret == null) {
      throw new Error(`Assertion failed - value is not expected to be null`)
    }
    return ret
  }

  tryGet(key: K): E | null {
    const entry = this.getEntry(key)
    return (entry == null) ? null : entry.entity
  }
}

export class Entry<E, K> {
  // The entity might be null if the entry was created while searching
  // for an item while a ValueConsumer was active, in which case we'd
  // need a place to put the ValueSupplier.
  constructor(public key: K, public entity: E | null) {}
}
