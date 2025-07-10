// A HashMap index in which a key can map to a set of subindexes

import {ManyMapIndexImpl, Entry} from "./ManyMapIndexImpl"
import {ManyMapIndexImplConfig} from "./ManyMapIndexImpl"

export type AllowedMapKeys = string | number | boolean | null

export interface ManyHashMapIndexImplConfig<
  E,
  A,
  K,
  IK,
  MK extends AllowedMapKeys,
  S,
> extends ManyMapIndexImplConfig<E, A, K, IK, S> {
  toMapKey(key: IK): MK
  fromMapKey(mapKey: MK): IK
}

export class ManyHashMapIndexImpl<
  E,
  A,
  K,
  IK,
  MK extends AllowedMapKeys,
  S,
> extends ManyMapIndexImpl<
  E,
  A,
  K,
  IK,
  S,
  ManyHashMapIndexImplConfig<E, A, K, IK, MK, S>
> {
  entries = new Map<MK, Entry<S, IK>>()

  constructor(config: ManyHashMapIndexImplConfig<E, A, K, IK, MK, S>) {
    super(config)
  }

  getEntry(key: IK): Entry<S, IK> | null {
    const mapKey = this.toMapKey(key)
    return this.entries.get(mapKey) || null
  }

  setEntry(key: IK, entry: Entry<S, IK>): void {
    const mapKey = this.toMapKey(key)
    this.entries.set(mapKey, entry)
  }

  removeEntry(key: IK): void {
    const mapKey = this.toMapKey(key)
    this.entries.delete(mapKey)
  }

  getEntriesGenerator(): IterableIterator<Entry<S, IK>> {
    return this.entries.values()
  }

  toMapKey(key: IK): MK {
    return this.config.toMapKey(key)
  }

  fromMapKey(mapKey: MK) {
    return this.config.fromMapKey(mapKey)
  }

  get keys() {
    const self = this
    function* mapKeysToIKeys(iter: IterableIterator<MK>): IterableIterator<IK> {
      for (const elem of iter) {
        yield self.fromMapKey(elem)
      }
    }

    return mapKeysToIKeys(this.entries.keys())
  }
}
