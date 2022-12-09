import {
  SortIndex,
  HashIndex,
  IndexMutations,
  UniqueHashIndexConfig,
  Integer,
  compareStringsNullFirst,
  createUniqueHashIndex,
} from "@lib/index/packageIndex"
import {DependencyTrackerImpl} from "./DependencyTrackerImpl"
import {notNull} from "@lib/index/notNull"

describe("UniqueHashIndexImpl", () => {
  class Entity {
    constructor(public value: string | null) {}
  }
  type IKey = string
  type Key = IKey | null

  let config!: UniqueHashIndexConfig<Key, IKey>
  let notifications!: Array<string>
  let index!: HashIndex<IKey, Entity>
  let mutableIndex!: IndexMutations<Entity, Key>
  beforeEach(() => {
    notifications = []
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
      compare: compareStringsNullFirst,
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
    return mutableIndex.add(entities[i], entities[i].value)
  }

  function removeEntity(i: Integer): Integer {
    return mutableIndex.remove(entities[i], entities[i].value)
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
      expect(index.has(notNull(e.value))).toBe(true)
      expect(index.get(notNull(e.value))).toBe(e)
      expect(index.tryGet(notNull(e.value))).toBe(e)
    }
    // Test the sorted keys
    const keys = index.keys
    const keysA = keys.toArray()
    expect(keys.count).toBe(expected.length)
    expect(keysA.length).toBe(expected.length)
    let i = 0
    for (const key of keys.all) {
      const e = expected[i]
      expect(key).toBe(e.value)
      expect(keysA[i]).toBe(e.value)
      i++
    }
    // Make sure modifying the array doesn't change the keys
    keysA.push("aaa")
    expect(keysA.length).not.toBe(keys.count)
  }

  describe("With no elements", () => {
    it("should have the expected values", () => {
      checkValues([])
      const keys = index.keys
      expect(keys.first).toBe(null)
      expect(keys.last).toBe(null)
      expect(keys.toArray()).toEqual([])
      expect(Array.from(keys.all)).toEqual([])
      expect(Array.from(keys.range({reverse: true}))).toEqual([])
      expect(Array.from(keys.range({lt: "abc"}))).toEqual([])
    })
    it("should not add a null value", () => {
      const e = new Entity(null)
      expect(mutableIndex.add(e, e.value)).toBe(0)
      checkValues([])
    })
    it("should not remove an element", () => {
      expect(removeEntity(0)).toBe(0)
      checkValues([])
    })
    it("should not return a value", () => {
      expect(index.has("abc")).toBe(false)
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
      expect(() => mutableIndex.add(new Entity("ghi"), "ghi")).toThrow(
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
      expect(mutableIndex.add(e, e.value)).toBe(1)
      checkValues(expected)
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
        expect(index.keys.first).toBe(expectedKeys[0])
      })
      it("should implement last", () => {
        expect(index.keys.last).toBe(expectedKeys[4])
      })
      it("should implement all", () => {
        expect(Array.from(index.keys.all)).toEqual(expectedKeys)
      })
      it("should implement range", () => {
        expect(Array.from(index.keys.range({reverse: true}))).toEqual([
          expectedKeys[4],
          expectedKeys[3],
          expectedKeys[2],
          expectedKeys[1],
          expectedKeys[0],
        ])
        expect(Array.from(index.keys.range({ge: "def", lt: "tuv"}))).toEqual([
          expectedKeys[1],
          expectedKeys[2],
          expectedKeys[3],
        ])
      })
    })
  })
  describe("With no sorted keys", () => {
    it("should error if attempting to access the keys", () => {
      config.compare = null
      const index = createUniqueHashIndex(config)
      expect(() => index.keys).toThrow(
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
      it("should not include that element in the list of keys", () => {
        expect(index.keys.toArray()).toEqual(["ghi"])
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
      let keys!: SortIndex<string, string>
      beforeEach(() => {
        addEntity(0)
        addEntity(1)
        keys = index.keys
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
