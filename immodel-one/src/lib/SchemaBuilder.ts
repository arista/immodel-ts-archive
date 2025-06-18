import * as S from "./Schema"

export function buildSchema(fn: (b: SchemaBuilder) => S.Schema): S.Schema {
  const b = new SchemaBuilder()
  return fn(b)
}

export class SchemaBuilder implements S.Schema {
  constructor(
    public _imports: Array<S.ImportDeclaration> = [],
    public _domain: S.Domain = {
      _kind: "Domain",
      _items: {},
    }
  ) {}

  import(spec: ImportSpec, moduleName: string): SchemaBuilder {
    const imports = _toImports(spec)
    if (imports.length > 0) {
      const newImports: Array<S.ImportDeclaration> = imports.map((i) => ({
        _kind: "Import",
        _imported: i,
        _moduleName: moduleName,
      }))
      return new SchemaBuilder([...this._imports, ...newImports], this._domain)
    } else {
      return this
    }
  }

  domain(fn: (b: DomainBuilder) => S.Domain): SchemaBuilder {
    const b = new DomainBuilder()
    const newDomain = fn(b)
    return new SchemaBuilder(this._imports, newDomain)
  }

  entities(fn: (b: DomainItemBuilder) => S.DomainItems): SchemaBuilder {
    const newDomain = new DomainBuilder().entities(fn)
    return new SchemaBuilder(this._imports, newDomain)
  }
}

export type ImportSpec = string | NamedImportsSpec

export type NamedImportsSpec = Record<string, NamedImportSpec>

export type NamedImportSpec = string | true

export class DomainBuilder implements S.Domain {
  _kind = "Domain" as const

  constructor(public _items: S.DomainItems = {}) {}

  entities(fn: (b: DomainItemBuilder) => S.DomainItems): DomainBuilder {
    const b = new DomainItemBuilder()
    const newItems = fn(b)
    return new DomainBuilder({...this._items, ...newItems})
  }
}

export class DomainItemBuilder {
  get domain() {
    return new DomainBuilder()
  }

  get entity() {
    return new EntityBuilder()
  }
}

export class EntityBuilder implements S.Entity {
  _kind = "Entity" as const
  constructor(
    public _entityExtends: S.Name | null = null,
    public _instanceItems: S.EntityInstanceItems = {},
    public _classItems: S.EntityClassItems = {}
  ) {}

  properties(fn: (b: PropertiesBuilder) => S.EntityInstanceItems) {
    const b = new PropertiesBuilder()
    const newItems = fn(b)
    return new EntityBuilder(
      this._entityExtends,
      {...this._instanceItems, ...newItems},
      this._classItems
    )
  }

  relationships(fn: (b: RelationshipsBuilder) => S.EntityInstanceItems) {
    const b = new RelationshipsBuilder()
    const newItems = fn(b)
    return new EntityBuilder(
      this._entityExtends,
      {...this._instanceItems, ...newItems},
      this._classItems
    )
  }

  indexes(fn: (b: IndexesBuilder) => S.EntityClassItems) {
    const b = new IndexesBuilder()
    const newItems = fn(b)
    return new EntityBuilder(this._entityExtends, this._instanceItems, {
      ...this._classItems,
      ...newItems,
    })
  }
}

export class PropertiesBuilder {
  get string() {
    return new PropertyBuilder({
      _kind: "PrimitiveType",
      _typeName: "string",
    })
  }

  get number() {
    return new PropertyBuilder({
      _kind: "PrimitiveType",
      _typeName: "number",
    })
  }

  get boolean() {
    return new PropertyBuilder({
      _kind: "PrimitiveType",
      _typeName: "boolean",
    })
  }

  get date() {
    return new PropertyBuilder({
      _kind: "PrimitiveType",
      _typeName: "Date",
    })
  }

  type(typeName: string) {
    return new PropertyBuilder({
      _kind: "NamedType",
      _typeName: _toName(typeName),
    })
  }
}

export class PropertyBuilder implements S.EntityProperty {
  _kind = "EntityProperty" as const

  constructor(
    public _propertyType: S.Type,
    public _options: Array<S.PropertyOption> = []
  ) {}

  _addOption(option: S.PropertyOption): Array<S.PropertyOption> {
    return [...this._options, option]
  }

  get orNull() {
    return new PropertyBuilder(this._propertyType, this._addOption("nullable"))
  }

  get assertNotNull() {
    return new PropertyBuilder(
      this._propertyType,
      this._addOption("nonNullAssertion")
    )
  }

  get mutable() {
    return new PropertyBuilder(this._propertyType, this._addOption("mutable"))
  }

  get computed() {
    return new PropertyBuilder(this._propertyType, this._addOption("computed"))
  }

  get auto() {
    return new PropertyBuilder(this._propertyType, this._addOption("auto"))
  }

  get autoIncrement() {
    return new PropertyBuilder(
      this._propertyType,
      this._addOption("auto-increment")
    )
  }

  get autoUuid() {
    return new PropertyBuilder(this._propertyType, this._addOption("auto-uuid"))
  }

  get autoShortUuid() {
    return new PropertyBuilder(
      this._propertyType,
      this._addOption("auto-shortuuid")
    )
  }

  get autoDate() {
    return new PropertyBuilder(this._propertyType, this._addOption("auto-date"))
  }
}

export class IndexesBuilder {
  get hashSet() {
    return new IndexBuilder("HashSet")
  }

  get listSet() {
    return new IndexBuilder("ListSet")
  }

  hashMap(...keys: Array<IndexKeysSpec>) {
    return new IndexBuilder("HashMap", _toIndexProperties(keys))
  }

  sortedList(...keys: Array<IndexKeysSpec>) {
    return new IndexBuilder("SortedList", _toIndexProperties(keys))
  }

  btree(...keys: Array<IndexKeysSpec>) {
    return new IndexBuilder("BTree", _toIndexProperties(keys))
  }

  get set() {
    return new IndexBuilder("HashSet")
  }

  // Convenience shortcuts
  unique(...keys: Array<IndexKeysSpec>) {
    return new IndexBuilder("HashMap", _toIndexProperties(keys), ["unique"])
  }

  map(...keys: Array<IndexKeysSpec>) {
    return new IndexBuilder("HashMap", _toIndexProperties(keys))
  }

  index(...keys: Array<IndexKeysSpec>) {
    return new IndexBuilder("HashMap", _toIndexProperties(keys))
  }

  sorted(...keys: Array<IndexKeysSpec>) {
    return new IndexBuilder("SortedList", _toIndexProperties(keys))
  }

  uniqueSorted(...keys: Array<IndexKeysSpec>) {
    return new IndexBuilder("SortedList", _toIndexProperties(keys), ["unique"])
  }
}

export type IndexKeysSpec = string | IndexKeySpecFunc

export type IndexKeySpecFunc = (
  b: IndexPropertiesBuilder
) => S.IndexProperty | Array<S.IndexProperty>

export type IndexPropertiesBuilder = IndexPropertiesBuilderFunc &
  IndexPropertiesBuilderMethods

export type IndexPropertiesBuilderFunc = (name: string) => IndexPropertyBuilder

export type IndexPropertiesBuilderMethods = {
  asc: (name: string) => IndexPropertyBuilder
  desc: (name: string) => IndexPropertyBuilder
}

export class IndexPropertyBuilder implements S.IndexProperty {
  constructor(
    public _name: string,
    public _options: Array<S.IndexPropertyOption> = []
  ) {}

  _addOption(option: S.IndexPropertyOption): Array<S.IndexPropertyOption> {
    return [...this._options, option]
  }

  get includeNull() {
    return new IndexPropertyBuilder(this._name, this._addOption("include-null"))
  }

  get excludeNull() {
    return new IndexPropertyBuilder(this._name, this._addOption("exclude-null"))
  }

  get nullFirst() {
    return new IndexPropertyBuilder(this._name, this._addOption("null-first"))
  }

  get nullLast() {
    return new IndexPropertyBuilder(this._name, this._addOption("null-last"))
  }

  get asc() {
    return new IndexPropertyBuilder(this._name, this._addOption("asc"))
  }

  get desc() {
    return new IndexPropertyBuilder(this._name, this._addOption("desc"))
  }
}

export class IndexBuilder implements S.EntityIndex {
  _kind = "EntityIndex" as const

  constructor(
    public _indexType: S.IndexType,
    public _properties: Array<S.IndexProperty> = [],
    public _indexTypeOptions: Array<S.IndexTypeOption> = [],
    public _filter: S.IndexFilter | null = null,
    public _subindexes: S.Subindexes = {}
  ) {}

  _addOption(option: S.IndexTypeOption): Array<S.IndexTypeOption> {
    return [...this._indexTypeOptions, option]
  }

  get unique() {
    return new IndexBuilder(
      this._indexType,
      this._properties,
      this._addOption("unique"),
      this._filter,
      this._subindexes
    )
  }

  subindexes(fn: (b: IndexesBuilder) => S.Subindexes) {
    const b = new IndexesBuilder()
    const newItems = fn(b)
    return new IndexBuilder(
      this._indexType,
      this._properties,
      this._indexTypeOptions,
      this._filter,
      {...this._subindexes, ...newItems}
    )
  }

  if(expSpec: FilterExpSpec): IndexBuilder {
    const exp = _toFilterExp(expSpec)
    const filter: S.IndexFilter = {
      _filterType: "if",
      _exp: exp,
    }
    return new IndexBuilder(
      this._indexType,
      this._properties,
      this._indexTypeOptions,
      filter,
      this._subindexes
    )
  }

  unless(expSpec: FilterExpSpec): IndexBuilder {
    const exp = _toFilterExp(expSpec)
    const filter: S.IndexFilter = {
      _filterType: "unless",
      _exp: exp,
    }
    return new IndexBuilder(
      this._indexType,
      this._properties,
      this._indexTypeOptions,
      filter,
      this._subindexes
    )
  }
}

export type FilterExpSpec = string | FilterExpSpecFunc | S.IndexFilterExpression

export type FilterExpSpecFunc = (b: FilterExpBuilder) => S.IndexFilterExpression

export type FilterExpBuilder = FilterExpBuilderFunc & FilterExpBuilderMethods

export type FilterExpBuilderFunc = (
  property: string
) => PropertyFilterExpBuilder

export type FilterExpBuilderMethods = {
  and(...expSpec: Array<FilterExpSpec>): AndFilterExpBuilder
  or(...expSpec: Array<FilterExpSpec>): OrFilterExpBuilder
  not(expSpec: FilterExpSpec): NotFilterExpBuilder
}

export class NotFilterExpBuilder implements S.NotIndexFilterExpression {
  _kind = "NotIndexFilterExpression" as const
  constructor(public _exp: S.IndexFilterExpression) {}

  and(...expSpec: Array<FilterExpSpec>): AndFilterExpBuilder {
    const e = _toAnd(expSpec)
    return new AndFilterExpBuilder([this, e])
  }

  or(...expSpec: Array<FilterExpSpec>): OrFilterExpBuilder {
    const e = _toOr(expSpec)
    return new OrFilterExpBuilder([this, e])
  }
}

export class AndFilterExpBuilder implements S.AndIndexFilterExpression {
  _kind = "AndIndexFilterExpression" as const
  constructor(public _exps: Array<S.IndexFilterExpression> = []) {}

  and(...expSpec: Array<FilterExpSpec>): AndFilterExpBuilder {
    const e = _toAnd(expSpec)
    return new AndFilterExpBuilder([this, e])
  }

  or(...expSpec: Array<FilterExpSpec>): OrFilterExpBuilder {
    const e = _toOr(expSpec)
    return new OrFilterExpBuilder([this, e])
  }
}

export class OrFilterExpBuilder implements S.OrIndexFilterExpression {
  _kind = "OrIndexFilterExpression" as const
  constructor(public _exps: Array<S.IndexFilterExpression> = []) {}

  and(...expSpec: Array<FilterExpSpec>): AndFilterExpBuilder {
    const e = _toAnd(expSpec)
    if (this._exps.length === 1) {
      return new AndFilterExpBuilder([this._exps[0]!, e])
    } else if (this._exps.length > 1) {
      const last = this._exps[this._exps.length - 1]!
      const rest = this._exps.slice(0, this._exps.length - 1)
      return new AndFilterExpBuilder([
        new OrFilterExpBuilder(rest),
        new AndFilterExpBuilder([last, e]),
      ])
    } else {
      return e
    }
  }

  or(...expSpec: Array<FilterExpSpec>): OrFilterExpBuilder {
    const e = _toOr(expSpec)
    return new OrFilterExpBuilder([this, e])
  }
}

export class PropertyFilterExpBuilder
  implements S.PropertyIndexFilterExpression
{
  _kind = "PropertyIndexFilterExpression" as const
  constructor(public _property: string) {}

  and(...expSpec: Array<FilterExpSpec>): AndFilterExpBuilder {
    const e = _toAnd(expSpec)
    return new AndFilterExpBuilder([this, e])
  }

  or(...expSpec: Array<FilterExpSpec>): OrFilterExpBuilder {
    const e = _toOr(expSpec)
    return new OrFilterExpBuilder([this, e])
  }
}

export class RelationshipsBuilder {
  hasMany(entity: string) {
    return new RelationshipBuilderStart("has-many", _toName(entity))
  }
  hasOne(entity: string) {
    return new RelationshipBuilderStart("has-one", _toName(entity))
  }
  ownsMany(entity: string) {
    return new RelationshipBuilderStart("owns-many", _toName(entity))
  }
  ownsOne(entity: string) {
    return new RelationshipBuilderStart("owns-one", _toName(entity))
  }
  belongsTo(entity: string) {
    return new RelationshipBuilderStart("belongs-to", _toName(entity))
  }
}

export class RelationshipBuilderStart {
  constructor(
    public _relationshipType: S.RelationshipType,
    public _otherEntity: S.Name
  ) {}

  whose(key: RelationshipKey): RelationshipBuilderWhose {
    return new RelationshipBuilderWhose(
      this._relationshipType,
      this._otherEntity,
      _toRelationshipKey(key)
    )
  }
}

export class RelationshipBuilderWhose {
  constructor(
    public _relationshipType: S.RelationshipType,
    public _otherEntity: S.Name,
    public _otherKey: S.RelationshipKey
  ) {}

  equals(key: RelationshipKey): RelationshipBuilder {
    return new RelationshipBuilder(this._relationshipType, {
      _otherEntity: this._otherEntity,
      _otherKey: this._otherKey,
      _ourKey: _toRelationshipKey(key),
    })
  }
}

export class RelationshipBuilder implements S.EntityRelationship {
  _kind = "EntityRelationship" as const

  constructor(
    public _relationshipType: S.RelationshipType,
    public _conditions: S.RelationshipConditions,
    public _optional: boolean = false,
    public _subindexes: S.Subindexes = {}
  ) {}

  get optional(): RelationshipBuilder {
    return new RelationshipBuilder(
      this._relationshipType,
      this._conditions,
      true,
      this._subindexes
    )
  }

  subindexes(fn: (b: IndexesBuilder) => S.Subindexes): RelationshipBuilder {
    const b = new IndexesBuilder()
    const newItems = fn(b)
    return new RelationshipBuilder(
      this._relationshipType,
      this._conditions,
      this._optional,
      {...this._subindexes, ...newItems}
    )
  }
}

function _toImports(spec: ImportSpec): Array<S.Imported> {
  if (typeof spec === "string") {
    return [
      {
        _kind: "DefaultImported",
        _name: spec,
      },
    ]
  } else {
    const ret: Array<S.Imported> = []
    const named: Array<S.NamedImported> = []
    for (const [key, val] of Object.entries(spec)) {
      if (key === "*") {
        if (typeof val !== "string") {
          throw new Error(`Import declaration for "*" must have a string alias`)
        }
        ret.push({
          _kind: "AllImported",
          _alias: val,
        })
      } else {
        if (typeof val !== "string") {
          named.push({
            name: key,
            _alias: null,
          })
        } else {
          named.push({
            name: key,
            _alias: val,
          })
        }
      }
    }
    if (named.length > 0) {
      ret.push({
        _kind: "NamedImporteds",
        _importeds: named,
      })
    }
    return ret
  }
}

function _toIndexProperties(
  keys: Array<IndexKeysSpec>
): Array<S.IndexProperty> {
  const ret: Array<S.IndexProperty> = []
  for (const key of keys) {
    if (typeof key === "string") {
      ret.push({
        _name: key,
        _options: [],
      })
    } else {
      const b: IndexPropertiesBuilder = Object.assign(
        (name: string) => {
          return new IndexPropertyBuilder(name)
        },
        {
          asc: (name: string) => {
            return new IndexPropertyBuilder(name, ["asc"])
          },
          desc: (name: string) => {
            return new IndexPropertyBuilder(name, ["desc"])
          },
        }
      )
      const newKeys = key(b)
      if (Array.isArray(newKeys)) {
        ret.push(...newKeys)
      } else {
        ret.push(newKeys)
      }
    }
  }
  return ret
}

function _toName(name: string): S.Name {
  const parts = name.split(".")
  if (parts.length > 1) {
    return {
      _kind: "UnqualifiedName",
      _name: parts[0]!,
    }
  } else {
    return {
      _kind: "QualifiedName",
      _name: parts,
    }
  }
}

function _toFilterExp(exp: FilterExpSpec): S.IndexFilterExpression {
  if (typeof exp === "string") {
    return {
      _kind: "PropertyIndexFilterExpression",
      _property: exp,
    }
  } else if (typeof exp === "function") {
    const b: FilterExpBuilder = Object.assign(
      (name: string) => {
        return new PropertyFilterExpBuilder(name)
      },
      {
        and: (...expSpec: Array<FilterExpSpec>): AndFilterExpBuilder => {
          const exps = expSpec.map((expSpec) => _toFilterExp(expSpec))
          return new AndFilterExpBuilder(exps)
        },
        or: (...expSpec: Array<FilterExpSpec>): OrFilterExpBuilder => {
          const exps = expSpec.map((expSpec) => _toFilterExp(expSpec))
          return new OrFilterExpBuilder(exps)
        },
        not: (expSpec: FilterExpSpec): NotFilterExpBuilder => {
          const exp = _toFilterExp(expSpec)
          return new NotFilterExpBuilder(exp)
        },
      }
    )

    //{new FilterExpBuilder()
    return exp(b)
  } else {
    return exp
  }
}

function _toFilterExps(
  exps: Array<FilterExpSpec>
): Array<S.IndexFilterExpression> {
  return exps.map((exp) => _toFilterExp(exp))
}

function _toAnd(expSpec: Array<FilterExpSpec>): AndFilterExpBuilder {
  const exps = _toFilterExps(expSpec)
  return new AndFilterExpBuilder(exps)
}

function _toOr(expSpec: Array<FilterExpSpec>): OrFilterExpBuilder {
  const exps = _toFilterExps(expSpec)
  return new OrFilterExpBuilder(exps)
}

export type RelationshipKey = string | Array<string>

function _toRelationshipKey(key: RelationshipKey): S.RelationshipKey {
  if (Array.isArray(key)) {
    return {
      _kind: "MultiRelationshipKey",
      _names: key,
    }
  } else {
    return {
      _kind: "SingleRelationshipKey",
      _name: key,
    }
  }
}

const s2 = buildSchema((b) =>
  b.entities((e) => ({
    User: e.entity
      .properties((p) => ({
        name: p.string,
        age: p.number.orNull,
      }))
      .relationships((r) => ({
        users: r.hasMany("User").whose("id").equals("user_id"),
      }))
      .indexes((i) => ({
        all: i.hashSet,
        byName: i
          .hashMap("name", (p) => [p("age").asc, p("birthday").nullFirst])
          .subindexes((i) => ({
            byAge: i.hashMap((p) => p.asc("age"), "date"),
          }))
          .if((f) => f.and("a", "b", f.or("d", "e")))
          .unless((f) => f("a").or("b").and("c").and("d")),
      })),
  }))
)
