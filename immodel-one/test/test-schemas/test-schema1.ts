import {buildSchema} from "../../src/lib/SchemaBuilder"

const schema = buildSchema((imm) =>
  imm.entities({
    BasicProperties1: imm.entity({
      s1: imm.string(),
      b1: imm.boolean(),
      n1: imm.number(),
      d1: imm.date(),
    }),
    BasicProperties2a: imm.entity({
      s1: imm.string().orNull(),
    }),
    BasicProperties2b: imm.entity({
      s1: imm.string().assertNotNull().mutable(),
    }),
    MutableProperties1: imm.entity({
      s1: imm.string(),
      s2: imm.string().mutable(),
    }),
    Indexes1: imm
      .entity({
        s1: imm.string(),
      })
      .indexes({
        allHashSet: imm.hashSet(),
        allListSet: imm.listSet(),
        byS1Unique: imm.hashMap("s1").unique(),
      }),
  })
)

export default schema
