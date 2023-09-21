export interface IndexBase<E> {
  count: number
  entities: IterableIterator<E>
}

export interface UnkeyedIndex<E> extends IndexBase<E> {}

export interface HashSetIndex<E> extends UnkeyedIndex<E> {}

export interface UnsortedListIndex<E> extends UnkeyedIndex<E> {}

export interface KeyedIndex<E, K, V> extends IndexBase<E> {
  hasKey(key: K): boolean
  tryGet(key: K): V | null
  get(key: K): V
}

export interface UniqueKeyedIndex<E, K> extends KeyedIndex<E, K, E> {}

export interface UniqueHashMapIndex<E, K> extends UniqueKeyedIndex<E, K> {}

export interface UniqueSortedListIndex<E, K> extends UniqueKeyedIndex<E, K> {}

export interface UniqueBTreeIndex<E, K> extends UniqueKeyedIndex<E, K> {}

export interface ManyKeyedIndex<E, K, V> extends KeyedIndex<E, K, V> {}

export interface ManyHashMapIndex<E, K, V> extends ManyKeyedIndex<E, K, V> {}

export interface ManySortedListIndex<E, K, V> extends ManyKeyedIndex<E, K, V> {}

export interface ManyBTreeIndex<E, K, V> extends ManyKeyedIndex<E, K, V> {}
