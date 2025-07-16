import * as OC from "@oclif/core"
import {createModelFactory} from "../../lib/dyn/ModelFactory"

export class Command extends OC.Command {
  static override description = "A test command"

  static override args = {
    arg: OC.Args.string({
      description: "The test arg",
      required: false,
      default: "noarg",
    }),
  }

  static override flags = {
    flag: OC.Flags.string({
      char: "f",
      summary: "The test flag",
      required: false,
      default: "f1",
    }),
  }

  async run(): Promise<void> {
    const {args, flags} = await this.parse(Command)
    this.log(JSON.stringify({args, flags}))

    const modelFactory = createModelFactory((imm) =>
      imm.entities({
        User: imm
          .entity({
            id: imm.string().autoShortUuid(),
            name: imm.string().mutable(),
            name2: imm.string().computed(),
            jobs: imm
              .hasMany("Job")
              .whose("userId")
              .equals("id")
              .subindexes({
                orderJobName: imm
                  .sorted([imm.key("jobName").desc(), "id"])
                  .if("good"),
                byJobName: imm.hashMap("jobName"),
              }),
          })
          .indexes({
            byId: imm.hashMap("id"),
            byName: imm.hashMap("name"),
          }),
        Job: imm
          .entity({
            id: imm.string().autoShortUuid(),
            jobName: imm.string(),
            userId: imm.string().mutable(),
            title: imm.string().auto(),
            good: imm.boolean(),
            startsWithP: imm.boolean().computed(),
          })
          .indexes({
            orderJobName: imm
              .sorted("jobName")
              .if(imm.is("good").and("startsWithP")),
          }),
      })
    )
    const model: any = modelFactory({
      entities: {
        User: {
          computed: {
            name2: (e: any) => {
              console.log(`running computed`)
              return `${e.name}${e.name}`
            },
          },
        },
        Job: {
          auto: {
            title: (props: any, model: any) => {
              return `${props.jobName}#${props.userId}`
            },
          },
          computed: {
            startsWithP: (e: any) => e.jobName.startsWith("P"),
          },
        },
      },
    } as any)

    const u1 = model.entities.User.add({name: "Nate"})

    console.log(`model`, model)
    console.log(`u1`, u1)

    console.log(`u1.id: ${u1.id}`)
    console.log(`u1.name: ${u1.name}`)
    console.log(`get Nate = ${model.entities.User.byName.tryGet("Nate")}`)
    console.log(`get George = ${model.entities.User.byName.tryGet("George")}`)
    u1.name = "George"
    console.log(`get Nate = ${model.entities.User.byName.tryGet("Nate")}`)
    console.log(`get George = ${model.entities.User.byName.tryGet("George")}`)
    console.log(`u1.name: ${u1.name}`)
    console.log(`u1.name2: ${u1.name2}`)
    console.log(`u1.name2: ${u1.name2}`)

    const j1 = model.entities.Job.add({
      jobName: "Plumber",
      userId: u1.id,
      good: false,
    })
    const j2 = model.entities.Job.add({
      jobName: "Dishwasher",
      userId: u1.id,
      good: true,
    })
    const j3 = model.entities.Job.add({
      jobName: "Programmer",
      userId: "abc",
      good: true,
    })
    const j4 = model.entities.Job.add({
      jobName: "Programmer",
      userId: u1.id,
      good: true,
    })

    const j5 = u1.jobs.add({
      jobName: "Dealer",
      good: true,
    })
    console.log(`j5: ${JSON.stringify(j5.toJSON())}`)

    console.log(`u1.jobs:`)
    console.log(`u1.jobs: ${u1.jobs}`)
    for (const j of u1.jobs) {
      console.log(`  ${j} (${JSON.stringify(j.toJSON())})`)
    }

    j3.userId = u1.id
    console.log(`u1.jobs.orderJobName`)
    for (const j of u1.jobs.orderJobName) {
      console.log(`  ${j} (${JSON.stringify(j.toJSON())})`)
    }
    console.log(``)
    console.log(`all jobs: ${model.entities.Job.orderJobName}`)
    for (const j of model.entities.Job.orderJobName) {
      console.log(`  ${j.jobName}`)
    }
  }
}
