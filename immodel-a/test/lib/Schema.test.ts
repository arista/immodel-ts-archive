import * as imm from "@lib/Schema"
import {describe, it, beforeEach} from "node:test"
import assert from "node:assert"

export function tests() {
  describe("Schema", () => {
    describe("string", () => {
      it("should define a string type", () => {
        const t1s = imm.entity().properties({
          ids: imm.number(),
        })

        const t1 = imm
          //          .entity(t1s)
          //          .entity()
          .entity({extends: t1s})
          .properties({
            name: imm.string().optional(),
          })
          .properties({
            age: imm.number(),
            done: imm.boolean().nullable(),
          })
          .computed({
            agePlus2: (e) => e.age + 2,
          })
          .indexes({
            byName: imm.uniqueIndex("name"),
          })

        const e1: imm.entityType<typeof t1> = {
          //          name: null, //"abc",
          ids: 19,
          age: 12,
          done: null,
          agePlus2: 8,
        }

        const e1s: imm.entitiesType<typeof t1> = {
          byName: new Set<imm.entityType<typeof t1>>(),
        }

        //        const s1 = imm.string()
        //        const s2:imm.infer<typeof s1> = "123"
      })
    })
  })
}
