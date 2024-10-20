import {ChainableIterable} from "@lib/crindex/ChainableIterable"
import {ChainableIterableImpl} from "@lib/crindex/ChainableIterableImpl"
import {SortedIterable} from "@lib/crindex/SortedIterable"
import {SortedIterableImpl} from "@lib/crindex/SortedIterableImpl"
import {compareNumbers} from "@lib/crindex/Sorting"

describe("SortedIterableImpl", () => {
  let iter!: SortedIterable<number, number>
  beforeEach(() => {
    const arr = [2, 6, 8, 9, 12, 13, 15, 18, 19]
    iter = new SortedIterableImpl(
      arr.length,
      (i) => arr[i],
      (i) => arr[i],
      compareNumbers
    )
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
      expect([...iter.gt(6).lt(15).ge(6).le(15)]).toEqual([6, 8, 9, 12, 13, 15])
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
