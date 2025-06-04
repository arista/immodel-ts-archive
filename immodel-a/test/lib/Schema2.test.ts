import * as imm from "@lib/Schema2"
import * as I from "@lib/IndexTypes"
import {describe, it, beforeEach} from "node:test"
import assert from "node:assert"

export function tests() {
  describe("Schema2", () => {
    describe("entity", () => {
      it("should define an entity type", () => {
        const es1Super = imm.entity().props((p) => ({
          ss1: p.string(),
          id: p.number(),
        }))

        const es1 = imm
          .entity({extends: es1Super})
          .props((p) => ({
            //            s1: p.string({nullable: true}),
            s1: p.string(),
            s2: p.number(),
          }))
          .props((p) => ({
            c1: p.computed((e) => (e.s1 ?? "abc") + (e.s1 ?? "def") + e.ss1),
          }))
          .indexes((p) => ({
            byS1: p.uniqueIndex(["s1", "s2"]),

            // byS1: p.manyIndex(["s1"], {
            //   subindexes: {
            //     bySs1: p.uniqueIndex("ss1"),
            //   },
            // }),
          }))

        const es2 = imm
          .entity()
          .props((p) => ({
            n1: p.string(),
            n2: p.number(),
            es1: p.hasOne(() => es1, {whose: "s1", equals: "n1"}),
          }))
          .indexes((p) => ({
            byN1: p.uniqueIndex(["n1", "n2"]),
            byN1s: p.manyIndex(["n1", "n2"]),
          }))

        const e2: imm.InferClassType<typeof es2>["byN1"] =
          null as any as I.MapIndex<
            imm.InferInstanceType<typeof es2>,
            [string, number],
            imm.InferInstanceType<typeof es2>
          >

        const e22: imm.InferClassType<typeof es2>["byN1s"] =
          null as any as I.MapIndex<
            imm.InferInstanceType<typeof es2>,
            [string, number],
            imm.InferInstanceType<typeof es2>
          >

        //        const e2es1: imm.InferInstanceType<typeof es2>["es1"] = null as any as string

        const r1 = imm.entity().props((p) => ({
          r1v1: p.string(),
          r1v2: p.number(),
        }))

        const r2 = imm.entity().props((p) => ({
          r2v1: p.string(),
          r2v2: p.number(),
          rel1: p.hasOne(() => r1, {
            whose: "r1v1",
            equals: "r2v1",
            required: true,
          }),
        }))

        const r2i1: imm.InferInstanceType<typeof r2>["rel1"] = null as any as {
          r1v1: string
          r1v2: number
        } // | null

        //        const e1: imm.InferIndexKeyType<{s1: {kind: "string", options: {}, flags: {}}, s2: {kind: "number", options: {}, flags: {}}}, ["s1", "s2"]> = null as any as [string, number]

        //        const e1: imm.ExtractIndexKeyPropNames<["abc"]> = null as any as ["abc"]

        // const e1: imm.InferClassType<typeof es1>["byS1"] =
        //   null as any as I.MapIndex<
        //     imm.InferInstanceType<typeof es1>,
        // string,
        //     imm.InferInstanceType<typeof es1>
        //   >

        // const e1: imm.InferClassType<typeof es1>["byS1"] =
        //   null as any as I.MapIndex<
        //     imm.InferInstanceType<typeof es1>,
        //     string[],
        //     {
        //       bySs1: I.MapIndex<
        //         imm.InferInstanceType<typeof es1>,
        //         string,
        //         imm.InferInstanceType<typeof es1>
        //       >
        //     }
        //   >

        //         const es1 = imm.entity({extends: es1Super}).props({
        //           //        const es1 = imm.entity().props({
        //           s1: imm.string({nullable: true}),
        //         }).props({
        // //          c1: imm.computed((e) => e.id + 1),
        //           c1: imm.computed((e) => e.s1),
        //         })

        // const ec1: imm.InferConstructProps<typeof es1> = {
        //   //          ss1: "name",
        //   id: 12,
        //   ss1: "abc",
        //   s1: null,
        //   //          s1: null,
        // }

        //   const t1s = imm.entity().properties({
        //     ids: imm.number(),
        //   })

        //   const t1 = imm
        //     //          .entity(t1s)
        //     //          .entity()
        //     .entity({extends: t1s})
        //     .properties({
        //       name: imm.string().optional(),
        //     })
        //     .properties({
        //       age: imm.number(),
        //       done: imm.boolean().nullable(),
        //     })
        //     .computed({
        //       agePlus2: (e) => e.age + 2,
        //     })
        //     .indexes({
        //       byName: imm.uniqueIndex("name"),
        //     })

        //   const e1: imm.entityType<typeof t1> = {
        //     //          name: null, //"abc",
        //     ids: 19,
        //     age: 12,
        //     done: null,
        //     agePlus2: 8,
        //   }

        //   const e1s: imm.entitiesType<typeof t1> = {
        //     byName: new Set<imm.entityType<typeof t1>>(),
        //   }

        //   //        const s1 = imm.string()
        //   //        const s2:imm.infer<typeof s1> = "123"
      })
    })
  })
}
