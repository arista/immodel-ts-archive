import * as OC from "@oclif/core"
import {ParseModelFileToAST} from "../../lib/ParseModelFileToAST"
import {ASTToIModel} from "../../lib/ASTToIModel"
import {IModelToTSCode} from "../../lib/IModelToTSCode"
import {schemaToAST} from "../../lib/SchemaToAST"
import {pathToFileURL, fileURLToPath} from "url"
import {packageDirectorySync} from "pkg-dir"
import * as esbuild from "esbuild"
import * as path from "node:path"
import * as fs from "node:fs"

export class Command extends OC.Command {
  static override description =
    "Parse a model source file and generate the TypeScript classes and interfaces that implement that model"

  static override args = {
    "input-file": OC.Args.string({
      description: `The input model file, which should have extension ".imm", ".ts", ".js", ".mjs", or ".cjs"`,
      required: true,
    }),
    "output-directory": OC.Args.string({
      description:
        "The directory into which the generated files should be written",
      required: true,
    }),
  }

  static override flags = {
    language: OC.Flags.string({
      description: "The target language",
      required: false,
      options: ["typescript"],
      default: "typescript",
    }),
    "types-only": OC.Flags.boolean({
      description:
        "Generate only TS type declarations, with no implementations",
      required: false,
    }),
    watch: OC.Flags.boolean({
      char: "w",
      description: "Re-run whenever the input file changes",
      required: false,
    }),
  }

  async run(): Promise<void> {
    const {args, flags} = await this.parse(Command)
    const inputFile = args["input-file"]
    const outputDirectory = args["output-directory"]
    const {language, watch} = flags
    const typesOnly = flags["types-only"] ?? false

    async function runOnce() {
      switch (language) {
        case "typescript": {
          try {
            // FIXME - factory out common code from the various cases
            if (
              inputFile.endsWith(".js") ||
              inputFile.endsWith(".mjs") ||
              inputFile.endsWith(".cjs")
            ) {
              const schema = (await import(pathToFileURL(inputFile).href))
                .default
              const ast = schemaToAST(schema)
              const imodel = ASTToIModel.run(ast)
              IModelToTSCode.run(imodel, outputDirectory, typesOnly)
            } else if (inputFile.endsWith(".ts")) {
              // Get the package of the input file, so we know where
              // to compile it and where to put the resulting compiled
              // file
              const inputPath = path.resolve(process.cwd(), inputFile)
              const inputDir = path.dirname(inputPath)
              const inputFilename = path.basename(inputPath)
              const packageDir = packageDirectorySync({cwd: inputPath})!

              // The resulting compiled file must be located somewhere
              // in the package, so that when that file is imported,
              // node is able to resolve any packages that the
              // configuration file itself imported.  The most
              // unobtrusive place to put it is somewhere under
              // node_modules
              const outdir = path.join(
                packageDir,
                "node_modules",
                ".immodel-temp"
              )
              const outfile = path.join(outdir, `${inputFilename}.js`)

              // Typecheck and compile
              await esbuild.build({
                entryPoints: [inputPath],
                outfile,
                bundle: true,
                format: "esm",
                platform: "node",
                packages: "external",
                sourcemap: false,
                external: [],
              })

              // Import the compiled file
              const schema = (await import(pathToFileURL(outfile).href)).default
              const ast = schemaToAST(schema)
              const imodel = ASTToIModel.run(ast)
              IModelToTSCode.run(imodel, outputDirectory, typesOnly)
            } else if (inputFile.endsWith(".imm")) {
              const startTime = new Date().getTime()
              console.log(
                `immodel-ts generating model from "${inputFile}" to "${outputDirectory}/"`
              )
              const modelFileStr = fs.readFileSync(inputFile).toString()
              const ast = ParseModelFileToAST.parse(modelFileStr)
              const imodel = ASTToIModel.run(ast)
              IModelToTSCode.run(imodel, outputDirectory, typesOnly)
              const endTime = new Date().getTime()
              const elapsed = endTime - startTime
              console.log(`  Model generated in ${elapsed}ms`)
            } else {
              throw new Error(
                `input file must have extension ".imm", ".ts", ".js", ".mjs", or ".cjs"`
              )
            }
          } catch (e) {
            console.trace(e)
          }
          break
        }
        default:
          throw new Error(`Language "${language}" not supported`)
      }
    }

    await runOnce()

    if (watch) {
      console.log(`Watching "${inputFile}" for changes`)
      fs.watch(inputFile, {}, async (eventType, filename) => {
        if (eventType === "change") {
          await runOnce()
        }
      })
    }
  }
}
