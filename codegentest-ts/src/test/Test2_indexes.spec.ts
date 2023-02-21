import {Test2 as T} from "@lib/index"

describe("for an entity with no superclasses", () => {
  let model!: T.Model
  beforeEach(() => {
    model = new T.Model()
  })

  describe("sort indexes", () => {
    describe("sort index with one property", () => {
      let E1Entities!: T.E1Entities
      beforeEach(() => {
        E1Entities = model.entities.E1
      })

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
      })

      describe("where the property is nullable", () => {
        let E1aEntities!: T.E1aEntities
        beforeEach(() => {
          E1aEntities = model.entities.E1a
        })

        describe("with a set of entities added", () => {
          let entities!: Array<T.E1a>
          beforeEach(() => {
            entities = [
              E1aEntities.create({s1: "c"}),
              E1aEntities.create({s1: null}),
              E1aEntities.create({s1: "b"}),
              E1aEntities.create({s1: "d"}),
            ]
          })
          it("should sort ignoring nulls", () => {
            {
              const sorted = [...E1aEntities.byS1]
              const expected = [entities[2], entities[0], entities[3]]
              expect(sorted).toEqual(expected)
            }
            {
              entities[1].s1 = "a"
              const sorted = [...E1aEntities.byS1]
              const expected = [
                entities[1],
                entities[2],
                entities[0],
                entities[3],
              ]
              expect(sorted).toEqual(expected)
            }
            {
              entities[0].s1 = null
              const sorted = [...E1aEntities.byS1]
              const expected = [entities[1], entities[2], entities[3]]
              expect(sorted).toEqual(expected)
            }
          })
          it("should sort null first", () => {
            {
              const sorted = [...E1aEntities.byS1a]
              const expected = [
                entities[1],
                entities[2],
                entities[0],
                entities[3],
              ]
              expect(sorted).toEqual(expected)
            }
            {
              entities[1].s1 = "e"
              const sorted = [...E1aEntities.byS1a]
              const expected = [
                entities[2],
                entities[0],
                entities[3],
                entities[1],
              ]
              expect(sorted).toEqual(expected)
            }
            {
              entities[3].s1 = null
              const sorted = [...E1aEntities.byS1a]
              const expected = [
                entities[3],
                entities[2],
                entities[0],
                entities[1],
              ]
              expect(sorted).toEqual(expected)
            }
          })
          it("should sort null last", () => {
            {
              const sorted = [...E1aEntities.byS1b]
              const expected = [
                entities[2],
                entities[0],
                entities[3],
                entities[1],
              ]
              expect(sorted).toEqual(expected)
            }
            {
              entities[1].s1 = "a"
              const sorted = [...E1aEntities.byS1b]
              const expected = [
                entities[1],
                entities[2],
                entities[0],
                entities[3],
              ]
              expect(sorted).toEqual(expected)
            }
            {
              entities[2].s1 = null
              const sorted = [...E1aEntities.byS1b]
              const expected = [
                entities[1],
                entities[0],
                entities[3],
                entities[2],
              ]
              expect(sorted).toEqual(expected)
            }
          })
        })
      })
    })

    describe("sort index with two properties, one descending", () => {
      let E2Entities!: T.E2Entities
      beforeEach(() => {
        E2Entities = model.entities.E2
      })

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
      })

      describe("with handling of null values", () => {
        let E2aEntities!: T.E2aEntities
        beforeEach(() => {
          E2aEntities = model.entities.E2a
        })
        let entities!: Array<T.E2a>
        beforeEach(() => {
          entities = [
            E2aEntities.create({s1: "d", n1: 6}),
            E2aEntities.create({s1: "d", n1: 3}),
            E2aEntities.create({s1: "c", n1: 2}),
            E2aEntities.create({s1: null, n1: 8}),
            E2aEntities.create({s1: "b", n1: null}),
          ]
        })
        it("should sort the indexes as expected", () => {
          {
            const sorted = [...E2aEntities.byS1N1a]
            const expected = [entities[2], entities[1], entities[0]]
            expect(sorted).toEqual(expected)
          }
          {
            const sorted = [...E2aEntities.byS1N1b]
            const expected = [
              entities[3],
              entities[2],
              entities[1],
              entities[0],
            ]
            expect(sorted).toEqual(expected)
          }
          {
            const sorted = [...E2aEntities.byS1N1c]
            const expected = [
              entities[4],
              entities[2],
              entities[1],
              entities[0],
            ]
            expect(sorted).toEqual(expected)
          }
          {
            const sorted = [...E2aEntities.byS1N1d]
            const expected = [
              entities[3],
              entities[4],
              entities[2],
              entities[1],
              entities[0],
            ]
            expect(sorted).toEqual(expected)
          }
        })
        it("should handle changing values", () => {
          entities[2].s1 = null
          entities[2].n1 = null
          entities[4].n1 = 6
          {
            const sorted = [...E2aEntities.byS1N1a]
            const expected = [entities[4], entities[1], entities[0]]
            expect(sorted).toEqual(expected)
          }
          {
            const sorted = [...E2aEntities.byS1N1b]
            const expected = [
              entities[3],
              entities[4],
              entities[1],
              entities[0],
            ]
            expect(sorted).toEqual(expected)
          }
          {
            const sorted = [...E2aEntities.byS1N1c]
            const expected = [entities[4], entities[1], entities[0]]
            expect(sorted).toEqual(expected)
          }
          {
            const sorted = [...E2aEntities.byS1N1d]
            const expected = [
              entities[3],
              entities[2],
              entities[4],
              entities[1],
              entities[0],
            ]
            expect(sorted).toEqual(expected)
          }
        })
      })
    })
  })

  describe("unique mapped indexes", () => {
    let E3Entities!: T.E3Entities
    beforeEach(() => {
      E3Entities = model.entities.E3
    })

    describe("with unsorted keys", () => {
      let entities!: Array<T.E3>
      beforeEach(() => {
        entities = [
          E3Entities.create({s1: "c"}),
          E3Entities.create({s1: "b"}),
          E3Entities.create({s1: "a"}),
          E3Entities.create({s1: null}),
          E3Entities.create({s1: "d"}),
        ]
      })
      it("should index by the keys", () => {
        expect(E3Entities.byS1.get("a")).toBe(entities[2])
        expect(E3Entities.byS1.get("b")).toBe(entities[1])
        expect(E3Entities.byS1.get("c")).toBe(entities[0])
        expect(E3Entities.byS1.get("d")).toBe(entities[4])

        expect(E3Entities.byS1.tryGet("e")).toBe(null)
      })
      it("should have all the keys, even if not in sorted order", () => {
        const s = new Set([...E3Entities.byS1.keys])
        const expected = new Set(["a", "b", "c", "d"])
        expect(s).toEqual(expected)
      })
      it("the sorted index should have the keys mapped in sorted order", () => {
        const s = [...E3Entities.byS1a.sortedKeys]
        const expected = ["a", "b", "c", "d"]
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
    })
  })
})
