// Base class for keyed indexes in which a key maps to a set of
// subindexes.
//
// K is the type of the key used when calling add/removeEntity, while
// IK is the key used within the index.  K will typically both IK, and
// the keys for the subindxes.

import {MapIndexImpl} from "./MapIndexImpl"
import {MapIndexImplConfig} from "./MapIndexImpl"
import {ValueSupplier} from "../ValueSupplier"
import {IndexImplContext} from "./IndexImpl"

export interface ManyMapIndexImplConfig<E, A, K, IK, S>
  extends MapIndexImplConfig<E, A, K> {
  toIKey(key: K): IK
  ikeysEqual(key1: IK, key2: IK): boolean
  createSubindexes(context: IndexImplContext, ikey: IK): S
  addEntityToSubindexes(entity: E, key: K, subindexes: S): number
  removeEntityFromSubindexes(entity: E, key: K, subindexes: S): number
  entityKeyChangedInSubindexes(
    entity: E,
    oldKey: K,
    newKey: K,
    subindexes: S
  ): number
  areSubindexesEmpty(subindexes: S): boolean
  getSubindexesEntities(subindexes: S): IterableIterator<E>
}

export abstract class ManyMapIndexImpl<
  E,
  A,
  K,
  IK,
  S,
  C extends ManyMapIndexImplConfig<E, A, K, IK, S>,
> extends MapIndexImpl<E, A, K, C> {
  constructor(config: C) {
    super(config)
  }

  toIKey(key: K): IK {
    return this.config.toIKey(key)
  }

  ikeysEqual(key1: IK, key2: IK): boolean {
    return this.config.ikeysEqual(key1, key2)
  }

  createSubindexes(ikey: IK): S {
    return this.config.createSubindexes(this.config.context, ikey)
  }

  addEntityToSubindexes(entity: E, key: K, subindexes: S): number {
    return this.config.addEntityToSubindexes(entity, key, subindexes)
  }

  removeEntityFromSubindexes(entity: E, key: K, subindexes: S): number {
    return this.config.removeEntityFromSubindexes(entity, key, subindexes)
  }

  entityKeyChangedInSubindexes(
    entity: E,
    oldKey: K,
    newKey: K,
    subindexes: S
  ): number {
    return this.config.entityKeyChangedInSubindexes(
      entity,
      oldKey,
      newKey,
      subindexes
    )
  }

  areSubindexesEmpty(subindexes: S): boolean {
    return this.config.areSubindexesEmpty(subindexes)
  }

  getSubindexesEntities(subindexes: S): IterableIterator<E> {
    return this.config.getSubindexesEntities(subindexes)
  }

  _addEntityWithKey(entity: E, key: K): number {
    const ikey = this.toIKey(key)
    const entry = this.getEntry(ikey)
    // If there is no entry with that key, add a new one
    if (entry == null) {
      const subindexes = this.createSubindexes(ikey)
      const newEntry = this.createEntryWithKey(subindexes, ikey)
      this.notifyEntriesDependents()
      return this.addEntityToSubindexes(entity, key, subindexes)
    }
    // If there is an entry, but it's empty, then it was created as a
    // placeholder for when a value does get set.  From the
    // application's point of view, act as if a new entry were
    // created.
    else if (entry.subindexes == null) {
      const subindexes = this.createSubindexes(ikey)
      entry.subindexes = subindexes
      this.notifyEntriesDependents()
      return this.addEntityToSubindexes(entity, key, subindexes)
    }
    // Otherwise, descend into the subindexes
    else {
      return this.addEntityToSubindexes(entity, key, entry.subindexes)
    }
  }

  _removeEntityWithKey(entity: E, key: K): number {
    const ikey = this.toIKey(key)
    const entry = this.getEntry(ikey)
    if (entry == null) {
      throw new Error(`Assertion failed - entry is expected to be added`)
    } else if (entry.subindexes == null) {
      throw new Error(
        `Assertion failed - entry is expected to have subindexes set`
      )
    } else {
      const ret = this.removeEntityFromSubindexes(entity, key, entry.subindexes)
      if (this.areSubindexesEmpty(entry.subindexes)) {
        this.removeEntry(ikey)
        this.notifyEntriesDependents()
      }
      return ret
    }
  }

  entityKeyChanged(entity: E, oldKey: K, newKey: K): number {
    const oldIkey = this.toIKey(oldKey)
    const newIkey = this.toIKey(newKey)

    // See if the entity will be moving to a new Entry
    if (!this.ikeysEqual(oldIkey, newIkey)) {
      const removeResult = this._removeEntityWithKey(entity, oldKey)
      const addResult = this._addEntityWithKey(entity, newKey)
      return removeResult + addResult
    }

    // The entity will be staying in one Entry, so have that Entry's
    // subindexes process the change
    else {
      const entry = this.getEntry(oldIkey)
      if (entry == null) {
        throw new Error(`Assertion failed - entry is expected to be added`)
      } else if (entry.subindexes == null) {
        throw new Error(
          `Assertion failed - entry is expected to have subindexes set`
        )
      } else {
        return this.entityKeyChangedInSubindexes(
          entity,
          oldKey,
          newKey,
          entry.subindexes
        )
      }
    }
  }

  createEntryWithKey(subindexes: S | null, key: IK) {
    const newEntry = new Entry(key, subindexes)
    this.setEntry(key, newEntry)
    return newEntry
  }

  *getEntitiesGenerator(): Generator<E> {
    for (const entry of this.getEntriesGenerator()) {
      const subindexes = entry.subindexes
      if (subindexes != null) {
        const subindexesEntities = this.getSubindexesEntities(subindexes)
        for (const entity of subindexesEntities) {
          yield entity
        }
      }
    }
  }

  abstract getEntry(key: IK): Entry<S, IK> | null
  abstract setEntry(key: IK, entry: Entry<S, IK>): void
  abstract removeEntry(key: IK): void
  abstract getEntriesGenerator(): IterableIterator<Entry<S, IK>>

  // Application-facing methods

  get(key: IK): S {
    const ret = this.tryGet(key)
    if (ret == null) {
      throw new Error(`Assertion failed - value is not expected to be null`)
    }
    return ret
  }

  tryGet(key: IK): S | null {
    const entry = this.getEntry(key)
    if (entry == null) {
      if (this.dependencyTracker.currentConsumer != null) {
        // IF there is no entry, but there is a dependent value, then
        // we need to create a blank entry just to record the fact
        // that someone is depending on knowing when a value gets set,
        // but DON'T send out a notification that the list of entries
        // has changed.
        const newEntry = this.createEntryWithKey(null, key)
        this.addToEntryDependents(newEntry)
      }
      return null
    } else {
      this.addToEntryDependents(entry)
      return entry.subindexes
    }
  }

  hasKey(key: IK): boolean {
    return this.tryGet(key) != null
  }

  //--------------------------------------------------
  // Dependents to be notified if the content of an entry changes.
  //
  // Note that it is possible for there to be dependents even if the
  // entry has no value.  This would be the case, for example, if the
  // application tried to get the value of an entry that didn't yet
  // exist, but then needs to be notified later if it does get set.

  addToEntryDependents(entry: Entry<S, IK>) {
    const currentConsumer = this.dependencyTracker.currentConsumer
    if (currentConsumer != null) {
      if (entry.entryDependents == null) {
        entry.entryDependents = new ValueSupplier()
      }
      entry.entryDependents.addConsumer(currentConsumer)
    }
  }

  notifyEntryDependents(entry: Entry<S, IK>) {
    if (entry.entryDependents != null) {
      entry.entryDependents.notifyValueChanged()
    }
  }
}

export class Entry<S, IK> {
  entryDependents: ValueSupplier | null = null

  constructor(
    public key: IK,
    public subindexes: S | null
  ) {}
}
