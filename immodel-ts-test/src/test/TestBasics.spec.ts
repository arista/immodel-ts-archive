import {TestBasics as T} from "@lib/index"

describe("Basic Model Operations", () => {
  let model!: T.Model
  let E1Entities!: T.entities.E1Entities
  let E2Entities!: T.entities.E2Entities
  let E3Entities!: T.entities.d1.E3Entities
  let E4Entities!: T.entities.d2.E4Entities
  let E5Entities!: T.entities.d2.E5Entities
  beforeEach(() => {
    model = T.createModel({})
    E1Entities = model.entities.E1
    E2Entities = model.entities.E2
    E3Entities = model.entities.d1.E3
    E4Entities = model.entities.d2.E4
    E5Entities = model.entities.d2.E5
  })

  describe("creating entities and calling getters and setters", () => {
    it("should handle setting only required arguments", () => {
      const e1a = E1Entities.add({
        p1: 12,
        p2: "abc",
        p3: true,
      })
      expect(e1a.p1).toBe(12)
      expect(e1a.p2).toBe("abc")
      expect(e1a.p3).toBe(true)
      expect(e1a.p4).toBe(null)
      expect(() => e1a.p5).toThrow(
        new Error(
          `E1.p5 must be set to a non-null value before calling its getter`
        )
      )

      e1a.p3 = false
      e1a.p4 = 71
      e1a.p5 = 19
      expect(e1a.p3).toBe(false)
      expect(e1a.p4).toBe(71)
      expect(e1a.p5).toBe(19)
    })

    it("should treat optional values as null if undefined", () => {
      const e1a = E1Entities.add({
        p1: 12,
        p2: "abc",
        p3: true,
      })
      expect(e1a.p4).toBe(null)
      expect(e1a.p4).not.toBe(undefined)

      const e1b = E1Entities.add({
        p1: 12,
        p2: "abc",
        p3: true,
        p4: undefined,
      })
      expect(e1b.p4).toBe(null)
      expect(e1b.p4).not.toBe(undefined)

      const e1c = E1Entities.add({
        p1: 12,
        p2: "abc",
        p3: true,
        p4: null,
      })
      expect(e1c.p4).toBe(null)
      expect(e1c.p4).not.toBe(undefined)
    })

    it("should handle properties in subclasses and across domains", () => {
      const e1 = E1Entities.add({
        p1: 12,
        p2: "abc",
        p3: true,
        p4: -6,
        p5: -8,
      })
      const e2 = E2Entities.add({
        p1: 12,
        p2: "abc",
        p3: true,
        p4: -6,
        p5: -8,
        p6: "ab",
      })
      const e3 = E3Entities.add({
        p1: 12,
        p2: "abc",
        p3: true,
        p4: -6,
        p5: -8,
        p6: "ab",
        p7: "cd",
      })
      const e4 = E4Entities.add({
        p1: 12,
        p2: "abc",
        p3: true,
        p4: -6,
        p5: -8,
        p6: "ab",
        p7: "cd",
        p8: "ef",
      })
      const e5 = E5Entities.add({
        p1: 12,
        p2: "abc",
        p3: true,
        p4: -6,
        p5: -8,
        p6: "ab",
        p7: "cd",
        p8: "ef",
        p9: "gh",
      })
      e5.p3 = false
      expect(e5.p3).toBe(false)
      e5.p9 = "ij"
      expect(e5.p9).toBe("ij")
    })
  })
})
