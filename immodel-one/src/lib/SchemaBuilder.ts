import * as S from "./Schema"

export function buildSchema(fn: (b: ISchemaBuilder) => S.Schema): S.Schema {
  const b = new SchemaBuilder()
  return fn(b)
}

export interface ISchemaBuilder {
  import(spec: ImportSpec, moduleName: string): SchemaBuilder
  entities(newItems: DomainItemsSpec): SchemaBuilder

  domain(): DomainItemBuilder

  entity(options: EntityOptions, items: EntityInstanceItemsSpec): EntityBuilder
  entity(items: EntityInstanceItemsSpec): EntityBuilder

  string(): PropertyBuilder
  number(): PropertyBuilder
  boolean(): PropertyBuilder
  date(): PropertyBuilder
  type(typeName: string): PropertyBuilder

  hashSet(): IndexBuilder
  listSet(): IndexBuilder
  hashMap(...keys: Array<IndexKeysSpec>): IndexBuilder
  sortedList(...keys: Array<IndexKeysSpec>): IndexBuilder
  btree(...keys: Array<IndexKeysSpec>): IndexBuilder
  set(): IndexBuilder
  unique(...keys: Array<IndexKeysSpec>): IndexBuilder
  map(...keys: Array<IndexKeysSpec>): IndexBuilder
  index(...keys: Array<IndexKeysSpec>): IndexBuilder
  sorted(...keys: Array<IndexKeysSpec>): IndexBuilder
  uniqueSorted(...keys: Array<IndexKeysSpec>): IndexBuilder

  hasMany(entity: string): RelationshipBuilderStart
  hasOne(entity: string): RelationshipBuilderStart
  ownsMany(entity: string): RelationshipBuilderStart
  ownsOne(entity: string): RelationshipBuilderStart
  belongsTo(entity: string): RelationshipBuilderStart

  key(name: string): IndexPropertyBuilder
  asc(name: string): IndexPropertyBuilder
  desc(name: string): IndexPropertyBuilder

  is(name: string): PropertyFilterExpBuilder
  and(...expSpec: Array<FilterExpSpec>): AndFilterExpBuilder
  or(...expSpec: Array<FilterExpSpec>): OrFilterExpBuilder
  not(expSpec: FilterExpSpec): NotFilterExpBuilder
}

export class SchemaBuilder implements S.Schema {
  domainBuilder = new DomainItemBuilder()
  instanceBuilder = new EntityInstanceItemBuilder()
  classBuilder = new EntityClassItemBuilder()
  keyBuilder: IndexPropertiesBuilder = indexPropertiesBuilderImpl
  filterBuilder: FilterExpBuilder = filterExpBuilderImpl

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

  entities(newItemsSpec: DomainItemsSpec): SchemaBuilder {
    const newItems =
      typeof newItemsSpec === "function"
        ? newItemsSpec(new DomainItemBuilder())
        : newItemsSpec
    const newDomain = new DomainBuilder().entities(newItems)
    return new SchemaBuilder(this._imports, newDomain)
  }

  // DomainItemBuilder
  domain() {
    return this.domainBuilder
  }

  entity(options: EntityOptions, items: EntityInstanceItemsSpec): EntityBuilder
  entity(items: EntityInstanceItemsSpec): EntityBuilder

  entity(
    arg1: EntityOptions | EntityInstanceItemsSpec,
    arg2?: EntityInstanceItemsSpec | null
  ): EntityBuilder {
    if (arg2 == null) {
      return this.domainBuilder.entity(arg1 as EntityInstanceItemsSpec)
    } else {
      return this.domainBuilder.entity(arg1 as EntityOptions, arg2)
    }
  }

  // PropertiesBuilder
  string() {
    return this.instanceBuilder.string()
  }

  number() {
    return this.instanceBuilder.number()
  }

  boolean() {
    return this.instanceBuilder.boolean()
  }

  date() {
    return this.instanceBuilder.date()
  }

  type(typeName: string) {
    return this.instanceBuilder.type(typeName)
  }

  // IndexesBuilder
  hashSet() {
    return this.classBuilder.hashSet()
  }

  listSet() {
    return this.classBuilder.listSet()
  }

  hashMap(...keys: Array<IndexKeysSpec>) {
    return this.classBuilder.hashMap(...keys)
  }

  sortedList(...keys: Array<IndexKeysSpec>) {
    return this.classBuilder.sortedList(...keys)
  }

  btree(...keys: Array<IndexKeysSpec>) {
    return this.classBuilder.btree(...keys)
  }

  set() {
    return this.classBuilder.set()
  }

  // Convenience shortcuts
  unique(...keys: Array<IndexKeysSpec>) {
    return this.classBuilder.unique(...keys)
  }

  map(...keys: Array<IndexKeysSpec>) {
    return this.classBuilder.map(...keys)
  }

  index(...keys: Array<IndexKeysSpec>) {
    return this.classBuilder.index(...keys)
  }

  sorted(...keys: Array<IndexKeysSpec>) {
    return this.classBuilder.sorted(...keys)
  }

  uniqueSorted(...keys: Array<IndexKeysSpec>) {
    return this.classBuilder.uniqueSorted(...keys)
  }

  // RelationshipsBuilder
  hasMany(entity: string) {
    return this.instanceBuilder.hasMany(entity)
  }

  hasOne(entity: string) {
    return this.instanceBuilder.hasOne(entity)
  }

  ownsMany(entity: string) {
    return this.instanceBuilder.ownsMany(entity)
  }

  ownsOne(entity: string) {
    return this.instanceBuilder.ownsOne(entity)
  }

  belongsTo(entity: string) {
    return this.instanceBuilder.belongsTo(entity)
  }

  // IndexPropertiesBuilder
  key(name: string) {
    return this.keyBuilder(name)
  }

  asc(name: string) {
    return this.keyBuilder.asc(name)
  }

  desc(name: string) {
    return this.keyBuilder.desc(name)
  }

  // FilterExpBuilder
  is(name: string) {
    return this.filterBuilder(name)
  }

  and(...expSpec: Array<FilterExpSpec>) {
    return this.filterBuilder.and(...expSpec)
  }

  or(...expSpec: Array<FilterExpSpec>) {
    return this.filterBuilder.or(...expSpec)
  }

  not(expSpec: FilterExpSpec) {
    return this.filterBuilder.not(expSpec)
  }
}

export type ImportSpec = string | NamedImportsSpec

export type NamedImportsSpec = Record<string, NamedImportSpec>

export type NamedImportSpec = string | true

export type DomainItemsSpec = DomainItemsSpecFunc | S.DomainItems

export type DomainItemsSpecFunc = (b: DomainItemBuilder) => S.DomainItems

export class DomainBuilder implements S.Domain {
  _kind = "Domain" as const

  constructor(public _items: S.DomainItems = {}) {}

  entities(newItemsSpec: DomainItemsSpec): DomainBuilder {
    const newItems =
      typeof newItemsSpec === "function"
        ? newItemsSpec(new DomainItemBuilder())
        : newItemsSpec
    return new DomainBuilder({...this._items, ...newItems})
  }
}

export class DomainItemBuilder {
  domain() {
    return new DomainBuilder()
  }

  entity(options: EntityOptions, items: EntityInstanceItemsSpec): EntityBuilder
  entity(items: EntityInstanceItemsSpec): EntityBuilder

  entity(
    arg1: EntityOptions | EntityInstanceItemsSpec,
    arg2?: EntityInstanceItemsSpec | null
  ): EntityBuilder {
    const options: EntityOptions | null =
      arg2 == null ? (arg1 as EntityOptions) : null
    const itemsSpec: EntityInstanceItemsSpec =
      arg2 ?? (arg1 as EntityInstanceItemsSpec)

    const entityExtends = options && _toName(options.extends)
    const items =
      typeof itemsSpec === "function"
        ? itemsSpec(new EntityInstanceItemBuilder())
        : itemsSpec
    return new EntityBuilder(entityExtends, items)
  }
}

export type EntityOptions = {
  extends: string
}

export type EntityInstanceItemsSpec =
  | EntityInstanceItemsSpecFunc
  | S.EntityInstanceItems

export type EntityInstanceItemsSpecFunc = (
  b: EntityInstanceItemBuilder
) => S.EntityInstanceItems

export class EntityBuilder implements S.Entity {
  _kind = "Entity" as const
  constructor(
    public _entityExtends: S.Name | null = null,
    public _instanceItems: S.EntityInstanceItems = {},
    public _classItems: S.EntityClassItems = {}
  ) {}

  members(newItems: EntityInstanceItemsSpec) {
    return new EntityBuilder(
      this._entityExtends,
      {...this._instanceItems, ...newItems},
      this._classItems
    )
  }

  classMembers(newItemsSpec: EntityClassItemsSpec) {
    const newItems =
      typeof newItemsSpec === "function"
        ? newItemsSpec(new EntityClassItemBuilder())
        : newItemsSpec
    return new EntityBuilder(this._entityExtends, this._instanceItems, {
      ...this._classItems,
      ...newItems,
    })
  }

  indexes(newItems: EntityClassItemsSpec) {
    return this.classMembers(newItems)
  }
}

export class EntityInstanceItemBuilder {
  string() {
    return new PropertyBuilder({
      _kind: "PrimitiveType",
      _typeName: "string",
    })
  }

  number() {
    return new PropertyBuilder({
      _kind: "PrimitiveType",
      _typeName: "number",
    })
  }

  boolean() {
    return new PropertyBuilder({
      _kind: "PrimitiveType",
      _typeName: "boolean",
    })
  }

  date() {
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

export class PropertyBuilder implements S.EntityProperty {
  _kind = "EntityProperty" as const

  constructor(
    public _propertyType: S.Type,
    public _options: Array<S.PropertyOption> = []
  ) {}

  _addOption(option: S.PropertyOption): Array<S.PropertyOption> {
    return [...this._options, option]
  }

  orNull() {
    return new PropertyBuilder(this._propertyType, this._addOption("nullable"))
  }

  assertNotNull() {
    return new PropertyBuilder(
      this._propertyType,
      this._addOption("nonNullAssertion")
    )
  }

  mutable() {
    return new PropertyBuilder(this._propertyType, this._addOption("mutable"))
  }

  computed() {
    return new PropertyBuilder(this._propertyType, this._addOption("computed"))
  }

  auto() {
    return new PropertyBuilder(this._propertyType, this._addOption("auto"))
  }

  autoIncrement() {
    return new PropertyBuilder(
      this._propertyType,
      this._addOption("auto-increment")
    )
  }

  autoUuid() {
    return new PropertyBuilder(this._propertyType, this._addOption("auto-uuid"))
  }

  autoShortUuid() {
    return new PropertyBuilder(
      this._propertyType,
      this._addOption("auto-shortuuid")
    )
  }

  autoDate() {
    return new PropertyBuilder(this._propertyType, this._addOption("auto-date"))
  }
}

export type EntityClassItemsSpec = EntityClassItemsSpecFunc | S.EntityClassItems

export type EntityClassItemsSpecFunc = (
  b: EntityClassItemBuilder
) => S.EntityClassItems

export class EntityClassItemBuilder {
  hashSet() {
    return new IndexBuilder("HashSet")
  }

  listSet() {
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

  set() {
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

export type IndexKeysSpec = IndexKeyOrKeysSpec | IndexKeysSpecFunc

export type IndexKeysSpecFunc = (
  b: IndexPropertiesBuilder
) => IndexKeyOrKeysSpec

export type IndexKeyOrKeysSpec = IndexKeySpec | Array<IndexKeySpec>

export type IndexKeySpec = string | S.IndexProperty

export type IndexPropertiesBuilder = IndexPropertiesBuilderFunc &
  IndexPropertiesBuilderMethods

export type IndexPropertiesBuilderFunc = (name: string) => IndexPropertyBuilder

export type IndexPropertiesBuilderMethods = {
  asc: (name: string) => IndexPropertyBuilder
  desc: (name: string) => IndexPropertyBuilder
}

export const indexPropertiesBuilderImpl: IndexPropertiesBuilder = Object.assign(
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

export class IndexPropertyBuilder implements S.IndexProperty {
  constructor(
    public _name: string,
    public _options: Array<S.IndexPropertyOption> = []
  ) {}

  _addOption(option: S.IndexPropertyOption): Array<S.IndexPropertyOption> {
    return [...this._options, option]
  }

  includeNull() {
    return new IndexPropertyBuilder(this._name, this._addOption("include-null"))
  }

  excludeNull() {
    return new IndexPropertyBuilder(this._name, this._addOption("exclude-null"))
  }

  nullFirst() {
    return new IndexPropertyBuilder(this._name, this._addOption("null-first"))
  }

  nullLast() {
    return new IndexPropertyBuilder(this._name, this._addOption("null-last"))
  }

  asc() {
    return new IndexPropertyBuilder(this._name, this._addOption("asc"))
  }

  desc() {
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

  unique() {
    return new IndexBuilder(
      this._indexType,
      this._properties,
      this._addOption("unique"),
      this._filter,
      this._subindexes
    )
  }

  subindexes(newItems: S.Subindexes) {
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

export type FilterExpSpec = FilterExpItemSpec | FilterExpSpecFunc

export type FilterExpSpecFunc = (b: FilterExpBuilder) => FilterExpItemSpec

export type FilterExpItemSpec = string | S.IndexFilterExpression

export type FilterExpBuilder = FilterExpBuilderFunc & FilterExpBuilderMethods

export type FilterExpBuilderFunc = (
  property: string
) => PropertyFilterExpBuilder

export type FilterExpBuilderMethods = {
  and(...expSpec: Array<FilterExpSpec>): AndFilterExpBuilder
  or(...expSpec: Array<FilterExpSpec>): OrFilterExpBuilder
  not(expSpec: FilterExpSpec): NotFilterExpBuilder
}

const filterExpBuilderImpl: FilterExpBuilder = Object.assign(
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

  optional(): RelationshipBuilder {
    return new RelationshipBuilder(
      this._relationshipType,
      this._conditions,
      true,
      this._subindexes
    )
  }

  subindexes(newItems: S.Subindexes): RelationshipBuilder {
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
  for (const keySpec of keys) {
    const key =
      typeof keySpec === "function"
        ? keySpec(indexPropertiesBuilderImpl)
        : keySpec
    if (typeof key === "string") {
      ret.push({
        _name: key,
        _options: [],
      })
    } else if (Array.isArray(key)) {
      for (const k2 of key) {
        if (typeof k2 === "string") {
          ret.push({
            _name: k2,
            _options: [],
          })
        } else {
          ret.push(k2)
        }
      }
    } else {
      ret.push(key)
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

function _toFilterExp(expSpec: FilterExpSpec): S.IndexFilterExpression {
  const exp =
    typeof expSpec === "function" ? expSpec(filterExpBuilderImpl) : expSpec
  if (typeof exp === "string") {
    return {
      _kind: "PropertyIndexFilterExpression",
      _property: exp,
    }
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
