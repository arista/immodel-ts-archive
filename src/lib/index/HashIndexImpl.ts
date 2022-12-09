import {IndexImpl} from "./IndexImpl"
import {HashIndex} from "./HashIndex"
import {SortedHashKeys} from "./SortedHashKeys"
import {SortedHashKeysConfig} from "./SortedHashKeysConfig"
import {HashIndexConfig} from "./HashIndexConfig"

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
  C extends HashIndexConfig<K, IK>
> extends IndexImpl<E, K, IK, C> {
  sortedKeys: SortedHashKeys<IK> | null = null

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
    const compare = this.config.compare
    if (compare == null) {
      return null
    } else if (this.sortedKeys != null) {
      return this.sortedKeys
    } else {
      const dependencyTracker = this.config.dependencyTracker
      const name = this.name != null ? `${this.name}.keys` : null
      this.sortedKeys = new SortedHashKeys({
        name,
        compare,
        dependencyTracker,
      })
      return this.sortedKeys
    }
  }

  addedKey(key: IK) {
    const sortedKeys = this.getOrCreateSortedKeys()
    if (sortedKeys != null) {
      sortedKeys.add(key)
    }
  }

  removedKey(key: IK) {
    const sortedKeys = this.getOrCreateSortedKeys()
    if (sortedKeys != null) {
      sortedKeys.remove(key)
    }
  }

  //----------------------------------------
  // HashIndex methods

  get keys() {
    const sortedKeys = this.getOrCreateSortedKeys()
    if (sortedKeys == null) {
      throw new Error(
        `This index has not been configured to maintain a sorted list of keys`
      )
    }
    return sortedKeys
  }
}
