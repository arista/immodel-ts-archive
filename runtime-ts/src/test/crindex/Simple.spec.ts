import * as S from "@lib/crindex/Simple"

describe("Simple", () => {
  interface E1 {
    name?: string
    age?: number
    job?: string
  }

  let es!: Array<E1>
  beforeEach(() => {
    es = [
      {name: "joe", age: 12, job: "banker"},
      {name: "mike", age: 19, job: "chef"},
      {name: "lisa", age: 25, job: "consultant"},
      {name: "jada", age: 24, job: "banker"},
    ]
  })

  describe("sortIndex", () => {
    it("should handle adding items", () => {
      const i1 = S.sortIndex((e: E1) => e.name)
      const i2 = S.sortIndex((e: E1) => e.age)
      const indexes = S.indexes([i1, i2])
      indexes.addAll(es)

      expect(i1.toArray()).toEqual([es[3], es[0], es[2], es[1]])
      expect(i2.toArray()).toEqual([es[0], es[1], es[3], es[2]])
    })
    it("should add null values to the end", () => {
      const i1 = S.sortIndex((e: E1) => e.name)
      const i2 = S.sortIndex((e: E1) => e.age)
      const indexes = S.indexes([i1, i2])
      indexes.addAll(es)
      const enull: E1 = {}
      indexes.add(enull)

      expect(i1.toArray()).toEqual([es[3], es[0], es[2], es[1], enull])
      expect(i2.toArray()).toEqual([es[0], es[1], es[3], es[2], enull])
    })
    it("should handle removing items", () => {
      const i1 = S.sortIndex((e: E1) => e.name)
      const i2 = S.sortIndex((e: E1) => e.age)
      const indexes = S.indexes([i1, i2])
      indexes.addAll(es)
      indexes.remove(es[2])

      expect(i1.toArray()).toEqual([es[3], es[0], es[1]])
      expect(i2.toArray()).toEqual([es[0], es[1], es[3]])
    })
    it("should handle updating items", () => {
      const i1 = S.sortIndex((e: E1) => e.name)
      const indexes = S.indexes([i1])
      indexes.addAll(es)

      expect(i1.toArray()).toEqual([es[3], es[0], es[2], es[1]])

      i1.updateObject(es[0], () => (es[0].name = "adam"))

      expect(i1.toArray()).toEqual([es[0], es[3], es[2], es[1]])
    })
  })
  describe("uniqueHashIndex", () => {
    it("should handle adding items", () => {
      const i1 = S.uniqueHashIndex((e: E1) => e.name)
      const indexes = S.indexes([i1])
      indexes.addAll(es)

      expect(i1.tryGet("joe")).toBe(es[0])
      expect(i1.tryGet("mike")).toBe(es[1])
      expect(i1.tryGet("lisa")).toBe(es[2])
      expect(i1.tryGet("jada")).toBe(es[3])
      expect(i1.sortedKeys.toArray()).toEqual(["jada", "joe", "lisa", "mike"])
    })
    it("should not include null items", () => {
      const i1 = S.uniqueHashIndex((e: E1) => e.name)
      const indexes = S.indexes([i1])
      indexes.addAll(es)
      const enull: E1 = {}
      indexes.add(enull)

      expect(i1.sortedKeys.toArray()).toEqual(["jada", "joe", "lisa", "mike"])
      expect(i1.count).toBe(4)
    })
    it("should handle removing items", () => {
      const i1 = S.uniqueHashIndex((e: E1) => e.name)
      const indexes = S.indexes([i1])
      indexes.addAll(es)
      indexes.remove(es[2])

      expect(i1.tryGet("joe")).toBe(es[0])
      expect(i1.tryGet("mike")).toBe(es[1])
      expect(i1.tryGet("lisa")).toBe(null)
      expect(i1.tryGet("jada")).toBe(es[3])
      expect(i1.sortedKeys.toArray()).toEqual(["jada", "joe", "mike"])
    })

    it("should handle updating items", () => {
      const i1 = S.uniqueHashIndex((e: E1) => e.name)
      const indexes = S.indexes([i1])
      indexes.addAll(es)

      i1.updateObject(es[1], () => (es[1].name = "brian"))

      expect(i1.tryGet("joe")).toBe(es[0])
      expect(i1.tryGet("mike")).toBe(null)
      expect(i1.tryGet("brian")).toBe(es[1])
      expect(i1.tryGet("lisa")).toBe(es[2])
      expect(i1.tryGet("jada")).toBe(es[3])
      expect(i1.sortedKeys.toArray()).toEqual(["brian", "jada", "joe", "lisa"])
    })
  })
  describe("manyHashIndex", () => {
    it("should handle adding items", () => {
      const i1 = S.manyHashIndex(
        (e: E1) => e.job,
        () => S.sortIndex((e: E1) => e.age)
      )
      const i2 = S.manyHashIndex(
        (e: E1) => e.job,
        () => S.uniqueHashIndex((e: E1) => e.name)
      )
      const indexes = S.indexes([i1, i2])
      indexes.addAll(es)

      expect(i1.get("banker").toArray()).toEqual([es[0], es[3]])
      expect(i1.get("chef").toArray()).toEqual([es[1]])
      expect(i1.get("consultant").toArray()).toEqual([es[2]])

      expect(i2.get("banker").get("joe")).toBe(es[0])
      expect(i2.get("banker").get("jada")).toBe(es[3])
    })
    it("should handle removing items", () => {
      const i1 = S.manyHashIndex(
        (e: E1) => e.job,
        () => S.sortIndex((e: E1) => e.age)
      )
      const i2 = S.manyHashIndex(
        (e: E1) => e.job,
        () => S.uniqueHashIndex((e: E1) => e.name)
      )
      const indexes = S.indexes([i1, i2])
      indexes.addAll(es)

      indexes.removeAll([es[3], es[2]])

      expect(i1.get("banker").toArray()).toEqual([es[0]])
      expect(i1.get("chef").toArray()).toEqual([es[1]])
      expect(i1.get("consultant").toArray()).toEqual([])

      expect(i2.get("banker").get("joe")).toBe(es[0])
      expect(i2.get("banker").tryGet("jada")).toBe(null)
    })
    it("should handle updating items", () => {
      const i1 = S.manyHashIndex(
        (e: E1) => e.job,
        () => S.sortIndex((e: E1) => e.age)
      )
      const indexes = S.indexes([i1])
      indexes.addAll(es)

      expect(i1.get("banker").toArray()).toEqual([es[0], es[3]])
      expect(i1.get("chef").toArray()).toEqual([es[1]])
      expect(i1.get("consultant").toArray()).toEqual([es[2]])

      i1.updateObject(es[3], () => {
        es[3].job = "chef"
        es[3].age = 29
      })

      expect(i1.get("banker").toArray()).toEqual([es[0]])
      expect(i1.get("chef").toArray()).toEqual([es[1], es[3]])
      expect(i1.get("consultant").toArray()).toEqual([es[2]])
    })
    it("should not include null items", () => {
      const i1 = S.manyHashIndex(
        (e: E1) => e.job,
        () => S.sortIndex((e: E1) => e.age)
      )
      const i2 = S.manyHashIndex(
        (e: E1) => e.job,
        () => S.uniqueHashIndex((e: E1) => e.name)
      )
      const indexes = S.indexes([i1, i2])
      indexes.addAll(es)
      const enull: E1 = {job: "banker"}
      indexes.add(enull)

      expect(i1.get("banker").toArray()).toEqual([es[0], es[3], enull])

      expect(i2.get("banker").get("joe")).toBe(es[0])
      expect(i2.get("banker").get("jada")).toBe(es[3])

      expect(i2.get("banker").sortedKeys.toArray()).toEqual(["jada", "joe"])
    })
  })
  describe("updatingIndexes", () => {
    describe("update", () => {
      it("should update a single entity", () => {
        const i1 = S.manyHashIndex(
          (e: E1) => e.job,
          () => S.sortIndex((e: E1) => e.age)
        )
        const i2 = S.manyHashIndex(
          (e: E1) => e.job,
          () => S.uniqueHashIndex((e: E1) => e.name)
        )
        const indexes = S.indexes([i1, i2])
        indexes.addAll(es)

        expect(i1.get("banker").toArray()).toEqual([es[0], es[3]])
        expect(i1.get("chef").toArray()).toEqual([es[1]])
        expect(i1.get("consultant").toArray()).toEqual([es[2]])

        indexes.update(es[0], () => {
          es[0].job = "consultant"
          es[0].age = 40
        })

        expect(i1.get("banker").toArray()).toEqual([es[3]])
        expect(i1.get("chef").toArray()).toEqual([es[1]])
        expect(i1.get("consultant").toArray()).toEqual([es[2], es[0]])
      })
    })
    describe("updateAll", () => {
      it("should update multiple entities in multiple indexes", () => {
        const i1 = S.manyHashIndex(
          (e: E1) => e.job,
          () => S.sortIndex((e: E1) => e.age)
        )
        const i2 = S.manyHashIndex(
          (e: E1) => e.job,
          () => S.uniqueHashIndex((e: E1) => e.name)
        )
        const indexes = S.indexes([i1, i2])
        indexes.addAll(es)

        expect(i1.get("banker").toArray()).toEqual([es[0], es[3]])
        expect(i1.get("chef").toArray()).toEqual([es[1]])
        expect(i1.get("consultant").toArray()).toEqual([es[2]])

        indexes.updateAll(es, () => {
          es[0].job = "consultant"
          es[1].job = "consultant"
          es[0].age = 40
        })

        expect(i1.get("banker").toArray()).toEqual([es[3]])
        expect(i1.get("chef").toArray()).toEqual([])
        expect(i1.get("consultant").toArray()).toEqual([es[1], es[2], es[0]])
      })
    })
  })
})
