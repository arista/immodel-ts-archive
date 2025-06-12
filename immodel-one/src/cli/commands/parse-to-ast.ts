import * as OC from "@oclif/core"
import {ParseModelFileToAST} from "../../lib/ParseModelFileToAST"
import * as fs from "fs"

export class Command extends OC.Command {
  static override description =
    "Parse an .imm model source file to its AST representation"

  static override args = {
    "input-file": OC.Args.string({
      description: "The input model file",
      required: true,
    }),
    "output-file": OC.Args.string({
      description: "The file to write the output json AST",
      required: false,
    }),
  }

  static override flags = {}

  static override enableJsonFlag = true

  async run(): Promise<void> {
    const {args, flags} = await this.parse(Command)
    const inputFile = args["input-file"]
    const outputFile = args["output-file"]
    const modelFileStr = fs.readFileSync(inputFile).toString()
    const ast = ParseModelFileToAST.parse(modelFileStr)
    const astJson = JSON.stringify(ast, null, 2)
    if (outputFile != null) {
      fs.writeFileSync(outputFile, astJson)
    }
    if (this.jsonEnabled()) {
      console.log(astJson)
    }
  }
}
