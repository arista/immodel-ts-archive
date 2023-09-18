import {TestIndexes as T} from "@lib/index"

describe("Basic Index Operations", () => {
  let model!: T.Model
  let E1Entities!: T.entities.E1Entities
  beforeEach(() => {
    model = T.createModel({})
    E1Entities = model.entities.E1
  })

  describe("with several entities added", () => {
    let e!: Array<T.entities.E1>
    beforeEach(() => {
      const constructProps: Array<T.entities.E1ConstructProps> = [
        {name: "a", age: 12},
        {name: "c", age: 10},
        {name: "f", age: 16},
        {name: "g", age: 9},
      ]
      e = []
      for (const p of constructProps) {
        e.push(E1Entities.add(p))
      }
    })

    describe("HashSet", () => {
      it("should have the expected count", () => {
        expect(E1Entities.allSet.count).toBe(4)
      })
    })

    describe("UnsortedList", () => {
      it("should have the expected count", () => {
        expect(E1Entities.allList.count).toBe(4)
      })
    })

    describe("UniqueHashMap", () => {
      it("should have the expected count", () => {
        expect(E1Entities.byName.count).toBe(4)
      })
      describe("tryGet", () => {
        it("should return the entities", () => {
          expect(E1Entities.byName.tryGet("a")).toBe(e[0])
          expect(E1Entities.byName.tryGet("c")).toBe(e[1])
          expect(E1Entities.byName.tryGet("f")).toBe(e[2])
          expect(E1Entities.byName.tryGet("g")).toBe(e[3])
        })
        it("should return null if not found", () => {
          expect(E1Entities.byName.tryGet("x")).toBe(null)
        })
      })
      describe("get", () => {
        it("should return the entities", () => {
          expect(E1Entities.byName.get("a")).toBe(e[0])
          expect(E1Entities.byName.get("c")).toBe(e[1])
          expect(E1Entities.byName.get("f")).toBe(e[2])
          expect(E1Entities.byName.get("g")).toBe(e[3])
        })
        it("should error if not found", () => {
          expect(() => E1Entities.byName.get("x")).toThrow(
            new Error(`Assertion failed - value is not expected to be null`)
          )
        })
      })
      describe("hasKey", () => {
        it("should return true for the keys", () => {
          expect(E1Entities.byName.hasKey("a")).toBe(true)
          expect(E1Entities.byName.hasKey("c")).toBe(true)
          expect(E1Entities.byName.hasKey("f")).toBe(true)
          expect(E1Entities.byName.hasKey("g")).toBe(true)
        })
        it("should return false if key not found", () => {
          expect(E1Entities.byName.hasKey("x")).toBe(false)
        })
      })
      it("should error if adding a new element with the same key", () => {
        expect(() => E1Entities.add({name: "c", age: 4})).toThrow(
          new Error(`Uniqueness constraint violated`)
        )
      })
    })

    describe("UniqueSortedList", () => {
      it("should have the expected count", () => {
        expect(E1Entities.byAge.count).toBe(4)
      })
      describe("tryGet", () => {
        it("should return the entities", () => {
          expect(E1Entities.byAge.tryGet(12)).toBe(e[0])
          expect(E1Entities.byAge.tryGet(10)).toBe(e[1])
          expect(E1Entities.byAge.tryGet(16)).toBe(e[2])
          expect(E1Entities.byAge.tryGet(9)).toBe(e[3])
        })
        it("should return null if not found", () => {
          expect(E1Entities.byAge.tryGet(-1)).toBe(null)
        })
      })
      describe("get", () => {
        it("should return the entities", () => {
          expect(E1Entities.byAge.get(12)).toBe(e[0])
          expect(E1Entities.byAge.get(10)).toBe(e[1])
          expect(E1Entities.byAge.get(16)).toBe(e[2])
          expect(E1Entities.byAge.get(9)).toBe(e[3])
        })
        it("should error if not found", () => {
          expect(() => E1Entities.byAge.get(-1)).toThrow(
            new Error(`Assertion failed - value is not expected to be null`)
          )
        })
      })
      describe("hasKey", () => {
        it("should return true for the keys", () => {
          expect(E1Entities.byAge.hasKey(12)).toBe(true)
          expect(E1Entities.byAge.hasKey(10)).toBe(true)
          expect(E1Entities.byAge.hasKey(16)).toBe(true)
          expect(E1Entities.byAge.hasKey(9)).toBe(true)
        })
        it("should return false if key not found", () => {
          expect(E1Entities.byAge.hasKey(-1)).toBe(false)
        })
      })
      it("should error if adding a new element with the same key", () => {
        expect(() => E1Entities.add({name: "x", age: 10})).toThrow(
          new Error(`Uniqueness constraint violated`)
        )
      })
    })

    describe("UniqueSortedBTree", () => {
      // FIXME - implement this
    })

    describe("ManyHashMap", () => {
      // FIXME - implement this
    })

    describe("ManySortedList", () => {
      // FIXME - implement this
    })

    describe("ManySortedBTree", () => {
      // FIXME - implement this
    })
  })
})
