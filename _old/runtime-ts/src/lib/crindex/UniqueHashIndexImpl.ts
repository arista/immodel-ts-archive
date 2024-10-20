import {HashIndexImpl} from "./HashIndexImpl"
import {UniqueHashIndexConfig} from "./UniqueHashIndexConfig"
import {IndexMutations} from "./IndexMutations"
import {DependencyTracker} from "./DependencyTracker"
import {ValueSupplier} from "./DependencyTracker"
import {SortKeyCompare} from "./Sorting"
import {MappedKeysIterator} from "./MappedKeysIterator"
import {MappedValuesIterator} from "./MappedValuesIterator"
import {MappedEntriesIterator} from "./MappedEntriesIterator"
import {Mapped} from "./Mapped"
import {SortedKeys} from "./SortedKeys"
import {MapEntry} from "./MapEntry"
import {ItemSetMutations} from "./ItemSetMutations"

// Index implementing a UniqueHashIndex, exposing values as a Mapped.
//
// Applications should call createSortIndex rather than creating new
// instances themselves.
//
// Type parameters:
//   E - the type of entity being indexed
//   K - the type of the potentially indexable hash key
//   IK - the type of the indexable hash key
//
// K vs. IK: see IndexConfig
//

export function createUniqueHashIndex<E, K, IK>(
  config: UniqueHashIndexConfig<K, IK, E>
): Mapped<IK, E, E> &
  IndexMutations<E, K> &
  SortedKeys<IK, E> &
  ItemSetMutations<E> {
  return new UniqueHashIndexImpl(config)
}

export class UniqueHashIndexImpl<E, K, IK>
  extends HashIndexImpl<E, K, IK, UniqueHashIndexConfig<K, IK, E>>
  implements
    Mapped<IK, E, E>,
    IndexMutations<E, K>,
    SortedKeys<IK, E>,
    ItemSetMutations<E>
{
  _entries: Map<IK, UniqueHashIndexEntry<E, IK>> = new Map()

  constructor(config: UniqueHashIndexConfig<K, IK, E>) {
    super(config)
  }

  getEntryForRead(key: IK): UniqueHashIndexEntry<E, IK> | null {
    const entry = this._entries.get(key)
    if (entry != null) {
      entry.contentAccessed()
      return entry
    } else {
      if (this.isTrackingDependencies) {
        // If we're tracking dependencies, then we need to create an
        // empty entry to notify dependents later in case the value is
        // no longer empty.  But even though we're adding an entry,
        // we're not really adding a new key, so don't notify that a key was added.
        const newEntry = this.createAndAddEntry(key, null, false)
        newEntry.contentAccessed()
        return newEntry
      } else {
        return null
      }
    }
  }

  isEmptyEntry(entry: UniqueHashIndexEntry<E, IK> | null): boolean {
    return entry == null || entry.entity == null
  }

  //--------------------------------------------------
  // IndexImpl methods

  addEntityWithKey(entity: E, key: IK, originalKey: K) {
    const entry = this._entries.get(key)
    if (entry != null) {
      // There might be an empty entry if that key was accessed before
      // a value had been assigned to it, and there was a change subscriber
      // in place
      const existing = entry.entity
      if (existing == null) {
        entry.entity = entity
        this.addedKey(key)
        return 1
      } else if (existing !== entity) {
        // If there is an attempt to add an item when an existing item
        // already has the samekey, then pass it to
        // onUniquenessViolation, or throw an error if none is
        // supplied
        if (this.config.onUniquenessViolation != null) {
          const chosen = this.config.onUniquenessViolation(
            key,
            existing,
            entity
          )
          if (chosen === existing) {
            // Retain the old value - nothing needs to be done
          } else if (chosen === entity) {
            entry.entity = entity
          } else {
            throw new Error(
              `onUniquenessViolation must return either the oldValue or the newValue`
            )
          }
          return 0
        } else {
          throw new Error(
            `Unique key violation: attempt to add multiple entities with key "${String(
              key
            )}" to index "${this.name}"`
          )
        }
      } else {
        return 0
      }
    } else {
      const entry = this.createAndAddEntry(key, entity, true)
      return 1
    }
  }

  removeEntityWithKey(entity: E, key: IK, originalKey: K) {
    const entry = this._entries.get(key)
    if (entry != null && entry.entity === entity) {
      entry.contentChanged()
      this._entries.delete(key)
      this.removedKey(key)
      return -1
    } else {
      return 0
    }
  }

  createAndAddEntry(key: IK, entity: E | null, notifyKeyAdded: boolean) {
    const dependencyTracker = this.config.dependencyTracker
    const name = this.name != null ? `${this.name}.${key}` : null
    const entry = new UniqueHashIndexEntry<E, IK>({
      name,
      key,
      entity,
      dependencyTracker,
    })
    this._entries.set(key, entry)
    if (notifyKeyAdded) {
      this.addedKey(key)
    }
    return entry
  }

  //----------------------------------------
  // ItemSet methods

  has(item: E): boolean {
    if (this.config.toKey == null) {
      throw new Error(
        `This index has not been configured to handle the has() call`
      )
    }
    const key = this.config.toKey(item)
    if (!this.config.isIndexable(key)) {
      return false
    }
    const ikey = this.config.toIndexableKey(key)
    return this.tryGet(ikey) === item
  }

  [Symbol.iterator](): Iterator<E> {
    // Iterate over the sorted keys if availble
    if (this.getOrCreateSortedKeys() == null) {
      return this.values
    } else {
      return this.sortedValues
    }
  }

  //----------------------------------------
  // Mapped methods

  hasKey(key: IK): boolean {
    const entry = this.getEntryForRead(key)
    return !this.isEmptyEntry(entry)
  }

  get(key: IK): E {
    const ret = this.tryGet(key)
    if (ret == null) {
      throw new Error(
        `key "${key}" has no associated value.  Use tryGet if this is an intended condition`
      )
    }
    return ret
  }

  tryGet(key: IK): E | null {
    const entry = this.getEntryForRead(key)
    return entry == null ? null : entry.entity
  }

  get keys(): IterableIterator<IK> {
    this.keysAccessed()
    const keys = this._entries.keys()
    return new MappedKeysIterator(this, keys)
  }

  get values(): IterableIterator<E> {
    return new MappedValuesIterator(this, this.keys)
  }

  get entries(): IterableIterator<MapEntry<IK, E>> {
    return new MappedEntriesIterator(this, this.keys)
  }

  get sortedValues(): IterableIterator<E> {
    return new MappedValuesIterator(this, this.sortedKeys.toIterator())
  }

  get sortedEntries(): IterableIterator<MapEntry<IK, E>> {
    return new MappedEntriesIterator(this, this.sortedKeys.toIterator())
  }
}

interface UniqueHashIndexEntryConfig<E, IK> {
  name: string | null
  key: IK
  entity: E | null
  dependencyTracker: DependencyTracker | null | undefined
}

// One mapping from key to value.  These are usually notempty, except
// for one case - if dependency tracking is on, and the application
// accesses a key that has no value, then an empty Entry is created
// solely to handle dependency tracking so that if a value is later
// added, the dependent can be notified.
class UniqueHashIndexEntry<E, IK> {
  constructor(public config: UniqueHashIndexEntryConfig<E, IK>) {}

  get entity(): E | null {
    return this.config.entity
  }

  set entity(entity: E | null) {
    this.config.entity = entity
    this.contentChanged()
  }

  // Dependency tracking
  contentDependents: ValueSupplier | null = null
  contentAccessed() {
    if (
      this.contentDependents == null &&
      this.config.dependencyTracker != null
    ) {
      this.contentDependents =
        this.config.dependencyTracker.createValueSupplier(this.config.name)
    }
    if (this.contentDependents != null) {
      this.contentDependents.valueAccessed()
    }
  }
  contentChanged() {
    if (this.contentDependents != null) {
      this.contentDependents.valueChanged()
    }
  }
}
