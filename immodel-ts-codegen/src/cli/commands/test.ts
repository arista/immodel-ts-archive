import * as OC from "@oclif/core"

export default class Test extends OC.Command {
  static description = "A test command"

  static args = {
    arg: OC.Args.string({
      description: "The test arg",
      required: false,
      default: "noarg",
    }),
  }

  static flags = {
    flag: OC.Flags.string({
      char: "f",
      summary: "The test flag",
      required: false,
      default: "f1",
    }),
  }

  async run(): Promise<void> {
    const {args, flags} = await this.parse(Test)
    this.log(JSON.stringify({args, flags}))
  }
}
