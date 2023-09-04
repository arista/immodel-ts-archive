import {KeyedIndexImpl} from "./KeyedIndexImpl"
import * as dt from "../DependencyTracker"

// Base class for keyed indexes in which a key maps to a set of
// subindexes
export abstract class ManyKeyedIndexImpl<E, K, S> extends KeyedIndexImpl<E, K> {
  constructor(dependencyTracker: dt.DependencyTracker) {
    super(dependencyTracker)
  }

  addEntityWithKey(entity: E, key: K): number {
    const entry = this.getOrCreateEntry(key)
    // FIXME - handle dependency tracker?
    return this.addEntityToSubindexes(entity, key, entry.subindexes)
  }

  removeEntityWithKey(entity: E, key: K): number {
    const entry = this.getOrCreateEntry(key)
    // FIXME - handle dependency tracker?
    return this.removeEntityFromSubindexes(entity, key, entry.subindexes)
  }

  getOrCreateEntry(key: K) {
    const entry = this.getEntry(key)
    if (entry != null) {
      return entry
    }
    const subindexes = this.createSubindexes()
    const newEntry = new Entry(key, subindexes)
    this.setEntry(key, newEntry)
    return newEntry
  }

  abstract getEntry(key: K): Entry<K, S> | null
  abstract setEntry(key: K, entry: Entry<K, S>): void
  abstract removeEntry(key: K): void

  abstract createSubindexes(): S
  abstract addEntityToSubindexes(entity: E, key: K, subindexes: S): number
  abstract removeEntityFromSubindexes(entity: E, key: K, subindexes: S): number
}

export class Entry<K, S> {
  constructor(public key: K, public subindexes: S) {}
}
