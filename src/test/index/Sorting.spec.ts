import {Integer} from "@lib/index/Integer"
import * as S from "@lib/index/Sorting"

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

  describe("searchRangeToArrayIterator", () => {
    const vals = [2, 5, 5, 8, 9, 9, 10, 12, 12, 13, 18]
    function test(range: S.SearchRange<Integer>, expected: Array<Integer>) {
      const iter = S.searchRangeToArrayIterator(
        range,
        vals.length,
        (i) => vals[i],
        (i) => vals[i],
        S.compareIntegersNullFirst
      )
      expect(Array.from(iter)).toEqual(expected)
    }

    it("should return the expected results", () => {
      test({}, [2, 5, 5, 8, 9, 9, 10, 12, 12, 13, 18])

      // gt/ge
      test({gt: 5}, [8, 9, 9, 10, 12, 12, 13, 18])
      test({ge: 5}, [5, 5, 8, 9, 9, 10, 12, 12, 13, 18])
      test({gt: -1}, [2, 5, 5, 8, 9, 9, 10, 12, 12, 13, 18])
      test({ge: -1}, [2, 5, 5, 8, 9, 9, 10, 12, 12, 13, 18])
      test({gt: 18}, [])
      test({ge: 19}, [])

      // lt/le
      test({lt: 12}, [2, 5, 5, 8, 9, 9, 10])
      test({le: 12}, [2, 5, 5, 8, 9, 9, 10, 12, 12])
      test({lt: 20}, [2, 5, 5, 8, 9, 9, 10, 12, 12, 13, 18])
      test({le: 20}, [2, 5, 5, 8, 9, 9, 10, 12, 12, 13, 18])
      test({lt: 2}, [])
      test({le: 1}, [])

      // both
      test({gt: 5, lt: 12}, [8, 9, 9, 10])
      test({ge: 5, lt: 12}, [5, 5, 8, 9, 9, 10])
      test({gt: 5, le: 12}, [8, 9, 9, 10, 12, 12])
      test({ge: 5, le: 12}, [5, 5, 8, 9, 9, 10, 12, 12])
      test({ge: -1, le: 20}, [2, 5, 5, 8, 9, 9, 10, 12, 12, 13, 18])
      test({gt: -1, lt: 20}, [2, 5, 5, 8, 9, 9, 10, 12, 12, 13, 18])
      test({gt: 18, lt: 20}, [])
      test({gt: -1, lt: 2}, [])
    })

    it("should return the expected results when reversed", () => {
      test({reverse: true}, [18, 13, 12, 12, 10, 9, 9, 8, 5, 5, 2])

      // gt/ge
      test({reverse: true, gt: 5}, [18, 13, 12, 12, 10, 9, 9, 8])
      test({reverse: true, ge: 5}, [18, 13, 12, 12, 10, 9, 9, 8, 5, 5])
      test({reverse: true, gt: -1}, [18, 13, 12, 12, 10, 9, 9, 8, 5, 5, 2])
      test({reverse: true, ge: -1}, [18, 13, 12, 12, 10, 9, 9, 8, 5, 5, 2])
      test({reverse: true, gt: 18}, [])
      test({reverse: true, ge: 19}, [])

      // lt/le
      test({reverse: true, lt: 12}, [10, 9, 9, 8, 5, 5, 2])
      test({reverse: true, le: 12}, [12, 12, 10, 9, 9, 8, 5, 5, 2])
      test({reverse: true, lt: 20}, [18, 13, 12, 12, 10, 9, 9, 8, 5, 5, 2])
      test({reverse: true, le: 20}, [18, 13, 12, 12, 10, 9, 9, 8, 5, 5, 2])
      test({reverse: true, lt: 2}, [])
      test({reverse: true, le: 1}, [])

      // both
      test({reverse: true, gt: 5, lt: 12}, [10, 9, 9, 8])
      test({reverse: true, ge: 5, lt: 12}, [10, 9, 9, 8, 5, 5])
      test({reverse: true, gt: 5, le: 12}, [12, 12, 10, 9, 9, 8])
      test({reverse: true, ge: 5, le: 12}, [12, 12, 10, 9, 9, 8, 5, 5])
      test(
        {reverse: true, ge: -1, le: 20},
        [18, 13, 12, 12, 10, 9, 9, 8, 5, 5, 2]
      )
      test(
        {reverse: true, gt: -1, lt: 20},
        [18, 13, 12, 12, 10, 9, 9, 8, 5, 5, 2]
      )
      test({reverse: true, gt: 18, lt: 20}, [])
      test({reverse: true, gt: -1, lt: 2}, [])
    })
  })
})
