import {describe, it, beforeEach} from "node:test"
import assert from "node:assert"
import {buildSchema} from "../../src/lib/SchemaBuilder"
import {createModelFactory} from "../../src/lib/dyn/ModelFactory"

export async function test() {
  await describe("ModelFactory", async () => {
    const modelFactory = createModelFactory((imm) =>
      imm.entities({
        BasicProperties1: imm.entity({
          s1: imm.string(),
          b1: imm.boolean(),
          n1: imm.number(),
          d1: imm.date(),
        }),
      })
    )

    await describe("basic property assignment, getting, and setting", async () => {
      let model!: any
      beforeEach(async () => {
        model = modelFactory({})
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
      await it("should make sure required properties are set", async () => {
        // FIXME - implement this
      })
      await it("should make sure properties are set to the expected types", async () => {
        // FIXME - implement this
      })
    })
  })
}
