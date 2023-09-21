// A HashMap index in which a key can map to a set of subindexes

import {ManyKeyedIndexImpl, Entry} from "./ManyKeyedIndexImpl"
import {ManyKeyedIndexImplConfig} from "./ManyKeyedIndexImpl"

export type AllowedMapKeys = string | number | boolean | null

export interface ManyHashMapIndexImplConfig<
  E,
  K,
  IK,
  S,
  MK extends AllowedMapKeys
> extends ManyKeyedIndexImplConfig<E, K, IK, S> {
  toMapKey(key: IK): MK
}

export class ManyHashMapIndexImpl<
  E,
  K,
  IK,
  MK extends AllowedMapKeys,
  S
> extends ManyKeyedIndexImpl<
  E,
  K,
  IK,
  S,
  ManyHashMapIndexImplConfig<E, K, IK, S, MK>
> {
  entries = new Map<MK, Entry<S, IK>>()

  constructor(config: ManyHashMapIndexImplConfig<E, K, IK, S, MK>) {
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
}
