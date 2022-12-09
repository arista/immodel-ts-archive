import {HashIndexImpl} from "./HashIndexImpl"
import {HashIndex} from "./HashIndex"
import {UniqueHashIndexConfig} from "./UniqueHashIndexConfig"
import {IndexMutations} from "./IndexMutations"
import {DependencyTracker} from "./DependencyTracker"
import {ValueSupplier} from "./DependencyTracker"

// Type parameters:
//   E - the type of entity being indexed
//   K - the type of the potentially indexable hash key
//   IK - the type of the indexable hash key
//
// K vs. IK: see IndexConfig
//

export type MutableUniqueHashIndex<E, K, IK> = HashIndex<IK, E> &
  IndexMutations<E, K>

export function createUniqueHashIndex<E, K, IK>(
  config: UniqueHashIndexConfig<K, IK>
): MutableUniqueHashIndex<E, K, IK> {
  return new UniqueHashIndexImpl(config)
}

export class UniqueHashIndexImpl<E, K, IK>
  extends HashIndexImpl<E, K, IK, UniqueHashIndexConfig<K, IK>>
  implements HashIndex<IK, E>
{
  entries: Map<IK, UniqueHashIndexEntry<E, IK>> = new Map()

  constructor(config: UniqueHashIndexConfig<K, IK>) {
    super(config)
  }

  getEntryForRead(key: IK): UniqueHashIndexEntry<E, IK> | null {
    const entry = this.entries.get(key)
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
    const entry = this.entries.get(key)
    if (entry != null) {
      // There might be an empty entry if that key was accessed before
      // a value had been assigned to it, and there was a change subscriber
      // in place
      if (entry.entity == null) {
        entry.config.entity = entity
        entry.contentChanged()
        this.addedKey(key)
        return 1
      } else if (entry.entity !== entity) {
        throw new Error(
          `Unique key violation: attempt to add multiple entities with key "${String(
            key
          )}" to index "${this.name}"`
        )
      } else {
        return 0
      }
    } else {
      const entry = this.createAndAddEntry(key, entity, true)
      return 1
    }
  }

  removeEntityWithKey(entity: E, key: IK, originalKey: K) {
    const entry = this.entries.get(key)
    if (entry != null && entry.entity === entity) {
      entry.contentChanged()
      this.entries.delete(key)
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
    this.entries.set(key, entry)
    if (notifyKeyAdded) {
      this.addedKey(key)
    }
    return entry
  }

  //----------------------------------------
  // HashIndex methods

  has(key: IK): boolean {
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
}

interface UniqueHashIndexEntryConfig<E, IK> {
  name: string | null
  key: IK
  entity: E | null
  dependencyTracker: DependencyTracker | null | undefined
}

class UniqueHashIndexEntry<E, IK> {
  constructor(public config: UniqueHashIndexEntryConfig<E, IK>) {}

  get entity() {
    return this.config.entity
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
