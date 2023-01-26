// Methods to modify an ItemSet.  These will only be functional if the
// implementing index has been configured with onAdd and onRemove
// methods
export interface ItemSetMutations<E> {
  add(item: E): void
  remove(item: E): void
}
