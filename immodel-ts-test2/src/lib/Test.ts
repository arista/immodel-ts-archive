import {createModel, entities} from "./index.js"
import {PersonApi} from "./PersonApi.js"

function runTest() {
  let idCounter = 1
  const model = createModel({
    entities: {
      Person: {
        auto: {
          api: (p,e)=>new PersonApi(e)
        },
        computed: {
          fullName: (m)=>`${m.name} ${m.name}`
        },
      }
    }
  })
  const teacher1 = model.entities.Teacher.add({
    name: "Jim",
  })
  const teacher2 = model.entities.Teacher.add({
    name: "Arthur",
  })
  const teacher3 = model.entities.Teacher.add({
    name: "Arthur",
  })

  console.log(`name Arthur:`)
  const count = model.entities.Teacher.byName.get("Arthur").count
  console.log(`count: ${count}`)
  const entities = model.entities.Teacher.byName.get("Arthur").entities
  for(const e of entities) {
    console.log(`id: ${e.id}, fullName: ${e.fullName}, createdAt: ${e.createdAt.getTime()}`)
  }
  const entities2 = model.entities.Teacher.byName.get("Arthur").byId.count
//  const entities3 = model.entities.Teacher.byIdAndName3.get({id: 10, name: "Arthur"}).count
}

runTest()
