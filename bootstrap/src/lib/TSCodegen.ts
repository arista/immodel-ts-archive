import * as TS from "./TSModel"
import {CodeFiles, Codegen} from "minicodegen"

export class TSCodegen {
  files = new CodeFiles()

  constructor(public src: TS.Model, public outDir: string) {}

  static generateCode(src: TS.Model, outDir: string) {
    return new TSCodegen(src, outDir).run()
  }

  run() {
    this.generateSourceFiles()
    this.writeFiles()
  }

  writeFiles() {
    this.files.write({
      rootPath: this.outDir,
      log: true,
      dryRun: false,
    })
  }

  generateSourceFiles() {
    for (const sourceFile of this.src.sourceFiles) {
      this.generateSourceFile(sourceFile)
    }
  }

  generateSourceFile(sourceFile: TS.SourceFile) {
    const cg = Codegen()
    cg.addToCodeFiles(this.files, sourceFile.file)

    this.generateImports(sourceFile.imports, cg)

    if (sourceFile instanceof TS.EntitySourceFile) {
      this.generateEntitySourceFile(sourceFile, cg)
    } else if (sourceFile instanceof TS.PackageIndexSourceFile) {
      this.generatePackageIndexSourceFile(sourceFile, cg)
    }
  }

  generateImports(imports: TS.SourceFileImports, cg: Codegen) {
    let hadImports = false
    const sortedSources = [...imports.importSources].sort()
    for (const source of sortedSources) {
      const importedNames = source.imports.map((i) => i.importedName)
      const sortedImportNames = [...importedNames].sort()
      if (sortedImportNames.length > 1) {
        cg.println(`import {`)
        cg.indent(() => {
          for (let j = 0; j < sortedImportNames.length; j++) {
            const importedName = sortedImportNames[j]
            const i = source.importByImportedName.get(importedName)
            if (i != null) {
              if (i.importedName === i.exportedName) {
                cg.print(`${i.importedName}`)
              } else {
                cg.print(`${i.exportedName} as ${i.importedName}`)
              }
              if (j < sortedImportNames.length - 1) {
                cg.println(`,`)
              } else {
                cg.println(``)
              }
            }
          }
        })
        cg.println(`} from "${source.source}"`)
        hadImports = true
      } else if (sortedImportNames.length == 1) {
        const importedName = sortedImportNames[0]
        const i = source.importByImportedName.get(importedName)
        if (i != null) {
          if (i.importedName === i.exportedName) {
            cg.println(`import {${i.importedName}} from "${i.source}"`)
          } else {
            cg.println(
              `import {${i.exportedName} as ${i.importedName}} from "${i.source}"`
            )
          }
        }
        hadImports = true
      }
    }
    if (hadImports) {
      cg.println(``)
    }
  }

  generateEntitySourceFile(sourceFile: TS.EntitySourceFile, cg: Codegen) {
    this.generateEntityClass(sourceFile, cg)
    cg.println(``)
    this.generateEntityCreateProps(sourceFile, cg)
  }

  generateEntityClass(sourceFile: TS.EntitySourceFile, cg: Codegen) {
    cg.print(`export class ${sourceFile.entityClassName}`)
    if (sourceFile.entityClassExtends != null) {
      cg.print(` extends ${sourceFile.entityClassExtends}`)
    }
    cg.println(` {`)
    cg.indent(() => {
      cg.println(`constructor(props: ${sourceFile.createPropsName}) {`)
      cg.indent(() => {
        if (sourceFile.entityClassExtends != null) {
          cg.println(`super(props)`)
        }
      })
      cg.println(`}`)
    })
    cg.println(`}`)
  }

  generateEntityCreateProps(sourceFile: TS.EntitySourceFile, cg: Codegen) {
    cg.print(`export interface ${sourceFile.createPropsName}`)
    if (sourceFile.entityClassExtends != null) {
      cg.print(` extends ${sourceFile.createPropsExtends}`)
    }
    cg.println(` {`)
    cg.indent(() => {})
    cg.println(`}`)
  }

  generatePackageIndexSourceFile(
    sourceFile: TS.PackageIndexSourceFile,
    cg: Codegen
  ) {
    for (const e of sourceFile.exports) {
      cg.println(`export {${e.name}} from "${e.source}"`)
    }
  }
}
