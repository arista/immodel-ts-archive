import {SimpleIndex} from "./SimpleIndex"
import {SimpleIndexes} from "./SimpleIndexes"
import {SimpleSortIndex} from "./SimpleSortIndex"
import {SimpleUniqueHashIndex} from "./SimpleUniqueHashIndex"
import {SimpleManyHashIndex} from "./SimpleManyHashIndex"

export function sortIndex<E, IK>(
  toKey: (obj: E) => IK
): SimpleSortIndex<E, IK> {
  return new SimpleSortIndex({
    toKey,
  })
}

export function uniqueHashIndex<E, IK>(
  toKey: (obj: E) => IK
): SimpleUniqueHashIndex<E, IK> {
  return new SimpleUniqueHashIndex({
    toKey,
  })
}

export function manyHashIndex<E, IK, K2, IK2, I2 extends SimpleIndex<E, K2>>(
  toKey: (obj: E) => IK,
  nextIndex: () => I2
): SimpleManyHashIndex<E, IK, K2, IK2, I2> {
  return new SimpleManyHashIndex({
    toKey,
    nextIndex,
  })
}

export function indexes<E>(indexes: Array<SimpleIndex<E, any>>) {
  return new SimpleIndexes(indexes)
}
