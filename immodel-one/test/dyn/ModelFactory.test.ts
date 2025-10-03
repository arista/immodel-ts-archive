import {describe, it, beforeEach} from "node:test"
import assert from "node:assert"
import * as TU from "../TestUtils"
import * as TestSchemas from "../TestSchemas"

export async function test() {
  await describe("Using the dynamic model implementation", async () => {
    await testWithSchemas(new TestSchemas.DynamicTestSchemas())
  })
  await describe("Using the codegen model implementation", async () => {
    await testWithSchemas(new TestSchemas.CodegenTestSchemas())
  })
}

export async function testWithSchemas(schemas: TestSchemas.TestSchemas) {
  await describe("basic property assignment, getting, and setting", async () => {
    let model!: TestSchemas.Schema1.Model
    beforeEach(async () => {
      model = schemas.schema1({})
    })
    await it("should handle property constructor and getters", async () => {
      const e1 = model.entities.BasicProperties1.add({
        s1: "string1",
        b1: true,
        n1: 3020,
        d1: new Date(1000000),
      })

      assert.strictEqual(e1.s1, "string1")
      assert.strictEqual(e1.b1, true)
      assert.strictEqual(e1.n1, 3020)
      assert.equal(e1.d1.getTime(), new Date(1000000).getTime())
    })
    await describe("constructor property checking", async () => {
      await it("should make sure required properties are set", async () => {
        assert.throws(
          () =>
            model.entities.BasicProperties1.add({
              b1: true,
              n1: 3020,
              d1: new Date(1000000),
            } as any),
          new Error(
            `Constructor property "BasicProperties1.s1" is expected to be non-null`
          )
        )
        assert.throws(
          () =>
            model.entities.BasicProperties1.add({
              s1: null,
              b1: true,
              n1: 3020,
              d1: new Date(1000000),
            } as any),
          new Error(
            `Constructor property "BasicProperties1.s1" is expected to be non-null`
          )
        )
      })
      await it("should make sure properties are set to the expected types", async () => {
        assert.throws(
          () =>
            model.entities.BasicProperties1.add({
              s1: true,
              b1: true,
              n1: 3020,
              d1: new Date(1000000),
            } as any),
          new Error(
            `Constructor property "BasicProperties1.s1" is expected to be a string`
          )
        )
        assert.throws(
          () =>
            model.entities.BasicProperties1.add({
              s1: "string1",
              b1: "string2",
              n1: 3020,
              d1: new Date(1000000),
            } as any),
          new Error(
            `Constructor property "BasicProperties1.b1" is expected to be a boolean`
          )
        )
        assert.throws(
          () =>
            model.entities.BasicProperties1.add({
              s1: "string1",
              b1: true,
              n1: "abc",
              d1: new Date(1000000),
            } as any),
          new Error(
            `Constructor property "BasicProperties1.n1" is expected to be a number`
          )
        )
        assert.throws(
          () =>
            model.entities.BasicProperties1.add({
              s1: "string1",
              b1: true,
              n1: 3020,
              d1: "abc",
            } as any),
          new Error(
            `Constructor property "BasicProperties1.d1" is expected to be a Date`
          )
        )
      })
      await it("should handle properties marked as orNull", async () => {
        {
          const e1 = model.entities.BasicProperties2a.add({s1: "abc"})
          assert.strictEqual(e1.s1, "abc")
        }
        {
          const e1 = model.entities.BasicProperties2a.add({})
          assert.strictEqual(e1.s1, null)
        }
        {
          const e1 = model.entities.BasicProperties2a.add({s1: null})
          assert.strictEqual(e1.s1, null)
        }
        {
          const e1 = model.entities.BasicProperties2a.add({s1: undefined})
          assert.strictEqual(e1.s1, null)
        }
      })
      await it("should handle properties marked as assertNonNull", async () => {
        {
          const e1 = model.entities.BasicProperties2b.add({s1: "abc"})
          assert.strictEqual(e1.s1, "abc")
        }
        {
          const e1 = model.entities.BasicProperties2b.add({})
          assert.throws(
            () => e1.s1,
            new Error(
              "BasicProperties2b.s1 must be set to a non-null value before calling its getter"
            )
          )
          e1.s1 = "abc"
          assert.strictEqual(e1.s1, "abc")
        }
        {
          const e1 = model.entities.BasicProperties2b.add({s1: null})
          assert.throws(
            () => e1.s1,
            new Error(
              "BasicProperties2b.s1 must be set to a non-null value before calling its getter"
            )
          )
          e1.s1 = "abc"
          assert.strictEqual(e1.s1, "abc")
        }
        {
          const e1 = model.entities.BasicProperties2b.add({s1: undefined})
          assert.throws(
            () => e1.s1,
            new Error(
              "BasicProperties2b.s1 must be set to a non-null value before calling its getter"
            )
          )
          e1.s1 = "abc"
          assert.strictEqual(e1.s1, "abc")
        }
      })
      await it("should make sure properties are set to the expected types", async () => {
        assert.throws(
          () =>
            model.entities.BasicProperties1.add({
              s1: true,
              b1: true,
              n1: 3020,
              d1: new Date(1000000),
            } as any),
          new Error(
            `Constructor property "BasicProperties1.s1" is expected to be a string`
          )
        )
      })
    })
    await describe("Mutable properties", async () => {
      await it("should allow a mutable property to be set", async () => {
        const e1 = model.entities.MutableProperties1.add({
          s1: "str1",
          s2: "str2",
        })
        e1.s2 = "newstr"
        assert.equal(e1.s2, "newstr")
      })
      await it("should throw trying to set an immutable property", async () => {
        const e1 = model.entities.MutableProperties1.add({
          s1: "str1",
          s2: "str2",
        })
        assert.throws(
          () => ((e1 as any).s1 = "newstr"),
          new Error(
            "Cannot assign to property MutableProperties1.s1 since it has not been marked as mutable in the schema"
          )
        )
      })
    })
    await describe("basic indexes", async () => {
      await describe("HashSet", async () => {
        let entities!: TestSchemas.Schema1.entities.Indexes1Entities
        let index!: typeof entities.allHashSet
        beforeEach(async () => {
          entities = model.entities.Indexes1
          index = entities.allHashSet
        })
        await it("should be empty before any entities are added", async () => {
          assert(index.count === 0)
          assert(TU.setsEqual([], index))
        })
        await it("should contain an added entity", async () => {
          const e1 = entities.add({s1: "e1"})
          assert(index.count === 1)
          assert(TU.setsEqual([e1], index))
          assert(index.has(e1))
        })
        await it("should contain two added entities", async () => {
          const e1 = entities.add({s1: "e1"})
          assert(index.has(e1))
          const e2 = entities.add({s1: "e2"})
          assert(index.has(e1))
          assert(index.has(e2))
          assert(e1 !== e2)
          assert(index.count === 2)
          assert(TU.setsEqual([e1, e2], index))
        })
        await it("should remove the entities", async () => {
          const e1 = entities.add({s1: "e1"})
          const e2 = entities.add({s1: "e2"})
          assert(TU.setsEqual([e1, e2], index))
          assert(index.has(e1))
          e1.remove()
          assert(!index.has(e1))
          assert(TU.setsEqual([e2], index))
          assert(index.has(e2))
          e2.remove()
          assert(!index.has(e2))
          assert(TU.setsEqual([], index))
        })
      })
      await describe("ListSet", async () => {
        let entities!: TestSchemas.Schema1.entities.Indexes1Entities
        let index!: typeof entities.allListSet
        beforeEach(async () => {
          entities = model.entities.Indexes1
          index = entities.allListSet
        })
        await it("should be empty before any entities are added", async () => {
          assert(entities.allListSet.count === 0)
          assert.deepEqual([], [...index])
        })
        await it("should contain an added entity", async () => {
          const e1 = entities.add({s1: "e1"})
          assert(entities.allListSet.count === 1)
          assert.deepEqual([e1], [...index])
          assert(entities.allListSet.has(e1))
        })
        await it("should contain two added entities", async () => {
          const e1 = entities.add({s1: "e1"})
          assert(entities.allListSet.has(e1))
          const e2 = entities.add({s1: "e2"})
          assert(entities.allListSet.has(e1))
          assert(entities.allListSet.has(e2))
          assert(e1 !== e2)
          assert(entities.allListSet.count === 2)
          assert.deepEqual([e1, e2], [...index])
        })
        await it("should remove the entities", async () => {
          const e1 = entities.add({s1: "e1"})
          const e2 = entities.add({s1: "e2"})
          assert.deepEqual([e1, e2], [...index])
          assert(entities.allListSet.has(e1))
          e1.remove()
          assert(!entities.allListSet.has(e1))
          assert.deepEqual([e2], [...index])
          assert(entities.allListSet.has(e2))
          e2.remove()
          assert(!entities.allListSet.has(e2))
          assert.deepEqual([], [...index])
        })
        await it("should maintain the insertion order of the entities", async () => {
          const e2 = entities.add({s1: "e2"})
          const e1 = entities.add({s1: "e1"})
          const e4 = entities.add({s1: "e4"})
          const e3 = entities.add({s1: "e3"})
          assert.deepEqual([e2, e1, e4, e3], [...index])
          e1.remove()
          assert.deepEqual([e2, e4, e3], [...index])
          const e5 = entities.add({s1: "e5"})
          assert.deepEqual([e2, e4, e3, e5], [...index])
        })
      })
      await describe("UniqueHashMap", async () => {
        let entities!: TestSchemas.Schema1.entities.Indexes1Entities
        let index!: typeof entities.byS1Unique
        beforeEach(async () => {
          entities = model.entities.Indexes1
          index = entities.byS1Unique
        })
        await it("should be empty before any entities are added", async () => {
          assert(index.count === 0)
          assert(TU.setsEqual([], index))
          assert(TU.setsEqual([], index.keys))
          assert(!index.hasKey("valX"))
        })
        await it("should handle a single entity", async () => {
          assert(!index.hasKey("val1"))

          const e1 = entities.add({s1: "val1"})
          assert(index.count === 1)
          assert(TU.setsEqual([e1], index))
          assert(TU.setsEqual(["val1"], index.keys))
          assert(!index.hasKey("valX"))
          assert(index.hasKey("val1"))
          assert.equal(e1, index.get("val1"))
          assert.equal(e1, index.tryGet("val1"))
        })
        await it("should handle multiple entities added", async () => {
          assert(!index.hasKey("val1"))
          assert(!index.hasKey("val2"))

          const e1 = entities.add({s1: "val1"})
          const e2 = entities.add({s1: "val2"})
          assert(index.count === 2)
          assert(TU.setsEqual([e1, e2], index))
          assert(TU.setsEqual(["val1", "val2"], index.keys))
          assert(!index.hasKey("valX"))
          assert(index.hasKey("val1"))
          assert(index.hasKey("val2"))
          assert.equal(e1, index.get("val1"))
          assert.equal(e1, index.tryGet("val1"))
          assert.equal(e2, index.get("val2"))
          assert.equal(e2, index.tryGet("val2"))
        })
        await it("should handle multiple entities added and removed", async () => {
          const e1 = entities.add({s1: "val1"})
          const e2 = entities.add({s1: "val2"})
          assert(index.count === 2)
          assert(TU.setsEqual([e1, e2], index))

          e1.remove()
          index = entities.byS1Unique
          assert(index.count === 1)
          assert(TU.setsEqual([e2], index))
          assert(TU.setsEqual(["val2"], index.keys))
          assert(!index.hasKey("valX"))
          assert(!index.hasKey("val1"))
          assert(index.hasKey("val2"))
          assert.throws(
            () => index.get("val1"),
            new Error(`Assertion failed - value is not expected to be null`)
          )
          assert.equal(null, index.tryGet("val1"))
          assert.equal(e2, index.get("val2"))
          assert.equal(e2, index.tryGet("val2"))
        })
        // FIXME - handle include null
        // FIXME - handle changing key
        // FIXME - handle removing
        // FIXME - handle get with nonexistent key
      })
    })
  })
}
