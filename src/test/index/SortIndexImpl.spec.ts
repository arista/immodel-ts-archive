import {
  SortIndex,
  IndexMutations,
  SortIndexConfig,
  Integer,
  compareIntegersNullFirst,
  createSortIndex,
} from "@lib/index/packageIndex"
import {DependencyTrackerImpl} from "./DependencyTrackerImpl"
import {notNull} from "@lib/index/notNull"

describe("SortIndexImpl", () => {
  class Entity {
    constructor(public value: Integer | null) {}
  }
  type IKey = Integer
  type Key = IKey | null

  let index!: SortIndex<Entity, IKey>
  let mutableIndex!: IndexMutations<Entity, Key>
  let notifications!: Array<string>
  beforeEach(() => {
    notifications = []
    const dependencyTracker = new DependencyTrackerImpl(() =>
      notifications.push("sub1")
    )
    const config: SortIndexConfig<Key, IKey> = {
      name: "Index1",
      isIndexable: (k: Key) => k != null,
      toIndexableKey: (k: Key) => {
        return notNull(k)
      },
      keysEqual: (k1: Key, k2: Key) => k1 === k2,
      compare: compareIntegersNullFirst,
      dependencyTracker,
    }

    const ix = createSortIndex<Entity, Key, IKey>(config)
    index = ix
    mutableIndex = ix
  })

  let entities!: Array<Entity>
  beforeEach(
    () =>
      (entities = [
        new Entity(3),
        new Entity(1),
        new Entity(5),
        new Entity(-1),
        new Entity(2),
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
    let i = 0
    for (const val of index.all) {
      const expval = expected[i++]
      expect(val).toBe(expval)
    }
    const a = index.toArray()
    expect(a).toEqual(expected)
    // Modifying the array shouldn't affect the index
    a.push(new Entity(5))
    expect(a).not.toEqual(index.toArray())
  }

  describe("With no elements", () => {
    it("should have the expected values", () => {
      checkValues([])
      expect(index.first).toBe(null)
      expect(index.last).toBe(null)
      expect(index.toArray()).toEqual([])
      expect(Array.from(index.all)).toEqual([])
      expect(Array.from(index.range({reverse: true}))).toEqual([])
      expect(Array.from(index.range({lt: 5}))).toEqual([])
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
  })
  describe("With one element added", () => {
    beforeEach(() => {
      expect(addEntity(0)).toEqual(1)
    })
    it("should have the expected values", () => {
      checkValues([entities[0]])
    })
    it("should not add the same element again", () => {
      expect(addEntity(0)).toEqual(0)
      checkValues([entities[0]])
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
        expect(changeEntity(2, -2)).toBe(0)
        expected.splice(4, 1)
        expected.splice(0, 0, entities[2])
      })
      it("should have the expected values", () => {
        checkValues(expected)
      })
    })
    describe("changing a value to the same value", () => {
      beforeEach(() => {
        expect(changeEntity(4, 2)).toBe(0)
      })
      it("should not change the index", () => {
        checkValues(expected)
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
        expect(changeEntity(5, 4)).toBe(1)
        expected.splice(4, 0, e)
      })
      it("should effectively add the value", () => {
        checkValues(expected)
      })
    })
    describe("changing a value to a new value that doesn't move it in the array", () => {
      beforeEach(() => {
        expect(changeEntity(2, 4)).toBe(0)
      })
      it("should have the expected values", () => {
        checkValues(expected)
      })
    })

    describe("SortIndex methods", () => {
      it("should implement first", () => {
        expect(index.first).toBe(expected[0])
      })
      it("should implement last", () => {
        expect(index.last).toBe(expected[4])
      })
      it("should implement all", () => {
        expect(Array.from(index.all)).toEqual(expected)
      })
      it("should implement range", () => {
        expect(Array.from(index.range({reverse: true}))).toEqual([
          expected[4],
          expected[3],
          expected[2],
          expected[1],
          expected[0],
        ])
        expect(Array.from(index.range({ge: 1, lt: 5}))).toEqual([
          expected[1],
          expected[2],
          expected[3],
        ])
      })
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
    describe("after getting an element", () => {
      it("should notify on change", () => {
        expect(index.first).toBe(entities[0])
        addEntity(1)
        expect(notifications).toEqual(["sub1"])
      })
      it("should notify only once with multiple changes", () => {
        expect(index.first).toBe(entities[0])
        addEntity(1)
        addEntity(2)
        expect(notifications).toEqual(["sub1"])
      })
      it("should notify only once with multiple accesses", () => {
        expect(index.first).toBe(entities[0])
        expect(index.first).toBe(entities[0])
        addEntity(1)
        addEntity(2)
        expect(notifications).toEqual(["sub1"])
      })
      it("should not notify on a change that doesn't reorder the index", () => {
        addEntity(1)
        addEntity(2)
        expect(index.first).toBe(entities[1])
        changeEntity(0, 4)
        expect(notifications).toEqual([])
      })
      it("should notify on a change that does reorder the index", () => {
        addEntity(1)
        addEntity(2)
        expect(index.first).toBe(entities[1])
        changeEntity(0, 6)
        expect(notifications).toEqual(["sub1"])
      })
    })
    describe("after getting as an array", () => {
      it("should notify on change", () => {
        expect(index.toArray()).toEqual([entities[0]])
        addEntity(1)
        expect(notifications).toEqual(["sub1"])
      })
    })
    describe("after getting the count", () => {
      it("should notify on change", () => {
        expect(index.count).toBe(1)
        addEntity(1)
        expect(notifications).toEqual(["sub1"])
      })
      it("should notify only once with multiple changes", () => {
        expect(index.count).toBe(1)
        addEntity(1)
        addEntity(2)
        expect(notifications).toEqual(["sub1"])
      })
      it("should notify only once with multiple accesses", () => {
        expect(index.count).toBe(1)
        addEntity(1)
        addEntity(2)
        expect(notifications).toEqual(["sub1"])
      })
      it("should not notify on a change that doesn't reorder the index", () => {
        addEntity(1)
        addEntity(2)
        expect(index.count).toBe(3)
        changeEntity(0, 4)
        expect(notifications).toEqual([])
      })
      it("should not notify on a change that does reorder the index", () => {
        addEntity(1)
        addEntity(2)
        expect(index.count).toBe(3)
        changeEntity(0, 6)
        expect(notifications).toEqual([])
      })
    })
  })
})
