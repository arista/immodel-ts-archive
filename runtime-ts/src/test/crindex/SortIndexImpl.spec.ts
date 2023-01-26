import {
  IndexMutations,
  SortIndexConfig,
  Sorted,
  Integer,
  ItemSetMutations,
  compareIntegersNullFirst,
  createSortIndex,
} from "@lib/index"
import {DependencyTrackerImpl} from "./DependencyTrackerImpl"
import {notNull} from "@lib/crindex/notNull"

describe("SortIndexImpl", () => {
  class Entity {
    constructor(public value: Integer | null) {}
  }
  type IKey = Integer
  type Key = IKey | null

  let index!: Sorted<IKey, Entity> & ItemSetMutations<Entity>
  let mutableIndex!: IndexMutations<Entity, Key>
  let notifications!: Array<string>
  let addCalls!: Array<Entity>
  let removeCalls!: Array<Entity>
  let config!: SortIndexConfig<Key, IKey, Entity>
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
      compare: compareIntegersNullFirst,
      toKey: (e: Entity) => e.value,
      onAdd: (e: Entity) => addCalls.push(e),
      onRemove: (e: Entity) => removeCalls.push(e),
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
    let i = 0
    for (const val of index) {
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
      expect(index.toArray()).toEqual([])
      expect(Array.from(index)).toEqual([])
      expect(Array.from(index.reverse())).toEqual([])
      expect(Array.from(index.lt(5))).toEqual([])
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

    describe("Sorted methods", () => {
      it("should implement first", () => {
        expect(index.first).toBe(expected[0])
      })
      it("should implement all", () => {
        expect(Array.from(index)).toEqual(expected)
      })
      it("should implement range", () => {
        expect(Array.from(index.reverse())).toEqual([
          expected[4],
          expected[3],
          expected[2],
          expected[1],
          expected[0],
        ])
        expect(Array.from(index.ge(1).lt(5))).toEqual([
          expected[1],
          expected[2],
          expected[3],
        ])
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
          expect(index.has(new Entity(7))).toBe(false)
          expect(index.has(new Entity(3))).toBe(false)
          expect(index.has(new Entity(null))).toBe(false)
        })
        it("should error if toKey is not specified", () => {
          delete config.toKey
          expect(() => index.has(new Entity(7))).toThrow(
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
          const e = new Entity(7)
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
          const e = new Entity(7)
          expect(() => index.remove(e)).toThrow(
            new Error(
              `This index has not been configured to handle the remove() call`
            )
          )
        })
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
  describe("SortedIterable methods", () => {
    let iter!: Sorted<number, number> & IndexMutations<number, number>
    beforeEach(() => {
      const arr = [2, 6, 8, 9, 12, 13, 15, 18, 19]
      const config: SortIndexConfig<number, number, number> = {
        name: "Index1",
        isIndexable: (k) => true,
        toIndexableKey: (k) => k,
        keysEqual: (k1, k2) => k1 === k2,
        compare: compareIntegersNullFirst,
      }
      iter = createSortIndex<number, number, number>(config)
      for (const v of arr) {
        iter.addWithKey(v, v)
      }
    })

    describe("lt and lessThan", () => {
      it("should limit appropriately", () => {
        expect([...iter.lt(12)]).toEqual([2, 6, 8, 9])
        expect([...iter.lessThan(12)]).toEqual([2, 6, 8, 9])
      })
      it("should end up with empty iterator", () => {
        expect([...iter.lt(0)]).toEqual([])
        expect([...iter.lessThan(0)]).toEqual([])
      })
    })
    describe("le and lessThanOrEquals", () => {
      it("should limit appropriately", () => {
        expect([...iter.le(12)]).toEqual([2, 6, 8, 9, 12])
        expect([...iter.lessThanOrEquals(12)]).toEqual([2, 6, 8, 9, 12])
      })
      it("should end up with empty iterator", () => {
        expect([...iter.le(0)]).toEqual([])
        expect([...iter.lessThanOrEquals(0)]).toEqual([])
      })
    })
    describe("gt and greaterThan", () => {
      it("should limit appropriately", () => {
        expect([...iter.gt(12)]).toEqual([13, 15, 18, 19])
        expect([...iter.greaterThan(12)]).toEqual([13, 15, 18, 19])
      })
      it("should end up with empty iterator", () => {
        expect([...iter.gt(100)]).toEqual([])
        expect([...iter.greaterThan(100)]).toEqual([])
      })
    })
    describe("ge and greaterThanOrEqual", () => {
      it("should limit appropriately", () => {
        expect([...iter.ge(12)]).toEqual([12, 13, 15, 18, 19])
        expect([...iter.greaterThanOrEquals(12)]).toEqual([12, 13, 15, 18, 19])
      })
      it("should end up with empty iterator", () => {
        expect([...iter.ge(100)]).toEqual([])
        expect([...iter.greaterThanOrEquals(100)]).toEqual([])
      })
    })
    describe("eq", () => {
      it("should limit appropriately", () => {
        expect([...iter.eq(12)]).toEqual([12])
        expect([...iter.equals(12)]).toEqual([12])
      })
      it("should limit to empty", () => {
        expect([...iter.eq(14)]).toEqual([])
        expect([...iter.equals(14)]).toEqual([])
      })
    })
    describe("reverse", () => {
      it("should reverse the values", () => {
        expect([...iter.reverse()]).toEqual([19, 18, 15, 13, 12, 9, 8, 6, 2])
      })
    })
    describe("combinations", () => {
      it("should combine them", () => {
        expect([...iter.gt(6).lt(15)]).toEqual([8, 9, 12, 13])
      })
      it("should combine them with overrides", () => {
        expect([...iter.gt(6).lt(15).ge(6).le(15)]).toEqual([
          6, 8, 9, 12, 13, 15,
        ])
      })
      it("should combine them with overrides and reverse", () => {
        expect([...iter.gt(6).lt(15).ge(6).le(15).reverse()]).toEqual([
          15, 13, 12, 9, 8, 6,
        ])
      })
    })

    // Methods from ChainableIterable
    describe("first", () => {
      it("should return the first element", () => {
        expect(iter.first).toBe(2)
      })
    })
    describe("count", () => {
      it("should return the count", () => {
        expect(iter.count).toBe(9)
      })
      it("should return the count of partial", () => {
        expect(iter.take(2).count).toBe(2)
      })
      it("should return the count of empty", () => {
        expect(iter.take(0).count).toBe(0)
      })
    })
    describe("isEmpty", () => {
      it("should return false", () => {
        expect(iter.isEmpty).toBe(false)
      })
      it("should return false for partial", () => {
        expect(iter.take(2).isEmpty).toBe(false)
      })
      it("should return true if empty", () => {
        expect(iter.take(0).isEmpty).toBe(true)
      })
    })
    describe("map", () => {
      it("should map the elements", () => {
        expect([...iter.map((e) => e * 2)]).toEqual([
          4, 12, 16, 18, 24, 26, 30, 36, 38,
        ])
      })
    })
    describe("filter", () => {
      it("should filter the elements", () => {
        expect([...iter.filter((e) => e % 2 === 0)]).toEqual([2, 6, 8, 12, 18])
      })
    })
    describe("take", () => {
      it("should take the first elements", () => {
        expect([...iter.take(3)]).toEqual([2, 6, 8])
      })
      it("should take all the elements", () => {
        expect([...iter.take(100)]).toEqual([2, 6, 8, 9, 12, 13, 15, 18, 19])
      })
      it("should no elements", () => {
        expect([...iter.take(0)]).toEqual([])
        expect([...iter.take(-3)]).toEqual([])
      })
    })
    describe("drop", () => {
      it("should skip the first elements", () => {
        expect([...iter.drop(3)]).toEqual([9, 12, 13, 15, 18, 19])
      })
      it("should skip all elements", () => {
        expect([...iter.drop(100)]).toEqual([])
      })
    })
    describe("slice", () => {
      it("should include all the elements", () => {
        expect([...iter.slice(null, null)]).toEqual([
          2, 6, 8, 9, 12, 13, 15, 18, 19,
        ])
      })
      it("should use the lower bound", () => {
        expect([...iter.slice(3, null)]).toEqual([9, 12, 13, 15, 18, 19])
      })
      it("should use the upper bound", () => {
        expect([...iter.slice(null, 7)]).toEqual([2, 6, 8, 9, 12, 13, 15])
      })
      it("should use both bounds", () => {
        expect([...iter.slice(3, 7)]).toEqual([9, 12, 13, 15])
      })
      it("should use crossing bounds", () => {
        expect([...iter.slice(7, 3)]).toEqual([])
        expect([...iter.slice(3, 3)]).toEqual([])
      })
    })
    describe("find", () => {
      it("should return the value", () => {
        expect(iter.find((v) => v * 2 === 24)).toBe(12)
      })
      it("should return null if not found", () => {
        expect(iter.find((v) => v * 2 === 25)).toBe(null)
      })
    })
    describe("includes", () => {
      it("should return true if the value is found", () => {
        expect(iter.includes(15)).toBe(true)
      })
      it("should return null if the value is not found", () => {
        expect(iter.includes(16)).toBe(false)
      })
    })
    describe("any", () => {
      it("should return true if any match", () => {
        expect(iter.any((v) => v * 2 === 24)).toBe(true)
      })
      it("should return null if none match", () => {
        expect(iter.any((v) => v * 2 === 25)).toBe(false)
      })
    })
    describe("every", () => {
      it("should return true if all match", () => {
        expect(iter.every((v) => v > 0)).toBe(true)
      })
      it("should return null if none match", () => {
        expect(iter.every((v) => v < 15)).toBe(false)
      })
    })
    describe("forEach", () => {
      it("should execute for each value", () => {
        let val = ""
        iter.forEach((v) => (val += `(${v})`))
        expect(val).toBe("(2)(6)(8)(9)(12)(13)(15)(18)(19)")
      })
    })
    describe("forEachWithIndex", () => {
      it("should execute for each value", () => {
        let val = ""
        iter.forEachWithIndex((v, ix) => (val += `(${ix}:${v})`))
        expect(val).toBe("(0:2)(1:6)(2:8)(3:9)(4:12)(5:13)(6:15)(7:18)(8:19)")
      })
    })
    describe("join", () => {
      it("should create a string", () => {
        expect(iter.join()).toBe("2,6,8,9,12,13,15,18,19")
      })
      it("should create a string with a different separator", () => {
        expect(iter.join("||")).toBe("2||6||8||9||12||13||15||18||19")
      })
      it("should create an empty string", () => {
        expect(iter.take(0).join()).toBe("")
      })
    })
    describe("reduce", () => {
      it("should run the reducer", () => {
        expect(iter.reduce((a, v) => a + v, 0)).toBe(102)
      })
      it("should run the reducer on empty", () => {
        expect(iter.take(0).reduce((a, v) => a + v, 0)).toBe(0)
      })
    })
    describe("toArray", () => {
      it("should create an array", () => {
        expect(iter.toArray()).toEqual([2, 6, 8, 9, 12, 13, 15, 18, 19])
      })
    })
    describe("toSet", () => {
      it("should create a set", () => {
        const s = iter.toSet()
        expect(s.has(8)).toBe(true)
        expect(s.has(14)).toBe(false)
      })
    })
    describe("toMap", () => {
      it("should create a map", () => {
        const m = iter.toMap(
          (v) => -v,
          (v) => v * 2
        )
        expect(m.get(-9)).toBe(18)
        expect(m.has(-3)).toBe(false)
      })
    })
    describe("chaining", () => {
      it("should chain multiple iterators", () => {
        expect([
          ...iter
            .filter((v) => v % 2 === 0)
            .map((v) => v / 2)
            .drop(2),
        ]).toEqual([4, 6, 9])
      })
    })
  })
})
