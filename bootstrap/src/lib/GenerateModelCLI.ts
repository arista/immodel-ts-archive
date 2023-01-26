import {ModelFileToAST, HModelBuilder} from "./internal"
import * as fs from "fs"

export class GenerateModelCLI {
  run() {
    if (process.argv.length < 3) {
      console.log(`Usage: node generate-model {input model file}`)
    }

    const inputFilename = process.argv[2]
    const modelFileStr = fs.readFileSync(inputFilename).toString()
    const ast = ModelFileToAST.parse(modelFileStr)
    const hmodel = HModelBuilder.build(ast)
  }

  static run() {
    new GenerateModelCLI().run()
  }
}
