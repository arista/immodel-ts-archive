import {relativizeFilename, removeExtension} from "./Utils"
import {Filenames} from "./Filenames"
import {Codegen} from "minicodegen"

export class SourceFileImports {
  fileImportsByFilename = new Map<string, FileImports>()
  fileImports: Array<FileImports> = []
  names = new Names()

  constructor(public baseFilename: string) {}

  reserveName(name: string) {
    this.names.reserveName(name)
  }

  importFrom(
    filename: string,
    exportedName: string,
    importedName: string = exportedName
  ) {
    const fileImports = this.getFileImports(filename)
    return fileImports.importName(exportedName, importedName, this.names)
  }

  importAllFrom(filename: string, importedName: string) {
    const fileImports = this.getFileImports(filename)
    return fileImports.importAll(importedName, this.names)
  }

  getFileImports(filename: string): FileImports {
    const existing = this.fileImportsByFilename.get(filename)
    if (existing != null) {
      return existing
    } else {
      const fileImports = new FileImports(filename)
      this.fileImportsByFilename.set(filename, fileImports)
      this.fileImports.push(fileImports)
      return fileImports
    }
  }

  generateImports(cg: Codegen) {
    let hasImport = false
    const compareFn = (i1: FileImports, i2: FileImports): number => {
      const ri1 = relativizeFilename(this.baseFilename, i1.filename)
      const ri2 = relativizeFilename(this.baseFilename, i2.filename)
      return ri1 < ri2 ? -1 : ri1 > ri2 ? 1 : 0
    }
    const sortedFileImports = this.fileImports.sort(compareFn)
    for (const fileImport of sortedFileImports) {
      const rname = removeExtension(
        relativizeFilename(this.baseFilename, fileImport.filename)
      )
      if (fileImport.fileAllImport != null) {
        const im = fileImport.fileAllImport
        cg.println(`import * as ${im.importedName} from "${rname}"`)
        hasImport = true
      }
      if (fileImport.fileImports.length == 1) {
        const im = fileImport.fileImports[0]
        if (im.exportedName === im.importedName) {
          cg.println(`import {${im.exportedName}} from "${rname}"`)
          hasImport = true
        } else {
          cg.println(
            `import {${im.exportedName} as ${im.importedName}} from "${rname}"`
          )
          hasImport = true
        }
      } else if (fileImport.fileImports.length > 1) {
        cg.block(`import {`, `} from "${rname}"`, () => {
          for (let i = 0; i < fileImport.fileImports.length; i++) {
            const comma = i == fileImport.fileImports.length - 1 ? "" : ","
            const im = fileImport.fileImports[i]
            if (im.exportedName === im.importedName) {
              cg.println(`${im.exportedName}${comma}`)
              hasImport = true
            } else {
              cg.println(`${im.exportedName} as ${im.importedName}${comma}`)
              hasImport = true
            }
          }
        })
      }
    }
    if (hasImport) {
      cg.println()
    }
  }
}

class FileImports {
  fileImportsByExportedName = new Map<string, FileImport>()
  fileImports: Array<FileImport> = []
  fileAllImport: FileAllImport | null = null

  constructor(public filename: string) {}

  importName(exportedName: string, importedName: string, names: Names): string {
    const existing = this.fileImportsByExportedName.get(exportedName)
    if (existing != null) {
      return existing.importedName
    } else {
      const name = names.addName(importedName)
      const fileImport = new FileImport(exportedName, name)
      this.fileImportsByExportedName.set(exportedName, fileImport)
      this.fileImports.push(fileImport)
      return fileImport.importedName
    }
  }

  importAll(importedName: string, names: Names): string {
    if (this.fileAllImport != null) {
      return this.fileAllImport.importedName
    } else {
      const name = names.addName(importedName)
      this.fileAllImport = new FileAllImport(name)
      return this.fileAllImport.importedName
    }
  }
}

class FileImport {
  constructor(public exportedName: string, public importedName: string) {}
}

class FileAllImport {
  constructor(public importedName: string) {}
}

class Names {
  names = new Set<string>()

  addName(name: string): string {
    if (!this.names.has(name)) {
      this.names.add(name)
      return name
    } else {
      for (let i = 2; true; i++) {
        const proposedName = `${name}${i}`
        if (!this.names.has(proposedName)) {
          this.names.add(proposedName)
          return proposedName
        }
      }
    }
  }

  reserveName(name: string) {
    if (!this.names.has(name)) {
      this.names.add(name)
    } else {
      throw new Error(
        `Cannot reserve name "${name}": the name is already taken`
      )
    }
  }
}
