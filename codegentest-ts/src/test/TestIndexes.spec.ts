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

    it("have the expected counts", () => {
      expect(E1Entities.allSet.count).toBe(4)
      expect(E1Entities.allList.count).toBe(4)
      expect(E1Entities.byName.count).toBe(4)
      expect(E1Entities.byAge.count).toBe(4)
      expect(E1Entities.byAgeDesc.count).toBe(4)
    })

    it("should place the items in the HashMap", () => {
      // FIXME - implement this
      /*
      expect(E1Entities.byName.get("a")).toBe(e[0])
      expect(E1Entities.byName.get("c")).toBe(e[1])
      expect(E1Entities.byName.get("f")).toBe(e[2])
      expect(E1Entities.byName.get("g")).toBe(e[3])
      */
    })
  })
})
