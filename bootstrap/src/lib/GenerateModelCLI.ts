import {ModelFileToAST} from "./internal"
import * as fs from "fs"

export class GenerateModelCLI {
  run() {
    if (process.argv.length < 3) {
      console.log(`Usage: node generate-model {input model file}`)
    }

    const inputFilename = process.argv[2]
    const modelFileStr = fs.readFileSync(inputFilename).toString()
    console.log(modelFileStr)
    const ast = ModelFileToAST.parse(modelFileStr)
    
    console.log(JSON.stringify(ast, null, 2))
  }

  static run() {
    new GenerateModelCLI().run()
  }
}
