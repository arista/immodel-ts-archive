import {Test2 as T} from "@lib/index"

describe("for an entity with no superclasses", () => {
  let model!: T.Model
  let E1Entities!: T.E1Entities
  let E2Entities!: T.E2Entities
  beforeEach(() => {
    model = new T.Model()
    E1Entities = model.entities.E1
    E2Entities = model.entities.E2
  })

  describe("sort indexes", ()=>{
    describe("sort index with one property", ()=>{
      describe("with a set of entities added", ()=>{
        let entities!:Array<T.E1>
          beforeEach(()=>{
            entities = [
              E1Entities.create({s1: "sfa"}),
              E1Entities.create({s1: "abcd"}),
              E1Entities.create({s1: "abc"}),
              E1Entities.create({s1: "r1"}),
            ]
          })

        it("should put the entities in sorted order", ()=>{
          const sorted = [...E1Entities.byS1]
          const expected = [
            entities[2],
            entities[1],
            entities[3],
            entities[0],
          ]
          expect(sorted).toEqual(expected)
        })

        it("re-sort entities after changing values", ()=>{
          entities[1].s1 = "zzz"
          const sorted = [...E1Entities.byS1]
          const expected = [
            entities[2],
            entities[3],
            entities[0],
            entities[1],
          ]
          expect(sorted).toEqual(expected)
        })

        it("re-sort entities after changing value to something that sorts the same", ()=>{
          entities[1].s1 = "abcde"
          const sorted = [...E1Entities.byS1]
          const expected = [
            entities[2],
            entities[1],
            entities[3],
            entities[0],
          ]
          expect(sorted).toEqual(expected)
        })

        it("re-sort entities after setting the same value", ()=>{
          entities[1].s1 = "abcd"
          const sorted = [...E1Entities.byS1]
          const expected = [
            entities[2],
            entities[1],
            entities[3],
            entities[0],
          ]
          expect(sorted).toEqual(expected)
        })
      })
    })

    describe("sort index with two properties, one descending", ()=>{
      describe("with a set of entities added", ()=>{
        let entities!:Array<T.E2>
          beforeEach(()=>{
            entities = [
              E2Entities.create({s1: "c", n1: 1}),
              E2Entities.create({s1: "b", n1: 2}),
              E2Entities.create({s1: "c", n1: 3}),
              E2Entities.create({s1: "d", n1: 4}),
            ]
          })

        it("should put the entities in sorted order", ()=>{
          const sorted = [...E2Entities.byS1N1]
          const expected = [
            entities[1],
            entities[2],
            entities[0],
            entities[3],
          ]
          expect(sorted).toEqual(expected)
        })

        it("re-sort entities after setting values", ()=>{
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
    })
  })
})
