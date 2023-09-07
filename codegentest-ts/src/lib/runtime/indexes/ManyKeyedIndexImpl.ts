import {KeyedIndexImpl} from "./KeyedIndexImpl"
import * as dt from "../DependencyTracker"

// Base class for keyed indexes in which a key maps to a set of
// subindexes.
//
// K is the type of the key used when calling add/removeEntity, while
// IK is the key used within the index.  K will typically both IK, and
// the keys for the subindxes.
export abstract class ManyKeyedIndexImpl<E, K, IK, S> extends KeyedIndexImpl<
  E,
  K
> {
  constructor(dependencyTracker: dt.DependencyTracker) {
    super(dependencyTracker)
  }

  addEntityWithKey(entity: E, key: K): number {
    const ikey = this.toIKey(key)
    const entry = this.getOrCreateEntry(ikey)
    // FIXME - handle dependency tracker?
    return this.addEntityToSubindexes(entity, key, entry.subindexes)
  }

  removeEntityWithKey(entity: E, key: K): number {
    const ikey = this.toIKey(key)
    const entry = this.getOrCreateEntry(ikey)
    // FIXME - handle dependency tracker?
    const ret = this.removeEntityFromSubindexes(entity, key, entry.subindexes)
    if (this.areSubindexesEmpty(entry.subindexes)) {
      this.removeEntry(ikey)
    }
    return ret
  }

  getOrCreateEntry(key: IK) {
    const entry = this.getEntry(key)
    if (entry != null) {
      return entry
    }
    const subindexes = this.createSubindexes()
    const newEntry = new Entry(key, subindexes)
    this.setEntry(key, newEntry)
    return newEntry
  }

  abstract toIKey(key: K): IK
  abstract getEntry(key: IK): Entry<S, IK> | null
  abstract setEntry(key: IK, entry: Entry<S, IK>): void
  abstract removeEntry(key: IK): void

  abstract createSubindexes(): S
  abstract addEntityToSubindexes(entity: E, key: K, subindexes: S): number
  abstract removeEntityFromSubindexes(entity: E, key: K, subindexes: S): number
  abstract areSubindexesEmpty(subindexes: S): boolean
}

export class Entry<S, IK> {
  constructor(public key: IK, public subindexes: S) {}
}
