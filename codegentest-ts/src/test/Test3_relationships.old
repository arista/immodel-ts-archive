import {Test1 as T} from "@lib/index"
//import {Test3 as T} from "@lib/index"

describe("relationships", () => {
  /*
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

  describe("with a set of entities", () => {
    let e1s!: Array<T.E1>
    let e2s!: Array<T.E2>
    let e3s!: Array<T.E3>
    beforeEach(() => {
      e1s = [
        E1Entities.create({id: 1}),
        E1Entities.create({id: 2}),
        E1Entities.create({id: 3}),
        E1Entities.create({id: 4}),
      ]
      e2s = [
        E2Entities.create({id: 2, e1id: 1}),
        E2Entities.create({id: 1, e1id: 1}),
        E2Entities.create({id: 3, e1id: 2}),

        E2Entities.create({id: 6, e1id: 4, job: "coach"}),
        E2Entities.create({id: 4, e1id: 4, job: "sales"}),
        E2Entities.create({id: 5, e1id: 4, job: "coach"}),
        E2Entities.create({id: 7, e1id: 4, job: "teacher"}),
      ]
      e3s = [
        E3Entities.create({id: 1, e1id: 2}),
        E3Entities.create({id: 1, e1id: 5}),
      ]
    })
    it("has-many should return the expected items", () => {
      // Unordered
      expect(new Set([...e1s[0].e2s])).toEqual(new Set([e2s[0], e2s[1]]))
      // Ordered by secondary index byId
      expect([...e1s[0].e2s.byId]).toEqual([e2s[1], e2s[0]])

      // With only one item
      expect([...e1s[1].e2s]).toEqual([e2s[2]])
      expect([...e1s[1].e2s.byId]).toEqual([e2s[2]])

      // With no items
      expect([...e1s[2].e2s]).toEqual([])
      expect([...e1s[2].e2s.byId]).toEqual([])
    })
    it("has-many with mapped secondary index", () => {
      expect(new Set([...e1s[3].e2s.byJob.keys])).toEqual(
        new Set(["coach", "sales", "teacher"])
      )
    })
    it("has-one should return the expected item", () => {
      expect(e1s[1].e3).toBe(e3s[0])
      expect(e1s[1].e3a).toBe(e3s[0])

      expect(() => e1s[0].e3).toThrow(
        new Error(
          `key "1" has no associated value.  Use tryGet if this is an intended condition`
        )
      )
      expect(e1s[0].e3a).toBe(null)
    })
    it("belongs-to should return the expected items", () => {
      expect(e2s[0].e1).toBe(e1s[0])
      expect(e2s[1].e1).toBe(e1s[0])
      expect(e2s[2].e1).toBe(e1s[1])

      expect(e3s[0].e1).toBe(e1s[1])
      expect(e3s[0].e1a).toBe(e1s[1])
      expect(() => e3s[1].e1).toThrow(
        new Error(
          `key "5" has no associated value.  Use tryGet if this is an intended condition`
        )
      )
      expect(e3s[1].e1a).toBe(null)
    })
    describe("many index add", () => {
      it("should set the appropriate property when called on top-level relationship", () => {
        expect(e2s[2].e1id).toBe(e1s[1].id)
        e1s[0].e2s.add(e2s[2])
        expect(e2s[2].e1id).toBe(e1s[0].id)
        expect(e2s[2].job).toBe(null)
      })
      it("should set the appropriate property when called on a non-many map secondary index", () => {
        expect(e2s[2].e1id).toBe(e1s[1].id)
        e1s[0].e2s.byId.add(e2s[2])
        expect(e2s[2].e1id).toBe(e1s[0].id)
        expect(e2s[2].job).toBe(null)
      })
      it("should set the appropriate property when called on a many map secondary index", () => {
        expect(e2s[2].e1id).toBe(e1s[1].id)
        e1s[0].e2s.byJob.get("fisherman").add(e2s[2])
        expect(e2s[2].e1id).toBe(e1s[0].id)
        expect(e2s[2].job).toBe("fisherman")
      })
      it("should set the appropriate property when called on a doubly-nested secondary index", () => {
        expect(e2s[2].e1id).toBe(e1s[1].id)
        e1s[0].e2s.byJob.get("fisherman").byId.add(e2s[2])
        expect(e2s[2].e1id).toBe(e1s[0].id)
        expect(e2s[2].job).toBe("fisherman")
      })
    })
  })
*/
})
