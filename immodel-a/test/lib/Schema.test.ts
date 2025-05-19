import * as imm from "@lib/Schema"
import {describe, it, beforeEach} from "node:test"
import assert from "node:assert"

export function tests() {
  describe("Schema", () => {
    describe("string", () => {
      it("should define a string type", () => {
        const t1 = imm.entity({
          name: imm.string().optional(),
          age: imm.number(),
          done: imm.boolean().nullable(),
        })

        const e1: imm.infer<typeof t1> = {
          //          name: null, //"abc",
          age: 14,
          done: null,
        }

        //        const s1 = imm.string()
        //        const s2:imm.infer<typeof s1> = "123"
      })
    })
  })
}
