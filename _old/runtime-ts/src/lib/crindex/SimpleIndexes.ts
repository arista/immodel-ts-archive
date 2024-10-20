import {SimpleIndex} from "./SimpleIndex"

export class SimpleIndexes<E> {
  constructor(public indexes: Array<SimpleIndex<E, any>>) {}

  add(obj: E) {
    for (const i of this.indexes) {
      i.addObject(obj)
    }
  }

  addAll(objs: Array<E>) {
    for (const obj of objs) {
      this.add(obj)
    }
  }

  remove(obj: E) {
    for (const i of this.indexes) {
      i.removeObject(obj)
    }
  }

  removeAll(objs: Array<E>) {
    for (const obj of objs) {
      this.remove(obj)
    }
  }

  update<R>(obj: E, f: () => R) {
    // Take a snapshot of the existing keys
    const oldKeys = this.toKeys(obj)

    // Run the function
    const ret = f()

    // Get the keys after running the function and update the indexes
    for (let j = 0; j < this.indexes.length; j++) {
      const i = this.indexes[j]
      const oldKey = oldKeys[j]
      const newKey = i.toKey(obj)
      i.keyChanged(obj, oldKey, newKey)
    }

    return ret
  }

  updateAll<R>(objs: Array<E>, f: () => R) {
    const oldObjKeys: Array<Array<any>> = []
    for (let o = 0; o < objs.length; o++) {
      const obj = objs[o]
      const oldKeys = this.toKeys(obj)
      oldObjKeys.push(oldKeys)
    }

    // Run the function
    const ret = f()

    // Update all of the objects, getting the old and new keys for
    // each object
    for (let o = 0; o < objs.length; o++) {
      const obj = objs[o]
      const oldKeys = oldObjKeys[o]
      for (let j = 0; j < this.indexes.length; j++) {
        const i = this.indexes[j]
        const oldKey = oldKeys[j]
        const newKey = i.toKey(obj)
        i.keyChanged(obj, oldKey, newKey)
      }
    }

    return ret
  }

  toKeys(obj: E) {
    const ret: Array<any> = []
    for (let j = 0; j < this.indexes.length; j++) {
      const i = this.indexes[j]
      const key = i.toKey(obj)
      ret.push(key)
    }
    return ret
  }
}
