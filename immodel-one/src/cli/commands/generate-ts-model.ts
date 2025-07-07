import * as OC from "@oclif/core"
import {ParseModelFileToAST} from "../../lib/ParseModelFileToAST"
import {ASTToIModel} from "../../lib/ASTToIModel"
import {IModelToTSCode} from "../../lib/IModelToTSCode"
import * as fs from "fs"

export class Command extends OC.Command {
  static override description =
    "Parse an .imm model source file and generate the TypeScript classes and interfaces that implement that model"

  static override args = {
    "input-file": OC.Args.string({
      description: "The input model file",
      required: true,
    }),
    "output-directory": OC.Args.string({
      description:
        "The directory into which the generated files should be written",
      required: true,
    }),
  }

  static override flags = {}

  async run(): Promise<void> {
    const {args, flags} = await this.parse(Command)
    const inputFile = args["input-file"]
    const outputDirectory = args["output-directory"]
    const modelFileStr = fs.readFileSync(inputFile).toString()
    const ast = ParseModelFileToAST.parse(modelFileStr)
    const imodel = ASTToIModel.run(ast)
    IModelToTSCode.run(imodel, outputDirectory, false)
  }
}
