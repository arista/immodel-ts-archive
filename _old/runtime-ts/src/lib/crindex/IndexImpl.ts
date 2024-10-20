import {Integer} from "./Integer"
import {IndexConfig} from "./IndexConfig"
import {IndexMutations} from "./IndexMutations"
import {ValueSupplier} from "./DependencyTracker"

// Superclass for all index implementations
//
// Type parameters:
//   E - the type of entity being indexed
//   K - the type of the potentially indexable hash key
//   IK - the type of the indexable hash key
//   C - the config type passed to the subclass constructor
//
// K vs. IK: see IndexConfig
//
export abstract class IndexImpl<E, K, IK, C extends IndexConfig<K, IK, E>>
  implements IndexMutations<E, K>
{
  _count: Integer = 0
  constructor(public config: C) {}

  get name() {
    return this.config.name || null
  }

  isIndexable(key: K) {
    return this.config.isIndexable(key)
  }

  toIndexableKey(key: K) {
    return this.config.toIndexableKey(key)
  }

  keysEqual(k1: IK, k2: IK) {
    return this.config.keysEqual(k1, k2)
  }

  adjustCount(amount: Integer) {
    this._count += amount
    if (amount != 0) {
      this.countChanged()
    }
    return amount
  }

  get isEmpty() {
    return this._count === 0
  }

  toKey(obj: E): K {
    if (this.config.toKey == null) {
      throw new Error(
        `This index has not been configured to handle the toKey() call`
      )
    }
    return this.config.toKey(obj)
  }
    
  addWithKey(obj: E, key: K): number {
    let ret = 0
    if (this.isIndexable(key)) {
      ret = this.addEntityWithKey(obj, this.toIndexableKey(key), key)
    }
    return this.adjustCount(ret)
  }

  removeWithKey(obj: E, key: K): number {
    let ret = 0
    if (this.isIndexable(key)) {
      ret = this.removeEntityWithKey(obj, this.toIndexableKey(key), key)
    }
    return this.adjustCount(ret)
  }

  keyChanged(obj: E, oldKey: K, newKey: K): number {
    const newIndexable = this.isIndexable(newKey)
    const oldIndexable = this.isIndexable(oldKey)

    if (!newIndexable && !oldIndexable) {
      return 0
    } else if (newIndexable && !oldIndexable) {
      return this.adjustCount(
        this.addEntityWithKey(obj, this.toIndexableKey(newKey), newKey)
      )
    } else if (!newIndexable && oldIndexable) {
      return this.adjustCount(
        this.removeEntityWithKey(obj, this.toIndexableKey(oldKey), oldKey)
      )
    } else {
      const ioldKey = this.toIndexableKey(oldKey)
      const inewKey = this.toIndexableKey(newKey)
      if (this.keysEqual(ioldKey, inewKey)) {
        return this.entityKeyChangedToEqual(obj, oldKey, newKey, inewKey)
      } else {
        return this.adjustCount(
          this.changeEntityWithKey(obj, ioldKey, inewKey, oldKey, newKey)
        )
      }
    }
  }

  entityKeyChangedToEqual(
    entity: E,
    oldKey: K,
    newKey: K,
    indexableKey: IK
  ): number {
    return 0
  }

  abstract addEntityWithKey(entity: E, key: IK, originalKey: K): number
  abstract removeEntityWithKey(entity: E, key: IK, originalKey: K): number
  abstract changeEntityWithKey(
    entity: E,
    oldKey: IK,
    newKey: IK,
    originalOldKey: K,
    originalNewKey: K
  ): number

  //----------------------------------------
  // Index methods

  get count() {
    this.countAccessed()
    return this._count
  }

  add(item: E): void {
    if (this.config.onAdd == null) {
      throw new Error(
        `This index has not been configured to handle the add() call`
      )
    }
    this.config.onAdd(item)
  }

  remove(item: E): void {
    if (this.config.onRemove == null) {
      throw new Error(
        `This index has not been configured to handle the remove() call`
      )
    }
    this.config.onRemove(item)
  }

  //----------------------------------------
  // Dependency tracking

  get isTrackingDependencies() {
    return (
      this.config.dependencyTracker != null &&
      this.config.dependencyTracker.isTrackingDependencies
    )
  }

  // Track dependents of the index's contents
  contentDependents: ValueSupplier | null = null
  contentAccessed() {
    if (
      this.contentDependents == null &&
      this.config.dependencyTracker != null
    ) {
      this.contentDependents =
        this.config.dependencyTracker.createValueSupplier(this.name)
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

  // Track dependents of the index's count
  countDependents: ValueSupplier | null = null
  countAccessed() {
    if (this.countDependents == null && this.config.dependencyTracker != null) {
      this.countDependents = this.config.dependencyTracker.createValueSupplier(
        this.name
      )
    }
    if (this.countDependents != null) {
      this.countDependents.valueAccessed()
    }
  }
  countChanged() {
    if (this.countDependents != null) {
      this.countDependents.valueChanged()
    }
  }
}
