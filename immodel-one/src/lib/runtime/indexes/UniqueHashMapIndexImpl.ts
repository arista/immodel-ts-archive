import {UniqueMapIndexImpl, Entry} from "./UniqueMapIndexImpl"
import {UniqueMapIndexImplConfig} from "./UniqueMapIndexImpl"

export type AllowedMapKeys = string | number | boolean | null

export interface UniqueHashMapIndexImplConfig<
  E,
  A,
  K,
  MK extends AllowedMapKeys,
> extends UniqueMapIndexImplConfig<E, A, K> {
  toMapKey(key: K): MK
}

// A HashMap index in which a key can map to at most one Entity
export class UniqueHashMapIndexImpl<
  E,
  A,
  K,
  MK extends AllowedMapKeys,
> extends UniqueMapIndexImpl<
  E,
  A,
  K,
  UniqueHashMapIndexImplConfig<E, A, K, MK>
> {
  entries = new Map<MK, Entry<E, K>>()

  constructor(config: UniqueHashMapIndexImplConfig<E, A, K, MK>) {
    super(config)
  }

  getEntry(key: K): Entry<E, K> | null {
    const mapKey = this.toMapKey(key)
    return this.entries.get(mapKey) || null
  }

  setEntry(key: K, entry: Entry<E, K>): void {
    const mapKey = this.toMapKey(key)
    this.entries.set(mapKey, entry)
  }

  removeEntry(key: K): void {
    const mapKey = this.toMapKey(key)
    this.entries.delete(mapKey)
  }

  getEntriesGenerator(): IterableIterator<Entry<E, K>> {
    return this.entries.values()
  }

  toMapKey(key: K) {
    return this.config.toMapKey(key)
  }

  get keys() {
    return this.entries.keys()
  }
}
