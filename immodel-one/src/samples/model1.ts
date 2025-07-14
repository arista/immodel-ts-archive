import {buildSchema} from "../lib/SchemaBuilder"

const schema = buildSchema(({b, d, p, i, r, k, f}) =>
  b.entities({
    User: d
      .entity()
      .properties({
        id: p.string().autoShortUuid(),
        name: p.string().mutable(),
      })
      .relationships({
        address: r.ownsOne("Address").whose("userId").equals("id"),
        jobs: r
          .hasMany("Job")
          .whose("userId")
          .equals("id")
          .subindexes({
            byName: i.hashMap(["name", "name2"]),
          }),
      })
      .indexes({
        byName: i.hashMap(["name"]),
        byName2: i.hashMap(["name"]).subindexes({
          byId: i.hashMap(["id"]).unique(),
        }),
      }),
    Job: d
      .entity()
      .properties({
        id: p.string().autoShortUuid(),
        name: p.string().mutable(),
        name2: p.string().mutable(),
        userId: p.string().mutable(),
      })
      .indexes({
        byUserId: i.hashMap("userId").subindexes({
          byName2: i.hashMap(["name2"]),
          byName3: i.hashMap(["name2"]),
        }),
      }),
    Address: d.entity().properties({
      id: p.string().autoShortUuid(),
      userId: p.string().mutable(),
      city: p.string(),
    }),
  })
)

export default schema
