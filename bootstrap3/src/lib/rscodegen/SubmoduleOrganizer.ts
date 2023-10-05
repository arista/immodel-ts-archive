import {Mod} from "./Mod"

export class SubmoduleOrganizer {
  submodules: Array<Mod> = []
  submodulesByName = new Map<string, Mod>()

  constructor(root: Mod, submodules: Array<Mod>) {
    const submodulesByName = new Map<string, Mod>()
    for (const submodule of submodules) {
      submodulesByName.set(submodule.modName, submodule)
    }
  }
}

export class PlaceholderMod extends Mod {
  constructor(modName: string) {
    super("Mod.ts", modName)
  }

  doGenerate() {}
}
