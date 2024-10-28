import * as OC from "@oclif/core"
import {ParseModelFileToAST, ASTToIModel, IModelToTSCode} from "../../index.js"
import * as fs from "fs"

export default class Generate extends OC.Command {
  static description =
    "Parse an .imm model source file and generate the TypeScript classes and interfaces that implement that model"

  static args = {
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

  static flags = {
    language: OC.Flags.string({
      description: "The target language",
      required: false,
      options: ["typescript"],
      default: "typescript",
    }),
  }

  async run(): Promise<void> {
    const {args, flags} = await this.parse(Generate)
    const inputFile = args["input-file"]
    const outputDirectory = args["output-directory"]
    const {language} = flags
    switch (language) {
      case "typescript": {
        try {
          const modelFileStr = fs.readFileSync(inputFile).toString()
          const ast = ParseModelFileToAST.parse(modelFileStr)
          const imodel = ASTToIModel.run(ast)
          IModelToTSCode.run(imodel, outputDirectory)
        } catch (e) {
          console.trace(e)
        }
        break
      }
      default:
        throw new Error(`Language "${language}" not supported`)
    }
  }
}
