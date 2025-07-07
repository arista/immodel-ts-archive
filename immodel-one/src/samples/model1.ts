import {buildSchema} from "../lib/SchemaBuilder"
import {Schema} from "../lib/Schema"

const schema: Schema = buildSchema(({b, d, p, i, r, k, f}) =>
  b.entities({
    User: d.entity().properties({
      id: p.string().autoShortUuid(),
      name: p.string().mutable(),
    }),
  })
)

export default schema
