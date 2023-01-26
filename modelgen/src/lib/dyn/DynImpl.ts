import {RM} from "@lib/index"
import {notNull} from "@lib/notNull"
import * as I from "crindex-ts"

export interface DynDb {
  entities: DynDbPackage
}

export type DynDbPackage = {[name: string]: DynDbPackageEntry}

export type DynDbPackageEntry = DynDbPackage | DynDbEntityType

export interface DynDbEntityTypeBase {
  create(init: DynDbEntityInit): DynDbEntity
}

export type DynDbEntityTypeMembers = {[name: string]: any}

export type DynDbEntityType = DynDbEntityTypeBase & DynDbEntityTypeMembers

export type DynDbEntityInit = {[name: string]: any}

export interface DynDbEntityBase {
  destroy(): void
}

export type DynDbEntityMembers = {[name: string]: any}

export type DynDbEntity = DynDbEntityBase & DynDbEntityMembers

export class DynImpl {
  classByEntity: Map<RM.REntity, DynEntityClass> = new Map()
  dynIndexByIndex: Map<RM.RIndex, DynIndex> = new Map()
  db: DynDb

  static fromModel(model: RM.RModel): DynDb {
    const instance = new DynImpl(model)
    return instance.db
  }

  constructor(public model: RM.RModel) {
    this.db = this.generate()
  }

  generate() {
    this.initialCreateEntityClasses()
    this.createEntityConstructors()
    this.initializeEntities()

    const entities = this.createPackages()

    const db: DynDb = {
      entities,
    }
    return db
  }

  // Create the empty DynEntityClass structures to correspond to the
  // REntity models
  initialCreateEntityClasses() {
    for (const src of RM.REntity.byId.values) {
      const ec = new DynEntityClass(this, src)
      this.classByEntity.set(src, ec)
    }
  }

  // Create the constructor functions for the entity classes.  The
  // constructor functions and their prototypes serve as the objects
  // representing the class and the instance prototypes
  createEntityConstructors() {
    for (const e of this.classByEntity.values()) {
      e.createConstructor()
    }
  }

  // Initialize the entities
  initializeEntities() {
    for (const e of this.classByEntity.values()) {
      e.initialize()
    }
    // Do this after all the declaredIndexes have been computed
    for (const e of this.classByEntity.values()) {
      e.initializeInheritedIndexes()
    }
    // Do this after all the inherited indexes have been computed
    for (const e of this.classByEntity.values()) {
      e.initializePropertyIndexDependencies()
    }
    // Do this after all the indexes have been computed
    for (const e of this.classByEntity.values()) {
      e.createRelationships()
    }
  }

  // Arrange all the created classes into the package structure
  // exposed to the application
  createPackages(): DynDbPackage {
    const dbPackage: DynDbPackage = {}
    const rootPackage = this.model.rootPackage
    if (rootPackage != null) {
      this.createPackage(rootPackage, dbPackage)
    }
    return dbPackage
  }

  createPackage(src: RM.RPackage, dest: DynDbPackage) {
    for (const childPackage of src.packages.values) {
      const childDbPackage: DynDbPackage = {}
      dest[childPackage.name] = childDbPackage
      this.createPackage(childPackage, childDbPackage)
    }

    for (const entity of src.entities.values) {
      const dynEntityClass = this.classByEntity.get(entity)
      if (dynEntityClass != null && dynEntityClass.classObj != null) {
        dest[entity.name] = dynEntityClass.classObj as any
      }
    }
  }
}

// The symbol of the key on the instance that points to the instance's
// associated DynInstance
export const DYN_INSTANCE_KEY = Symbol("DYN_INSTANCE_KEY")

// Associated with one
export class DynInstance {
  // The property values
  props: {[name: string]: any} = {}

  // Flag if the instance has been destroyed
  destroyed = false

  constructor() {}
}

export class DynEntityClass {
  // The class's constructor function.  Class level functions and
  // values ("static") are placed here
  classObj: any | null = null

  // The prototype set on all instances.  Instance level functions and
  // values are placed here
  prototypeObj: any = {}

  // The class acting as the superclass
  extendsEntity: DynEntityClass | null = null

  // The properties declared just on the class
  declaredProperties: Array<DynEntityProperty> = []

  // The properties declared on the class and all its ancestors
  properties: Array<DynEntityProperty> = []
  propertiesByName: Map<string, DynEntityProperty> = new Map()

  // The indexes declared just on the class
  declaredIndexes: Array<DynIndex> = []
  declaredIndexesByName: Map<string, DynIndex> = new Map()

  // All the indexes, including those inherited from ancestor classes
  indexes: Array<DynIndex> = []

  // The relationships declared just on the class
  declaredRelationships: Array<DynRelationship> = []
  declaredRelationshipsByName: Map<string, DynRelationship> = new Map()

  // The relationships declared on the class and all its ancestors
  relationships: Array<DynRelationship> = []
  relationshipsByName: Map<string, DynRelationship> = new Map()

  constructor(public ctx: DynImpl, public src: RM.REntity) {
    // Get all the properties
    for (const m of this.src.members.values) {
      if (m.member.property != null) {
        const p = new DynEntityProperty(m.name, m.member.property, this.ctx)
        this.properties.push(p)
        this.propertiesByName.set(m.name, p)
      }
    }
    for (const m of this.src.declaredMembers.values) {
      const p = this.propertiesByName.get(m.name)
      if (p != null) {
        this.declaredProperties.push(p)
      }
    }
  }

  // Create the constructor function
  createConstructor() {
    if (this.classObj == null) {
      // Check the superclass to make sure it has already built its
      // constructor
      let superConstructor: Function | null = null
      const extSrc = this.src.extendsEntity
      if (extSrc != null) {
        const ext = this.ctx.classByEntity.get(extSrc)
        if (ext != null) {
          this.extendsEntity = ext
          ext.createConstructor
          superConstructor = ext.classObj
        }
      }

      // Create the constructor function
      this.classObj = function () {
        if (superConstructor != null) {
          superConstructor.apply(this)
        }
      }

      // If there is a superclass, then replace the default prototype
      // with an instance of the superclass
      if (superConstructor != null) {
        this.prototypeObj = new (superConstructor as any)()
      }

      // Set the class's prototype
      this.classObj.prototype = this.prototypeObj
    }
  }

  // This should be called after createConstructor - createConstructor
  // has to be called separately since it depends on values from other
  // Entities
  initialize() {
    this.createCreateFunction()
    this.createProperties()
    this.createIndexes()
    this.createDestroyFunction()
  }

  // Create the "create(init)" function that copies values from the
  // init to the object
  createCreateFunction() {
    const self = this

    if (this.classObj != null) {
      const create: (init: any) => any = function (init: any) {
        // Create the object
        const ret = new (self.classObj as any)()

        // Create the object that will hold the property values
        const dynInstance: DynInstance = new DynInstance()
        ret[DYN_INSTANCE_KEY] = dynInstance
        const props = dynInstance.props

        // Disallow setting any other properties
        Object.seal(ret)

        // Go through all of the object's properties to assign their values
        for (const p of self.properties) {
          // FIXME - validate the property values
          if (!init.hasOwnProperty(p.name)) {
            // Default missing values to null
            props[p.name] = null
          } else {
            const val = init[p.name]
            props[p.name] = val
          }
        }

        // Add to the indices
        self.addToIndices(ret)

        return ret
      }

      // Assign the create function to the class object
      this.classObj.create = create
    }
  }

  // Create the property getters and setters
  createProperties() {
    for (const p of this.declaredProperties) {
      this.createProperty(p)
    }
  }

  createProperty(p: DynEntityProperty) {
    // Create the getter
    const getter: () => any = function (this: any) {
      return p.onGetter(this)
    }

    // Create the setter
    const setter: (value: any) => void = function (this: any, value: any) {
      p.onSetter(this, value)
    }

    // Create the property
    Object.defineProperty(this.prototypeObj, p.name, {
      configurable: false,
      enumerable: false,
      get: getter,
      set: setter,
    })
  }

  createIndexes() {
    for (const m of this.src.declaredClassMembers.values) {
      if (m.index != null) {
        this.createIndex(m.name, m.index)
      }
    }
  }

  createIndex(name: string, src: RM.RIndex) {
    const levels: Array<DynIndexLevel> = []
    let prev: DynIndexLevel | null = null
    for (const l of src.levels.reverse()) {
      switch (l.indexType) {
        case "ManyHash": {
          const prop = notNull(l.properties.first).indexProperty
          const next = notNull<DynIndexLevel>(prev)
          const level: DynIndexLevel = new DynManyHashIndexLevel(prop, next)
          levels.unshift(level)
          prev = level
          break
        }
        case "UniqueHash": {
          const prop = notNull(l.properties.first).indexProperty
          const level: DynIndexLevel = new DynUniqueHashIndexLevel(prop)
          levels.unshift(level)
          prev = level
          break
        }
        case "Sort": {
          const props = l.properties.toArray().map((p) => p.indexProperty)
          const level: DynIndexLevel = new DynSortIndexLevel(props)
          levels.unshift(level)
          prev = level
          break
        }
      }
    }

    const index = new DynIndex(name, levels)
    this.declaredIndexes.push(index)
    this.declaredIndexesByName.set(name, index)
    this.ctx.dynIndexByIndex.set(src, index)

    // Create the actual index instance and assign it to the class
    // object
    index.createIndex()
    this.classObj[name] = index.index
  }

  // Create the "destroy()" function that copies values from the init
  // to the object
  createDestroyFunction() {
    const self = this

    if (this.classObj != null) {
      const destroy = function (this: any): void {
        self.destroy(this)
      }

      // Assign the create function to the class object
      this.prototypeObj.destroy = destroy
    }
  }

  destroy(e: any) {
    const dynInstance = e[DYN_INSTANCE_KEY]
    if (!dynInstance.destroyed) {
      // Mark as destroyed, in part to avoid issues with recursive
      // destruction through dependent-destroy declarations
      dynInstance.destroyed = true

      // FIXME - handle re-entrant destroy

      // Remove the object from the indexes
      this.removeFromIndices(e)

      // Handle "dependent" directives on relationships
      for (const relationship of this.relationships) {
        relationship.onDestroy(e)
      }
    }
  }

  initializeInheritedIndexes() {
    this.addToInheritedIndexes(this.indexes)
  }

  addToInheritedIndexes(inheritedIndexes: Array<DynIndex>) {
    inheritedIndexes.push(...this.declaredIndexes)
    if (this.extendsEntity != null) {
      this.extendsEntity.addToInheritedIndexes(inheritedIndexes)
    }
  }

  initializePropertyIndexDependencies() {
    for (const p of this.declaredProperties) {
      p.initializeIndexDependencies()
    }
  }

  addToIndices(e: any) {
    for (const i of this.indexes) {
      const index = notNull(i.index)
      const key = i.toKey(e)
      index.addWithKey(e, key)
    }
  }

  removeFromIndices(e: any) {
    for (const i of this.indexes) {
      const index = notNull(i.index)
      const key = i.toKey(e)
      index.removeWithKey(e, key)
    }
  }

  createRelationships() {
    for (const m of this.src.declaredMembers.values) {
      if (m.relationship != null) {
        this.createRelationship(m.name, m.relationship)
      }
    }
  }

  createRelationship(name: string, src: RM.RRelationship) {
    const r = new DynRelationship(this.ctx, name, src)
    this.declaredRelationships.push(r)

    // Create the getter
    const getter: () => any = function (this: any) {
      return r.onGetter(this)
    }

    // Create the setter
    const setter: (value: any) => void = function (this: any, value: any) {
      r.onSetter(this, value)
    }

    // Create the property
    Object.defineProperty(this.prototypeObj, r.name, {
      configurable: false,
      enumerable: false,
      get: getter,
      set: setter,
    })
  }

  initializeInheritedRelationships() {
    this.addToInheritedRelationships(this.relationships)
  }

  addToInheritedRelationships(inheritedRelationships: Array<DynRelationship>) {
    for (const rel of inheritedRelationships) {
      this.relationships.push(rel)
      this.relationshipsByName.set(rel.name, rel)
    }
    if (this.extendsEntity != null) {
      this.extendsEntity.addToInheritedRelationships(inheritedRelationships)
    }
  }
}

export class DynEntityProperty {
  dependentIndexes: Array<DynIndex> = []

  constructor(
    public name: string,
    public src: RM.RProperty,
    public ctx: DynImpl
  ) {}

  onGetter(e: any): any {
    // FIXME - handle dependency tracker
    const dynInstance = e[DYN_INSTANCE_KEY]
    return dynInstance.props[this.name]
  }

  onSetter(e: any, value: any): void {
    // FIXME - handle dependency tracker
    const dynInstance = e[DYN_INSTANCE_KEY]
    const props = dynInstance.props
    // FIXME - validate the value

    // Get the keys in all the dependent indexes before the change
    const indexKeysBefore = this.getIndexKeys(e)

    // Update the value
    props[this.name] = value

    // Update all the indexes
    this.updateIndexes(e, indexKeysBefore)
  }

  initializeIndexDependencies() {
    // To prevent duplicates
    const indexes: Set<DynIndex> = new Set()

    for (const member of this.src.declaredMember.members) {
      for (const indexProp of member.indexProperties) {
        const rindex = indexProp.index
        const dynIndex = this.ctx.dynIndexByIndex.get(rindex)
        if (dynIndex != null && !indexes.has(dynIndex)) {
          this.dependentIndexes.push(dynIndex)
          indexes.add(dynIndex)
        }
      }
    }
  }

  getIndexKeys(e: any): Array<any> | null {
    if (this.dependentIndexes.length === 0) {
      return null
    } else {
      const ret: Array<any> = []
      for (const index of this.dependentIndexes) {
        ret.push(index.toKey(e))
      }
      return ret
    }
  }

  updateIndexes(e: any, indexKeysBefore: Array<any> | null) {
    if (this.dependentIndexes.length !== 0 && indexKeysBefore != null) {
      for (let i = 0; i < this.dependentIndexes.length; i++) {
        const oldKey = indexKeysBefore[i]
        const index = this.dependentIndexes[i]
        const newKey = index.toKey(e)
        if (index.index != null) {
          index.index.keyChanged(e, oldKey, newKey)
        }
      }
    }
  }
}

export class DynIndex {
  index: I.IndexMutations<any, any> | null = null

  constructor(public name: string, public levels: Array<DynIndexLevel>) {}

  createIndex() {
    this.index = this.levels[0].createIndex()
  }

  toKey(e: any) {
    return this.levels[0].toKey(e)
  }
}

export abstract class DynIndexLevel {
  constructor() {}

  abstract toKey(e: any): any
  abstract get isIndexable(): (k: any) => boolean
  abstract createIndex(): I.IndexMutations<any, any>
}

export class DynUniqueHashIndexLevel extends DynIndexLevel {
  prop: DynIndexProperty
  indexConfig: I.UniqueHashIndexConfig<any, any, any>

  constructor(src: RM.RIndexProperty) {
    super()
    this.prop = new DynIndexProperty(src)
    const isIndexable = (k: any) => {
      if (k == null && this.prop.indexProperty.nullPolicy == "IgnoreNull") {
        return false
      } else {
        return true
      }
    }
    const toIndexableKey = (k: any) => k
    const keysEqual = (ik1: any, ik2: any) => ik1 == ik2
    this.indexConfig = {
      isIndexable,
      toIndexableKey,
      keysEqual,
    }
    if (this.prop.indexProperty.withSortedKeys) {
      this.indexConfig.compare = this.prop.compareFunction
    }
  }

  toKey(e: any) {
    return e[this.prop.name]
  }

  get isIndexable() {
    return this.indexConfig.isIndexable
  }

  createIndex() {
    return I.createUniqueHashIndex(this.indexConfig)
  }
}

export class DynManyHashIndexLevel extends DynIndexLevel {
  prop: DynIndexProperty

  indexConfig: I.ManyHashIndexConfig<any, any, any, any, any, any>

  constructor(public src: RM.RIndexProperty, public next: DynIndexLevel) {
    super()
    this.prop = new DynIndexProperty(src)
    const isIndexable = (k: any) => {
      if (k.key == null && this.prop.indexProperty.nullPolicy == "IgnoreNull") {
        return false
      } else {
        return this.next.isIndexable(k.next)
      }
    }
    const toIndexableKey = (k: any) => {
      return k.key
    }
    const keysEqual = (ik1: any, ik2: any) => ik1 == ik2
    const createSecondaryIndex = (k: any) => {
      return this.next.createIndex()
    }
    const getNextKey = (k: any) => {
      return k.next
    }
    this.indexConfig = {
      isIndexable,
      toIndexableKey,
      keysEqual,
      createSecondaryIndex,
      getNextKey,
    }
    if (this.prop.indexProperty.withSortedKeys) {
      this.indexConfig.compare = this.prop.compareFunction
    }
  }

  toKey(e: any) {
    return {
      key: e[this.prop.name],
      next: this.next.toKey(e),
    }
  }

  get isIndexable() {
    return this.indexConfig.isIndexable
  }

  createIndex() {
    return I.createManyHashIndex(this.indexConfig)
  }
}

export class DynSortIndexLevel extends DynIndexLevel {
  props: Array<DynIndexProperty>
  indexConfig: I.SortIndexConfig<any, any, any> | null = null

  constructor(public src: Array<RM.RIndexProperty>) {
    super()
    this.props = src.map((p) => new DynIndexProperty(p))
    const isIndexable = (k: any) => {
      for (let i = 0; i < this.props.length; i++) {
        const p = this.props[i]
        const v = k[i]
        if (v == null && p.indexProperty.nullPolicy == "IgnoreNull") {
          return false
        }
      }
      return true
    }
    const toIndexableKey = (k: any) => k
    const keysEqual = (ik1: any, ik2: any) => {
      for (let i = 0; i < this.props.length; i++) {
        const v1 = ik1[i]
        const v2 = ik2[i]
        if (v1 != v2) {
          return false
        }
      }
      return true
    }
    const compareFunctions = this.props.map((p) => p.compareFunction)
    const compare = (ik1: any, ik2: any) => {
      for (let i = 0; i < this.props.length; i++) {
        const v1 = ik1[i]
        const v2 = ik2[i]
        const compareFunction = compareFunctions[i]
        const result = compareFunction(v1, v2)
        if (result !== I.SortKeyOrdering.KEY1_EQUALS_KEY2) {
          return result
        }
      }
      return I.SortKeyOrdering.KEY1_EQUALS_KEY2
    }
    this.indexConfig = {
      isIndexable,
      toIndexableKey,
      keysEqual,
      compare,
    }
  }

  toKey(e: any) {
    const ret: Array<any> = []
    for (const p of this.props) {
      ret.push(e[p.name])
    }
    return ret
  }

  get isIndexable() {
    if (this.indexConfig != null) {
      return this.indexConfig.isIndexable
    } else {
      throw new Error(`Assertion failed`)
    }
  }

  createIndex() {
    if (this.indexConfig != null) {
      return I.createSortIndex(this.indexConfig)
    } else {
      throw new Error(`Assertion failed`)
    }
  }
}

export class DynIndexProperty {
  propertyMember: RM.RMember
  entity: RM.REntity
  declaredMember: RM.RDeclaredMember
  property: RM.RProperty
  name: string

  constructor(public indexProperty: RM.RIndexProperty) {
    this.propertyMember = indexProperty.propertyMember
    this.entity = this.propertyMember.entity
    this.declaredMember = this.propertyMember.member
    this.property = notNull(this.declaredMember.property)
    this.name = this.declaredMember.name
  }

  get compareFunction() {
    return choosePropertyCompareFunction(
      this.property.propertyType,
      this.indexProperty.nullPolicy,
      this.indexProperty.sortDirection
    )
  }
}

export class DynRelationship {
  dynIndex: DynIndex
  index: I.Mapped<any, any, any>
  ourKey: string
  otherKey: string
  constructor(
    public ctx: DynImpl,
    public name: string,
    public src: RM.RRelationship
  ) {
    const rindex = src.index
    this.dynIndex = notNull(this.ctx.dynIndexByIndex.get(rindex))
    this.index = notNull(this.dynIndex.index) as unknown as I.Mapped<
      any,
      any,
      any
    >
    this.ourKey = src.ourKeyProperty.name
    this.otherKey = src.otherKeyProperty.name
  }

  onGetter(e: any): any {
    const key = e[this.ourKey]
    if (this.src.optional) {
      return this.index.tryGet(key)
    } else {
      return this.index.get(key)
    }
  }

  onSetter(e: any, value: any): void {
    if (this.src.relationshipType === "has-many") {
      throw new Error(`setter may not be called on a has-many relationship`)
    }

    // Get the current value, which will be replaced
    const key = e[this.ourKey]
    const existingValue = this.index.tryGet(key)
    if (existingValue !== value) {
      if (existingValue != null) {
        if (this.src.dependentPolicy === "destroy") {
          if (this.src.relationshipType === "has-one") {
            // FIXME - implement this
          } else {
            // FIXME - implement this
          }
        } else if (this.src.dependentPolicy === "nullify") {
          if (this.src.relationshipType === "has-one") {
            existingValue[this.otherKey] = null
          } else {
            e[this.ourKey] = null
          }
        } else {
          if (this.src.relationshipType === "has-one") {
            // FIXME - throw an exception - or just let it go through
            // to the underlying index, which might give a uniqueness
            // error
          }
        }
      }
      if (value != null) {
        if (this.src.relationshipType === "has-one") {
          value[this.otherKey] = e[this.ourKey]
        } else {
          e[this.ourKey] = value[this.otherKey]
        }
      }
    }
  }

  onDestroy(e: any): void {
    switch (this.src.relationshipType) {
      case "has-many":
        this.onDestroyHasMany(e)
        break
      case "has-one":
        this.onDestroyHasOne(e)
        break
      case "belongs-to":
        this.onDestroyBelongsTo(e)
        break
    }
  }

  onDestroyHasMany(e: any) {
    switch (this.src.dependentPolicy) {
      case "destroy": {
        // FIXME - optimize for no values, or 1 value
        const others = this.onGetter(e).toArray()
        for (const other of others) {
          other.destroy()
        }
        break
      }
      case "nullify": {
        // FIXME - optimize for no values, or 1 value
        const others = this.onGetter(e).toArray()
        for (const other of others) {
          other[this.otherKey] = null
        }
        break
      }
    }
  }

  onDestroyHasOne(e: any) {
    switch (this.src.dependentPolicy) {
      case "destroy": {
        const other = this.onGetter(e)
        if (other != null) {
          other.destroy()
        }
        break
      }
      case "nullify": {
        const other = this.onGetter(e)
        if (other != null) {
          other[this.otherKey] = null
        }
        break
      }
    }
  }

  onDestroyBelongsTo(e: any) {
    switch (this.src.dependentPolicy) {
      case "destroy": {
        const other = this.onGetter(e)
        if (other != null) {
          other.destroy()
        }
        break
      }
      case "nullify": {
        // Nothing to do here, since our reference is going away
        break
      }
    }
  }
}

export function choosePropertyCompareFunction(
  propertyType: string,
  nullPolicy: RM.RIndexNullPolicy,
  sortDirection: RM.RIndexSortDirection
): I.SortKeyCompare<any> {
  switch (propertyType) {
    case "integer":
      switch (nullPolicy) {
        case "IgnoreNull":
          switch (sortDirection) {
            case "Ascending":
              return I.compareIntegers
            case "Descending":
              return (v1: I.Integer, v2: I.Integer) => I.compareIntegers(v2, v1)
          }
        case "NullFirst":
          switch (sortDirection) {
            case "Ascending":
              return I.compareIntegersNullFirst
            case "Descending":
              return (v1: I.Integer, v2: I.Integer) =>
                I.compareIntegersNullLast(v2, v1)
          }
        case "NullLast":
          switch (sortDirection) {
            case "Ascending":
              return I.compareIntegersNullLast
            case "Descending":
              return (v1: I.Integer, v2: I.Integer) =>
                I.compareIntegersNullFirst(v2, v1)
          }
      }

    case "number":
      switch (nullPolicy) {
        case "IgnoreNull":
          switch (sortDirection) {
            case "Ascending":
              return I.compareNumbers
            case "Descending":
              return (v1: number, v2: number) => I.compareNumbers(v2, v1)
          }
        case "NullFirst":
          switch (sortDirection) {
            case "Ascending":
              return I.compareNumbersNullFirst
            case "Descending":
              return (v1: number, v2: number) =>
                I.compareNumbersNullLast(v2, v1)
          }
        case "NullLast":
          switch (sortDirection) {
            case "Ascending":
              return I.compareNumbersNullLast
            case "Descending":
              return (v1: number, v2: number) =>
                I.compareNumbersNullFirst(v2, v1)
          }
      }

    case "boolean":
      switch (nullPolicy) {
        case "IgnoreNull":
          switch (sortDirection) {
            case "Ascending":
              return I.compareBooleans
            case "Descending":
              return (v1: boolean, v2: boolean) => I.compareBooleans(v2, v1)
          }
        case "NullFirst":
          switch (sortDirection) {
            case "Ascending":
              return I.compareBooleansNullFirst
            case "Descending":
              return (v1: boolean, v2: boolean) =>
                I.compareBooleansNullLast(v2, v1)
          }
        case "NullLast":
          switch (sortDirection) {
            case "Ascending":
              return I.compareBooleansNullLast
            case "Descending":
              return (v1: boolean, v2: boolean) =>
                I.compareBooleansNullFirst(v2, v1)
          }
      }

    case "string":
      switch (nullPolicy) {
        case "IgnoreNull":
          switch (sortDirection) {
            case "Ascending":
              return I.compareStrings
            case "Descending":
              return (v1: string, v2: string) => I.compareStrings(v2, v1)
          }
        case "NullFirst":
          switch (sortDirection) {
            case "Ascending":
              return I.compareStringsNullFirst
            case "Descending":
              return (v1: string, v2: string) =>
                I.compareStringsNullLast(v2, v1)
          }
        case "NullLast":
          switch (sortDirection) {
            case "Ascending":
              return I.compareStringsNullLast
            case "Descending":
              return (v1: string, v2: string) =>
                I.compareStringsNullFirst(v2, v1)
          }
      }

    default:
      switch (nullPolicy) {
        case "IgnoreNull":
          switch (sortDirection) {
            case "Ascending":
              return I.compareValues
            case "Descending":
              return (v1: string, v2: string) => I.compareValues(v2, v1)
          }
        case "NullFirst":
          switch (sortDirection) {
            case "Ascending":
              return I.compareValuesNullFirst
            case "Descending":
              return (v1: string, v2: string) => I.compareValuesNullLast(v2, v1)
          }
        case "NullLast":
          switch (sortDirection) {
            case "Ascending":
              return I.compareValuesNullLast
            case "Descending":
              return (v1: string, v2: string) =>
                I.compareValuesNullFirst(v2, v1)
          }
      }
  }
}
