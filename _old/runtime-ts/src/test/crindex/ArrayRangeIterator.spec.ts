import {ArrayRangeIterator} from "@lib/crindex/ArrayRangeIterator"
import {Integer} from "@lib/crindex/Integer"

describe("ArrayRangeIterator", () => {
  const arr = [1, 3, 5, 5, 6, 12, 24]
  const rarr = [24, 12, 6, 5, 5, 3, 1]
  let l!: Integer
  let g!: (i: Integer) => Integer
  beforeEach(() => {
    l = arr.length
    g = (i) => arr[i]
  })

  describe("not reversed", () => {
    it("should iterate over all the values if no start/end specified", () => {
      const i = new ArrayRangeIterator(l, g)
      expect(Array.from(i)).toEqual(arr)
    })
    it("should handle start with no end", () => {
      const i = new ArrayRangeIterator(l, g, 3)
      expect(Array.from(i)).toEqual([5, 6, 12, 24])
    })
    it("should handle start too high", () => {
      const i = new ArrayRangeIterator(l, g, 10)
      expect(Array.from(i)).toEqual([])
    })
    it("should handle start too low", () => {
      const i = new ArrayRangeIterator(l, g, -2)
      expect(Array.from(i)).toEqual(arr)
    })
    it("should handle end with no start", () => {
      const i = new ArrayRangeIterator(l, g, null, 4)
      expect(Array.from(i)).toEqual([1, 3, 5, 5, 6])
    })
    it("should handle end too high", () => {
      const i = new ArrayRangeIterator(l, g, null, 10)
      expect(Array.from(i)).toEqual(arr)
    })
    it("should handle end too low", () => {
      const i = new ArrayRangeIterator(l, g, null, -2)
      expect(Array.from(i)).toEqual([])
    })
    it("should handle start and end", () => {
      const i = new ArrayRangeIterator(l, g, 3, 5)
      expect(Array.from(i)).toEqual([5, 6, 12])
    })
  })
  describe("reversed", () => {
    it("should iterate over all the values if no start/end specified", () => {
      const i = new ArrayRangeIterator(l, g, null, null, true)
      expect(Array.from(i)).toEqual(rarr)
    })
    it("should handle start with no end", () => {
      const i = new ArrayRangeIterator(l, g, 3, null, true)
      expect(Array.from(i)).toEqual([5, 5, 3, 1])
    })
    it("should handle start too high", () => {
      const i = new ArrayRangeIterator(l, g, 10, null, true)
      expect(Array.from(i)).toEqual(rarr)
    })
    it("should handle start too low", () => {
      const i = new ArrayRangeIterator(l, g, -2, null, true)
      expect(Array.from(i)).toEqual([])
    })
    it("should handle end with no start", () => {
      const i = new ArrayRangeIterator(l, g, null, 4, true)
      expect(Array.from(i)).toEqual([24, 12, 6])
    })
    it("should handle end too high", () => {
      const i = new ArrayRangeIterator(l, g, null, 10, true)
      expect(Array.from(i)).toEqual([])
    })
    it("should handle end too low", () => {
      const i = new ArrayRangeIterator(l, g, null, -2, true)
      expect(Array.from(i)).toEqual(rarr)
    })
    it("should handle start and end", () => {
      const i = new ArrayRangeIterator(l, g, 5, 3, true)
      expect(Array.from(i)).toEqual([12, 6, 5])
    })
  })
})
