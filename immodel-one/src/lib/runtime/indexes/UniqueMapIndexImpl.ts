// Base class for keyed indexes in which a key can map to at most one
// Entity

import {MapIndexImpl} from "./MapIndexImpl"
import {MapIndexImplConfig} from "./MapIndexImpl"
import {ValueSupplier} from "../ValueSupplier"

export interface UniqueMapIndexImplConfig<E, A, K>
  extends MapIndexImplConfig<E, A, K> {}

export abstract class UniqueMapIndexImpl<
  E,
  A,
  K,
  C extends UniqueMapIndexImplConfig<E, A, K>,
> extends MapIndexImpl<E, A, K, C> {
  constructor(config: C) {
    super(config)
  }

  _addEntityWithKey(entity: E, key: K): number {
    const entry = this.getEntry(key)
    // If there is no entry with that key, add a new one
    if (entry == null) {
      const newEntry = this.createEntryWithKey(entity, key)
      this.notifyEntriesDependents()
      return 1
    }
    // If there is an entry, but it's empty, then it was created as a
    // placeholder for when a value does get set.  From the
    // application's point of view, act as if a new entry were
    // created.
    else if (entry.entity == null) {
      entry.entity = entity
      this.notifyEntriesDependents()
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
      throw new Error(
        `Uniqueness constraint violated, key: ${JSON.stringify(key)}`
      )
    }
  }

  _removeEntityWithKey(entity: E, key: K): number {
    const entry = this.getEntry(key)
    if (entry != null && entry.entity === entity) {
      this.removeEntry(key)
      this.notifyEntriesDependents()
      return -1
    } else {
      throw new Error(`Assertion failed: entity has not been added`)
    }
  }

  entityKeyChanged(entity: E, oldKey: K, newKey: K): number {
    const removeResult = this._removeEntityWithKey(entity, oldKey)
    const addResult = this._addEntityWithKey(entity, newKey)
    return removeResult + addResult
  }

  abstract getEntry(key: K): Entry<E, K> | null
  abstract setEntry(key: K, entry: Entry<E, K>): void
  abstract removeEntry(key: K): void
  abstract getEntriesGenerator(): IterableIterator<Entry<E, K>>

  createEntryWithKey(entity: E | null, key: K) {
    const newEntry = new Entry(key, entity)
    this.setEntry(key, newEntry)
    return newEntry
  }

  *getEntitiesGenerator(): Generator<E> {
    for (const entry of this.getEntriesGenerator()) {
      const entity = entry.entity
      if (entity != null) {
        yield entity
      }
    }
  }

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
      return entry.entity
    }
  }

  hasKey(key: K): boolean {
    return this.tryGet(key) != null
  }

  //--------------------------------------------------
  // Dependents to be notified if the content of an entry changes.
  //
  // Note that it is possible for there to be dependents even if the
  // entry has no value.  This would be the case, for example, if the
  // application tried to get the value of an entry that didn't yet
  // exist, but then needs to be notified later if it does get set.

  addToEntryDependents(entry: Entry<E, K>) {
    const currentConsumer = this.dependencyTracker.currentConsumer
    if (currentConsumer != null) {
      if (entry.entryDependents == null) {
        entry.entryDependents = new ValueSupplier()
      }
      entry.entryDependents.addConsumer(currentConsumer)
    }
  }

  notifyEntryDependents(entry: Entry<E, K>) {
    if (entry.entryDependents != null) {
      entry.entryDependents.notifyValueChanged()
    }
  }
}

export class Entry<E, K> {
  entryDependents: ValueSupplier | null = null

  // The entity might be null if the entry was created while searching
  // for an item while a ValueConsumer was active, in which case we'd
  // need a place to put the ValueSupplier.
  constructor(
    public key: K,
    public entity: E | null
  ) {}
}
