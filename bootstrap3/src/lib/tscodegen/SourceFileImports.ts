import {relativizeFilename} from "./RelativizeFilename"

export class SourceFileImports {
  fileImportsByFilename = new Map<string, FileImports>()
  fileImports:Array<FileImports> = []
  names = new Names()

  constructor(public baseFilename: string) {
  }
  
  reserveName(name: string) {
    this.names.reserveName(name)
  }

  importFrom(filename:string, exportedName:string, importedName:string = exportedName) {
    const fileImports = this.getFileImports(filename)
    return fileImports.importName(exportedName, importedName, this.names)
  }

  importAllFrom(filename:string, importedName:string) {
    const fileImports = this.getFileImports(filename)
    return fileImports.importAll(importedName, this.names)
  }

  getFileImports(filename: string):FileImports {
    const existing = this.fileImportsByFilename.get(filename)
    if (existing != null) {
      return existing
    }
    else {
      const fileImports = new FileImports(filename)
      this.fileImportsByFilename.set(filename, fileImports)
      this.fileImports.push(fileImports)
      return fileImports
    }
  }
}

class FileImports {
  fileImportsByExportedName = new Map<string, FileImport>()
  fileImports:Array<FileImport> = []
  fileAllImport:FileAllImport|null = null
  
  constructor(public filename: string) {
  }

  importName(exportedName: string, importedName: string, names: Names): string {
    const existing = this.fileImportsByExportedName.get(exportedName)
    if (existing != null) {
      return existing.importedName
    }
    else {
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
    }
    else {
      const name = names.addName(importedName)
      this.fileAllImport = new FileAllImport(name)
      return this.fileAllImport.importedName
    }
  }
}

class FileImport {
  constructor(public exportedName: string, public importedName: string) {
  }
}

class FileAllImport {
  constructor(public importedName: string) {
  }
}

class Names {
  names = new Set<string>

  addName(name: string):string {
    if (!this.names.has(name)) {
      this.names.add(name)
      return name
    }
    else {
      for(let i = 2; true; i++) {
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
    }
    else {
      throw new Error(`Cannot reserve name "${name}": the name is already taken`)
    }
  }
}
