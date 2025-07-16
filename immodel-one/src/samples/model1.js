import {buildSchema} from "../dist/lib/lib.es.js"

const schema = buildSchema((imm) =>
  imm.entities({
    User: imm.entity().properties({
      id: imm.string().autoShortUuid(),
      name: imm.string().mutable(),
    }),
  })
)

export default schema
