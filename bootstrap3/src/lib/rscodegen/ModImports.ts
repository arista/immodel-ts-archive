import {Codegen} from "minicodegen"

export class ModImports {
  constructor(public baseModName: string) {}

  generateImports(cg: Codegen) {
    // FIXME - implement this
  }

  importFrom(
    modName: string,
    exportedName: string,
    importedName: string = exportedName
  ) {
    // FIXME - implement this
  }

  importAllFrom(modName: string, importedName: string) {
    // FIXME - implement this
  }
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
