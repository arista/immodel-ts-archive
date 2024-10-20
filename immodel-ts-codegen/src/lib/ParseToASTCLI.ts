import * as AST from "./AST.js"
import * as IM from "./IModel.js"
import {ParseModelFileToAST} from "./ParseModelFileToAST.js"
import * as fs from "fs"

export class ParseToASTCLI {
  run() {
    if (process.argv.length < 4) {
      console.log(
        `Usage: node parse-to-ast {input models directory} {output directory}`
      )
    }

    const inputDirectory = process.argv[2]
    const outputDirectory = process.argv[3]

    fs.mkdirSync(outputDirectory, {recursive: true})

    const indexExportLines: Array<string> = []
    const filenames = fs.readdirSync(inputDirectory)
    for (const filename of filenames) {
      if (filename.endsWith(".imm")) {
        const name = filename.substring(0, filename.length - 4)
        const inputFile = `${inputDirectory}/${filename}`
        const outputFile = `${outputDirectory}/${name}.json`
        console.log(`*** Generating ${inputFile} -> ${outputFile}`)

        const modelFileStr = fs.readFileSync(inputFile).toString()
        const ast = ParseModelFileToAST.parse(modelFileStr)
        const astJson = JSON.stringify(ast, null, 2)
        fs.writeFileSync(outputFile, astJson)
      }
    }
  }

  static run() {
    new ParseToASTCLI().run()
  }
}
