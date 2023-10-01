import * as AST from "./AST"
import * as IM from "./IModel"
import {ParseModelFileToAST} from "./ParseModelFileToAST"
import {ASTToIModel} from "./ASTToIModel"
import {IModelToRSCode} from "./IModelToRSCode"
import * as fs from "fs"

export class GenerateModelsRSCLI {
  run() {
    if (process.argv.length < 4) {
      console.log(
        `Usage: node generate-models-rs {input models directory} {output directory}`
      )
    }

    const inputDirectory = process.argv[2]
    const outputDirectory = process.argv[3]

    const modExportLines: Array<string> = []
    const filenames = fs.readdirSync(inputDirectory)
    for (const filename of filenames) {
      if (filename.endsWith(".imm")) {
        const name = filename.substring(0, filename.length - 4)
        const inputFile = `${inputDirectory}/${filename}`
        const outputDir = `${outputDirectory}/${name}`
        console.log(`*** Generating ${inputFile} -> ${outputDir}`)

        const modelFileStr = fs.readFileSync(inputFile).toString()
        const ast = ParseModelFileToAST.parse(modelFileStr)
        const imodel = ASTToIModel.run(ast)
        IModelToRSCode.run(imodel, outputDir)

        const ix = name.indexOf("-")
        const baseName = ix >= 0 ? name.substring(0, ix) : name
        modExportLines.push(`#[allow(non_snake_case)]`)
        modExportLines.push(`pub mod ${name};`)

        const modFile = `${outputDirectory}/${name}.rs`
        console.log(`*** Generating ${modFile}`)
        const modFileLines = ["pub mod model;"]
        fs.writeFileSync(modFile, modFileLines.join("\n"))
      }
    }

    const modsFile = `${outputDirectory}/mod.rs`
    console.log(`*** Generating ${modsFile}`)
    fs.writeFileSync(modsFile, modExportLines.join("\n"))
  }

  static run() {
    new GenerateModelsRSCLI().run()
  }
}
