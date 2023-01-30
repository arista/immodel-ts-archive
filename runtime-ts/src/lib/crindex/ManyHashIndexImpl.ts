import {IndexImpl} from "./IndexImpl"
import {IndexConfig} from "./IndexConfig"
import {HashIndexImpl} from "./HashIndexImpl"
import {ManyHashIndexConfig} from "./ManyHashIndexConfig"
import {SecondaryIndex} from "./ManyHashIndexConfig"
import {IndexMutations} from "./IndexMutations"
import {notNull} from "./notNull"
import {DependencyTracker} from "./DependencyTracker"
import {ValueSupplier} from "./DependencyTracker"
import {SortKeyCompare} from "./Sorting"
import {MappedKeysIterator} from "./MappedKeysIterator"
import {MappedValuesIterator} from "./MappedValuesIterator"
import {MappedEntriesIterator} from "./MappedEntriesIterator"
import {Mapped} from "./Mapped"
import {SortedKeys} from "./SortedKeys"
import {ItemSet} from "./ItemSet"
import {ItemSetMutations} from "./ItemSetMutations"
import {MapEntry} from "./MapEntry"
import {NestedIterator} from "./NestedIterator"

// Index implementing a ManyHashIndex, exposing values as a Mapped.
// Each key is mapped to a set of values, themselves held in a index
// exposing either Sorted or Mapped.
//
// Applications should call createManyHashIndex rather than creating
// new instances themselves.
//
// Type parameters:
//   E - the type of entity being indexed
//   K - the type of the potentially indexable hash key
//   IK - the type of the indexable hash key
//   K2 - the type of the potentially indexable hash key for the next level of index
//   IK2 - the type of the indexable hash key for the next level of index
//   I2 - the type of the next level of index
//   C - the config type passed to the subclass constructor
//
// K vs. IK: see IndexConfig
// "Next level of index": see ManyHashIndexConfig
//

export function createManyHashIndex<
  E,
  K,
  IK,
  K2,
  IK2,
  I2 extends SecondaryIndex<E, K2>
>(
  config: ManyHashIndexConfig<E, K, IK, K2, IK2, I2>
): Mapped<IK, I2, E> &
  IndexMutations<E, K> &
  SortedKeys<IK, I2> &
  ItemSetMutations<E> {
  return new ManyHashIndexImpl(config)
}

export class ManyHashIndexImpl<
    E,
    K,
    IK,
    K2,
    IK2,
    I2 extends SecondaryIndex<E, K2>
  >
  extends HashIndexImpl<E, K, IK, ManyHashIndexConfig<E, K, IK, K2, IK2, I2>>
  implements
    Mapped<IK, I2, E>,
    IndexMutations<E, K>,
    SortedKeys<IK, I2>,
    ItemSetMutations<E>
{
  _entries: Map<IK, ManyHashIndexEntry<E, IK, K2, IK2, I2>> = new Map()

  constructor(config: ManyHashIndexConfig<E, K, IK, K2, IK2, I2>) {
    super(config)
  }

  createSecondaryIndex(key: IK) {
    return this.config.createSecondaryIndex(key)
  }

  getNextKey(key: K) {
    return this.config.getNextKey(key)
  }

  getOrCreateEntry(key: IK) {
    let entry = this._entries.get(key)
    if (entry == null) {
      const secondaryIndex = this.createSecondaryIndex(key)
      entry = this.createAndAddEntry(key, secondaryIndex, true)
      entry.contentChanged()
    }
    return entry
  }

  removeEntryIfEmpty(entry: ManyHashIndexEntry<E, IK, K2, IK2, I2>, key: IK) {
    if (entry.secondaryIndex == null || entry.secondaryIndex.isEmpty) {
      entry.contentChanged()
      this._entries.delete(key)
      if (entry.secondaryIndex != null) {
        this.removedKey(key)
      }
    }
  }

  createAndAddEntry(
    key: IK,
    secondaryIndex: I2 | null,
    notifyKeyAdded: boolean
  ) {
    const dependencyTracker = this.config.dependencyTracker
    const name = this.name != null ? `${this.name}.${key}` : null
    const entry = new ManyHashIndexEntry<E, IK, K2, IK2, I2>({
      name,
      key,
      secondaryIndex,
      dependencyTracker,
    })
    this._entries.set(key, entry)
    if (notifyKeyAdded) {
      this.addedKey(key)
    }
    return entry
  }

  getOrCreateSecondaryIndex(
    key: IK,
    entry: ManyHashIndexEntry<E, IK, K2, IK2, I2>
  ): I2 {
    const si = entry.secondaryIndex
    if (si != null) {
      return si
    } else {
      const newSi = this.createSecondaryIndex(key)
      entry.config.secondaryIndex = newSi
      entry.contentChanged()
      return newSi
    }
  }

  getEntryForRead(key: IK): ManyHashIndexEntry<E, IK, K2, IK2, I2> | null {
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

  isEmptyEntry(entry: ManyHashIndexEntry<E, IK, K2, IK2, I2> | null): boolean {
    return (
      entry == null ||
      entry.secondaryIndex == null ||
      entry.secondaryIndex.isEmpty
    )
  }

  //--------------------------------------------------
  // IndexImpl methods

  addEntityWithKey(entity: E, key: IK, originalKey: K) {
    const entry = this.getOrCreateEntry(key)
    const nextKey = this.getNextKey(originalKey)
    const secondaryIndex = this.getOrCreateSecondaryIndex(key, entry)
    return secondaryIndex.addWithKey(entity, nextKey)
  }

  removeEntityWithKey(entity: E, key: IK, originalKey: K) {
    let entry = this._entries.get(key)
    if (entry != null) {
      const nextKey = this.getNextKey(originalKey)
      const secondaryIndex = entry.secondaryIndex
      let ret =
        secondaryIndex == null
          ? 0
          : secondaryIndex.removeWithKey(entity, nextKey)
      this.removeEntryIfEmpty(entry, key)
      return ret
    } else {
      return 0
    }
  }

  entityKeyChangedToEqual(
    entity: E,
    oldKey: K,
    newKey: K,
    indexableKey: IK
  ): number {
    const entry = this.getOrCreateEntry(indexableKey)
    const nextOldKey = this.getNextKey(oldKey)
    const nextNewKey = this.getNextKey(newKey)
    // We can safely assume that there is a secondaryIndex in the
    // entry if we got to this point, since the entity must have been
    // stored somewhere in there
    const nextIndex = notNull(entry.secondaryIndex)
    const result = nextIndex.keyChanged(entity, nextOldKey, nextNewKey)
    this.removeEntryIfEmpty(entry, indexableKey)
    return this.adjustCount(result)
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
    const entry = this.getEntryForRead(ikey)
    if (entry == null || entry.secondaryIndex == null) {
      return false
    }
    const nextKey = this.getNextKey(key)

    // Pass the call to the next index
    return entry.secondaryIndex.has(item)
  }

  [Symbol.iterator](): Iterator<E> {
    // Iterate over the sorted keys if availble
    if (this.getOrCreateSortedKeys() == null) {
      return new NestedIterator(this.values)
    } else {
      return new NestedIterator(this.sortedValues)
    }
  }

  //----------------------------------------
  // Mapped methods

  hasKey(key: IK): boolean {
    const entry = this.getEntryForRead(key)
    return !this.isEmptyEntry(entry)
  }

  get(key: IK): I2 {
    const ret = this.tryGet(key)
    if (ret == null) {
      throw new Error(
        `key "${key}" has no associated value.  Use tryGet if this is an intended condition`
      )
    }
    return ret
  }

  tryGet(key: IK): I2 | null {
    if (this.config.suppressDefaultValue) {
      const entry = this.getEntryForRead(key)
      return this.isEmptyEntry(entry) ? null : notNull(entry).secondaryIndex
    } else {
      const entry = this.getOrCreateEntry(key)
      return this.getOrCreateSecondaryIndex(key, entry)
    }
  }

  get keys(): IterableIterator<IK> {
    this.keysAccessed()
    const keys = this._entries.keys()
    return new MappedKeysIterator(this, keys)
  }

  get values(): IterableIterator<I2> {
    return new MappedValuesIterator(this, this.keys)
  }

  get entries(): IterableIterator<MapEntry<IK, I2>> {
    return new MappedEntriesIterator(this, this.keys)
  }

  get sortedValues(): IterableIterator<I2> {
    return new MappedValuesIterator(this, this.sortedKeys.toIterator())
  }

  get sortedEntries(): IterableIterator<MapEntry<IK, I2>> {
    return new MappedEntriesIterator(this, this.sortedKeys.toIterator())
  }
}

interface ManyHashIndexEntryConfig<
  E,
  IK,
  K2,
  IK2,
  I2 extends SecondaryIndex<E, K2>
> {
  name: string | null
  key: IK
  secondaryIndex: I2 | null
  dependencyTracker: DependencyTracker | null | undefined
}

// One mapping from key to secondary index.  These are usually not
// empty, except for one case - if dependency tracking is on, and the
// application accesses a key that has no values, then an empty Entry
// is created solely to handle dependency tracking so that if a value
// is later added, the dependent can be notified.
export class ManyHashIndexEntry<
  E,
  IK,
  K2,
  IK2,
  I2 extends SecondaryIndex<E, K2>
> {
  constructor(public config: ManyHashIndexEntryConfig<E, IK, K2, IK2, I2>) {}

  get secondaryIndex() {
    return this.config.secondaryIndex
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
