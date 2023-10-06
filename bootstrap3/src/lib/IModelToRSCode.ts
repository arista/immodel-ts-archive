import * as IM from "./IModel"
import {CodeFiles, Codegen} from "minicodegen"
import * as cg from "./rscodegen/index"

export class IModelToRSCode {
  mods: Array<cg.Mod> = []

  constructor(public model: IM.Model, public outputDirectory: string) {}

  run() {
    this.createMods()
    this.writeFiles()
  }

  createMods() {
    this.mods.push(new cg.ModelMod(this.model))
    for (const entity of this.model.entities) {
      this.mods.push(new cg.EntityMod(this.model, entity))
    }
    for (const domain of this.model.domains) {
      if (domain instanceof IM.NamedDomain) {
        this.mods.push(new cg.DomainMod(this.model, domain))
      }
    }
    for (const entity of this.model.entities) {
      this.mods.push(new cg.EntityImplMod(this.model, entity))
    }
    for (const domain of this.model.domains) {
      if (domain instanceof IM.NamedDomain) {
        this.mods.push(new cg.DomainImplMod(this.model, domain))
      }
    }
  }

  writeFiles() {
    const modTree = ModTree.toModTree(this.mods)
    const files = new CodeFiles()

    const singleFile = false
    this.writeModTree(modTree, files, singleFile)
    if (singleFile) {
      const mod = modTree.mod
      mod.cg.addToCodeFiles(
        files,
        mod.filename === `.rs` ? `mod.rs` : mod.filename
      )
    }

    files.write({
      rootPath: this.outputDirectory,
      log: true,
      dryRun: false,
    })
  }

  writeModTree(modTree: ModTree, files: CodeFiles, singleFile: boolean) {
    const mod = modTree.mod || new cg.PlaceholderMod(modTree.modName)
    const submoduleNames = [...modTree.submodulesByName.keys()].sort()

    // Descend recursively to generate the content of the submodules
    for (const submoduleName of submoduleNames) {
      const submodule = notNull(modTree.submodulesByName.get(submoduleName))
      this.writeModTree(submodule, files, singleFile)
    }

    // Add in either references to the submodules, or the inlined
    // values of the submodules
    if (!singleFile) {
      if (submoduleNames.length > 0) {
        mod.submodulesCg.println(``)
        for (const submoduleName of submoduleNames) {
          const submodule = notNull(modTree.submodulesByName.get(submoduleName))
          mod.submodulesCg.println(`pub mod ${submoduleName};`)
        }
      }
    } else {
      for (const submoduleName of submoduleNames) {
        const submodule = notNull(modTree.submodulesByName.get(submoduleName))
        const submoduleMod = submodule.mod

        mod.submodulesCg.println(``)
        mod.submodulesCg.block(`pub mod ${submoduleName} {`, `}`, () => {
          mod.submodulesCg.insert(submoduleMod.cg)
        })
      }
    }

    mod.generate()

    if (!singleFile) {
      mod.cg.addToCodeFiles(
        files,
        mod.filename === `.rs` ? `mod.rs` : mod.filename
      )
    }
  }

  static run(src: IM.Model, outputDirectory: string) {
    new IModelToRSCode(src, outputDirectory).run()
  }
}

function notNull<T>(val: T | null | undefined): T {
  if (val == null) {
    throw new Error(`Assertion failed: unexpected null value`)
  }
  return val
}

class ModTree {
  submodules: Array<ModTree> = []
  submodulesByName = new Map<string, ModTree>()
  modName: string

  constructor(public mod: cg.Mod) {
    this.modName = mod.modName
  }

  addMod(mod: cg.Mod, nameParts: Array<string>) {
    const name = nameParts[0]
    const newModName = this.modName == `` ? name : `${this.modName}::${name}`

    // See if we're at the final part of the name, in which case add
    // it as a new submodule, or replace the existing submodule if it
    // was created as a placeholder
    if (nameParts.length == 1) {
      const submodule = this.submodulesByName.get(name)
      if (submodule != null) {
        if (submodule.mod instanceof cg.PlaceholderMod) {
          submodule.mod = mod
        } else {
          throw new Error(
            `Assertion failed: multiple modules with the same name`
          )
        }
      } else {
        const newSubmodule = new ModTree(mod)
        this.submodules.push(newSubmodule)
        this.submodulesByName.set(name, newSubmodule)
      }
    }
    // If we're not at the end of the name, then find or create the
    // appropriate submodule and recursively descend into that
    else {
      const name = nameParts[0]
      const remainingName = nameParts.slice(1)
      let submodule = this.submodulesByName.get(name)
      if (submodule == null) {
        // Create the submodule as a placeholder.  If another module
        // later has this name, then it will be swapped in
        submodule = new ModTree(new cg.PlaceholderMod(newModName))
        this.submodules.push(submodule)
        this.submodulesByName.set(name, submodule)
      }
      submodule.addMod(mod, remainingName)
    }
  }

  static toModTree(mods: Array<cg.Mod>): ModTree {
    const root = new ModTree(new cg.PlaceholderMod(``))
    for (const mod of mods) {
      const nameParts = mod.modName.split("::")
      root.addMod(mod, nameParts)
    }
    return root
  }
}
