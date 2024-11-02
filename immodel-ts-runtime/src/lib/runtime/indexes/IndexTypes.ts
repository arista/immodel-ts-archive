export interface IndexBase<E> {
  count: number
  entities: IterableIterator<E>
  entitiesArray: Array<E>
}

export interface SetIndex<E> extends IndexBase<E> {}

export interface HashSetIndex<E> extends SetIndex<E> {}

export interface ListSetIndex<E> extends SetIndex<E> {}

export interface MapIndex<E, K, V> extends IndexBase<E> {
  hasKey(key: K): boolean
  tryGet(key: K): V | null
  get(key: K): V
  get keys(): IterableIterator<K>
}

export interface UniqueMapIndex<E, K> extends MapIndex<E, K, E> {}

export interface UniqueHashMapIndex<E, K> extends UniqueMapIndex<E, K> {}

export interface UniqueSortedIndex<E, K> extends UniqueMapIndex<E, K> {}

export interface UniqueSortedListIndex<E, K> extends UniqueSortedIndex<E, K> {}

export interface UniqueBTreeIndex<E, K> extends UniqueSortedIndex<E, K> {}

export interface ManyMapIndex<E, K, V> extends MapIndex<E, K, V> {}

export interface ManyHashMapIndex<E, K, V> extends ManyMapIndex<E, K, V> {}

export interface ManySortedIndex<E, K, V> extends ManyMapIndex<E, K, V> {}

export interface ManySortedListIndex<E, K, V>
  extends ManySortedIndex<E, K, V> {}

export interface ManyBTreeIndex<E, K, V> extends ManySortedIndex<E, K, V> {}
