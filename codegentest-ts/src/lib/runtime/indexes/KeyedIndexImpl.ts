import {IndexImpl} from "./IndexImpl"
import * as dt from "../DependencyTracker"

// Superclass for indexes in which values are accessible by a key
export abstract class KeyedIndexImpl<E, K> extends IndexImpl<E> {
  constructor(dependencyTracker: dt.DependencyTracker) {
    super(dependencyTracker)
  }

  addEntity(entity: E, key: K) {
    const countChange = this.addEntityWithKey(entity, key)
    this.adjustCount(countChange)
  }

  removeEntity(entity: E, key: K) {
    const countChange = this.removeEntityWithKey(entity, key)
    this.adjustCount(countChange)
  }

  entityKeyChanged(
    entity: E,
    oldKey: K,
    oldShouldBeIndexed: boolean,
    newKey: K,
    newShouldBeIndexed: boolean
  ): number {
    let ret = 0
    if (oldShouldBeIndexed) {
      ret += this.removeEntityWithKey(entity, oldKey)
    }
    if (newShouldBeIndexed) {
      ret += this.addEntityWithKey(entity, newKey)
    }
    return ret
  }

  abstract toKey(entity: E): K
  abstract addEntityWithKey(entity: E, key: K): number
  abstract removeEntityWithKey(entity: E, key: K): number
}
