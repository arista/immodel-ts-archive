import {Test2 as T} from "@lib/index"

describe("for an entity with no superclasses", () => {
  let model!: T.Model
  let E1Entities!: T.E1Entities
  let E2Entities!: T.E2Entities
  let E3Entities!: T.E3Entities
  beforeEach(() => {
    model = new T.Model()
    E1Entities = model.entities.E1
    E2Entities = model.entities.E2
    E3Entities = model.entities.E3
  })

  describe("sort indexes", () => {
    describe("sort index with one property", () => {
      describe("with a set of entities added", () => {
        let entities!: Array<T.E1>
        beforeEach(() => {
          entities = [
            E1Entities.create({s1: "sfa"}),
            E1Entities.create({s1: "abcd"}),
            E1Entities.create({s1: "abc"}),
            E1Entities.create({s1: "r1"}),
          ]
        })

        it("should put the entities in sorted order", () => {
          const sorted = [...E1Entities.byS1]
          const expected = [entities[2], entities[1], entities[3], entities[0]]
          expect(sorted).toEqual(expected)
        })

        it("re-sort entities after changing values", () => {
          entities[1].s1 = "zzz"
          const sorted = [...E1Entities.byS1]
          const expected = [entities[2], entities[3], entities[0], entities[1]]
          expect(sorted).toEqual(expected)
        })

        it("re-sort entities after changing value to something that sorts the same", () => {
          entities[1].s1 = "abcde"
          const sorted = [...E1Entities.byS1]
          const expected = [entities[2], entities[1], entities[3], entities[0]]
          expect(sorted).toEqual(expected)
        })

        it("re-sort entities after setting the same value", () => {
          entities[1].s1 = "abcd"
          const sorted = [...E1Entities.byS1]
          const expected = [entities[2], entities[1], entities[3], entities[0]]
          expect(sorted).toEqual(expected)
        })

        // FIXME - test for various null value configurations
      })
    })

    describe("sort index with two properties, one descending", () => {
      describe("with a set of entities added", () => {
        let entities!: Array<T.E2>
        beforeEach(() => {
          entities = [
            E2Entities.create({s1: "c", n1: 1}),
            E2Entities.create({s1: "b", n1: 2}),
            E2Entities.create({s1: "c", n1: 3}),
            E2Entities.create({s1: "d", n1: 4}),
          ]
        })

        it("should put the entities in sorted order", () => {
          const sorted = [...E2Entities.byS1N1]
          const expected = [entities[1], entities[2], entities[0], entities[3]]
          expect(sorted).toEqual(expected)
        })

        it("re-sort entities after setting values", () => {
          {
            entities[1].s1 = "d"
            const sorted = [...E2Entities.byS1N1]
            const expected = [
              entities[2],
              entities[0],
              entities[3],
              entities[1],
            ]
            expect(sorted).toEqual(expected)
          }
          {
            entities[1].n1 = 5
            const sorted = [...E2Entities.byS1N1]
            const expected = [
              entities[2],
              entities[0],
              entities[1],
              entities[3],
            ]
            expect(sorted).toEqual(expected)
          }
        })

        // FIXME - test for various null value configurations
      })
    })
  })

  describe("unique mapped indexes", () => {
    describe("with unsorted keys", () => {
      let entities!: Array<T.E3>
      beforeEach(() => {
        entities = [
          E3Entities.create({s1: "c"}),
          E3Entities.create({s1: "b"}),
          E3Entities.create({s1: "a"}),
          E3Entities.create({s1: "d"}),
        ]
      })
      it("should index by the keys", () => {
        expect(E3Entities.byS1.get("a")).toBe(entities[2])
        expect(E3Entities.byS1.get("b")).toBe(entities[1])
        expect(E3Entities.byS1.get("c")).toBe(entities[0])
        expect(E3Entities.byS1.get("d")).toBe(entities[3])

        expect(E3Entities.byS1.tryGet("e")).toBe(null)
      })
      it("should have all the keys, even if not in sorted order", () => {
        const s = new Set([...E3Entities.byS1.keys])
        const expected = new Set(["a", "b", "c", "d"])
        expect(s).toEqual(expected)
      })
      it("should re-index on key change", () => {
        entities[1].s1 = "e"
        expect(E3Entities.byS1.get("e")).toBe(entities[1])
        expect(E3Entities.byS1.tryGet("b")).toBe(null)
      })
      it("should throw on unique key violation", () => {
        expect(() => E3Entities.create({s1: "c"})).toThrow(
          new Error(
            `Unique key violation: attempt to add multiple entities with key "c" to index "null"`
          )
        )
        expect(() => (entities[0].s1 = "a")).toThrow(
          new Error(
            `Unique key violation: attempt to add multiple entities with key "a" to index "null"`
          )
        )
      })

      // FIXME - test for various null value configurations
    })
  })
})
