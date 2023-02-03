import * as TS from "./TSModel"
import {CodeFiles, Codegen} from "minicodegen"

export class TSCodegen {
  files = new CodeFiles
  
  constructor(public src:TS.Model) {}

  static run(src:TS.Model):CodeFiles {
    return new TSCodegen(src).run()
  }

  run():CodeFiles {
    this.generateSourceFiles()
    return this.files
  }

  generateSourceFiles() {
    for(const sourceFile of this.src.sourceFiles) {
      this.generateSourceFile(sourceFile)
    }
  }

  generateSourceFile(sourceFile:TS.SourceFile) {
    const cg = Codegen()
    cg.addToCodeFiles(this.files, sourceFile.file)

    this.generateImports(sourceFile.imports, cg)
    
    if (sourceFile instanceof TS.EntitySourceFile) {
      this.generateEntitySourceFile(sourceFile, cg)
    }
  }

  generateImports(imports: TS.SourceFileImports, cg:Codegen) {
    let hadImports = false
    const sortedSources = [...imports.importSources].sort()
    for(const source of sortedSources) {
      const importedNames = source.imports.map(i=>i.importedName)
      const sortedImportNames = [...importedNames].sort()
      if (sortedImportNames.length > 1) {
        cg.println(`import {`)
        for(let j = 0; j < sortedImportNames.length; j++) {
          const importedName = sortedImportNames[j]
          const i = source.importByImportedName.get(importedName)
          if (i != null) {
            if (i.importedName === i.exportedName) {
              cg.print(`import {${i.importedName}} from "${i.source}"`)
            }
            else {
              cg.print(`import {${i.exportedName} as ${i.importedName}} from "${i.source}"`)
            }
            if (j < sortedImportNames.length - 1) {
              cg.println(`,`)
            }
            else {
              cg.println(``)
            }
          }
        }
        cg.println(`} from "${source}"`)
        hadImports = true
      }
      else if (sortedImportNames.length == 1) {
        const importedName = sortedImportNames[0]
        const i = source.importByImportedName.get(importedName)
        if (i != null) {
          if (i.importedName === i.exportedName) {
            cg.println(`import {${i.importedName}} from "${i.source}"`)
          }
          else {
            cg.println(`import {${i.exportedName} as ${i.importedName}} from "${i.source}"`)
          }
        }
        hadImports = true
      }
    }
    if (hadImports) {
      cg.println(``)
    }
  }

  generateEntitySourceFile(sourceFile:TS.EntitySourceFile, cg:Codegen) {
  }
}
