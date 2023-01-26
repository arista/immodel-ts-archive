import {SortIndexImpl} from "./SortIndexImpl"
import {SortIndexConfig} from "./SortIndexConfig"
import {compareValues, SortKeyOrdering} from "./Sorting"
import {SimpleIndex} from "./SimpleIndex"

export interface SimpleSortIndexConfig<E, IK> {
  toKey: (obj: E) => IK
}

export class SimpleSortIndex<E, IK>
  extends SortIndexImpl<E, IK, IK>
  implements SimpleIndex<E, IK>
{
  constructor(public cfg: SimpleSortIndexConfig<E, IK>) {
    super(new Config<E, IK>(cfg))
  }

  toKey(obj: E): IK {
    return this.cfg.toKey(obj)
  }

  addObject(obj: E) {
    const k = this.toKey(obj)
    this.addWithKey(obj, k)
  }

  removeObject(obj: E) {
    const k = this.toKey(obj)
    this.removeWithKey(obj, k)
  }

  updateObject<R>(obj: E, f: () => R) {
    const oldKey = this.toKey(obj)
    const ret = f()
    const newKey = this.toKey(obj)
    this.keyChanged(obj, oldKey, newKey)
    return ret
  }
}

class Config<E, IK> implements SortIndexConfig<IK, IK, E> {
  constructor(public cfg: SimpleSortIndexConfig<E, IK>) {}

  isIndexable(k: IK) {
    return true
  }

  toIndexableKey(k: IK) {
    return k
  }

  keysEqual(k1: IK, k2: IK) {
    return this.compare(k1, k2) === SortKeyOrdering.KEY1_EQUALS_KEY2
  }

  compare(k1: IK, k2: IK) {
    return compareValues(k1, k2)
  }

  toKey(e: E) {
    return this.cfg.toKey(e)
  }
}
