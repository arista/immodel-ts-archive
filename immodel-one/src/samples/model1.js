import {buildSchema} from "../dist/lib/lib.es.js"

const schema = buildSchema(({b, d, p, i, r, k, f}) =>
  b.entities({
    User: d.entity().properties({
      id: p.string().autoShortUuid(),
      name: p.string().mutable(),
    }),
  })
)

export default schema
