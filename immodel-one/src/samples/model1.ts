import {buildSchema} from "../lib/SchemaBuilder"

const schema = buildSchema((imm) =>
  imm.entities({
    User: imm
      .entity({
        id: imm.string().autoShortUuid(),
        name: imm.string().mutable(),
        address: imm.ownsOne("Address").whose("userId").equals("id"),
        jobs: imm
          .hasMany("Job")
          .whose("userId")
          .equals("id")
          .subindexes({
            byName: imm.hashMap(["name", "name2"]),
          }),
      })
      .indexes({
        byName: imm.hashMap(["name"]),
        byName2: imm.hashMap(["name"]).subindexes({
          byId: imm.hashMap(["id"]).unique(),
        }),
      }),
    Job: imm
      .entity({
        id: imm.string().autoShortUuid(),
        name: imm.string().mutable(),
        name2: imm.string().mutable(),
        userId: imm.string().mutable(),
      })
      .indexes({
        byUserId: imm.hashMap("userId").subindexes({
          byName2: imm.hashMap(["name2"]),
          byName3: imm.hashMap(["name2"]),
        }),
      }),
    Address: imm.entity({
      id: imm.string().autoShortUuid(),
      userId: imm.string().mutable(),
      city: imm.string(),
    }),
  })
)

export default schema
