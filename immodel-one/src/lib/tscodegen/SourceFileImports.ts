import {relativizeFilename, removeExtension} from "./Utils"
import {Filenames} from "./Filenames"
import {Codegen} from "minicodegen"

export class SourceFileImports {
  fileImportsByFilename = new Map<string, FileImports>()
  fileImports: Array<FileImports> = []
  externalImportsBySource = new Map<string, ExternalImports>()
  externalImports: Array<ExternalImports> = []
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

  importFromExternal(
    source: string,
    exportedName: string,
    importedName: string = exportedName
  ) {
    const externalImports = this.getExternalImports(source)
    return externalImports.importName(exportedName, importedName, this.names)
  }

  importAllFromExternal(source: string, importedName: string) {
    const externalImports = this.getExternalImports(source)
    return externalImports.importAll(importedName, this.names)
  }

  getExternalImports(source: string): ExternalImports {
    const existing = this.externalImportsBySource.get(source)
    if (existing != null) {
      return existing
    } else {
      const externalImports = new ExternalImports(source)
      this.externalImportsBySource.set(source, externalImports)
      this.externalImports.push(externalImports)
      return externalImports
    }
  }

  generateImports(cg: Codegen) {
    let hasImport = false

    // Do the external imports
    {
      const compareFn = (i1: ExternalImports, i2: ExternalImports): number => {
        const ri1 = i1.source
        const ri2 = i2.source
        return ri1 < ri2 ? -1 : ri1 > ri2 ? 1 : 0
      }
      const sortedExternalImports = this.externalImports.sort(compareFn)
      for (const externalImport of sortedExternalImports) {
        const rname = externalImport.source
        if (externalImport.externalAllImport != null) {
          const im = externalImport.externalAllImport
          cg.println(`import * as ${im.importedName} from "${rname}"`)
          hasImport = true
        }
        if (externalImport.externalImports.length == 1) {
          const im = externalImport.externalImports[0]!
          if (im.exportedName === im.importedName) {
            cg.println(`import {${im.exportedName}} from "${rname}"`)
            hasImport = true
          } else {
            cg.println(
              `import {${im.exportedName} as ${im.importedName}} from "${rname}"`
            )
            hasImport = true
          }
        } else if (externalImport.externalImports.length > 1) {
          cg.block(`import {`, `} from "${rname}.js"`, () => {
            for (let i = 0; i < externalImport.externalImports.length; i++) {
              const comma =
                i == externalImport.externalImports.length - 1 ? "" : ","
              const im = externalImport.externalImports[i]!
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
    }

    // Do the file imports
    {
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
          cg.println(`import * as ${im.importedName} from "${rname}.js"`)
          hasImport = true
        }
        if (fileImport.fileImports.length == 1) {
          const im = fileImport.fileImports[0]!
          if (im.exportedName === im.importedName) {
            cg.println(`import {${im.exportedName}} from "${rname}.js"`)
            hasImport = true
          } else {
            cg.println(
              `import {${im.exportedName} as ${im.importedName}} from "${rname}.js"`
            )
            hasImport = true
          }
        } else if (fileImport.fileImports.length > 1) {
          cg.block(`import {`, `} from "${rname}.js"`, () => {
            for (let i = 0; i < fileImport.fileImports.length; i++) {
              const comma = i == fileImport.fileImports.length - 1 ? "" : ","
              const im = fileImport.fileImports[i]!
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
  constructor(
    public exportedName: string,
    public importedName: string
  ) {}
}

class FileAllImport {
  constructor(public importedName: string) {}
}

class ExternalImports {
  externalImportsByExportedName = new Map<string, ExternalImport>()
  externalImports: Array<ExternalImport> = []
  externalAllImport: ExternalAllImport | null = null

  constructor(public source: string) {}

  importName(exportedName: string, importedName: string, names: Names): string {
    const existing = this.externalImportsByExportedName.get(exportedName)
    if (existing != null) {
      return existing.importedName
    } else {
      const name = names.addName(importedName)
      const externalImport = new ExternalImport(exportedName, name)
      this.externalImportsByExportedName.set(exportedName, externalImport)
      this.externalImports.push(externalImport)
      return externalImport.importedName
    }
  }

  importAll(importedName: string, names: Names): string {
    if (this.externalAllImport != null) {
      return this.externalAllImport.importedName
    } else {
      const name = names.addName(importedName)
      this.externalAllImport = new ExternalAllImport(name)
      return this.externalAllImport.importedName
    }
  }
}

class ExternalImport {
  constructor(
    public exportedName: string,
    public importedName: string
  ) {}
}

class ExternalAllImport {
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
