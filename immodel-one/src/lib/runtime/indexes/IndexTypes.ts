export interface IndexBase<E, A> extends Iterable<E> {
  count: number
  entities: IterableIterator<E>
  add(entity: A): E
}

export interface SetIndex<E, A> extends IndexBase<E, A> {
  has(entity: E): boolean
}

export interface HashSetIndex<E, A> extends SetIndex<E, A> {}

export interface ListSetIndex<E, A> extends SetIndex<E, A> {}

export interface MapIndex<E, A, K, V> extends IndexBase<E, A> {
  hasKey(key: K): boolean
  tryGet(key: K): V | null
  get(key: K): V
  get keys(): IterableIterator<K>
}

export interface UniqueMapIndex<E, A, K> extends MapIndex<E, A, K, E> {}

export interface UniqueHashMapIndex<E, A, K> extends UniqueMapIndex<E, A, K> {}

export interface UniqueSortedIndex<E, A, K> extends UniqueMapIndex<E, A, K> {}

export interface UniqueSortedListIndex<E, A, K>
  extends UniqueSortedIndex<E, A, K> {}

export interface UniqueBTreeIndex<E, A, K> extends UniqueSortedIndex<E, A, K> {}

export interface ManyMapIndex<E, A, K, V> extends MapIndex<E, A, K, V> {}

export interface ManyHashMapIndex<E, A, K, V>
  extends ManyMapIndex<E, A, K, V> {}

export interface ManySortedIndex<E, A, K, V> extends ManyMapIndex<E, A, K, V> {}

export interface ManySortedListIndex<E, A, K, V>
  extends ManySortedIndex<E, A, K, V> {}

export interface ManyBTreeIndex<E, A, K, V>
  extends ManySortedIndex<E, A, K, V> {}
