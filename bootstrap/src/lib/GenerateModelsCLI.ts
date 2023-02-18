import {
  ModelFileToAST,
  HModelBuilder,
  TSModelBuilder,
  TSCodegen,
} from "./internal"
import * as fs from "fs"

export class GenerateModelsCLI {
  run() {
    if (process.argv.length < 4) {
      console.log(
        `Usage: node generate-model {input models directory} {output directory}`
      )
    }

    const inputDirectory = process.argv[2]
    const outputDirectory = process.argv[3]

    const indexExportLines:Array<string> = []
    const filenames = fs.readdirSync(inputDirectory)
    for (const filename of filenames) {
      if (filename.endsWith(".imm")) {
        const name = filename.substring(0, filename.length - 4)
        const inputFile = `${inputDirectory}/${filename}`
        const outputDir = `${outputDirectory}/${name}`
        console.log(`*** Generating ${inputFile} -> ${outputDir}`)

        const modelFileStr = fs.readFileSync(inputFile).toString()
        const ast = ModelFileToAST.parse(modelFileStr)
        const hmodel = HModelBuilder.build(ast)
        const tsmodel = TSModelBuilder.build(hmodel)
        TSCodegen.generateCode(tsmodel, outputDir)

        const ix = name.indexOf("-")
        const baseName = (ix >= 0) ? name.substring(0, ix) : name
        indexExportLines.push(`export * as ${baseName} from "./${name}/index"`)
      }
    }

    const indexFile = `${outputDirectory}/index.ts`
    console.log(`*** Generating ${indexFile}`)
    fs.writeFileSync(indexFile, indexExportLines.join("\n"))
  }

  static run() {
    new GenerateModelsCLI().run()
  }
}
