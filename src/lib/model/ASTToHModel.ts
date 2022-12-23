// Converts a parsed AST from a model definition file into a
// hierarhcical model

import {AST, HM} from "../index"

export class ASTToHModel {
  private constructor() {}

  static convertASTToHModel(src: AST.ASTDefsFile): HM.HModel {
    const c = new ASTToHModel()
    const ret = c.fromDefsFile(src)
    return ret
  }

  fromDefsFile(src: AST.ASTDefsFile): HM.HModel {
    const entries = src.defs.map((d) => this.fromDef(d))
    return {
      root: {
        type: "Package",
        entries,
      },
    }
  }

  fromDef(src: AST.ASTDef): HM.HPackageEntry {
    switch (src.type) {
      case "Entity": {
        const name = src.name
        const extendsEntity = src.extendsEntity
        return {type: "Entity", name, extendsEntity}
      }
      case "Package": {
        const name = src.name
        const entries = src.defs.map((d) => this.fromDef(d))
        return {type: "Package", name, entries}
      }
      // Make sure all values are handled
      default: {
        const unexpected: never = src
        throw new Error(`Unhandled value`)
      }
    }
  }
}
