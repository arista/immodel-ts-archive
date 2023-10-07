import {Codegen} from "minicodegen"
import {relativizeModName} from "./Utils"

export class ModImports {
  imports = new Map<string, ModImport>()
  names = new Names()

  constructor(public baseModName: string) {}

  reserveName(name: string) {
    this.names.reserveName(name)
  }

  generateImports(cg: Codegen) {
    const names = [...this.imports.keys()].sort()
    for (const name of names) {
      const modImport = notNull(this.imports.get(name))
      const modImportName = relativizeModName(
        this.baseModName,
        modImport.modName
      )
      if (modImport.exportedName === modImport.importedName) {
        cg.println(`use ${modImportName}::${modImport.exportedName};`)
      } else {
        cg.println(
          `use ${modImportName}::${modImport.exportedName} as ${modImport.importedName};`
        )
      }
    }
    if (names.length > 0) {
      cg.println(``)
    }
  }

  use(name: string, importedName: string | null = null) {
    const modImport = this.imports.get(name)
    if (modImport != null) {
      return modImport.importedName
    } else {
      const nameParts = name.split("::")
      const modName = nameParts.slice(0, -1).join("::")
      const exportedName = nameParts[nameParts.length - 1]
      const newImportedName = this.names.addName(importedName || exportedName)
      const newModImport = new ModImport(modName, exportedName, newImportedName)
      this.imports.set(name, newModImport)
      return newImportedName
    }
  }

  useFrom(
    modName: string,
    exportedName: string,
    importedName: string = exportedName
  ) {
    return this.use(`${modName}::${exportedName}`, importedName)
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

class ModImport {
  constructor(
    public modName: string,
    public exportedName: string,
    public importedName: string
  ) {}
}

function notNull<T>(val: T | null | undefined): T {
  if (val == null) {
    throw new Error(`Assertion failed: unexpected null value`)
  }
  return val
}
