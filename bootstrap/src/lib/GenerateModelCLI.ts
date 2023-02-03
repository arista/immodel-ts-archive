import {
  ModelFileToAST,
  HModelBuilder,
  HCodegen,
  TSModelBuilder,
  TSCodegen,
} from "./internal"
import * as fs from "fs"

export class GenerateModelCLI {
  run() {
    if (process.argv.length < 4) {
      console.log(
        `Usage: node generate-model {input model file} {output directory}`
      )
    }

    const inputFilename = process.argv[2]
    const outputDirectory = process.argv[3]
    const modelFileStr = fs.readFileSync(inputFilename).toString()
    const ast = ModelFileToAST.parse(modelFileStr)
    const hmodel = HModelBuilder.build(ast)
    const tsmodel = TSModelBuilder.build(hmodel)
    TSCodegen.generateCode(tsmodel, outputDirectory)
  }

  static run() {
    new GenerateModelCLI().run()
  }
}
