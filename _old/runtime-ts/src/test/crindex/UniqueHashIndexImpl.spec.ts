import {
  SortedIterable,
  IndexMutations,
  UniqueHashIndexConfig,
  ItemSetMutations,
  Integer,
  Mapped,
  SortedKeys,
  compareStringsNullFirst,
  createUniqueHashIndex,
} from "@lib/index"
import {UniqueHashIndexImpl} from "@lib/crindex/UniqueHashIndexImpl"
import {DependencyTrackerImpl} from "./DependencyTrackerImpl"
import {notNull} from "@lib/crindex/notNull"

describe("UniqueHashIndexImpl", () => {
  class Entity {
    constructor(public value: string | null) {}
  }
  type IKey = string
  type Key = IKey | null

  let config!: UniqueHashIndexConfig<Key, IKey, Entity>
  let notifications!: Array<string>
  let addCalls!: Array<Entity>
  let removeCalls!: Array<Entity>
  let index!: Mapped<IKey, Entity, Entity> &
    SortedKeys<IKey, Entity> &
    ItemSetMutations<Entity>
  let mutableIndex!: IndexMutations<Entity, Key>
  beforeEach(() => {
    notifications = []
    addCalls = []
    removeCalls = []
    const dependencyTracker = new DependencyTrackerImpl(() =>
      notifications.push("sub1")
    )
    config = {
      name: "Index1",
      isIndexable: (k: Key) => k != null,
      toIndexableKey: (k: Key) => {
        return notNull(k)
      },
      keysEqual: (k1: Key, k2: Key) => k1 === k2,
      sortKeys: true,
      compare: compareStringsNullFirst,
      toKey: (e: Entity) => e.value,
      onAdd: (e: Entity) => addCalls.push(e),
      onRemove: (e: Entity) => removeCalls.push(e),
      dependencyTracker,
    }
    const ix = createUniqueHashIndex<Entity, Key, IKey>(config)
    index = ix
    mutableIndex = ix
  })

  let entities!: Array<Entity>
  beforeEach(
    () =>
      (entities = [
        new Entity("ghi"),
        new Entity("def"),
        new Entity("tuv"),
        new Entity("bcd"),
        new Entity("efg"),
      ])
  )

  function addEntity(i: Integer): Integer {
    return mutableIndex.addWithKey(entities[i], entities[i].value)
  }

  function removeEntity(i: Integer): Integer {
    return mutableIndex.removeWithKey(entities[i], entities[i].value)
  }

  function changeEntity(i: Integer, newValue: Key): Integer {
    const oldValue = entities[i].value
    entities[i].value = newValue
    return mutableIndex.keyChanged(entities[i], oldValue, entities[i].value)
  }

  function checkValues(expected: Array<Entity>) {
    expect(index.count).toBe(expected.length)
    for (let i = 0; i < expected.length; i++) {
      const e = expected[i]
      expect(index.hasKey(notNull(e.value))).toBe(true)
      expect(index.get(notNull(e.value))).toBe(e)
      expect(index.tryGet(notNull(e.value))).toBe(e)
    }
    {
      // Test the sorted keys
      const keys = index.sortedKeys
      const keysA = keys.toArray()
      expect(keys.count).toBe(expected.length)
      expect(keysA.length).toBe(expected.length)
      let i = 0
      for (const key of keys) {
        const e = expected[i]
        expect(key).toBe(e.value)
        expect(keysA[i]).toBe(e.value)
        i++
      }
      // Make sure modifying the array doesn't change the keys
      keysA.push("aaa")
      expect(keysA.length).not.toBe(keys.count)
    }
    {
      // Test the sorted values
      const expected = []
      for (const key of index.sortedKeys) {
        expected.push({key, value: index.get(key)})
      }
      const values = [...index.sortedEntries]
      expect(values).toEqual(expected)
    }
    {
      // Test the sorted entries
      const expected = []
      for (const key of index.sortedKeys) {
        expected.push(index.get(key))
      }
      const values = [...index.sortedValues]
      expect(values).toEqual(expected)
    }
    {
      // Test the keys
      const keysA = [...index.keys].sort()
      const expectedKeys = expected.map((e) => e.value)
      expect(keysA).toEqual(expectedKeys)
    }
    {
      // Test the values
      const values = [...index.values].sort((v1, v2) => {
        const vv1 = v1.value || "null"
        const vv2 = v2.value || "null"
        return vv1 < vv2 ? -1 : vv1 > vv2 ? 1 : 0
      })
      expect(values).toEqual(expected)
    }
    {
      // Test the entries
      const entries = [...index.entries].sort((v1, v2) => {
        const vv1 = v1.value.value || "null"
        const vv2 = v2.value.value || "null"
        return vv1 < vv2 ? -1 : vv1 > vv2 ? 1 : 0
      })
      for (const entry of entries) {
        expect(entry.key).toEqual(entry.value.value)
      }
      const results = entries.map((e) => e.value)
      expect(results).toEqual(expected)
    }
  }

  describe("With no elements", () => {
    it("should have the expected values", () => {
      checkValues([])
      const keys = index.sortedKeys
      expect(keys.first).toBe(null)
      expect(keys.toArray()).toEqual([])
      expect(Array.from(keys)).toEqual([])
      expect(Array.from(keys.reverse())).toEqual([])
      expect(Array.from(keys.lt("abc"))).toEqual([])
    })
    it("should not add a null value", () => {
      const e = new Entity(null)
      expect(mutableIndex.addWithKey(e, e.value)).toBe(0)
      checkValues([])
    })
    it("should not remove an element", () => {
      expect(removeEntity(0)).toBe(0)
      checkValues([])
    })
    it("should not return a value", () => {
      expect(index.hasKey("abc")).toBe(false)
      expect(index.tryGet("abc")).toBe(null)
      expect(() => index.get("abc")).toThrow(
        new Error(
          `key "abc" has no associated value.  Use tryGet if this is an intended condition`
        )
      )
    })
  })
  describe("With one element added", () => {
    let expected!: Array<Entity>
    beforeEach(() => {
      expect(addEntity(0)).toEqual(1)
      expected = [entities[0]]
    })
    it("should have the expected values", () => {
      checkValues(expected)
    })
    it("should not add the same element again", () => {
      expect(addEntity(0)).toEqual(0)
      checkValues(expected)
    })
    it("should throw uniqueness violation if attempting to add the same entity value", () => {
      expect(() => mutableIndex.addWithKey(new Entity("ghi"), "ghi")).toThrow(
        new Error(
          `Unique key violation: attempt to add multiple entities with key "ghi" to index "Index1"`
        )
      )
    })
    it("should allow the same entity value after removing it", () => {
      expect(removeEntity(0)).toEqual(-1)
      expected.splice(0, 1)
      checkValues(expected)

      const e = new Entity("ghi")
      expected.splice(0, 0, e)
      expect(mutableIndex.addWithKey(e, e.value)).toBe(1)
      checkValues(expected)
    })
  })
  describe("With a uniqueness violation", () => {
    let oldValue!: Entity
    let newValue!: Entity
    beforeEach(() => {
      oldValue = new Entity("abc")
      newValue = new Entity("abc")
      mutableIndex.addWithKey(oldValue, oldValue.value)
      expect(index.get("abc")).toBe(oldValue)
      expect(index.get("abc")).not.toBe(newValue)
    })
    it("should error if onUniquenessViolation is not specified", () => {
      expect(() => mutableIndex.addWithKey(newValue, newValue.value)).toThrow(
        new Error(
          `Unique key violation: attempt to add multiple entities with key "abc" to index "Index1"`
        )
      )
    })
    it("should use the old item if that is returned by onUniquenessViolation", () => {
      config.onUniquenessViolation = (key, o, n) => {
        expect(key).toBe("abc")
        return o
      }
      mutableIndex.addWithKey(newValue, newValue.value)
      expect(index.get("abc")).toBe(oldValue)
      expect(index.get("abc")).not.toBe(newValue)
    })
    it("should use the new item if that is returned by onUniquenessViolation", () => {
      config.onUniquenessViolation = (key, o, n) => {
        expect(key).toBe("abc")
        return n
      }
      mutableIndex.addWithKey(newValue, newValue.value)
      expect(index.get("abc")).toBe(newValue)
      expect(index.get("abc")).not.toBe(oldValue)
    })
    it("should throw if neither is returned by onUniquenessViolation", () => {
      config.onUniquenessViolation = (o, n) => new Entity("abc")
      expect(() => mutableIndex.addWithKey(newValue, newValue.value)).toThrow(
        new Error(
          `onUniquenessViolation must return either the oldValue or the newValue`
        )
      )
    })
  })
  describe("With multiple elements added", () => {
    let expected!: Array<Entity>
    beforeEach(() => {
      expect(addEntity(0)).toEqual(1)
      expect(addEntity(1)).toEqual(1)
      expect(addEntity(2)).toEqual(1)
      expect(addEntity(3)).toEqual(1)
      expect(addEntity(4)).toEqual(1)
      expected = [
        entities[3],
        entities[1],
        entities[4],
        entities[0],
        entities[2],
      ]
    })
    it("should have the expected values", () => {
      checkValues(expected)
    })
    describe("with one value removed", () => {
      beforeEach(() => {
        expect(removeEntity(0)).toEqual(-1)
        expected.splice(3, 1)
      })
      it("should have the expected values", () => {
        checkValues(expected)
      })
      it("should not change if the value is removed again", () => {
        expect(removeEntity(0)).toEqual(0)
        checkValues(expected)
      })
    })
    describe("changing a value", () => {
      beforeEach(() => {
        expect(changeEntity(2, "jkl")).toBe(0)
        expected.splice(4, 1)
        expected.splice(4, 0, entities[2])
      })
      it("should have the expected values", () => {
        checkValues(expected)
      })
    })
    describe("changing a value to the same value", () => {
      beforeEach(() => {
        expect(changeEntity(4, "efg")).toBe(0)
      })
      it("should not change the index", () => {
        checkValues(expected)
      })
    })
    describe("changing to an existing value", () => {
      it("should throw a uniqueness violation exception", () => {
        expect(() => changeEntity(4, "ghi")).toThrow(
          new Error(
            `Unique key violation: attempt to add multiple entities with key "ghi" to index "Index1"`
          )
        )
      })
    })
    describe("changing a value to null", () => {
      beforeEach(() => {
        expect(changeEntity(2, null)).toBe(-1)
        expected.splice(4, 1)
      })
      it("should effectively remove the value", () => {
        checkValues(expected)
      })
    })
    describe("changing a value from null", () => {
      beforeEach(() => {
        const e = new Entity(null)
        entities.push(e)
        expect(changeEntity(5, "fgh")).toBe(1)
        expected.splice(3, 0, e)
      })
      it("should effectively add the value", () => {
        checkValues(expected)
      })
    })
    describe("keys SortIndex methods", () => {
      let expectedKeys!: Array<string>
      beforeEach(() => {
        expectedKeys = []
        for (const e of expected) {
          if (e.value != null) {
            expectedKeys.push(e.value)
          }
        }
      })

      it("should implement first", () => {
        expect(index.sortedKeys.first).toBe(expectedKeys[0])
      })
      it("should implement all", () => {
        expect(Array.from(index.sortedKeys)).toEqual(expectedKeys)
      })
      it("should implement range", () => {
        expect(Array.from(index.sortedKeys.reverse())).toEqual([
          expectedKeys[4],
          expectedKeys[3],
          expectedKeys[2],
          expectedKeys[1],
          expectedKeys[0],
        ])
        expect(Array.from(index.sortedKeys.ge("def").lt("tuv"))).toEqual([
          expectedKeys[1],
          expectedKeys[2],
          expectedKeys[3],
        ])
      })
    })
    describe("has", () => {
      it("should return true for values in the index", () => {
        expect(index.has(entities[0])).toBe(true)
        expect(index.has(entities[1])).toBe(true)
        expect(index.has(entities[2])).toBe(true)
        expect(index.has(entities[3])).toBe(true)
        expect(index.has(entities[4])).toBe(true)
      })
      it("should return false for values not in the index", () => {
        expect(index.has(new Entity("abc"))).toBe(false)
        expect(index.has(new Entity("ghi"))).toBe(false)
        expect(index.has(new Entity(null))).toBe(false)
      })
      it("should error if toKey is not specified", () => {
        delete config.toKey
        expect(() => index.has(new Entity("ghi"))).toThrow(
          new Error(
            `This index has not been configured to handle the has() call`
          )
        )
      })
    })
    describe("add", () => {
      it("should call onAdd", () => {
        expect(addCalls).toEqual([])
        index.add(entities[0])
        index.add(entities[1])
        expect(addCalls).toEqual([entities[0], entities[1]])
      })
      it("should error if onAdd is not specified", () => {
        delete config.onAdd
        const e = new Entity("qqq")
        expect(() => index.add(e)).toThrow(
          new Error(
            `This index has not been configured to handle the add() call`
          )
        )
      })
    })
    describe("remove", () => {
      it("should call onRemove", () => {
        expect(removeCalls).toEqual([])
        index.remove(entities[0])
        index.remove(entities[1])
        expect(removeCalls).toEqual([entities[0], entities[1]])
      })
      it("should error if onRemove is not specified", () => {
        delete config.onRemove
        const e = new Entity("qqq")
        expect(() => index.remove(e)).toThrow(
          new Error(
            `This index has not been configured to handle the remove() call`
          )
        )
      })
    })
    describe("acting as an iterator over the values", () => {
      it("should iterate sorted by key if available", () => {
        const values = Array.from(index)
        const expected = [
          entities[3],
          entities[1],
          entities[4],
          entities[0],
          entities[2],
        ]
        expect(values).toEqual(expected)
      })
      it("should iterate even if no sorted keys available", () => {
        config.sortKeys = false
        delete config.compare
        const index = new UniqueHashIndexImpl(config)
        for (const entity of entities) {
          index.addWithKey(entity, entity.value)
        }
        const values = new Set(index)
        const expected = new Set(entities)
        expect(values).toEqual(expected)
      })
    })
  })
  describe("With no sorted keys", () => {
    it("should error if attempting to access the keys", () => {
      config.sortKeys = false
      delete config.compare
      const index = new UniqueHashIndexImpl(config)
      expect(() => index.sortedKeys).toThrow(
        new Error(
          "This index has not been configured to maintain a sorted list of keys"
        )
      )
    })
  })

  describe("With change notifications", () => {
    beforeEach(() => {
      addEntity(0)
    })
    describe("before accessing any getters", () => {
      it("should not notify any changes", () => {
        expect(notifications).toEqual([])
        addEntity(1)
        expect(notifications).toEqual([])
      })
    })
    describe("after getting an existing element", () => {
      beforeEach(() => {
        addEntity(0)
        addEntity(1)
        expect(index.tryGet("def")).toBe(entities[1])
      })
      it("should not notify on changing that element to the same value", () => {
        changeEntity(1, "def")
        expect(notifications).toEqual([])
      })
      it("should notify on changing that element", () => {
        changeEntity(1, "qrs")
        expect(notifications).toEqual(["sub1"])
      })
      it("should notify on removing that element", () => {
        removeEntity(1)
        expect(notifications).toEqual(["sub1"])
      })
      it("should notify only once with repeated changes", () => {
        changeEntity(1, "qrs")
        removeEntity(1)
        expect(notifications).toEqual(["sub1"])
      })
      it("should notify only once with repeated accesses of the element", () => {
        expect(index.tryGet("def")).toBe(entities[1])
        expect(index.tryGet("def")).toBe(entities[1])
        changeEntity(1, "qrs")
        removeEntity(1)
        expect(notifications).toEqual(["sub1"])
      })
      it("should not notify on changing a different element", () => {
        changeEntity(0, "qrs")
        expect(notifications).toEqual([])
        removeEntity(0)
        expect(notifications).toEqual([])
      })
    })
    describe("after getting multiple elements", () => {
      beforeEach(() => {
        addEntity(0)
        addEntity(1)
        expect(index.tryGet("def")).toBe(entities[1])
        expect(index.tryGet("ghi")).toBe(entities[0])
      })
      it("should notify on changing the first", () => {
        changeEntity(0, "qrs")
        expect(notifications).toEqual(["sub1"])
      })
      it("should notify on changing the second", () => {
        changeEntity(1, "tuv")
        expect(notifications).toEqual(["sub1"])
      })
    })
    describe("after getting a non-existing element", () => {
      beforeEach(() => {
        expect(index.tryGet("def")).toBe(null)
      })
      it("should not include that element in the list of sortedKeys", () => {
        expect(index.sortedKeys.toArray()).toEqual(["ghi"])
      })
      it("should not include that element in the list of keys", () => {
        const keysA = [...index.keys].sort()
        expect(keysA).toEqual(["ghi"])
      })
      it("should notify on adding that element", () => {
        addEntity(1)
        expect(notifications).toEqual(["sub1"])
      })
      it("should notify only once with repeated changes", () => {
        addEntity(1)
        removeEntity(1)
        expect(notifications).toEqual(["sub1"])
      })
      it("should notify only once with repeated accesses of the element", () => {
        expect(index.tryGet("def")).toBe(null)
        expect(index.tryGet("def")).toBe(null)
        expect(index.tryGet("def")).toBe(null)
        addEntity(1)
        removeEntity(1)
        expect(notifications).toEqual(["sub1"])
      })
      it("should not notify on changing a different element", () => {
        addEntity(0)
        expect(notifications).toEqual([])
      })
    })
    describe("getting the keys", () => {
      beforeEach(() => {
        addEntity(0)
        addEntity(1)
        const keys = index.keys
        expect(notifications).toEqual([])
      })
      it("should notify if a key is removed", () => {
        removeEntity(0)
        expect(notifications).toEqual(["sub1"])
      })
      it("should notify if a key is added", () => {
        addEntity(2)
        expect(notifications).toEqual(["sub1"])
      })
      it("should notify only once", () => {
        removeEntity(0)
        addEntity(2)
        expect(notifications).toEqual(["sub1"])
      })
    })
    describe("getting the sortedKeys", () => {
      let keys!: SortedIterable<string, string>
      beforeEach(() => {
        addEntity(0)
        addEntity(1)
        keys = index.sortedKeys
        expect(notifications).toEqual([])
      })
      describe("after getting one key", () => {
        beforeEach(() => {
          expect(keys.first).toBe("def")
        })
        it("should notify if a key is removed", () => {
          removeEntity(0)
          expect(notifications).toEqual(["sub1"])
        })
        it("should notify if a key is added", () => {
          addEntity(2)
          expect(notifications).toEqual(["sub1"])
        })
        it("should only notify once", () => {
          removeEntity(0)
          addEntity(2)
          expect(notifications).toEqual(["sub1"])
        })
      })
      describe("after getting the keys as an array", () => {
        beforeEach(() => {
          expect(keys.toArray()).toEqual(["def", "ghi"])
        })
        it("should notify if a key is removed", () => {
          removeEntity(0)
          expect(notifications).toEqual(["sub1"])
        })
        it("should notify if a key is added", () => {
          addEntity(2)
          expect(notifications).toEqual(["sub1"])
        })
        it("should not notify if a non-existent key is accessed", () => {
          expect(index.tryGet("tuv")).toBe(null)
          expect(notifications).toEqual([])
        })
        it("should notify if a key is added after that key had been accessed previously", () => {
          expect(index.tryGet("tuv")).toBe(null)
          addEntity(2)
          expect(notifications).toEqual(["sub1"])
          expect(index.tryGet("tuv")).toBe(entities[2])
        })
      })
      describe("after getting the key count", () => {
        beforeEach(() => {
          expect(keys.count).toBe(2)
        })
        it("should notify if a key is removed", () => {
          removeEntity(0)
          expect(notifications).toEqual(["sub1"])
        })
        it("should notify if a key is added", () => {
          addEntity(2)
          expect(notifications).toEqual(["sub1"])
        })
        it("should not notify if a non-existent key is accessed", () => {
          expect(index.tryGet("tuv")).toBe(null)
          expect(notifications).toEqual([])
        })
        it("should notify if a key is added after that key had been accessed previously", () => {
          expect(index.tryGet("tuv")).toBe(null)
          addEntity(2)
          expect(notifications).toEqual(["sub1"])
          expect(index.tryGet("tuv")).toBe(entities[2])
        })
        it("should not notify if a key is changed", () => {
          // FIXME - this might be difficult to implement, since key
          // changes are internally represented as a remove then and
          // add
          /*
          changeEntity(0, "qrs")
          expect(notifications).toEqual([])
          */
        })
      })
    })
  })
})
