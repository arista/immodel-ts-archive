import {
  ManyHashIndexConfig,
  SortIndexConfig,
  Sorted,
  SortedIterable,
  Integer,
  Mapped,
  SortedKeys,
  IndexMutations,
  ItemSetMutations,
  compareIntegersNullFirst,
  compareStringsNullFirst,
  createManyHashIndex,
  createSortIndex,
} from "@lib/index"
import {ManyHashIndexImpl} from "@lib/crindex/ManyHashIndexImpl"
import {DependencyTrackerImpl} from "./DependencyTrackerImpl"
import {notNull} from "@lib/crindex/notNull"

describe("ManyHashIndexImpl", () => {
  class Entity {
    constructor(
      public hashValue: string | null,
      public sortValue: Integer | null
    ) {}
  }
  type IHashKey = string
  type HashKey = IHashKey | null
  type ISortKey = Integer
  type SortKey = ISortKey | null
  type Index2 = Sorted<ISortKey, Entity> & IndexMutations<Entity, SortKey>

  type Key = [HashKey, SortKey]

  let sortConfig!: SortIndexConfig<SortKey, ISortKey, Entity>
  let hashConfig!: ManyHashIndexConfig<
    Entity,
    Key,
    IHashKey,
    SortKey,
    ISortKey,
    Index2
  >
  let notifications!: Array<string>
  let addCalls!: Array<Entity>
  let removeCalls!: Array<Entity>
  let index!: Mapped<IHashKey, Index2, Entity> &
    SortedKeys<IHashKey, Index2> &
    ItemSetMutations<Entity>
  let mutableIndex!: IndexMutations<Entity, Key>
  beforeEach(() => {
    notifications = []
    addCalls = []
    removeCalls = []
    const dependencyTracker = new DependencyTrackerImpl(() =>
      notifications.push("sub1")
    )
    sortConfig = {
      name: "index1.sort",
      isIndexable: (k) => k != null,
      toIndexableKey: (k) => notNull(k),
      keysEqual: (k1, k2) => k1 == k2,
      compare: compareIntegersNullFirst,
      toKey: (e) => e.sortValue,
      dependencyTracker,
    }
    hashConfig = {
      name: "index1",
      isIndexable: (k) => k[0] != null,
      toIndexableKey: (k) => notNull(k[0]),
      keysEqual: (k1, k2) => k1 == k2,
      sortKeys: true,
      compare: compareStringsNullFirst,
      createSecondaryIndex: () => createSortIndex(sortConfig),
      getNextKey: (k) => k[1],
      toKey: (e) => [e.hashValue, e.sortValue],
      onAdd: (e: Entity) => addCalls.push(e),
      onRemove: (e: Entity) => removeCalls.push(e),
      suppressDefaultValue: true,
      dependencyTracker,
    }
    const ix = createManyHashIndex(hashConfig)
    index = ix
    mutableIndex = ix
  })

  let entities!: Array<Entity>
  beforeEach(
    () =>
      (entities = [
        new Entity("a", 3),
        new Entity("a", 1),
        new Entity("b", 6),
        new Entity("c", 4),
        new Entity("b", 8),
        new Entity("c", 3),
      ])
  )

  function addEntity(i: Integer): Integer {
    return mutableIndex.addWithKey(entities[i], [
      entities[i].hashValue,
      entities[i].sortValue,
    ])
  }

  function removeEntity(i: Integer): Integer {
    return mutableIndex.removeWithKey(entities[i], [
      entities[i].hashValue,
      entities[i].sortValue,
    ])
  }

  function changeEntity(
    i: Integer,
    newHashValue: HashKey,
    newSortValue: SortKey
  ): Integer {
    const oldKey: Key = [entities[i].hashValue, entities[i].sortValue]
    entities[i].hashValue = newHashValue
    entities[i].sortValue = newSortValue
    const newKey: Key = [entities[i].hashValue, entities[i].sortValue]
    return mutableIndex.keyChanged(entities[i], oldKey, newKey)
  }

  function checkValues(expected: {[hashKey: string]: Array<Entity>}) {
    // Test the sorted keys
    {
      const ekeys = Object.keys(expected).sort()
      const keys = index.sortedKeys
      expect(ekeys.length).toBe(keys.count)
      let i = 0
      for (const key of keys) {
        const ekey = ekeys[i++]
        expect(ekey).toBe(key)

        const evalues = expected[ekey]
        expect(index.hasKey(key)).toBe(true)
        const values = index.get(key)
        expect(index.tryGet(key)).toBe(values)
        expect(evalues.length).toBe(values.count)
        let j = 0
        for (const value of values) {
          const evalue = evalues[j++]
          expect(evalue).toBe(value)
        }
      }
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
      const results = [...index.keys].sort()
      const expectedKeys = Object.keys(expected).sort()
      expect(results).toEqual(expectedKeys)
    }
    {
      // Test the values
      const results: {[hashKey: string]: Array<Entity>} = {}
      for (const value of index.values) {
        const hashValue = value.first?.hashValue || "null"
        results[hashValue] = value.toArray()
      }
      expect(results).toEqual(expected)
    }
    {
      // Test the entries
      const results: {[hashKey: string]: Array<Entity>} = {}
      for (const entry of index.entries) {
        results[entry.key] = entry.value.toArray()
      }
      expect(results).toEqual(expected)
    }
  }

  describe("With no elements", () => {
    it("should have the expected values", () => {
      checkValues({})
      const keys = index.sortedKeys
      expect(keys.first).toBe(null)
      expect(keys.toArray()).toEqual([])
      expect(Array.from(keys)).toEqual([])
      expect(Array.from(keys.reverse())).toEqual([])
      expect(Array.from(keys.lt("abc"))).toEqual([])
    })
    it("should not add a null hash key", () => {
      const e = new Entity(null, 0)
      expect(mutableIndex.addWithKey(e, [e.hashValue, e.sortValue])).toBe(0)
      checkValues({})
    })
    it("should not remove an element", () => {
      expect(removeEntity(0)).toBe(0)
      checkValues({})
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
    let expected!: {[key: string]: Array<Entity>}
    beforeEach(() => {
      expect(addEntity(0)).toEqual(1)
      expected = {
        a: [entities[0]],
      }
    })
    it("should have the expected values", () => {
      checkValues(expected)
    })
    it("should not add the same element again", () => {
      expect(addEntity(0)).toEqual(0)
      checkValues(expected)
    })
    it("should remove the element once", () => {
      expect(removeEntity(0)).toEqual(-1)
      checkValues({})
      expect(removeEntity(0)).toEqual(0)
      checkValues({})
    })
  })
  describe("With multiple elements added", () => {
    let expected!: {[key: string]: Array<Entity>}
    beforeEach(() => {
      expect(addEntity(0)).toEqual(1)
      expect(addEntity(1)).toEqual(1)
      expect(addEntity(2)).toEqual(1)
      expect(addEntity(3)).toEqual(1)
      expect(addEntity(4)).toEqual(1)
      expect(addEntity(5)).toEqual(1)
      expected = {
        a: [entities[1], entities[0]],
        b: [entities[2], entities[4]],
        c: [entities[5], entities[3]],
      }
    })
    it("should have the expected values", () => {
      checkValues(expected)
    })
    describe("with one value removed", () => {
      beforeEach(() => {
        expect(removeEntity(0)).toEqual(-1)
        expected.a.splice(1, 1)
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
      describe("changing the sort key to a different position", () => {
        beforeEach(() => {
          expect(changeEntity(0, "a", -1)).toBe(0)
          expected.a.splice(1, 1)
          expected.a.splice(0, 0, entities[0])
        })
        it("should have the expected values", () => {
          checkValues(expected)
        })
        it("should not modify the hash index", () => {
          // FIXME - test for this
        })
      })
      describe("changing the sort key to the same sort position", () => {
        beforeEach(() => {
          expect(changeEntity(0, "a", 4)).toBe(0)
        })
        it("should have the expected values", () => {
          checkValues(expected)
        })
        it("should not modify the hash index or sort index", () => {
          // FIXME - test for this
        })
      })
      describe("changing the hash and sort key to unchanged values", () => {
        beforeEach(() => {
          expect(changeEntity(0, "a", -1)).toBe(0)
          expected.a.splice(1, 1)
          expected.a.splice(0, 0, entities[0])
        })
        it("should have the expected values", () => {
          checkValues(expected)
        })
        it("should not modify the hash index or sort index", () => {
          // FIXME - test for this
        })
      })
      describe("changing the hash key to a different, already populated, position", () => {
        beforeEach(() => {
          expect(changeEntity(0, "b", 5)).toBe(0)
          expected.a.splice(1, 1)
          expected.b.splice(0, 0, entities[0])
        })
        it("should have the expected values", () => {
          checkValues(expected)
        })
      })
      describe("changing the hash key to a new unpopulated position", () => {
        beforeEach(() => {
          expect(changeEntity(0, "d", 5)).toBe(0)
          expected.a.splice(1, 1)
          expected.d = [entities[0]]
        })
        it("should have the expected values", () => {
          checkValues(expected)
        })
      })
      describe("changing the hash keys to new positions, removing that hash key", () => {
        beforeEach(() => {
          expect(changeEntity(0, "c", 5)).toBe(0)
          expect(changeEntity(1, "c", 1)).toBe(0)
          expected.c.splice(2, 0, entities[0])
          expected.c.splice(0, 0, entities[1])
          delete expected.a
        })
        it("should have the expected values", () => {
          checkValues(expected)
        })
      })
      describe("changing the sort key to null", () => {
        beforeEach(() => {
          expect(changeEntity(0, "a", null)).toBe(-1)
          expected.a.splice(1, 1)
        })
        it("should remove the value", () => {
          checkValues(expected)
        })
      })
      describe("changing the hash key to null", () => {
        beforeEach(() => {
          expect(changeEntity(0, null, 3)).toBe(-1)
          expected.a.splice(1, 1)
        })
        it("should remove the value", () => {
          checkValues(expected)
        })
      })
    })

    describe("keys SortIndex methods", () => {
      let expectedKeys!: Array<string>
      beforeEach(() => (expectedKeys = ["a", "b", "c"]))

      it("should implement first", () => {
        expect(index.sortedKeys.first).toBe(expectedKeys[0])
      })
      it("should implement all", () => {
        expect(Array.from(index.sortedKeys)).toEqual(expectedKeys)
      })
      it("should implement range", () => {
        expect(Array.from(index.sortedKeys.reverse())).toEqual([
          expectedKeys[2],
          expectedKeys[1],
          expectedKeys[0],
        ])
        expect(Array.from(index.sortedKeys.ge("a").lt("c"))).toEqual([
          expectedKeys[0],
          expectedKeys[1],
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
        expect(index.has(new Entity("a", 7))).toBe(false)
        expect(index.has(new Entity("b", 6))).toBe(false)
        expect(index.has(new Entity(null, null))).toBe(false)
      })
      it("should error if toKey is not specified", () => {
        delete hashConfig.toKey
        expect(() => index.has(new Entity("a", 2))).toThrow(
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
        delete hashConfig.onAdd
        const e = new Entity("qqq", 8)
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
        delete hashConfig.onRemove
        const e = new Entity("qqq", 8)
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
          entities[1],
          entities[0],
          entities[2],
          entities[4],
          entities[5],
          entities[3],
        ]
        expect(values).toEqual(expected)
      })
      it("should iterate even if no sorted keys available", () => {
        hashConfig.sortKeys = false
        delete hashConfig.compare
        const index = new ManyHashIndexImpl(hashConfig)
        for (const entity of entities) {
          index.addWithKey(entity, [entity.hashValue, entity.sortValue])
        }
        const values = new Set(index)
        const expected = new Set(entities)
        expect(values).toEqual(expected)
      })
    })
  })
  describe("With no sorted keys", () => {
    it("should error if attempting to access the keys", () => {
      hashConfig.sortKeys = false
      delete hashConfig.compare
      const index = new ManyHashIndexImpl(hashConfig)
      expect(() => index.sortedKeys).toThrow(
        new Error(
          "This index has not been configured to maintain a sorted list of keys"
        )
      )
    })
  })
  describe("With suppressDefaultValue set to false", () => {
    let index!: Mapped<IHashKey, Index2, Entity> & SortedKeys<IHashKey, Index2>
    let mutableIndex!: IndexMutations<Entity, Key>
    beforeEach(() => {
      const c = Object.assign({}, hashConfig)
      c.suppressDefaultValue = false
      const ix = createManyHashIndex(c)
      index = ix
      mutableIndex = ix
    })
    it("has should return false for a nonexistent key", () => {
      expect(index.hasKey("a")).toBe(false)
    })
    it("tryGet should return an empty value for a nonexistent key", () => {
      const v = index.tryGet("a")
      expect(v).not.toBe(null)
      if (v != null) {
        expect(v.isEmpty).toBe(true)
      }
    })
    it("get should return an empty value for a nonexistent key", () => {
      const v = index.get("a")
      expect(v).not.toBe(null)
      expect(v.isEmpty).toBe(true)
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
    describe("after getting an existing hash element", () => {
      beforeEach(() => {
        addEntity(0)
        index.tryGet("a")
      })
      it("should notify on changing that element to a different hash value", () => {
        changeEntity(0, "b", 3)
        expect(notifications).toEqual(["sub1"])
      })
      it("should not notify on changing that element to a different sort value", () => {
        changeEntity(0, "a", 5)
        expect(notifications).toEqual([])
      })
      it("should not notify on adding another element to the same hash key", () => {
        addEntity(1)
        expect(notifications).toEqual([])
      })
      it("should not notify on adding another element to a different hash key", () => {
        addEntity(2)
        expect(notifications).toEqual([])
      })
      it("should not notify on adding then removing an element with the same hash key", () => {
        addEntity(1)
        removeEntity(1)
        expect(notifications).toEqual([])
      })
      it("should notify on adding then removing all elements with the same hash key", () => {
        addEntity(1)
        removeEntity(1)
        removeEntity(0)
        expect(notifications).toEqual(["sub1"])
      })
    })
    describe("after getting a non-existent hash element", () => {
      beforeEach(() => {
        addEntity(0)
        index.tryGet("b")
      })
      it("should not notify on adding an element with a different hash value", () => {
        addEntity(0)
        expect(notifications).toEqual([])
      })
      it("should notify on adding an element with that hash value", () => {
        addEntity(2)
        expect(notifications).toEqual(["sub1"])
      })
      it("should notify on changing an element to that hash value", () => {
        changeEntity(0, "b", 3)
        expect(notifications).toEqual(["sub1"])
      })
      it("should not include that element in the list of sortedKeys", () => {
        expect(index.sortedKeys.toArray()).toEqual(["a"])
      })
      it("should not include that element in the list of keys", () => {
        const keysA = [...index.keys].sort()
        expect(keysA).toEqual(["a"])
      })
    })
    describe("getting the keys", () => {
      beforeEach(() => {
        addEntity(0)
        addEntity(1)
        const keys = index.keys
        expect(notifications).toEqual([])
      })
      it("should notify if all elements of the key are removed", () => {
        removeEntity(0)
        removeEntity(1)
        expect(notifications).toEqual(["sub1"])
      })
      it("should not notify if all elements of the key are not removed", () => {
        removeEntity(0)
        expect(notifications).toEqual([])
      })
      it("should notify if a key is added", () => {
        addEntity(2)
        expect(notifications).toEqual(["sub1"])
      })
      it("should notify only once if the same key is added", () => {
        addEntity(2)
        expect(notifications).toEqual(["sub1"])
        addEntity(4)
        expect(notifications).toEqual(["sub1"])
      })
      it("should only notify once with multiple changes", () => {
        removeEntity(0)
        removeEntity(1)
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
          expect(keys.first).toBe("a")
        })
        it("should notify if all elements of the key are removed", () => {
          removeEntity(0)
          removeEntity(1)
          expect(notifications).toEqual(["sub1"])
        })
        it("should not notify if all elements of the key are not removed", () => {
          removeEntity(0)
          expect(notifications).toEqual([])
        })
        it("should notify if a key is added", () => {
          addEntity(2)
          expect(notifications).toEqual(["sub1"])
        })
        it("should notify only once if the same key is added", () => {
          addEntity(2)
          expect(notifications).toEqual(["sub1"])
          expect(keys.first).toBe("a")
          addEntity(4)
          expect(notifications).toEqual(["sub1"])
        })
        it("should only notify once with multiple changes", () => {
          removeEntity(0)
          removeEntity(1)
          addEntity(2)
          expect(notifications).toEqual(["sub1"])
        })
        describe("after getting a nonexistent key", () => {
          beforeEach(() => {
            expect(index.tryGet("b")).toBe(null)
          })
          it("should not have notified", () => {
            expect(notifications).toEqual([])
          })
          it("should notify when adding an element to that key", () => {
            addEntity(2)
            expect(notifications).toEqual(["sub1"])
          })
        })
      })
      describe("after getting the keys as an array", () => {
        beforeEach(() => {
          expect(keys.toArray()).toEqual(["a"])
        })
        it("should notify if all elements of the key are removed", () => {
          removeEntity(0)
          removeEntity(1)
          expect(notifications).toEqual(["sub1"])
        })
        it("should not notify if all elements of the key are not removed", () => {
          removeEntity(0)
          expect(notifications).toEqual([])
        })
        it("should notify if a key is added", () => {
          addEntity(2)
          expect(notifications).toEqual(["sub1"])
        })
        it("should notify only once if the same key is added", () => {
          addEntity(2)
          expect(notifications).toEqual(["sub1"])
          expect([...index.keys]).toEqual(["a", "b"])
          addEntity(4)
          expect(notifications).toEqual(["sub1"])
        })
        it("should only notify once with multiple changes", () => {
          removeEntity(0)
          removeEntity(1)
          addEntity(2)
          expect(notifications).toEqual(["sub1"])
        })
      })
      describe("after getting the key count", () => {
        beforeEach(() => {
          expect(keys.count).toEqual(1)
        })
        it("should notify if all elements of the key are removed", () => {
          removeEntity(0)
          removeEntity(1)
          expect(notifications).toEqual(["sub1"])
        })
        it("should not notify if all elements of the key are not removed", () => {
          removeEntity(0)
          expect(notifications).toEqual([])
        })
        it("should notify if a key is added", () => {
          addEntity(2)
          expect(notifications).toEqual(["sub1"])
        })
        it("should notify only once if the same key is added", () => {
          addEntity(2)
          expect(notifications).toEqual(["sub1"])
          expect(keys.first).toBe("a")
          addEntity(4)
          expect(notifications).toEqual(["sub1"])
        })
        it("should only notify once with multiple changes", () => {
          removeEntity(0)
          removeEntity(1)
          addEntity(2)
          expect(notifications).toEqual(["sub1"])
        })
        it("should notify if the last value for a key is moved", () => {
          removeEntity(0)
          expect(notifications).toEqual([])
          changeEntity(0, "b", 5)
          expect(notifications).toEqual(["sub1"])
        })
        describe("after getting a nonexistent key", () => {
          beforeEach(() => {
            expect(index.tryGet("b")).toBe(null)
          })
          it("should not have notified", () => {
            expect(notifications).toEqual([])
          })
          it("should notify when adding an element to that key", () => {
            addEntity(2)
            expect(notifications).toEqual(["sub1"])
          })
        })
      })
    })
  })
})
