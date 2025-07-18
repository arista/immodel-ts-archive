import {buildSchema} from "../../src/lib/SchemaBuilder"

const schema = buildSchema((imm) =>
  imm.entities({
    BasicProperties1: imm.entity({
      s1: imm.string(),
      b1: imm.boolean(),
      n1: imm.number(),
      d1: imm.date(),
    }),
  })
)

export default schema
