import {IndexImpl} from "./IndexImpl"
import {SortedHashKeys} from "./SortedHashKeys"
import {SortedHashKeysConfig} from "./SortedHashKeysConfig"
import {HashIndexConfig} from "./HashIndexConfig"
import {SortKeyCompare} from "./Sorting"
import {ValueSupplier} from "./DependencyTracker"
import {SortedIterable} from "./SortedIterable"

// Superclass for UniqueHashIndexImpl and ManyHashIndexImpl
//
// Type parameters:
//   E - the type of entity being indexed
//   K - the type of the potentially indexable hash key
//   IK - the type of the indexable hash key
//   C - the config type passed to the subclass constructor
//
// K vs. IK: see IndexConfig
//
export abstract class HashIndexImpl<
  E,
  K,
  IK,
  C extends HashIndexConfig<K, IK, E>
> extends IndexImpl<E, K, IK, C> {
  _sortedKeys: SortedHashKeys<IK> | null = null

  constructor(config: C) {
    super(config)
  }

  changeEntityWithKey(
    entity: E,
    oldKey: IK,
    newKey: IK,
    originalOldKey: K,
    originalNewKey: K
  ) {
    let ret = 0
    ret += this.removeEntityWithKey(entity, oldKey, originalOldKey)
    ret += this.addEntityWithKey(entity, newKey, originalNewKey)
    return ret
  }

  getOrCreateSortedKeys(): SortedHashKeys<IK> | null {
    if (!this.config.sortKeys) {
      return null
    }
    const compare = this.config.compare
    if (compare == null) {
      throw new Error(`compare must be specified if sortKeys is true`)
    } else if (this._sortedKeys != null) {
      return this._sortedKeys
    } else {
      const dependencyTracker = this.config.dependencyTracker
      const name = this.name != null ? `${this.name}.keys` : null
      this._sortedKeys = new SortedHashKeys({
        name,
        compare,
        dependencyTracker,
      })
      return this._sortedKeys
    }
  }

  addedKey(key: IK) {
    const sortedKeys = this.getOrCreateSortedKeys()
    if (sortedKeys != null) {
      sortedKeys.add(key)
    }
    this.keysChanged()
  }

  removedKey(key: IK) {
    const sortedKeys = this.getOrCreateSortedKeys()
    if (sortedKeys != null) {
      sortedKeys.remove(key)
    }
    this.keysChanged()
  }

  //----------------------------------------
  // HashIndex methods

  get sortedKeys(): SortedIterable<IK, IK> {
    const sortedKeys = this.getOrCreateSortedKeys()
    if (sortedKeys == null) {
      throw new Error(
        `This index has not been configured to maintain a sorted list of keys`
      )
    }
    return sortedKeys.toSortedIterable()
  }

  //----------------------------------------
  // Track dependents of the index's keys
  keysDependents: ValueSupplier | null = null
  keysAccessed() {
    if (this.keysDependents == null && this.config.dependencyTracker != null) {
      this.keysDependents = this.config.dependencyTracker.createValueSupplier(
        this.name
      )
    }
    if (this.keysDependents != null) {
      this.keysDependents.valueAccessed()
    }
  }
  keysChanged() {
    if (this.keysDependents != null) {
      this.keysDependents.valueChanged()
    }
  }
}
