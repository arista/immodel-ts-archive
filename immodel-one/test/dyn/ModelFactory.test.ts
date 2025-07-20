import {describe, it, beforeEach} from "node:test"
import assert from "node:assert"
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
  })
}
