import {buildSchema} from "../lib/SchemaBuilder"

const schema = buildSchema(({b, d, p, i, r, k, f}) =>
  b.entities({
    User: d.entity().properties({
      id: p.string().autoShortUuid(),
      name: p.string().mutable(),
    }),
  })
)

export default schema
