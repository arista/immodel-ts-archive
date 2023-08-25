export interface MutableIndex<E, K> {
  addEntity(entity: E, key: K): number
  removeEntity(entity: E, key: K): number
  entityKeyChanged(
    entity: E,
    oldKey: K,
    oldShouldBeIndexed: boolean,
    newKey: K,
    newShouldBeIndexed: boolean
  ): number
}
