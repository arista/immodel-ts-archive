// Superclass for indexes in which values are accessible by a key.

import {IndexImpl} from "./IndexImpl"
import {IndexImplConfig} from "./IndexImpl"

export interface MapIndexImplConfig<E, A, K> extends IndexImplConfig<E, A> {
  toKey(entity: E): K
}

export abstract class MapIndexImpl<
  E,
  A,
  K,
  C extends MapIndexImplConfig<E, A, K>,
> extends IndexImpl<E, A, C> {
  constructor(config: C) {
    super(config)
  }

  toKey(entity: E): K {
    return this.config.toKey(entity)
  }

  addEntity(entity: E) {
    if (this.shouldInclude(entity)) {
      const key = this.toKey(entity)
      const countChange = this._addEntityWithKey(entity, key)
      this.adjustCount(countChange)
    }
  }

  removeEntity(entity: E) {
    if (this.shouldInclude(entity)) {
      const key = this.toKey(entity)
      const countChange = this._removeEntityWithKey(entity, key)
      this.adjustCount(countChange)
    }
  }

  addEntityWithKey(entity: E, key: K): number {
    if (this.shouldInclude(entity)) {
      const countChange = this._addEntityWithKey(entity, key)
      this.adjustCount(countChange)
      return countChange
    } else {
      return 0
    }
  }

  removeEntityWithKey(entity: E, key: K): number {
    if (this.shouldInclude(entity)) {
      const countChange = this._removeEntityWithKey(entity, key)
      this.adjustCount(countChange)
      return countChange
    } else {
      return 0
    }
  }

  // Wrap the keys in a struct that is expected to be non-null if
  // shouldInclude is true, but if shouldInclude is false, then don't
  // expect the caller to have attempted to compute the key
  updateEntity(
    entity: E,
    oldKeyStruct: MapIndexKey<K> | null,
    oldShouldInclude: boolean,
    newKeyStruct: MapIndexKey<K> | null,
    newShouldInclude: boolean
  ) {
    if (oldShouldInclude && !newShouldInclude) {
      const oldKey = notNull(oldKeyStruct).key
      const countChange = this._removeEntityWithKey(entity, oldKey)
      this.adjustCount(countChange)
    } else if (!oldShouldInclude && newShouldInclude) {
      const newKey = notNull(newKeyStruct).key
      const countChange = this._addEntityWithKey(entity, newKey)
      this.adjustCount(countChange)
    } else if (!oldShouldInclude && !newShouldInclude) {
      // no need to do anything
    } else {
      const oldKey = notNull(oldKeyStruct).key
      const newKey = notNull(newKeyStruct).key
      const countChange = this.entityKeyChanged(entity, oldKey, newKey)
      this.adjustCount(countChange)
    }
  }

  abstract _addEntityWithKey(entity: E, key: K): number
  abstract _removeEntityWithKey(entity: E, key: K): number
  abstract entityKeyChanged(entity: E, oldKey: K, newKey: K): number
}

interface MapIndexKey<K> {
  key: K
}

function notNull<T>(val: T | null | undefined): T {
  if (val == null) {
    throw new Error(`Assertion failed: value is null`)
  }
  return val
}
