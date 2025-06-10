import * as S from "./Schema.js"
import * as AST from "./AST.js"

export function schemaToAST(src: S.Schema): AST.GrammarRoot {
  return {
    root: {
      items: toModelFileItems(src),
    },
  }
}

function toModelFileItems(src: S.Schema): Array<AST.ModelFileItem> {
  return [...toImports(src._imports), ...toDomainItems(src._domain._items)]
}

function toImports(
  src: Array<S.ImportDeclaration>
): Array<AST.ImportDeclaration> {
  return src.map((s) => toImport(s))
}

function toImport(src: S.ImportDeclaration): AST.ImportDeclaration {
  const {_imported, _moduleName} = src
  switch (_imported._kind) {
    case "DefaultImported":
      return {
        type: "Import",
        imported: {
          type: "DefaultImported",
          name: _imported._name,
        },
        moduleName: _moduleName,
      }
    case "AllImported":
      return {
        type: "Import",
        imported: {
          type: "AllImported",
          alias: _imported._alias,
        },
        moduleName: _moduleName,
      }
    case "NamedImporteds":
      return {
        type: "Import",
        imported: {
          type: "NamedImporteds",
          importeds: _imported._importeds.map((i) => ({
            name: i.name,
            alias: i._alias,
          })),
        },
        moduleName: _moduleName,
      }
  }
}

function toDomainItems(src: S.DomainItems): Array<AST.DomainItem> {
  const ret: Array<AST.DomainItem> = []
  for (const [name, item] of Object.entries(src)) {
    ret.push(toDomainItem(name, item))
  }
  return ret
}

function toDomainItem(name: string, src: S.DomainItem): AST.DomainItem {
  switch (src._kind) {
    case "Domain":
      return {
        type: "Domain",
        name,
        items: toDomainItems(src._items),
      }
    case "Entity":
      return {
        type: "Entity",
        name,
        entityExtends: toNameOrNull(src._entityExtends),
        items: toEntityItems(src._instanceItems, src._classItems),
      }
  }
}

function toNameOrNull(src: S.Name | null): AST.Name | null {
  if (src == null) {
    return null
  } else {
    return toName(src)
  }
}

function toName(src: S.Name): AST.Name {
  switch (src._kind) {
    case "UnqualifiedName":
      return {
        type: "UnqualifiedName",
        name: src._name,
      }
    case "QualifiedName":
      return {
        type: "QualifiedName",
        name: src._name,
      }
  }
}

function toEntityItems(
  instanceItems: S.EntityInstanceItems,
  classItems: S.EntityClassItems
): Array<AST.EntityItem> {
  const ret: Array<AST.EntityItem> = []
  for (const [name, item] of Object.entries(instanceItems)) {
    ret.push(toEntityInstanceItem(name, item))
  }
  for (const [name, item] of Object.entries(classItems)) {
    ret.push(toEntityClassItem(name, item))
  }
  return ret
}

function toEntityInstanceItem(
  name: string,
  src: S.EntityInstanceItem
): AST.EntityItem {
  switch (src._kind) {
    case "EntityProperty":
      return toEntityProperty(name, src)
    case "EntityRelationship":
      return toEntityRelationship(name, src)
  }
}

function toEntityClassItem(
  name: string,
  src: S.EntityClassItem
): AST.EntityItem {
  switch (src._kind) {
    case "EntityIndex":
      return toEntityIndex(name, src)
  }
}

function toEntityProperty(name: string, src: S.EntityProperty): AST.EntityItem {
  return {
    type: "EntityProperty",
    name,
    requirement: toEntityPropertyRequirement(src._options),
    propertyType: toType(src._propertyType),
    preOptions: toEntityPropertyPreOptions(src._options),
    options: toEntityPropertyOptions(src._options),
  }
}

function toEntityPropertyRequirement(
  src: Array<S.PropertyOption>
): AST.PropertyRequirement | null {
  for (const opt of src) {
    switch (opt) {
      case "nullable":
        return "nullable"
      case "nonNullAssertion":
        return "nonNullAssertion"
      case "mutable":
      case "computed":
      case "auto":
      case "auto-increment":
      case "auto-uuid":
      case "auto-shortuuid":
      case "auto-date":
        break
      default:
        const unexpected: never = opt
    }
  }
  return null
}

function toType(src: S.Type): AST.Type {
  switch (src._kind) {
    case "NamedType":
      return {
        type: "NamedType",
        typeName: toName(src._typeName),
      }
    case "PrimitiveType":
      return {
        type: "PrimitiveType",
        typeName: src._typeName,
      }
  }
}

function toEntityPropertyPreOptions(
  src: Array<S.PropertyOption>
): Array<AST.PropertyPreOption> {
  const ret: Array<AST.PropertyPreOption> = []
  for (const opt of src) {
    switch (opt) {
      case "mutable":
        ret.push("mut")
        break
      case "nullable":
      case "nonNullAssertion":
      case "computed":
      case "auto":
      case "auto-increment":
      case "auto-uuid":
      case "auto-shortuuid":
      case "auto-date":
        break
      default:
        const unexpected: never = opt
    }
  }
  return ret
}

function toEntityPropertyOptions(
  src: Array<S.PropertyOption>
): Array<AST.PropertyOption> {
  const ret: Array<AST.PropertyOption> = []
  for (const opt of src) {
    switch (opt) {
      case "computed":
        ret.push("computed")
        break
      case "auto":
        ret.push("auto")
        break
      case "auto-increment":
        ret.push("auto-increment")
        break
      case "auto-uuid":
        ret.push("auto-uuid")
        break
      case "auto-shortuuid":
        ret.push("auto-shortuuid")
        break
      case "auto-date":
        ret.push("auto-date")
        break
      case "mutable":
      case "nullable":
      case "nonNullAssertion":
        break
      default:
        const unexpected: never = opt
    }
  }
  return ret
}

function toEntityRelationship(
  name: string,
  src: S.EntityRelationship
): AST.EntityItem {
  return {
    type: "EntityRelationship",
    relationshipType: toRelationshipType(src._relationshipType),
    name,
    optional: src._optional,
    conditions: toRelationshipConditions(src._conditions),
    subindexes: toSubindexes(src._subindexes),
  }
}

function toRelationshipType(src: S.RelationshipType): AST.RelationshipType {
  return src
}

function toRelationshipConditions(
  src: S.RelationshipConditions
): AST.RelationshipConditions {
  return {
    otherEntity: toName(src._otherEntity),
    otherKey: toRelationshipKey(src._otherKey),
    ourKey: toRelationshipKey(src._ourKey),
  }
}

function toRelationshipKey(src: S.RelationshipKey): AST.RelationshipKey {
  switch (src._kind) {
    case "SingleRelationshipKey":
      return {
        type: "SingleRelationshipKey",
        name: src._name,
      }
    case "MultiRelationshipKey":
      return {
        type: "MultiRelationshipKey",
        names: src._names,
      }
  }
}

function toEntityIndex(name: string, src: S.EntityIndex): AST.EntityIndex {
  return {
    type: "EntityIndex",
    name,
    indexType: src._indexType,
    indexTypeOptions: src._indexTypeOptions,
    properties: toIndexProperties(src._properties),
    filter: toIndexFilter(src._filter),
    subindexes: toSubindexes(src._subindexes),
  }
}

function toIndexProperties(
  src: Array<S.IndexProperty>
): Array<AST.IndexProperty> {
  return src.map((s) => toIndexProperty(s))
}

function toIndexProperty(src: S.IndexProperty): AST.IndexProperty {
  return {
    name: src._name,
    options: src._options,
  }
}

function toIndexFilter(src: S.IndexFilter | null): AST.IndexFilter | null {
  if (src == null) {
    return null
  } else {
    return {
      filterType: src._filterType,
      exp: toIndexFilterExpression(src._exp),
    }
  }
}

function toIndexFilterExpression(
  src: S.IndexFilterExpression
): AST.IndexFilterExpression {
  switch (src._kind) {
    case "AndIndexFilterExpression":
      return {
        type: "AndIndexFilterExpression",
        exps: src._exps.map((s) => toIndexFilterExpression(s)),
      }
    case "OrIndexFilterExpression":
      return {
        type: "OrIndexFilterExpression",
        exps: src._exps.map((s) => toIndexFilterExpression(s)),
      }
    case "NotIndexFilterExpression":
      return {
        type: "NotIndexFilterExpression",
        exp: toIndexFilterExpression(src._exp),
      }
    case "PropertyIndexFilterExpression":
      return {
        type: "PropertyIndexFilterExpression",
        property: src._property,
      }
  }
}

function toSubindexes(src: S.Subindexes): Array<AST.EntityIndex> | null {
  const ret: Array<AST.EntityIndex> = []
  for (const [name, item] of Object.entries(src)) {
    ret.push(toEntityIndex(name, item))
  }
  return ret.length > 0 ? ret : null
}
