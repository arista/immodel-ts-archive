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
        const properties = this.propertiesFromEntityDecls(src.entityDecls)
        const indexes = this.indexesFromEntityDecls(src.entityDecls)
        return {type: "Entity", name, extendsEntity, properties, indexes}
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

  propertiesFromEntityDecls(
    src: Array<AST.ASTEntityDecl> | null
  ): Array<HM.HProperty> {
    const ret: Array<HM.HProperty> = []
    if (src != null) {
      for (const entityDecl of src) {
        if (entityDecl.type === "PropertyDecl") {
          ret.push({
            name: entityDecl.name,
            propertyType: entityDecl.propertyType,
            optional: entityDecl.optional,
          })
        }
      }
    }
    return ret
  }

  indexesFromEntityDecls(
    src: Array<AST.ASTEntityDecl> | null
  ): Array<HM.HIndex> {
    const ret: Array<HM.HIndex> = []
    if (src != null) {
      for (const entityDecl of src) {
        if (entityDecl.type === "IndexDecl") {
          const properties = this.fromIndexProperties(entityDecl.properties)
          ret.push({
            name: entityDecl.name,
            properties,
          })
        }
      }
    }
    return ret
  }

  fromIndexProperties(
    src: Array<AST.ASTIndexProperty> | null
  ): Array<HM.HIndexProperty> {
    const ret: Array<HM.HIndexProperty> = []

    if (src != null) {
      for (const p of src) {
        const hp = this.fromIndexProperty(p)
        ret.push(hp)
      }
    }

    return ret
  }

  fromIndexProperty(src: AST.ASTIndexProperty): HM.HIndexProperty {
    // Get the parameters
    let hash = false
    let uniq = false
    let sortKeys = false
    let asc = false
    let desc = false
    let withNull = false
    let nullFirst = false
    let nullLast = false
    if (src.params != null) {
      for (const param of src.params) {
        switch (param) {
          case "hash":
            hash = true
            break
          case "uniq":
            uniq = true
            break
          case "sort-keys":
            sortKeys = true
            break
          case "asc":
            asc = true
            break
          case "desc":
            desc = true
            break
          case "with-null":
            withNull = true
            break
          case "null-first":
            nullFirst = true
            break
          case "null-last":
            nullLast = true
            break
        }
      }
    }

    let indexType: HM.HIndexType = "ManyHash"
    if (!sortKeys && (asc || desc)) {
      indexType = "Sort"
    } else if (uniq) {
      indexType = "UniqueHash"
    }

    let withSortedKeys = sortKeys

    let nullPolicy: HM.HIndexNullPolicy = "IgnoreNull"
    if (withNull || nullFirst || nullLast) {
      if (nullFirst && nullLast) {
        // FIXME - error message
        throw new Error(`Only one of null-first or null-last may be specified`)
      }
      if (nullFirst) {
        nullPolicy = "NullFirst"
      } else if (nullLast) {
        nullPolicy = "NullLast"
      } else {
        nullPolicy = "NullFirst"
      }
    }

    let sortDirection: HM.HIndexSortDirection = "Ascending"
    if (asc && desc) {
      // FIXME - error message
      throw new Error(`Only one of asc or desc may be specified`)
    }
    if (hash && !sortKeys && (asc || desc)) {
      // FIXME - error message
      throw new Error(
        `A hash index may not specify asc or desc unless sort-keys is also specified`
      )
    }
    if (desc) {
      sortDirection = "Descending"
    }

    return {
      propertyName: src.name,
      indexType,
      withSortedKeys,
      sortDirection,
      nullPolicy,
    }
  }
}
