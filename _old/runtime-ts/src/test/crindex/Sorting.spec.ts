import {Integer} from "@lib/crindex/Integer"
import * as S from "@lib/crindex/Sorting"

describe("Sorting", () => {
  describe("insertionPoint", () => {
    function testInsertionPoint(arr: Array<number>, key: Integer): Integer {
      return S.insertionPoint(
        key,
        arr.length,
        (ix) => arr[ix],
        S.compareIntegersNullFirst
      )
    }
    it("should return 0 for an empty array", () => {
      expect(testInsertionPoint([], 5)).toBe(0)
    })
    it("should return 0 for an array with one element, with key less than element", () => {
      expect(testInsertionPoint([5], 6)).toBe(1)
    })
    it("should return 1 for an array with one element, with key greater than element", () => {
      expect(testInsertionPoint([5], 4)).toBe(0)
    })
    it("should return 0 for an array with one element, with key equal to element", () => {
      expect(testInsertionPoint([5], 5)).toBe(0)
    })
    it("should return the expected insertion points for a larger array", () => {
      const vals = [2, 5, 8, 9, 9, 10, 12, 13]
      const points = []
      for (let i = 0; i < 16; i++) {
        points[i] = testInsertionPoint(vals, i)
      }
      expect(points).toEqual([0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 5, 6, 6, 7, 8, 8])
    })
  })

  // indexOfGT
  describe("indexOfGT", () => {
    function testIndexOfGT(arr: Array<Integer>, key: Integer): Integer | null {
      return S.indexOfGT(
        key,
        arr.length,
        (ix) => arr[ix],
        S.compareIntegersNullFirst
      )
    }
    describe("for an empty array", () => {
      it("should return null", () => {
        const arr: Array<Integer> = []
        expect(testIndexOfGT(arr, 10)).toBe(null)
      })
    })
    describe("for an array with one element", () => {
      it("should return null if there are no matching elements", () => {
        const arr = [20]
        expect(testIndexOfGT(arr, 30)).toBe(null)
      })
      it("should return 0 if found", () => {
        const arr = [20]
        expect(testIndexOfGT(arr, 10)).toBe(0)
      })
    })
    describe("for an array with multiple unique elements", () => {
      const arr = [10, 20, 30, 40, 50, 60, 70]
      it("should return null if not found", () => {
        expect(testIndexOfGT(arr, 70)).toBe(null)
        expect(testIndexOfGT(arr, 80)).toBe(null)
      })
      it("should return the index if found", () => {
        expect(testIndexOfGT(arr, 40)).toBe(4)
        expect(testIndexOfGT(arr, 45)).toBe(4)
      })
    })
    describe("for an array with multiple non-unique elements", () => {
      const arr = [10, 20, 30, 30, 30, 30, 40, 50, 50, 50, 50, 60, 70]
      it("should return null if not found", () => {
        expect(testIndexOfGT(arr, 70)).toBe(null)
      })
      it("should return the index for various values", () => {
        expect(testIndexOfGT(arr, 0)).toBe(0)
        expect(testIndexOfGT(arr, 5)).toBe(0)
        expect(testIndexOfGT(arr, 10)).toBe(1)
        expect(testIndexOfGT(arr, 15)).toBe(1)
        expect(testIndexOfGT(arr, 20)).toBe(2)
        expect(testIndexOfGT(arr, 25)).toBe(2)
        expect(testIndexOfGT(arr, 30)).toBe(6)
        expect(testIndexOfGT(arr, 35)).toBe(6)
        expect(testIndexOfGT(arr, 40)).toBe(7)
        expect(testIndexOfGT(arr, 45)).toBe(7)
        expect(testIndexOfGT(arr, 50)).toBe(11)
        expect(testIndexOfGT(arr, 55)).toBe(11)
        expect(testIndexOfGT(arr, 60)).toBe(12)
        expect(testIndexOfGT(arr, 65)).toBe(12)
      })
    })
  })

  // indexOfGE
  describe("indexOfGE", () => {
    function testIndexOfGE(arr: Array<Integer>, key: Integer): Integer | null {
      return S.indexOfGE(
        key,
        arr.length,
        (ix) => arr[ix],
        S.compareIntegersNullFirst
      )
    }
    describe("for an empty array", () => {
      it("should return null", () => {
        const arr: Array<Integer> = []
        expect(testIndexOfGE(arr, 10)).toBe(null)
      })
    })
    describe("for an array with one element", () => {
      it("should return null if there are no matching elements", () => {
        const arr = [20]
        expect(testIndexOfGE(arr, 30)).toBe(null)
      })
      it("should return 0 if found", () => {
        const arr = [20]
        expect(testIndexOfGE(arr, 20)).toBe(0)
        expect(testIndexOfGE(arr, 10)).toBe(0)
      })
    })
    describe("for an array with multiple unique elements", () => {
      const arr = [10, 20, 30, 40, 50, 60, 70]
      it("should return null if not found", () => {
        expect(testIndexOfGE(arr, 80)).toBe(null)
      })
      it("should return the index if found", () => {
        expect(testIndexOfGE(arr, 5)).toBe(0)
        expect(testIndexOfGE(arr, 10)).toBe(0)
        expect(testIndexOfGE(arr, 40)).toBe(3)
        expect(testIndexOfGE(arr, 45)).toBe(4)
        expect(testIndexOfGE(arr, 70)).toBe(6)
      })
    })
    describe("for an array with multiple non-unique elements", () => {
      const arr = [10, 20, 30, 30, 30, 30, 40, 50, 50, 50, 50, 60, 70]
      it("should return null if not found", () => {
        expect(testIndexOfGE(arr, 75)).toBe(null)
      })
      it("should return the index for various values", () => {
        expect(testIndexOfGE(arr, 0)).toBe(0)
        expect(testIndexOfGE(arr, 5)).toBe(0)
        expect(testIndexOfGE(arr, 10)).toBe(0)
        expect(testIndexOfGE(arr, 15)).toBe(1)
        expect(testIndexOfGE(arr, 20)).toBe(1)
        expect(testIndexOfGE(arr, 25)).toBe(2)
        expect(testIndexOfGE(arr, 30)).toBe(2)
        expect(testIndexOfGE(arr, 35)).toBe(6)
        expect(testIndexOfGE(arr, 40)).toBe(6)
        expect(testIndexOfGE(arr, 45)).toBe(7)
        expect(testIndexOfGE(arr, 50)).toBe(7)
        expect(testIndexOfGE(arr, 55)).toBe(11)
        expect(testIndexOfGE(arr, 60)).toBe(11)
        expect(testIndexOfGE(arr, 65)).toBe(12)
        expect(testIndexOfGE(arr, 70)).toBe(12)
      })
    })
  })

  // indexOfLT
  describe("indexOfLT", () => {
    function testIndexOfLT(arr: Array<Integer>, key: Integer): Integer | null {
      return S.indexOfLT(
        key,
        arr.length,
        (ix) => arr[ix],
        S.compareIntegersNullFirst
      )
    }
    describe("for an empty array", () => {
      it("should return null", () => {
        const arr: Array<Integer> = []
        expect(testIndexOfLT(arr, 10)).toBe(null)
      })
    })
    describe("for an array with one element", () => {
      it("should return null if there are no matching elements", () => {
        const arr = [20]
        expect(testIndexOfLT(arr, 10)).toBe(null)
      })
      it("should return 0 if found", () => {
        const arr = [20]
        expect(testIndexOfLT(arr, 30)).toBe(0)
      })
    })
    describe("for an array with multiple unique elements", () => {
      const arr = [10, 20, 30, 40, 50, 60, 70]
      it("should return null if not found", () => {
        expect(testIndexOfLT(arr, 10)).toBe(null)
        expect(testIndexOfLT(arr, 5)).toBe(null)
      })
      it("should return the index if found", () => {
        expect(testIndexOfLT(arr, 15)).toBe(0)
        expect(testIndexOfLT(arr, 75)).toBe(6)
        expect(testIndexOfLT(arr, 40)).toBe(2)
      })
    })
    describe("for an array with multiple non-unique elements", () => {
      const arr = [10, 20, 30, 30, 30, 30, 40, 50, 50, 50, 50, 60, 70]
      it("should return null if not found", () => {
        expect(testIndexOfLT(arr, 10)).toBe(null)
      })
      it("should return the index for various values", () => {
        expect(testIndexOfLT(arr, 15)).toBe(0)
        expect(testIndexOfLT(arr, 20)).toBe(0)
        expect(testIndexOfLT(arr, 25)).toBe(1)
        expect(testIndexOfLT(arr, 30)).toBe(1)
        expect(testIndexOfLT(arr, 35)).toBe(5)
        expect(testIndexOfLT(arr, 40)).toBe(5)
        expect(testIndexOfLT(arr, 45)).toBe(6)
        expect(testIndexOfLT(arr, 50)).toBe(6)
        expect(testIndexOfLT(arr, 55)).toBe(10)
        expect(testIndexOfLT(arr, 60)).toBe(10)
        expect(testIndexOfLT(arr, 65)).toBe(11)
        expect(testIndexOfLT(arr, 70)).toBe(11)
        expect(testIndexOfLT(arr, 75)).toBe(12)
      })
    })
  })

  // indexOfLE
  describe("indexOfLE", () => {
    function testIndexOfLE(arr: Array<Integer>, key: Integer): Integer | null {
      return S.indexOfLE(
        key,
        arr.length,
        (ix) => arr[ix],
        S.compareIntegersNullFirst
      )
    }
    describe("for an empty array", () => {
      it("should return null", () => {
        const arr: Array<Integer> = []
        expect(testIndexOfLE(arr, 10)).toBe(null)
      })
    })
    describe("for an array with one element", () => {
      it("should return null if there are no matching elements", () => {
        const arr = [20]
        expect(testIndexOfLE(arr, 10)).toBe(null)
      })
      it("should return 0 if found", () => {
        const arr = [20]
        expect(testIndexOfLE(arr, 20)).toBe(0)
        expect(testIndexOfLE(arr, 30)).toBe(0)
      })
    })
    describe("for an array with multiple unique elements", () => {
      const arr = [10, 20, 30, 40, 50, 60, 70]
      it("should return null if not found", () => {
        expect(testIndexOfLE(arr, 5)).toBe(null)
      })
      it("should return the index if found", () => {
        expect(testIndexOfLE(arr, 10)).toBe(0)
        expect(testIndexOfLE(arr, 15)).toBe(0)
        expect(testIndexOfLE(arr, 70)).toBe(6)
        expect(testIndexOfLE(arr, 75)).toBe(6)
        expect(testIndexOfLE(arr, 40)).toBe(3)
        expect(testIndexOfLE(arr, 45)).toBe(3)
      })
    })
    describe("for an array with multiple non-unique elements", () => {
      const arr = [10, 20, 30, 30, 30, 30, 40, 50, 50, 50, 50, 60, 70]
      it("should return null if not found", () => {
        expect(testIndexOfLE(arr, 5)).toBe(null)
      })
      it("should return the index for various values", () => {
        expect(testIndexOfLE(arr, 10)).toBe(0)
        expect(testIndexOfLE(arr, 15)).toBe(0)
        expect(testIndexOfLE(arr, 20)).toBe(1)
        expect(testIndexOfLE(arr, 25)).toBe(1)
        expect(testIndexOfLE(arr, 30)).toBe(5)
        expect(testIndexOfLE(arr, 35)).toBe(5)
        expect(testIndexOfLE(arr, 40)).toBe(6)
        expect(testIndexOfLE(arr, 45)).toBe(6)
        expect(testIndexOfLE(arr, 50)).toBe(10)
        expect(testIndexOfLE(arr, 55)).toBe(10)
        expect(testIndexOfLE(arr, 60)).toBe(11)
        expect(testIndexOfLE(arr, 65)).toBe(11)
        expect(testIndexOfLE(arr, 70)).toBe(12)
        expect(testIndexOfLE(arr, 75)).toBe(12)
      })
    })
  })

  describe("compareIntegers", () => {
    it("should handle non-null values as expected", () => {
      expect(S.compareIntegers(1, 2)).toBe(S.SortKeyOrdering.KEY1_BEFORE_KEY2)
      expect(S.compareIntegers(2, 1)).toBe(S.SortKeyOrdering.KEY1_AFTER_KEY2)
      expect(S.compareIntegers(2, 2)).toBe(S.SortKeyOrdering.KEY1_EQUALS_KEY2)
    })
  })
  describe("compareIntegersNullFirst", () => {
    it("should handle null values as expected", () => {
      expect(S.compareIntegersNullFirst(null, null)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
      expect(S.compareIntegersNullFirst(null, 3)).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
      expect(S.compareIntegersNullFirst(3, null)).toBe(
        S.SortKeyOrdering.KEY1_AFTER_KEY2
      )
    })
    it("should handle non-null values as expected", () => {
      expect(S.compareIntegersNullFirst(1, 2)).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
      expect(S.compareIntegersNullFirst(2, 1)).toBe(
        S.SortKeyOrdering.KEY1_AFTER_KEY2
      )
      expect(S.compareIntegersNullFirst(2, 2)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
    })
  })
  describe("compareIntegersNullLast", () => {
    it("should handle null values as expected", () => {
      expect(S.compareIntegersNullLast(null, null)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
      expect(S.compareIntegersNullLast(null, 3)).toBe(
        S.SortKeyOrdering.KEY1_AFTER_KEY2
      )
      expect(S.compareIntegersNullLast(3, null)).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
    })
    it("should handle non-null values as expected", () => {
      expect(S.compareIntegersNullLast(1, 2)).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
      expect(S.compareIntegersNullLast(2, 1)).toBe(
        S.SortKeyOrdering.KEY1_AFTER_KEY2
      )
      expect(S.compareIntegersNullLast(2, 2)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
    })
  })
  describe("compareNumbers", () => {
    it("should handle non-null values as expected", () => {
      expect(S.compareNumbers(1.5, 2.5)).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
      expect(S.compareNumbers(2.5, 1.5)).toBe(S.SortKeyOrdering.KEY1_AFTER_KEY2)
      expect(S.compareNumbers(2.5, 2.5)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
    })
  })
  describe("compareNumbersNullFirst", () => {
    it("should handle null values as expected", () => {
      expect(S.compareNumbersNullFirst(null, null)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
      expect(S.compareNumbersNullFirst(null, 3)).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
      expect(S.compareNumbersNullFirst(3, null)).toBe(
        S.SortKeyOrdering.KEY1_AFTER_KEY2
      )
    })
    it("should handle non-null values as expected", () => {
      expect(S.compareNumbers(1.5, 2.5)).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
      expect(S.compareNumbers(2.5, 1.5)).toBe(S.SortKeyOrdering.KEY1_AFTER_KEY2)
      expect(S.compareNumbers(2.5, 2.5)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
    })
  })
  describe("compareNumbersNullLast", () => {
    it("should handle null values as expected", () => {
      expect(S.compareNumbersNullLast(null, null)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
      expect(S.compareNumbersNullLast(null, 3)).toBe(
        S.SortKeyOrdering.KEY1_AFTER_KEY2
      )
      expect(S.compareNumbersNullLast(3, null)).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
    })
    it("should handle non-null values as expected", () => {
      expect(S.compareNumbers(1.5, 2.5)).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
      expect(S.compareNumbers(2.5, 1.5)).toBe(S.SortKeyOrdering.KEY1_AFTER_KEY2)
      expect(S.compareNumbers(2.5, 2.5)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
    })
  })
  describe("compareStrings", () => {
    it("should handle non-null values as expected", () => {
      expect(S.compareStrings("a", "b")).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
      expect(S.compareStrings("b", "a")).toBe(S.SortKeyOrdering.KEY1_AFTER_KEY2)
      expect(S.compareStrings("b", "b")).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
    })
  })
  describe("compareStringsNullFirst", () => {
    it("should handle null values as expected", () => {
      expect(S.compareStringsNullFirst(null, null)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
      expect(S.compareStringsNullFirst(null, "c")).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
      expect(S.compareStringsNullFirst("c", null)).toBe(
        S.SortKeyOrdering.KEY1_AFTER_KEY2
      )
    })
    it("should handle non-null values as expected", () => {
      expect(S.compareStringsNullFirst("a", "b")).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
      expect(S.compareStringsNullFirst("b", "a")).toBe(
        S.SortKeyOrdering.KEY1_AFTER_KEY2
      )
      expect(S.compareStringsNullFirst("b", "b")).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
    })
  })
  describe("compareStringsNullLast", () => {
    it("should handle null values as expected", () => {
      expect(S.compareStringsNullLast(null, null)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
      expect(S.compareStringsNullLast(null, "c")).toBe(
        S.SortKeyOrdering.KEY1_AFTER_KEY2
      )
      expect(S.compareStringsNullLast("c", null)).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
    })
    it("should handle non-null values as expected", () => {
      expect(S.compareStringsNullLast("a", "b")).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
      expect(S.compareStringsNullLast("b", "a")).toBe(
        S.SortKeyOrdering.KEY1_AFTER_KEY2
      )
      expect(S.compareStringsNullLast("b", "b")).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
    })
  })

  describe("compareBooleans", () => {
    it("should handle non-null values as expected", () => {
      expect(S.compareBooleans(false, true)).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
      expect(S.compareBooleans(true, false)).toBe(
        S.SortKeyOrdering.KEY1_AFTER_KEY2
      )
      expect(S.compareBooleans(true, true)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
      expect(S.compareBooleans(false, false)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
    })
  })
  describe("compareBooleansNullFirst", () => {
    it("should handle null values as expected", () => {
      expect(S.compareBooleansNullFirst(null, null)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
      expect(S.compareBooleansNullFirst(null, false)).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
      expect(S.compareBooleansNullFirst(false, null)).toBe(
        S.SortKeyOrdering.KEY1_AFTER_KEY2
      )
    })
    it("should handle non-null values as expected", () => {
      expect(S.compareBooleans(false, true)).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
      expect(S.compareBooleans(true, false)).toBe(
        S.SortKeyOrdering.KEY1_AFTER_KEY2
      )
      expect(S.compareBooleans(true, true)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
      expect(S.compareBooleans(false, false)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
    })
  })
  describe("compareBooleansNullLast", () => {
    it("should handle null values as expected", () => {
      expect(S.compareBooleansNullLast(null, null)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
      expect(S.compareBooleansNullLast(null, false)).toBe(
        S.SortKeyOrdering.KEY1_AFTER_KEY2
      )
      expect(S.compareBooleansNullLast(false, null)).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
    })
    it("should handle non-null values as expected", () => {
      expect(S.compareBooleans(false, true)).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
      expect(S.compareBooleans(true, false)).toBe(
        S.SortKeyOrdering.KEY1_AFTER_KEY2
      )
      expect(S.compareBooleans(true, true)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
      expect(S.compareBooleans(false, false)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
    })
  })

  describe("compareValues", () => {
    it("should compare booleans", () => {
      expect(S.compareValues(false, true)).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
      expect(S.compareValues(true, false)).toBe(
        S.SortKeyOrdering.KEY1_AFTER_KEY2
      )
      expect(S.compareValues(true, true)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
      expect(S.compareValues(false, false)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
    })
    it("should compare numbers", () => {
      expect(S.compareValues(1.5, 2.5)).toBe(S.SortKeyOrdering.KEY1_BEFORE_KEY2)
      expect(S.compareValues(2.5, 1.5)).toBe(S.SortKeyOrdering.KEY1_AFTER_KEY2)
      expect(S.compareValues(2.5, 2.5)).toBe(S.SortKeyOrdering.KEY1_EQUALS_KEY2)
    })
    it("should compare strings", () => {
      expect(S.compareValues("a", "b")).toBe(S.SortKeyOrdering.KEY1_BEFORE_KEY2)
      expect(S.compareValues("b", "a")).toBe(S.SortKeyOrdering.KEY1_AFTER_KEY2)
      expect(S.compareValues("b", "b")).toBe(S.SortKeyOrdering.KEY1_EQUALS_KEY2)
    })
    it("should compare arrays", () => {
      expect(S.compareValues([1, 2, "d"], [1, 2, "f"])).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
      expect(S.compareValues([1, 3, "d"], [1, 2, "f"])).toBe(
        S.SortKeyOrdering.KEY1_AFTER_KEY2
      )
      expect(S.compareValues([1, 3, "d"], [1, 3, "d"])).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
      expect(S.compareValues([1, 3], [1, 3, "d"])).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
      expect(S.compareValues([1, 3, "d"], [1, 3])).toBe(
        S.SortKeyOrdering.KEY1_AFTER_KEY2
      )
      expect(S.compareValues([], [1, 3])).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
      expect(S.compareValues([1, 3], [])).toBe(
        S.SortKeyOrdering.KEY1_AFTER_KEY2
      )
      expect(S.compareValues([], [])).toBe(S.SortKeyOrdering.KEY1_EQUALS_KEY2)
    })
    describe("should compare across types", () => {
      it("should make arrays first", () => {
        expect(S.compareValues([], false)).toBe(
          S.SortKeyOrdering.KEY1_BEFORE_KEY2
        )
        expect(S.compareValues(false, [])).toBe(
          S.SortKeyOrdering.KEY1_AFTER_KEY2
        )
        expect(S.compareValues([], 0)).toBe(S.SortKeyOrdering.KEY1_BEFORE_KEY2)
        expect(S.compareValues(0, [])).toBe(S.SortKeyOrdering.KEY1_AFTER_KEY2)
        expect(S.compareValues([], "a")).toBe(
          S.SortKeyOrdering.KEY1_BEFORE_KEY2
        )
        expect(S.compareValues("a", [])).toBe(S.SortKeyOrdering.KEY1_AFTER_KEY2)
      })
      it("should make booleans second", () => {
        expect(S.compareValues(false, 0)).toBe(
          S.SortKeyOrdering.KEY1_BEFORE_KEY2
        )
        expect(S.compareValues(0, false)).toBe(
          S.SortKeyOrdering.KEY1_AFTER_KEY2
        )
        expect(S.compareValues(false, "a")).toBe(
          S.SortKeyOrdering.KEY1_BEFORE_KEY2
        )
        expect(S.compareValues("a", false)).toBe(
          S.SortKeyOrdering.KEY1_AFTER_KEY2
        )
      })
      it("should make numbers third", () => {
        expect(S.compareValues(0, "a")).toBe(S.SortKeyOrdering.KEY1_BEFORE_KEY2)
        expect(S.compareValues("a", 0)).toBe(S.SortKeyOrdering.KEY1_AFTER_KEY2)
      })
    })
    it("should compare null last", () => {
      expect(S.compareValues([], null)).toBe(S.SortKeyOrdering.KEY1_BEFORE_KEY2)
      expect(S.compareValues(null, [])).toBe(S.SortKeyOrdering.KEY1_AFTER_KEY2)
      expect(S.compareValues(false, null)).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
      expect(S.compareValues(null, false)).toBe(
        S.SortKeyOrdering.KEY1_AFTER_KEY2
      )
      expect(S.compareValues(0, null)).toBe(S.SortKeyOrdering.KEY1_BEFORE_KEY2)
      expect(S.compareValues(null, 0)).toBe(S.SortKeyOrdering.KEY1_AFTER_KEY2)
      expect(S.compareValues("a", null)).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
      expect(S.compareValues(null, "a")).toBe(S.SortKeyOrdering.KEY1_AFTER_KEY2)
    })
    it("should compare equivalent nulls", () => {
      expect(S.compareValues(null, null)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
      expect(S.compareValues(null, undefined)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
      expect(S.compareValues(undefined, null)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
      expect(S.compareValues(undefined, undefined)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
    })
    it("should throw if comparing bad types", () => {
      const f1 = () => {}
      const o1 = {}
      const s1 = Symbol("")
      expect(() => S.compareValues(f1, f1)).toThrow(
        new Error(
          `Unable to compare value of type "function" - only arrays, booleans, numbers, strings, null, and undefined may be compared`
        )
      )
      expect(() => S.compareValues(o1, o1)).toThrow(
        new Error(
          `Unable to compare value of type "object" - only arrays, booleans, numbers, strings, null, and undefined may be compared`
        )
      )
      expect(() => S.compareValues(s1, s1)).toThrow(
        new Error(
          `Unable to compare value of type "symbol" - only arrays, booleans, numbers, strings, null, and undefined may be compared`
        )
      )
      expect(() => S.compareValues(0, f1)).toThrow(
        new Error(
          `Unable to compare value of type "function" - only arrays, booleans, numbers, strings, null, and undefined may be compared`
        )
      )
      expect(() => S.compareValues(f1, 0)).toThrow(
        new Error(
          `Unable to compare value of type "function" - only arrays, booleans, numbers, strings, null, and undefined may be compared`
        )
      )
      expect(() => S.compareValues(0, o1)).toThrow(
        new Error(
          `Unable to compare value of type "object" - only arrays, booleans, numbers, strings, null, and undefined may be compared`
        )
      )
      expect(() => S.compareValues(o1, 0)).toThrow(
        new Error(
          `Unable to compare value of type "object" - only arrays, booleans, numbers, strings, null, and undefined may be compared`
        )
      )
      expect(() => S.compareValues(0, s1)).toThrow(
        new Error(
          `Unable to compare value of type "symbol" - only arrays, booleans, numbers, strings, null, and undefined may be compared`
        )
      )
      expect(() => S.compareValues(s1, 0)).toThrow(
        new Error(
          `Unable to compare value of type "symbol" - only arrays, booleans, numbers, strings, null, and undefined may be compared`
        )
      )
    })
  })
  describe("compareValuesNullLast", () => {
    it("should compare null last", () => {
      expect(S.compareValuesNullLast([], null)).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
      expect(S.compareValuesNullLast(null, [])).toBe(
        S.SortKeyOrdering.KEY1_AFTER_KEY2
      )
      expect(S.compareValuesNullLast(false, null)).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
      expect(S.compareValuesNullLast(null, false)).toBe(
        S.SortKeyOrdering.KEY1_AFTER_KEY2
      )
      expect(S.compareValuesNullLast(0, null)).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
      expect(S.compareValuesNullLast(null, 0)).toBe(
        S.SortKeyOrdering.KEY1_AFTER_KEY2
      )
      expect(S.compareValuesNullLast("a", null)).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
      expect(S.compareValuesNullLast(null, "a")).toBe(
        S.SortKeyOrdering.KEY1_AFTER_KEY2
      )
    })
    it("should compare equivalent nulls", () => {
      expect(S.compareValuesNullLast(null, null)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
      expect(S.compareValuesNullLast(null, undefined)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
      expect(S.compareValuesNullLast(undefined, null)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
      expect(S.compareValuesNullLast(undefined, undefined)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
    })
    it("should compare equivalent numbers", () => {
      expect(S.compareValuesNullLast(1, 2)).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
      expect(S.compareValuesNullLast(2, 2)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
      expect(S.compareValuesNullLast(2, 1)).toBe(
        S.SortKeyOrdering.KEY1_AFTER_KEY2
      )
    })
  })
  describe("compareValuesNullFirst", () => {
    it("should compare null last", () => {
      expect(S.compareValuesNullFirst([], null)).toBe(
        S.SortKeyOrdering.KEY1_AFTER_KEY2
      )
      expect(S.compareValuesNullFirst(null, [])).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
      expect(S.compareValuesNullFirst(false, null)).toBe(
        S.SortKeyOrdering.KEY1_AFTER_KEY2
      )
      expect(S.compareValuesNullFirst(null, false)).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
      expect(S.compareValuesNullFirst(0, null)).toBe(
        S.SortKeyOrdering.KEY1_AFTER_KEY2
      )
      expect(S.compareValuesNullFirst(null, 0)).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
      expect(S.compareValuesNullFirst("a", null)).toBe(
        S.SortKeyOrdering.KEY1_AFTER_KEY2
      )
      expect(S.compareValuesNullFirst(null, "a")).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
    })
    it("should compare equivalent nulls", () => {
      expect(S.compareValuesNullFirst(null, null)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
      expect(S.compareValuesNullFirst(null, undefined)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
      expect(S.compareValuesNullFirst(undefined, null)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
      expect(S.compareValuesNullFirst(undefined, undefined)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
    })
    it("should compare equivalent numbers", () => {
      expect(S.compareValuesNullFirst(1, 2)).toBe(
        S.SortKeyOrdering.KEY1_BEFORE_KEY2
      )
      expect(S.compareValuesNullFirst(2, 2)).toBe(
        S.SortKeyOrdering.KEY1_EQUALS_KEY2
      )
      expect(S.compareValuesNullFirst(2, 1)).toBe(
        S.SortKeyOrdering.KEY1_AFTER_KEY2
      )
    })
  })
})
