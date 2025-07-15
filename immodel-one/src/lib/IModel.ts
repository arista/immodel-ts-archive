// Abstract model declared by the model file

export class Model {
  topLevelDomain = new TopLevelDomain()
  entities = new Array<Entity>()
  entitiesByFullName = new Map<string, Entity>()
  domains = new Array<Domain>()
  importDeclarations: Array<ImportDeclaration> = []
  importDeclarationsByName = new Map<string, ImportDeclaration>()

  constructor() {
    this.domains.push(this.topLevelDomain)
  }
}

export type ModelNamespaceItem = Domain | Entity | ImportDeclaration

export class Domain {
  entities = new Array<Entity>()
  entitiesByName = new Map<string, Entity>()
  domains = new Array<NamedDomain>()
  namespaceItemsByName = new Map<string, ModelNamespaceItem>()

  get requiresConfiguration() {
    for (const entity of this.entities) {
      if (entity.requiresConfiguration) {
        return true
      }
    }
    for (const domain of this.domains) {
      if (domain.requiresConfiguration) {
        return true
      }
    }
    return false
  }
}

export class TopLevelDomain extends Domain {}

export class NamedDomain extends Domain {
  constructor(
    public name: string,
    public fullName: string,
    public fullNameParts: Array<string>
  ) {
    super()
  }
}

export type DomainNamespaceItem = NamedDomain | Entity

export class Entity {
  extendsEntity: Entity | null = null
  ancestors!: Array<Entity>
  descendants!: Array<Entity>
  ancestorsSet = new Set<Entity>()
  descendantsSet = new Set<Entity>()

  properties: Array<Property> = []
  propertiesByName = new Map<string, Property>()
  declaredProperties: Array<Property> = []
  declaredPropertiesByName = new Map<string, Property>()

  indexes: Array<EntityIndex> = []
  indexesByName = new Map<string, EntityIndex>()
  declaredIndexes: Array<EntityIndex> = []
  declaredIndexesByName = new Map<string, EntityIndex>()

  relationships: Array<Relationship> = []
  relationshipsByName = new Map<string, Relationship>()
  declaredRelationships: Array<Relationship> = []
  declaredRelationshipsByName = new Map<string, Relationship>()

  items: Array<EntityItem> = []
  itemsByName = new Map<string, EntityItem>()
  declaredItems: Array<EntityItem> = []
  declaredItemsByName = new Map<string, EntityItem>()

  constructor(
    public name: string,
    public fullName: string,
    public fullNameParts: Array<string>
  ) {}

  get hasAncestors() {
    return this.ancestors.length > 0
  }

  isAncestorOf(entity: Entity) {
    return this.descendantsSet.has(entity)
  }

  isOrIsAncestorOf(entity: Entity) {
    return entity === this || this.isAncestorOf(entity)
  }

  isDescendantOf(entity: Entity) {
    return this.ancestorsSet.has(entity)
  }

  isOrIsDescendantOf(entity: Entity) {
    return entity === this || this.isDescendantOf(entity)
  }

  get requiresConfiguration() {
    for (const property of this.declaredProperties) {
      if (property.requiresConfiguration) {
        return true
      }
    }
    return false
  }

  get hasComputedProperties() {
    for (const property of this.declaredProperties) {
      if (property.computed) {
        return true
      }
    }
    return false
  }

  get hasAutoProperties() {
    for (const property of this.declaredProperties) {
      if (property.auto === "auto") {
        return true
      }
    }
    return false
  }
}

export type EntityItem = Property | EntityIndex | Relationship

export class Property {
  // The list of indexes affected by this property
  indexes: Array<EntityIndex> = []
  indexesSet = new Set<EntityIndex>()

  constructor(
    public name: string,
    public fullName: string,
    public declaringEntity: Entity,
    public type: Type,
    public mutable: boolean,
    public requirement: PropertyRequirement,
    public computed: boolean,
    public auto: AutoType | null
  ) {}

  // Returns the set of indexes affected by the given property, but
  // only those declared in the given entity.
  indexesAccessibleBy(entity: Entity) {
    return this.indexes.filter((index) => index.declaringEntity === entity)
  }

  // Returns true if there are any indexes dependent on this property.
  // Note that those indexes might be declared on descendants
  get hasDependentIndexes() {
    return this.indexes.length > 0
  }

  // Returns true if there are any indexes declared by the given
  // Entity that depend on this property
  hasDependentIndexesForEntity(entity: Entity) {
    return this.indexesAccessibleBy(entity).length > 0
  }

  get readonly() {
    return !this.mutable || this.computed
  }

  get requiresConfiguration() {
    return this.computed || this.auto === "auto"
  }
}

export type AutoType =
  | "auto"
  | "auto-increment"
  | "auto-uuid"
  | "auto-shortuuid"
  | "auto-date"

export type PropertyRequirement = "nonNull" | "nullable" | "nonNullAssertion"

// Superclass for indexes named in either an Entity or as a SubIndex
// of another Index
export abstract class NamedIndex {
  // If non-null, then this entity is compatible with the given
  // sibling index and can simply be aliased to it instead of
  // requiring a separate index instance
  aliasToSibling: NamedIndex | null = null

  // True if this index is an internally-constructed index that isn't
  // meant to be visible to applications.  This is typically set for
  // HashSet subindexes that are intended to expose all the entity
  // values for a particular non-unique KeyedIndex's value
  isInternalIndex: boolean = false

  constructor(
    public name: string,
    public fullName: string,
    public index: Index
  ) {}

  abstract get indexPathName(): string
  abstract get isDefaultSubindex(): boolean
  abstract get siblingSubindexes(): Array<SubIndex>
  abstract get siblingImplSubindexes(): Array<SubIndex>
}

// An index declared directly on an Entity
export class EntityIndex extends NamedIndex {
  constructor(
    name: string,
    fullName: string,
    index: Index,
    public declaringEntity: Entity
  ) {
    super(name, fullName, index)
  }

  get indexPathName() {
    return this.name
  }

  get isDefaultSubindex(): boolean {
    return false
  }

  get siblingSubindexes(): Array<SubIndex> {
    return []
  }

  get siblingImplSubindexes(): Array<SubIndex> {
    return []
  }
}

// An index declared as a SubIndex of another Index
export class SubIndex extends NamedIndex {
  constructor(
    name: string,
    fullName: string,
    index: Index,
    public parentIndex: NamedIndex,
    public isDefault: boolean
  ) {
    super(name, fullName, index)
  }

  get indexPathName() {
    return `${this.parentIndex.indexPathName}.${this.name}`
  }

  get isDefaultSubindex(): boolean {
    return this.isDefault
  }

  get siblingSubindexes(): Array<SubIndex> {
    const parentIx = this.parentIndex.index
    if (parentIx instanceof KeyedIndex) {
      return parentIx.subindexes.filter((subIx) => subIx !== this)
    } else {
      return []
    }
  }

  get siblingImplSubindexes(): Array<SubIndex> {
    const parentIx = this.parentIndex.index
    if (parentIx instanceof KeyedIndex) {
      return parentIx.implSubindexes.filter((subIx) => subIx !== this)
    } else {
      return []
    }
  }
}

// Superclass for indexes
export abstract class Index {
  filter: IndexFilter | null = null

  // Returns true if the given index can be combined with this index
  // to avoid redundancy.  This requires the specified index to be
  // exactly the same as this index, except for the subindexes - they
  // may have different sets of subindexes, but the ones that have the
  // same name must be compatible with each other
  abstract isCompatibleWith(index: Index): boolean
}

// Indexes that can't access their elements by a key
export abstract class UnkeyedIndex extends Index {}

// Index that is just a Set of its Entities
export class HashSetIndex extends UnkeyedIndex {
  constructor() {
    super()
  }

  isCompatibleWith(index: Index): boolean {
    return (
      index instanceof HashSetIndex && filterEqual(this.filter, index.filter)
    )
  }
}

// Index that is just a list of its Entities
export class ListSetIndex extends UnkeyedIndex {
  constructor() {
    super()
  }

  isCompatibleWith(index: Index): boolean {
    return (
      index instanceof ListSetIndex && filterEqual(this.filter, index.filter)
    )
  }
}

// Index that maps Entities by a key.  If declared as "unique", then
// each key must map to exactly one Entity.  Otherwise, a key may map
// to multiple Entities, and subindexes can be used to index the
// collection of Entities associated with that key.
export abstract class KeyedIndex extends Index {
  subindexes: Array<SubIndex> = []
  subindexesByName = new Map<string, SubIndex>()

  // The subindex that will handle the implementation of the index
  // value's "IndexBase" methods, basically allowing iteration over
  // all the value's entities.  This can be any of the subindexes that
  // doesn't have a filter.
  allSubindex: SubIndex | null = null

  // The subindexes that will actually be implemented, as opposed to
  // the above subindexes that will appear in the interfaces.  The
  // difference is that if some indexes are found to be compatible
  // with each other and are merged for efficiency, their subindexes
  // will also be merged, meaning that the actual subindexes in the
  // merged index will be a combination of the subindexes from the
  // separate interfaces
  implSubindexes: Array<SubIndex> = []
  implSubindexesByName = new Map<string, SubIndex>()

  constructor(public unique: boolean) {
    super()
  }

  abstract get keyProperties(): Array<KeyProperty>

  get defaultSubindex(): SubIndex {
    for (const subindex of this.subindexes) {
      if (subindex.isDefault) {
        return subindex
      }
    }
    throw new Error(
      `Assertion failed: KeyedIndex is expected to have a subindex named "default"`
    )
  }
}

export interface KeyProperty {
  property: Property
  includeNull: boolean
}

// Index that only allows lookup by the key.  Iterating over the keys
// yields an unspecified order
export abstract class MapIndex extends KeyedIndex {
  properties: Array<MapIndexProperty> = []

  constructor(unique: boolean) {
    super(unique)
  }

  get keyProperties(): Array<KeyProperty> {
    return this.properties
  }
}

export class MapIndexProperty {
  constructor(
    public property: Property,
    public includeNull: boolean
  ) {}
}

// A MapIndex implemented as a HashMap
export class HashMapIndex extends MapIndex {
  constructor(unique: boolean) {
    super(unique)
  }

  isCompatibleWith(index: Index): boolean {
    return (
      index instanceof HashMapIndex &&
      this.unique === index.unique &&
      filterEqual(this.filter, index.filter) &&
      mapIndexPropertiesEqual(this.properties, index.properties) &&
      subindexesCompatibleWith(
        this.implSubindexesByName,
        index.implSubindexesByName
      )
    )
  }
}

function mapIndexPropertiesEqual(
  props1: Array<KeyProperty>,
  props2: Array<KeyProperty>
): boolean {
  if (props1.length !== props2.length) {
    return false
  }
  for (let i = 0; i < props1.length; i++) {
    if (!mapIndexPropertyEqual(props1[i]!, props2[i]!)) {
      return false
    }
  }
  return true
}

function mapIndexPropertyEqual(p1: KeyProperty, p2: KeyProperty): boolean {
  return p1.property === p2.property && p1.includeNull === p2.includeNull
}

function subindexesCompatibleWith(
  s1: Map<string, SubIndex>,
  s2: Map<string, SubIndex>
): boolean {
  // Get the list of keys common to both, and make sure they're
  const s1Keys = new Set(...s1.keys())
  const commonKeys = s2.keys().filter((k) => s1Keys.has(k))

  for (const name of commonKeys) {
    const si1 = s1.get(name)!
    const si2 = s2.get(name)!
    if (!si1.index.isCompatibleWith(si2.index)) {
      return false
    }
  }
  return true
}

// Index that sorts its keys, and allows for the keys to be queried or
// traversed based on that sorting
export abstract class SortIndex extends KeyedIndex {
  properties: Array<SortIndexProperty> = []

  constructor(unique: boolean) {
    super(unique)
  }

  get keyProperties(): Array<KeyProperty> {
    return this.properties
  }
}

export class SortIndexProperty {
  constructor(
    public property: Property,
    public includeNull: boolean,
    public nullSortOrder: NullSortOrder,
    public sortDirection: SortDirection
  ) {}
}

export type NullSortOrder = "nullFirst" | "nullLast"

export type SortDirection = "ascending" | "descending"

// SortIndex implemented as a BTree
export class BTreeIndex extends SortIndex {
  constructor(unique: boolean) {
    super(unique)
  }

  isCompatibleWith(index: Index): boolean {
    return (
      index instanceof BTreeIndex &&
      this.unique === index.unique &&
      filterEqual(this.filter, index.filter) &&
      sortIndexPropertiesEqual(this.properties, index.properties) &&
      subindexesCompatibleWith(
        this.implSubindexesByName,
        index.implSubindexesByName
      )
    )
  }
}

function sortIndexPropertiesEqual(
  props1: Array<SortIndexProperty>,
  props2: Array<SortIndexProperty>
): boolean {
  if (props1.length !== props2.length) {
    return false
  }
  for (let i = 0; i < props1.length; i++) {
    if (!sortIndexPropertyEqual(props1[i]!, props2[i]!)) {
      return false
    }
  }
  return true
}

function sortIndexPropertyEqual(
  p1: SortIndexProperty,
  p2: SortIndexProperty
): boolean {
  return (
    p1.property === p2.property &&
    p1.includeNull === p2.includeNull &&
    p1.nullSortOrder === p2.nullSortOrder &&
    p1.sortDirection === p2.sortDirection
  )
}

// SortIndex implemented as a sorted list
export class SortedListIndex extends SortIndex {
  constructor(unique: boolean) {
    super(unique)
  }

  isCompatibleWith(index: Index): boolean {
    return (
      index instanceof SortedListIndex &&
      this.unique === index.unique &&
      filterEqual(this.filter, index.filter) &&
      sortIndexPropertiesEqual(this.properties, index.properties) &&
      subindexesCompatibleWith(
        this.implSubindexesByName,
        index.implSubindexesByName
      )
    )
  }
}

export abstract class IndexFilter {
  abstract equalsFilter(filter: IndexFilter): boolean
}

function filterEqual(
  filter1: IndexFilter | null | undefined,
  filter2: IndexFilter | null | undefined
): boolean {
  return (
    (filter1 == null && filter2 == null) ||
    (filter1 != null && filter2 != null && filter1.equalsFilter(filter2))
  )
}

function filtersEqual(
  filters1: Array<IndexFilter>,
  filters2: Array<IndexFilter>
): boolean {
  if (filters1.length !== filters2.length) {
    return false
  }
  for (let i = 0; i < filters1.length; i++) {
    if (!filterEqual(filters1[i], filters2[i])) {
      return false
    }
  }
  return true
}

export class OrIndexFilter extends IndexFilter {
  constructor(public expressions: Array<IndexFilter>) {
    super()
  }

  equalsFilter(filter: IndexFilter): boolean {
    return (
      filter instanceof OrIndexFilter &&
      filtersEqual(this.expressions, filter.expressions)
    )
  }
}

export class AndIndexFilter extends IndexFilter {
  constructor(public expressions: Array<IndexFilter>) {
    super()
  }

  equalsFilter(filter: IndexFilter): boolean {
    return (
      filter instanceof AndIndexFilter &&
      filtersEqual(this.expressions, filter.expressions)
    )
  }
}

export class NotIndexFilter extends IndexFilter {
  constructor(public expression: IndexFilter) {
    super()
  }

  equalsFilter(filter: IndexFilter): boolean {
    return (
      filter instanceof NotIndexFilter &&
      this.expression.equalsFilter(filter.expression)
    )
  }
}

export class PropertyIndexFilter extends IndexFilter {
  constructor(public property: Property) {
    super()
  }

  equalsFilter(filter: IndexFilter): boolean {
    return (
      filter instanceof PropertyIndexFilter && this.property === filter.property
    )
  }
}

export class Relationship {
  constructor(
    public name: string,
    public fullName: string,
    public declaringEntity: Entity,
    public relationshipType: RelationshipType,
    public optional: boolean,
    public index: EntityIndex,
    public relationshipKey: Array<RelationshipKeyProperty>
  ) {}

  get otherEntity() {
    return this.index.declaringEntity
  }

  get isManyType(): boolean {
    switch (this.relationshipType) {
      case "has-many":
      case "owns-many":
        return true
      case "has-one":
      case "owns-one":
      case "belongs-to":
        return false
      default:
        const unexpected: never = this.relationshipType
        throw new Error(`Unexpected relationshipType`)
    }
  }

  get isOwning(): boolean {
    switch (this.relationshipType) {
      case "owns-many":
      case "owns-one":
        return true
      case "has-many":
      case "has-one":
      case "belongs-to":
        return false
      default:
        const unexpected: never = this.relationshipType
        throw new Error(`Unexpected relationshipType`)
    }
  }

  get isHas(): boolean {
    switch (this.relationshipType) {
      case "owns-many":
      case "owns-one":
      case "has-many":
      case "has-one":
        return true
      case "belongs-to":
        return false
      default:
        const unexpected: never = this.relationshipType
        throw new Error(`Unexpected relationshipType`)
    }
  }

  // True if the relationship's implementation on an Entity should
  // have a setter as well as a getter.  This is only true for
  // non-many relationships where all the key's properties are mutable
  get isSettable(): boolean {
    switch (this.relationshipType) {
      case "owns-many":
      case "has-many":
        return false
      case "owns-one":
      case "has-one": {
        for (const prop of this.relationshipKey) {
          if (!prop.otherProperty.mutable) {
            return false
          }
        }
        return true
      }
      case "belongs-to": {
        for (const prop of this.relationshipKey) {
          if (!prop.ourProperty.mutable) {
            return false
          }
        }
        return true
      }
      default:
        const unexpected: never = this.relationshipType
        throw new Error(`Unexpected relationshipType`)
    }
  }
}

export class RelationshipKeyProperty {
  constructor(
    public otherProperty: Property,
    public ourProperty: Property
  ) {}
}

export type RelationshipType =
  | "has-many"
  | "has-one"
  | "owns-many"
  | "owns-one"
  | "belongs-to"

export class ImportDeclaration {
  constructor(
    public imported: Imported,
    public moduleName: string
  ) {}
}

export type ImportedType = "DefaultImported" | "AllImported" | "NamedImporteds"

export abstract class Imported {
  abstract importedNames(): IterableIterator<string>
  abstract get importedType(): ImportedType

  get asDefaultImported(): DefaultImported {
    throw new Error(`Type mismatch - not a DefaultImported`)
  }

  get asAllImported(): AllImported {
    throw new Error(`Type mismatch - not an AllImported`)
  }

  get asNamedImporteds(): NamedImporteds {
    throw new Error(`Type mismatch - not a NamedImported`)
  }
}

export class DefaultImported extends Imported {
  constructor(public name: string) {
    super()
  }

  *importedNames(): IterableIterator<string> {
    yield this.name
  }

  get importedType(): ImportedType {
    return "DefaultImported"
  }

  override get asDefaultImported(): DefaultImported {
    return this
  }
}

export class AllImported extends Imported {
  constructor(public alias: string) {
    super()
  }

  *importedNames(): IterableIterator<string> {
    yield this.alias
  }

  get importedType(): ImportedType {
    return "AllImported"
  }

  override get asAllImported(): AllImported {
    return this
  }
}

export class NamedImporteds extends Imported {
  constructor(public importeds: Array<NamedImported>) {
    super()
  }

  *importedNames(): IterableIterator<string> {
    for (const imported of this.importeds) {
      yield imported.importedName
    }
  }

  get importedType(): ImportedType {
    return "NamedImporteds"
  }

  override get asNamedImporteds(): NamedImporteds {
    return this
  }
}

export class NamedImported {
  constructor(
    public name: string,
    public alias: string | null
  ) {}

  get importedName() {
    return this.alias ?? this.name
  }
}

export abstract class Type {
  abstract get isNumber(): boolean
  abstract get isString(): boolean
  abstract get isDate(): boolean
}

export class PrimitiveType extends Type {
  constructor(public typeName: PrimitiveTypeName) {
    super()
  }

  get isNumber(): boolean {
    return this.typeName === "number"
  }

  get isString(): boolean {
    return this.typeName === "string"
  }

  get isDate(): boolean {
    return this.typeName === "Date"
  }
}

export type PrimitiveTypeName = "number" | "boolean" | "string" | "Date"

export class NamedType extends Type {
  constructor(public nameParts: Array<string>) {
    super()
  }

  get isNumber(): boolean {
    return false
  }

  get isString(): boolean {
    return false
  }

  get isDate(): boolean {
    return false
  }

  get first(): string {
    return this.nameParts[0]!
  }

  get rest(): Array<string> {
    return this.nameParts.slice(1)
  }
}
