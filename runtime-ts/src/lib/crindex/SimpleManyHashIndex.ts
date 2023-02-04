import {ManyHashIndexImpl} from "./ManyHashIndexImpl"
import {ManyHashIndexConfig} from "./ManyHashIndexConfig"
import {compareValues, SortKeyOrdering} from "./Sorting"
import {SimpleIndex} from "./SimpleIndex"

export interface SimpleManyHashIndexConfig<
  E,
  IK,
  K2,
  I2 extends SimpleIndex<E, K2>
> {
  toKey: (obj: E) => IK
  nextIndex: () => I2
}

export class SimpleManyHashIndex<E, IK, K2, IK2, I2 extends SimpleIndex<E, K2>>
  extends ManyHashIndexImpl<E, CompoundKey<IK, K2>, IK, K2, IK2, I2>
  implements SimpleIndex<E, CompoundKey<IK, K2>>
{
  sampleNextIndex: I2

  constructor(public cfg: SimpleManyHashIndexConfig<E, IK, K2, I2>) {
    super(new Config<E, IK, K2, IK2, I2>(cfg, (e) => this.toKey(e)))
    this.sampleNextIndex = this.cfg.nextIndex()
  }

  toKey(obj: E): CompoundKey<IK, K2> {
    const key = this.cfg.toKey(obj)
    const nextKey = this.sampleNextIndex.toKey(obj)
    return {key, nextKey}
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

class Config<E, IK, K2, IK2, I2 extends SimpleIndex<E, K2>>
  implements ManyHashIndexConfig<E, CompoundKey<IK, K2>, IK, K2, IK2, I2>
{
  constructor(
    public cfg: SimpleManyHashIndexConfig<E, IK, K2, I2>,
    public _toKey: (e: E) => CompoundKey<IK, K2>
  ) {}

  isIndexable(k: CompoundKey<IK, K2>) {
    return k != null
  }

  toIndexableKey(k: CompoundKey<IK, K2>) {
    return k.key
  }

  keysEqual(k1: IK, k2: IK) {
    return this.compare(k1, k2) === SortKeyOrdering.KEY1_EQUALS_KEY2
  }

  get sortKeys() {
    return true
  }

  compare(k1: IK, k2: IK) {
    return compareValues(k1, k2)
  }

  toKey(e: E) {
    return this._toKey(e)
  }

  createSecondaryIndex(key: IK) {
    return this.cfg.nextIndex()
  }

  getNextKey(key: CompoundKey<IK, K2>): K2 {
    return key.nextKey
  }
}

interface CompoundKey<IK, K2> {
  key: IK
  nextKey: K2
}
