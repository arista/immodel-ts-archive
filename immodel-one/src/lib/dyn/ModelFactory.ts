import * as IM from "../IModel"
import * as IRT from "../runtime/index"
import * as S from "../Schema"
import * as SB from "../SchemaBuilder"
import {schemaToAST} from "../SchemaToAST"
import {ASTToIModel} from "../ASTToIModel"

//--------------------------------------------------
// ModelFactory

export function modelToModelFactory<
  C extends IRT.ModelConfigBase = IRT.ModelConfigBase,
  M extends IRT.ModelBase = IRT.ModelBase,
>(model: IM.Model): IRT.CreateModel<C, M> {
  const modelImpl = createModelImpl<C>(model)
  return (config: C) => new modelImpl(config) as any as M
}

export function createModelFactory<
  C extends IRT.ModelConfigBase = IRT.ModelConfigBase,
  M extends IRT.ModelBase = IRT.ModelBase,
>(fn: (b: SB.ISchemaBuilder) => S.Schema): IRT.CreateModel<C, M> {
  const schema = SB.buildSchema(fn)
  return schemaToModelFactory(schema)
}

export function schemaToModelFactory<
  C extends IRT.ModelConfigBase = IRT.ModelConfigBase,
  M extends IRT.ModelBase = IRT.ModelBase,
>(schema: S.Schema): IRT.CreateModel<C, M> {
  const ast = schemaToAST(schema)
  const imodel = ASTToIModel.run(ast)
  const factory = modelToModelFactory(imodel) as IRT.CreateModel<C, M>
  return factory
}

//--------------------------------------------------
// ModelImpl

type ModelImplClass<
  C extends IRT.ModelConfigBase = IRT.ModelConfigBase,
  M extends IRT.ModelImplBase<C> = IRT.ModelImplBase<C>,
> = new (config: C) => M

function createModelImpl<C extends IRT.ModelConfigBase = IRT.ModelConfigBase>(
  model: IM.Model
): ModelImplClass<C> {
  const indexModules = createIndexModules(model)
  const entityImpls = createEntityImplClasses(model, indexModules)
  const entitiesImpls = createEntitiesImplClasses(
    model,
    entityImpls,
    indexModules
  )
  const domainImpl = createDomainImpl(
    model,
    model.topLevelDomain,
    entitiesImpls
  )

  const entityFromJsonFns: {
    [fullName: string]: (m: IRT.ModelImplBase<C>, json: any) => any
  } = {}
  for (const entity of model.entities) {
    entityFromJsonFns[entity.fullName] = (m, json) =>
      (m as any).entities[entity.fullName].add(json)
  }

  const clazz = class ModelImpl extends IRT.ModelImplBase<C> {
    entities: any

    constructor(config: C) {
      super(config)
      this.entities = new domainImpl(this)
    }

    entityFromJson(json: any): any {
      const jsonType = json["@type"]
      if (jsonType == null) {
        throw new Error(`json @type field must not be null`)
      }
      const fn = entityFromJsonFns[jsonType]
      if (fn == null) {
        throw new Error(`json specifies unknown @type "${jsonType}`)
      }
      return fn(this, json)
    }
  }

  // Assign a name that may help with error messages
  Object.defineProperty(clazz, "name", {value: `ModelImpl`})

  return clazz
}

//--------------------------------------------------
// EntityImpl

type EntityImplClass<T extends IRT.EntityBase = IRT.EntityBase> = new (
  __model: IRT.ModelImplBase<any>,
  props: any
) => T
type EntityImplClasses = Map<IM.Entity, EntityImplClass>

function createEntityImplClasses(
  model: IM.Model,
  indexModules: IndexModules
): EntityImplClasses {
  const {entities} = model
  const ret = new Map<IM.Entity, EntityImplClass>()
  for (const entity of entities) {
    createEntityImpl(model, entity, indexModules, ret)
  }
  return ret
}

function createEntityImpl(
  model: IM.Model,
  entity: IM.Entity,
  indexModules: IndexModules,
  entityImpls: EntityImplClasses
): EntityImplClass {
  // See if the entity class has already been created.  This can
  // happen if createEntityImpl is called recurisvely when getting the
  // superclass
  const existing = entityImpls.get(entity)
  if (existing != null) {
    return existing
  }

  const {name, extendsEntity, declaredProperties} = entity

  // Get the superclass, if any
  const extendsClass = extendsEntity
    ? createEntityImpl(model, extendsEntity, indexModules, entityImpls)
    : IRT.EntityBase

  // Create the class
  const clazz: EntityImplClass = class EntityImpl extends extendsClass {
    constructor(
      public __model: IRT.ModelImplBase<any>,
      props: any
    ) {
      super(__model, props)
      for (const property of declaredProperties) {
        if (!property.computed) {
          assignConstructorProperty(property, props, __model, this)
        }
      }
    }

    override __addToIndexes() {
      super.__addToIndexes()

      if (entity.declaredIndexes.length > 0) {
        const entities = getEntities(this, entity)
        for (const index of entity.declaredIndexes) {
          if (index.aliasToSibling == null) {
            const ix = entities[index.name]
            ix.addEntity(this)
          }
        }
      }
    }

    override __removeFromIndexes() {
      super.__removeFromIndexes()

      if (entity.declaredIndexes.length > 0) {
        const entities = getEntities(this, entity)
        for (const index of entity.declaredIndexes) {
          if (index.aliasToSibling == null) {
            const ix = entities[index.name]
            ix.removeEntity(this)
          }
        }
      }
    }

    override __removeCascades() {
      super.__removeCascades()

      for (const r of entity.declaredRelationships) {
        switch (r.relationshipType) {
          case "owns-many": {
            const items = (this as any)[r.name].entitiesArray
            for (const item of items) {
              item.remove()
            }
            break
          }
          case "owns-one": {
            const item = (this as any)[r.name]
            if (item != null) {
              item.remove()
            }
            break
          }
        }
      }
    }

    toJSON() {
      const ret: any = {}
      ret["@type"] = entity.fullName
      for (const property of entity.properties) {
        if (!property.computed) {
          ret[property.name] = (this as any)[property.name]
        }
      }
      return ret
    }
  }

  generateProperties(entity, indexModules, clazz.prototype)
  generateRelationships(entity, clazz.prototype)

  // Assign a name that may help with error messages
  Object.defineProperty(clazz, "name", {value: `${name}Impl`})

  entityImpls.set(entity, clazz)
  return clazz
}

function removeFromPropertyIndexes(
  entity: IM.Entity,
  property: IM.Property,
  instance: IRT.EntityBase
) {
  if (property.declaringEntity !== entity) {
    removeFromPropertyIndexes(entity.extendsEntity!, property, instance)
  }
  // Just do the indexes declared in this entity
  const indexes = property.indexesAccessibleBy(entity)
  for (const index of indexes) {
    const entities = getEntities(instance, index.declaringEntity)
    const ix = entities[index.name]
    ix.removeEntity(instance)
  }
}

function addToPropertyIndexes(
  entity: IM.Entity,
  property: IM.Property,
  instance: IRT.EntityBase
) {
  if (property.declaringEntity !== entity) {
    addToPropertyIndexes(entity.extendsEntity!, property, instance)
  }
  // Just do the indexes declared in this entity
  const indexes = property.indexesAccessibleBy(entity)
  for (const index of indexes) {
    const entities = getEntities(instance, index.declaringEntity)
    const ix = entities[index.name]
    ix.addEntity(instance)
  }
}

type UpdatingIndex = {
  index: IM.EntityIndex
  indexInstance: IRT.indexes.MapIndexImpl<any, any, any, any>
  indexModule: IndexModule
  oldInclude: boolean
  oldKeyStruct: {key: any} | null
  newInclude?: boolean
  newKeyStruct?: {key: any} | null
}

function whileUpdatingPropertyIndexes(
  entity: IM.Entity,
  property: IM.Property,
  instance: IRT.EntityBase,
  indexModules: IndexModules,
  f: () => void
) {
  // Just do the indexes declared in this entity
  const indexes = property.indexesAccessibleBy(entity)

  // Record the relevant old values before making the change
  const updatingIndexes: Array<UpdatingIndex> = indexes.map((i) => {
    const index = i
    const indexModule = indexModules.get(i)!
    const indexInstance = getEntities(instance, entity)[i.name]
    const oldInclude = indexModule.shouldInclude(instance)
    const oldKeyStruct = oldInclude ? {key: indexModule.toKey!(instance)} : null
    return {index, indexModule, indexInstance, oldInclude, oldKeyStruct}
  })

  // If the property was defined in a superclass, let that entity
  // handle its indexes
  if (property.declaringEntity !== entity) {
    whileUpdatingPropertyIndexes(
      entity.extendsEntity!,
      property,
      instance,
      indexModules,
      f
    )
  } else {
    f()
  }

  // Record the relevant new values after making the change
  updatingIndexes.forEach((i) => {
    const {indexModule} = i
    i.newInclude = indexModule.shouldInclude(instance)
    i.newKeyStruct = i.newInclude ? {key: indexModule.toKey!(instance)} : null
  })

  updatingIndexes.forEach((i) => {
    const {indexInstance, oldKeyStruct, oldInclude, newKeyStruct, newInclude} =
      i
    indexInstance.updateEntity(
      instance,
      oldKeyStruct,
      oldInclude,
      newKeyStruct!,
      newInclude!
    )
  })
}

// FIXME - should we memoize this instead of always navigating?
function getEntities<E extends IRT.EntityBase>(
  entity: E,
  entityModel: IM.Entity
): any {
  const model = entity.__modelBase as IRT.ModelImplBase<any>
  return getModelEntities(model, entityModel)
}

function getModelEntities<
  E extends IRT.EntityBase,
  M extends IRT.ModelImplBase<any> = IRT.ModelImplBase<any>,
>(model: M, entityModel: IM.Entity): any {
  return navigate((model as any).entities, entityModel.fullNameParts)
}

// Returns true if the property has dependent indexes that need to be
// updated if the property's value changes
function hasDependentIndexes(property: IM.Property, entity: IM.Entity) {
  return (
    (property.mutable || property.computed) &&
    ((property.hasDependentIndexes && property.declaringEntity === entity) ||
      // The property might be declared in a superclass, but this
      // entity declares new indexes that involve this property
      property.hasDependentIndexesForEntity(entity))
  )
}

function assignConstructorProperty<E extends IRT.EntityBase>(
  property: IM.Property,
  props: any,
  __model: IRT.ModelImplBase<any>,
  entity: E
) {
  const varName = `_${property.name}`
  const val = getConstructorPropertyValue(property, props, __model)
  switch (property.requirement) {
    case "nonNull":
      if (val == null) {
        throw new Error(
          `Constructor property "${property.fullName}" is expected to be non-null`
        )
      }
      break
    case "nullable":
    case "nonNullAssertion":
      if (val == null) {
        ;(entity as any)[varName] = null
        return
      }
      break
    default:
      const unexpected: never = property.requirement
      throw new Error(`Unexpected property.requirement`)
  }
  if (property.type.isBoolean) {
    if (typeof val !== "boolean") {
      throw new Error(
        `Constructor property "${property.fullName}" is expected to be a boolean`
      )
    }
  } else if (property.type.isString) {
    if (typeof val !== "string") {
      throw new Error(
        `Constructor property "${property.fullName}" is expected to be a string`
      )
    }
  } else if (property.type.isNumber) {
    if (typeof val !== "number") {
      throw new Error(
        `Constructor property "${property.fullName}" is expected to be a number`
      )
    }
  } else if (property.type.isDate) {
    if (!(val instanceof Date)) {
      throw new Error(
        `Constructor property "${property.fullName}" is expected to be a Date`
      )
    }
  }
  ;(entity as any)[varName] = val
}

function getConstructorPropertyValue<E extends IRT.EntityBase>(
  property: IM.Property,
  props: any,
  __model: IRT.ModelImplBase<any>
): any {
  if (property.auto == null) {
    return props[property.name]
  } else {
    switch (property.auto) {
      case "auto": {
        // FIXME - is there a better way to get to the config than
        // using navigate?
        const entityConfig = navigate(
          __model.config.entities,
          property.declaringEntity.fullNameParts
        )
        const autoFunc = entityConfig.auto[property.name]
        return autoFunc(props, __model)
      }
      case "auto-increment":
        return __model.generateAutoIncrement()
      case "auto-uuid":
        return __model.generateAutoUuid()
      case "auto-shortuuid":
        return __model.generateAutoShortuuid()
      case "auto-date":
        return __model.generateAutoDate()
    }
  }
}

function generateProperties(
  entity: IM.Entity,
  indexModules: IndexModules,
  clazzProto: any
) {
  for (const property of entity.declaredProperties) {
    if (property.computed) {
      generateComputedProperty(entity, property, clazzProto)
    } else if (property.mutable) {
      generateMutableProperty(entity, property, indexModules, clazzProto)
    } else {
      generateImmutableProperty(property, clazzProto)
    }
  }
}

function generateComputedProperty(
  entity: IM.Entity,
  property: IM.Property,
  clazzProto: any
) {
  const {name} = property
  Object.defineProperty(clazzProto, name, {
    get: generateComputedPropertyGetter(property),
    enumerable: true,
  })
  clazzProto[`_compute${name}`] = generateComputeProperty(entity, property)
  clazzProto[`_on${name}DependencyChange`] =
    generateOnDependencyChange(property)
  clazzProto[`_set${name}`] = generateComputedPropertySetter(entity, property)
  clazzProto[`_notify${name}ValueSupplier`] =
    generateNotifyPropertyValueSupplier(property)
}

function generateComputedPropertyGetter(property: IM.Property) {
  const {name} = property
  const valueField = `_${name}`
  const validField = `_${name}Valid`
  const computeMethod = `_compute${name}`

  return function (this: any) {
    if (!this[validField]) {
      this[computeMethod]()
      const value = this[valueField]
      if (value === undefined) {
        throw new Error(`Assertion failed: value not expected to be undefined`)
      }
      return value
    } else {
      return this[valueField]
    }
  }
}

function generateComputeProperty(entity: IM.Entity, property: IM.Property) {
  const {name} = property
  const valueConsumerField = `_${name}ValueConsumer`
  const valueField = `_${name}`
  const validField = `_${name}Valid`
  const computingField = `_${name}Computing`
  const computeMethod = `_compute${name}`
  const setMethod = `_set${name}`
  const onDependencyChangeMethod = `_on${name}DependencyChange`

  return function (this: any) {
    if (this[valueConsumerField] == null) {
      this[valueConsumerField] = new IRT.ValueConsumer(() =>
        this[onDependencyChangeMethod]()
      )
    }
    if (this[computingField]) {
      ;`throw new Error("Circular dependency detected for computed property ${property.fullName}")`
    }
    this[computingField] = true
    const model = this.__model as IRT.ModelImplBase<any>
    const newValue = model.withValueConsumer(this[valueConsumerField], () => {
      // FIXME - just pass the entity's config into the constructor
      // Navigate to the compute function in the config and call it
      const computeFunc = navigate(model.config.entities, entity.fullNameParts)
        .computed[name]
      return computeFunc(this)
    })
    this[computingField] = false
    this[validField] = true
    // Call the _set method instead of the setter
    this[setMethod](newValue)
    return this[valueField]
  }
}

function navigate(start: any, nameParts: Array<string>) {
  let ret = start
  for (const name of nameParts) {
    ret = ret[name]
  }
  return ret
}

function generateComputedPropertySetter(
  entity: IM.Entity,
  property: IM.Property
) {
  const {name} = property
  const valueField = `_${name}`
  const notifyValueSupplierMethod = `_notify${name}ValueSupplier`
  return function (this: any, value: any) {
    if (!this.__removed && value !== this[valueField]) {
      // Only call removeFrom/addTo...Indexes if there are indexes
      // that actually depend on this property
      if (property.hasDependentIndexes) {
        this.__model.withTransaction((t: any) => {
          if (this.__addedToIndexes) {
            removeFromPropertyIndexes(entity, property, this)
            this[valueField] = value
            addToPropertyIndexes(entity, property, this)
          } else {
            this[valueField] = value
          }
        })
      } else {
        this[valueField] = value
      }
      this[notifyValueSupplierMethod]()
    }
  }
}

function generateOnDependencyChange(property: IM.Property) {
  const {name} = property
  const valueField = `_${name}`
  const validField = `_${name}Valid`
  const computeMethod = `_compute${name}`
  return function (this: any) {
    if (this[validField]) {
      this[validField] = false
      this[valueField] = undefined

      // If there are any indexes depending on this property, then
      // queue up a post-transaction step to recompute the value
      if (property.indexes.length > 0) {
        const model = this.__model as IRT.ModelImplBase<any>
        model.addPostTransactionStep(() => this[computeMethod]())
      }
    }
  }
}

function generateMutableProperty(
  entity: IM.Entity,
  property: IM.Property,
  indexModules: IndexModules,
  clazzProto: any
) {
  const {name} = property

  // add getter/setter
  Object.defineProperty(clazzProto, name, {
    get: generatePropertyGetter(property),
    set: generatePropertySetter(entity, property, indexModules),
    enumerable: true,
  })

  // add notifyValueSupplier
  clazzProto[`_notify${name}ValueSupplier`] =
    generateNotifyPropertyValueSupplier(property)
}

function generateImmutableProperty(property: IM.Property, clazzProto: any) {
  const {name} = property

  // add getter
  Object.defineProperty(clazzProto, name, {
    get: generatePropertyGetter(property),
    set: generatePropertyErrorSetter(property),
    enumerable: true,
  })
}

function generatePropertyGetter(property: IM.Property) {
  const {name, fullName, requirement} = property
  const valueField = `_${name}`
  return function (this: any) {
    this.__checkRemoved()
    const value = this[valueField]
    if (requirement === "nonNullAssertion" && value == null) {
      throw new Error(
        `${fullName} must be set to a non-null value before calling its getter`
      )
    }
    return value
  }
}

function generatePropertySetter(
  entity: IM.Entity,
  property: IM.Property,
  indexModules: IndexModules
) {
  const {name} = property
  const valueField = `_${name}`
  const notifyValueSupplierMethod = `_notify${name}ValueSupplier`
  return function (this: any, value: any) {
    this.__checkRemoved()
    const currentValue = this[valueField]
    if (value !== currentValue) {
      if (property.hasDependentIndexes) {
        const model = this.__model as IRT.ModelImplBase<any>
        model.withTransaction((t) => {
          whileUpdatingPropertyIndexes(
            entity,
            property,
            this,
            indexModules,
            () => {
              this[valueField] = value
            }
          )
        })
      } else {
        this[valueField] = value
      }
      this[notifyValueSupplierMethod]()
    }
  }
}

function generatePropertyErrorSetter(property: IM.Property) {
  const {name} = property
  return function (this: any, value: any) {
    throw new Error(
      `Cannot assign to property ${property.fullName} since it has not been marked as mutable in the schema`
    )
  }
}

function generateNotifyPropertyValueSupplier(property: IM.Property) {
  const {name} = property
  const valueSupplierField = `_${name}ValueSupplier`
  return function (this: any) {
    const valueSupplier = this[valueSupplierField]
    if (valueSupplier != null) {
      valueSupplier.notifyValueChanged()
    }
  }
}

//--------------------------------------------------
// EntitiesImpl

type EntitiesImplClass<T = any> = new (__model: IRT.ModelImplBase<any>) => T
type EntitiesImplClasses = Map<IM.Entity, EntitiesImplClass>

function createEntitiesImplClasses(
  model: IM.Model,
  entityImpls: EntityImplClasses,
  indexModules: IndexModules
): EntitiesImplClasses {
  const {entities} = model
  const ret = new Map<IM.Entity, EntitiesImplClass>()
  for (const entity of entities) {
    createEntitiesImpl(model, entity, ret, entityImpls, indexModules)
  }
  return ret
}

function createEntitiesImpl(
  model: IM.Model,
  entity: IM.Entity,
  entitiesImpls: EntitiesImplClasses,
  entityImpls: EntityImplClasses,
  indexModules: IndexModules
): EntitiesImplClass {
  const {name} = entity

  const entityImpl = entityImpls.get(entity)!

  // Create the class
  const clazz: EntitiesImplClass = class EntitiesImpl {
    constructor(public __model: IRT.ModelImplBase<any>) {
      // Create the indexes
      for (const index of entity.declaredIndexes) {
        if (index.aliasToSibling == null) {
          const indexModule = indexModules.get(index)
          ;(this as any)[`__${index.name}`] = indexModule?.createIndexImpl(
            this.__model,
            this.__model.indexImplContext,
            null
          )
        }
      }
    }

    add(props: any) {
      const entity = new entityImpl(this.__model, props)
      this.__model.withTransaction((t) => {
        entity.__initialAddToIndexes()
      })
      return entity
    }
  }

  // Add the getters for each index
  const clazzProto = clazz.prototype as any
  for (const index of entity.declaredIndexes) {
    Object.defineProperty(clazzProto, index.name, {
      get: function (this: any) {
        if (index.aliasToSibling == null) {
          return this[`__${index.name}`]
        } else {
          return this[`__${index.aliasToSibling.name}`]
        }
      },
      enumerable: true,
    })
  }

  // Assign a name that may help with error messages
  Object.defineProperty(clazz, "name", {value: `${name}EntitiesImpl`})

  entitiesImpls.set(entity, clazz)
  return clazz
}

//--------------------------------------------------
// DomainImpl

type DomainImplClass<
  C extends IRT.ModelConfigBase = IRT.ModelConfigBase,
  M extends IRT.ModelImplBase<C> = IRT.ModelImplBase<C>,
  T = any,
> = new (__model: M) => T

function createDomainImpl<
  C extends IRT.ModelConfigBase = IRT.ModelConfigBase,
  M extends IRT.ModelImplBase<C> = IRT.ModelImplBase<C>,
  T = any,
>(
  model: IM.Model,
  domain: IM.Domain,
  entitiesImpls: EntitiesImplClasses
): DomainImplClass<C, M, T> {
  const {domains, entities} = domain

  const clazz = class DomainImpl {
    constructor(public __model: M) {
      for (const d of domains) {
        const {name} = d
        const domainImpl = createDomainImpl(model, d, entitiesImpls)
        ;(this as any)[name] = new domainImpl(__model)
      }

      for (const e of entities) {
        const {name} = e
        const entitiesImpl = entitiesImpls.get(e)!
        ;(this as any)[name] = new entitiesImpl(__model)
      }
    }
  }

  // Assign a name that may help with error messages
  if (domain instanceof IM.NamedDomain) {
    Object.defineProperty(clazz, "name", {value: `${domain.name}Impl`})
  } else {
    Object.defineProperty(clazz, "name", {value: `ModelEntitiesImpl`})
  }

  return clazz as any as DomainImplClass<C, M, T>
}

//--------------------------------------------------
// IndexImpl

// Keys are normally primitive types, but could in theory be any
// imported type
type KeyPropertyType = number | boolean | string | Date | null | any

// Keys can be a single value, or a set of values
type IndexKey = KeyPropertyType | {[prop: string]: KeyPropertyType}

type SubindexKeys = {[subindex: string]: IndexKey}

type Key =
  | IndexKey
  | {
      indexKey: IndexKey
      subindexKeys: SubindexKeys
    }

// Map keys can only be a single value, so a multi-valued key is just
// collapsed to a string
type MapKey = KeyPropertyType | string

type ToKeyFn<E extends IRT.EntityBase = IRT.EntityBase> = (entity: E) => Key
type ToIndexKeyFn<E extends IRT.EntityBase = IRT.EntityBase> = (
  entity: E
) => IndexKey
type ToSubindexKeysFn<E extends IRT.EntityBase = IRT.EntityBase> = (
  entity: E
) => SubindexKeys
type ToMapKeyFn<
  E extends IRT.EntityBase = IRT.EntityBase,
  IK extends IndexKey = IndexKey,
> = (key: IK) => MapKey
type FromMapKeyFn<
  E extends IRT.EntityBase = IRT.EntityBase,
  IK extends IndexKey = IndexKey,
> = (mapKey: MapKey) => IK
type ShouldIncludeFn<E extends IRT.EntityBase = IRT.EntityBase> = (
  entity: E
) => boolean

type IndexImplClass<
  E extends IRT.EntityBase = IRT.EntityBase,
  C extends IRT.indexes.IndexImplConfig<E, any> = IRT.indexes.IndexImplConfig<
    E,
    any
  >,
  IX extends IRT.indexes.IndexImpl<E, any, C> = IRT.indexes.IndexImpl<
    E,
    any,
    C
  >,
> = new (config: C) => IX

type IndexImplConfigClass<
  E extends IRT.EntityBase = IRT.EntityBase,
  C extends IRT.indexes.IndexImplConfig<E, any> = IRT.indexes.IndexImplConfig<
    E,
    any
  >,
  M extends IRT.ModelImplBase<any> = IRT.ModelImplBase<any>,
> = new (model: M, context: IRT.indexes.IndexImplContext, fixedKeys: any) => C

type CreateIndexImplFn<
  E extends IRT.EntityBase = IRT.EntityBase,
  C extends IRT.indexes.IndexImplConfig<E, any> = IRT.indexes.IndexImplConfig<
    E,
    any
  >,
  IX extends IRT.indexes.IndexImpl<E, any, C> = IRT.indexes.IndexImpl<
    E,
    any,
    C
  >,
  M extends IRT.ModelImplBase<any> = IRT.ModelImplBase<any>,
> = (model: M, context: IRT.indexes.IndexImplContext, fixedKeys: any) => IX

type IndexValueImplClass<
  E extends IRT.EntityBase = IRT.EntityBase,
  C extends IRT.indexes.IndexImplConfig<E, any> = IRT.indexes.IndexImplConfig<
    E,
    any
  >,
  IX extends IRT.indexes.IndexImpl<E, any, C> = IRT.indexes.IndexImpl<
    E,
    any,
    C
  >,
  M extends IRT.ModelImplBase<any> = IRT.ModelImplBase<any>,
> = new (model: M, context: IRT.indexes.IndexImplContext, fixedKeys: any) => IX

type IndexModule<
  E extends IRT.EntityBase = IRT.EntityBase,
  C extends IRT.indexes.IndexImplConfig<E, any> = IRT.indexes.IndexImplConfig<
    E,
    any
  >,
  IX extends IRT.indexes.IndexImpl<E, any, C> = IRT.indexes.IndexImpl<
    E,
    any,
    C
  >,
> = {
  IndexImplClass: IndexImplClass<E, C, IX>
  IndexImplConfigClass: IndexImplConfigClass<E, C>
  createIndexImpl: CreateIndexImplFn<E, C, IX>
  shouldInclude: ShouldIncludeFn<E>
  toKey?: ToKeyFn<E>
  toSubindexKeys?: ToSubindexKeysFn<E>
  toIndexKey?: ToIndexKeyFn<E>
  toMapKey?: ToMapKeyFn<E>
  fromMapKey?: FromMapKeyFn<E>
  IndexValueImplClass?: IndexValueImplClass<E, C>
}

type IndexModules = Map<IM.NamedIndex, IndexModule>

function createIndexModules(model: IM.Model): IndexModules {
  const ret: IndexModules = new Map()
  for (const entity of model.entities) {
    createEntityIndexModules(model, entity, ret)
  }
  return ret
}

function createEntityIndexModules(
  model: IM.Model,
  entity: IM.Entity,
  modules: IndexModules
) {
  for (const entityIndex of entity.declaredIndexes) {
    if (entityIndex.aliasToSibling == null) {
      createNamedIndexModules(model, entity, entityIndex, modules)
    }
  }
}

function createNamedIndexModules(
  model: IM.Model,
  entity: IM.Entity,
  namedIndex: IM.NamedIndex,
  modules: IndexModules
) {
  const m = createIndexModule(model, entity, namedIndex, modules)
  modules.set(namedIndex, m)

  const {index} = namedIndex
  if (index instanceof IM.KeyedIndex) {
    for (const subindex of index.implSubindexes) {
      if (subindex.aliasToSibling == null) {
        createNamedIndexModules(model, entity, subindex, modules)
      }
    }
  }
}

function createIndexModule<
  E extends IRT.EntityBase = IRT.EntityBase,
  C extends IRT.indexes.IndexImplConfig<E, any> = IRT.indexes.IndexImplConfig<
    E,
    any
  >,
  IX extends IRT.indexes.IndexImpl<E, any, C> = IRT.indexes.IndexImpl<
    E,
    any,
    C
  >,
>(
  model: IM.Model,
  entity: IM.Entity,
  namedIndex: IM.NamedIndex,
  indexModules: IndexModules
): IndexModule<E, C, IX> {
  const {index} = namedIndex
  let indexModule: IndexModule<E, C, IX> = {} as IndexModule<E, C, IX>

  const indexImpl = createIndexImplClass<E, C, IX>(
    model,
    entity,
    namedIndex,
    indexModule,
    indexModules
  )
  const indexImplConfig = createIndexImplConfigClass<E, C>(
    model,
    entity,
    namedIndex,
    indexModule,
    indexModules
  )

  const createIndexImpl: CreateIndexImplFn<E, C, IX> = (
    model,
    context,
    fixedKeys
  ) => {
    const config = new indexImplConfig(model, context, fixedKeys)
    return new indexImpl(config)
  }

  const shouldIncludeDefault = (entity: E): boolean => {
    if (index.filter == null) {
      return true
    } else {
      return filterExpression(entity, index.filter)
    }
  }

  const shouldInclude: ShouldIncludeFn<E> = (entity) => {
    if (index instanceof IM.KeyedIndex) {
      for (const p of index.keyProperties) {
        const {property, includeNull} = p
        if (property.requirement == "nullable" && !includeNull) {
          if (propertyValue(entity, property) == null) {
            return false
          }
        }
      }
      return shouldIncludeDefault(entity)
    } else {
      return shouldIncludeDefault(entity)
    }
  }

  indexModule.IndexImplClass = indexImpl
  indexModule.IndexImplConfigClass = indexImplConfig
  indexModule.createIndexImpl = createIndexImpl
  indexModule.shouldInclude = shouldInclude

  if (index instanceof IM.KeyedIndex && !index.unique) {
    indexModule.IndexValueImplClass = createIndexValueImplClass(
      namedIndex,
      index,
      indexModules,
      indexModule
    )
  }

  return indexModule
}

function createIndexImplClass<
  E extends IRT.EntityBase = IRT.EntityBase,
  C extends IRT.indexes.IndexImplConfig<E, any> = IRT.indexes.IndexImplConfig<
    E,
    any
  >,
  IX extends IRT.indexes.IndexImpl<E, any, C> = IRT.indexes.IndexImpl<
    E,
    any,
    C
  >,
>(
  model: IM.Model,
  entity: IM.Entity,
  namedIndex: IM.NamedIndex,
  indexModule: IndexModule<E, C, IX>,
  indexModules: IndexModules
): IndexImplClass<E, C, IX> {
  const {index} = namedIndex
  const baseClass = indexBaseClass(namedIndex.index)

  const clazz = class IndexImpl extends baseClass {
    constructor(config: any) {
      super(config)
    }
  }

  if (index instanceof IM.KeyedIndex) {
    if (index instanceof IM.MapIndex) {
      generateMapKey(index, indexModule)
    }
    generateKey(index, indexModule, indexModules)
  }

  // Assign a name that may help with error messages
  Object.defineProperty(clazz, "name", {value: `${namedIndex.name}Impl`})

  return clazz as any as IndexImplClass<E, C, IX>
}

function indexBaseClass(index: IM.Index) {
  if (index instanceof IM.HashSetIndex) {
    return IRT.indexes.HashSetIndexImpl<any, any>
  } else if (index instanceof IM.ListSetIndex) {
    return IRT.indexes.ListSetIndexImpl<any, any>
  } else if (index instanceof IM.HashMapIndex) {
    return index.unique
      ? IRT.indexes.UniqueHashMapIndexImpl<any, any, any, any>
      : IRT.indexes.ManyHashMapIndexImpl<any, any, any, any, any, any>
  } else if (index instanceof IM.SortedListIndex) {
    return index.unique
      ? IRT.indexes.UniqueSortedListIndexImpl<any, any, any>
      : IRT.indexes.ManySortedListIndexImpl<any, any, any, any, any>
  } else if (index instanceof IM.BTreeIndex) {
    return index.unique
      ? IRT.indexes.UniqueBTreeIndexImpl<any, any, any>
      : IRT.indexes.ManyBTreeIndexImpl<any, any, any, any, any>
  } else {
    throw new Error(`Unknown index class`)
  }
}

function createIndexImplConfigClass<
  E extends IRT.EntityBase = IRT.EntityBase,
  C extends IRT.indexes.IndexImplConfig<E, any> = IRT.indexes.IndexImplConfig<
    E,
    any
  >,
  IX extends IRT.indexes.IndexImpl<E, any, C> = IRT.indexes.IndexImpl<
    E,
    any,
    C
  >,
>(
  model: IM.Model,
  entity: IM.Entity,
  namedIndex: IM.NamedIndex,
  indexModule: IndexModule<E, C, IX>,
  indexModules: IndexModules
): IndexImplConfigClass<E, C> {
  const {index} = namedIndex

  function assignEntityFixedKeyAssignments(
    namedIndex: IM.NamedIndex,
    entity: E,
    fixedKeys: any
  ) {
    if (namedIndex instanceof IM.SubIndex) {
      assignEntityFixedKeyAssignments(
        namedIndex.parentIndex.resolveAliases(),
        entity,
        fixedKeys
      )
    }
    if (namedIndex.index instanceof IM.KeyedIndex) {
      for (const keyProp of namedIndex.index.keyProperties) {
        const name = keyProp.property.name
        ;(entity as any)[name] = fixedKeys[name]
      }
    }
  }

  const clazz = class IndexImplConfig {
    constructor(
      public model: IM.Model,
      public context: IRT.indexes.IndexImplContext,
      public fixedKeys: any
    ) {}

    shouldInclude(entity: E): boolean {
      return indexModule.shouldInclude(entity)
    }

    add(entity: any): E {
      if (this._isAddableEntity(entity)) {
        return this._addEntity(entity)
      } else {
        return this._addFromProps(entity)
      }
    }

    _isAddableEntity(entity: any): entity is E {
      // Distinguish between the entity and props cases by
      // looking for the presence of the remove() method, which
      // will always be present only on the entity
      return typeof (entity as any).remove === "function"
    }

    _addEntity(entity: E) {
      if (namedIndex instanceof IM.SubIndex) {
        assignEntityFixedKeyAssignments(
          namedIndex.parentIndex.resolveAliases(),
          entity,
          this.fixedKeys
        )
      } else {
        // This is a top-level index, so adding an existing entity to it has no effect
      }
      return entity
    }

    _addFromProps(props: any) {
      const constructProps = {
        ...props,
        ...this.fixedKeys,
      }
      const entities = navigate(this.model.entities, entity.fullNameParts)
      const instance = entities.add(constructProps)
      return instance
    }
  }

  const clazzProto = clazz.prototype as any
  if (index instanceof IM.KeyedIndex) {
    clazzProto.toKey = function (entity: E): Key {
      return indexModule.toKey!(entity)
    }
    if (index instanceof IM.MapIndex) {
      clazzProto.toMapKey = function (key: IndexKey): MapKey {
        return indexModule.toMapKey!(key)
      }
      clazzProto.fromMapKey = function (mapKey: MapKey): IndexKey {
        return indexModule.fromMapKey!(mapKey)
      }
    }
    if (index instanceof IM.SortIndex) {
      clazzProto.compareKeys = function (
        key1: IndexKey,
        key2: IndexKey
      ): IRT.indexes.sorting.SortKeyOrdering {
        return generateConfigCompareKeys(index, key1, key2)
      }
    }
    if (!index.unique) {
      clazzProto.toIKey = function (key: Key): IndexKey {
        return key.indexKey
      }

      clazzProto.ikeysEqual = function (
        key1: IndexKey,
        key2: IndexKey
      ): boolean {
        if (index.keyProperties.length === 1) {
          if (key1 !== key2) {
            return false
          }
        } else {
          for (const property of index.keyProperties) {
            const name = property.property.name
            if (key1[name] !== key2[name]) {
              return false
            }
          }
        }
        return true
      }

      clazzProto.createSubindexes = function (
        context: IRT.indexes.IndexImplContext,
        ikey: any
      ) {
        // Convert parent fixedKeys + ikey to subindex fixedKeys
        const fixedKeys: any = {}
        if (namedIndex instanceof IM.SubIndex) {
          Object.assign(fixedKeys, this.fixedKeys)
        }
        if (index instanceof IM.KeyedIndex) {
          const keyProperties = index.keyProperties
          if (keyProperties.length === 1) {
            const keyProp = keyProperties[0]!
            const name = keyProp.property.name
            fixedKeys[name] = ikey
          } else {
            for (const keyProp of keyProperties) {
              const name = keyProp.property.name
              fixedKeys[name] = ikey[name]
            }
          }
        }

        return new indexModule.IndexValueImplClass!(
          this.model,
          context,
          fixedKeys
        )
      }

      clazzProto.addEntityToSubindexes = function (
        entity: E,
        key: any,
        subindexes: any
      ) {
        for (const subindex of index.implSubindexes) {
          if (subindex.aliasToSibling == null) {
            const {name} = subindex
            if (subindex !== index.allSubindex) {
              if (subindex.index instanceof IM.KeyedIndex) {
                subindexes[name].addEntityWithKey(
                  entity,
                  key.subindexKeys[name]
                )
              } else {
                subindexes[name].addEntity(entity)
              }
            }
          }
        }
        for (const subindex of index.implSubindexes) {
          if (subindex.aliasToSibling == null) {
            const {name} = subindex
            if (subindex === index.allSubindex) {
              if (subindex.index instanceof IM.KeyedIndex) {
                return subindexes[name].addEntityWithKey(
                  entity,
                  key.subindexKeys[name]
                )
              } else {
                return subindexes[name].addEntity(entity)
              }
            }
          }
        }
      }

      clazzProto.removeEntityFromSubindexes = function (
        entity: E,
        key: any,
        subindexes: any
      ) {
        for (const subindex of index.implSubindexes) {
          if (subindex.aliasToSibling == null) {
            const {name} = subindex
            if (subindex !== index.allSubindex) {
              if (subindex.index instanceof IM.KeyedIndex) {
                subindexes[name].removeEntityWithKey(
                  entity,
                  key.subindexKeys[name]
                )
              } else {
                subindexes[name].removeEntity(entity)
              }
            }
          }
        }
        for (const subindex of index.implSubindexes) {
          if (subindex.aliasToSibling == null) {
            const {name} = subindex
            if (subindex === index.allSubindex) {
              if (subindex.index instanceof IM.KeyedIndex) {
                return subindexes[name].removeEntityWithKey(
                  entity,
                  key.subindexKeys[name]
                )
              } else {
                return subindexes[name].removeEntity(entity)
              }
            }
          }
        }
      }

      clazzProto.entityKeyChangedInSubindexes = function (
        entity: E,
        oldKey: any,
        newKey: any,
        subindexes: any
      ) {
        for (const subindex of index.implSubindexes) {
          if (subindex.aliasToSibling == null) {
            const {name} = subindex
            if (subindex !== index.allSubindex) {
              if (subindex.index instanceof IM.KeyedIndex) {
                subindexes[name].entityKeyChanged(
                  entity,
                  oldKey.subindexKeys[name],
                  newKey.subindexKeys[name]
                )
              }
            }
          }
        }
        for (const subindex of index.implSubindexes) {
          if (subindex.aliasToSibling == null) {
            const {name} = subindex
            if (subindex === index.allSubindex) {
              if (subindex.index instanceof IM.KeyedIndex) {
                return subindexes[name].entityKeyChanged(
                  entity,
                  oldKey.subindexKeys[name],
                  newKey.subindexKeys[name]
                )
              }
            }
          }
        }
      }

      clazzProto.areSubindexesEmpty = function (subindexes: any) {
        for (const subindex of index.implSubindexes) {
          if (subindex.aliasToSibling == null) {
            if (!subindexes[subindex.name].isEmpty) {
              return false
            }
          }
        }
        return true
      }

      clazzProto.getSubindexesEntities = function (subindexes: any) {
        return subindexes.entities
      }
    }
  }

  // Assign a name that may help with error messages
  Object.defineProperty(clazz, "name", {value: `${namedIndex.name}ImplConfig`})

  return clazz as any as IndexImplConfigClass<E, C>
}

function generateKey<
  E extends IRT.EntityBase = IRT.EntityBase,
  C extends IRT.indexes.IndexImplConfig<E, any> = IRT.indexes.IndexImplConfig<
    E,
    any
  >,
  IX extends IRT.indexes.IndexImpl<E, any, C> = IRT.indexes.IndexImpl<
    E,
    any,
    C
  >,
>(
  index: IM.KeyedIndex,
  indexModule: IndexModule<E, C, IX>,
  indexModules: IndexModules
) {
  if (index.unique) {
    generateUniqueKey(index, indexModule)
  } else {
    generateManyKey(index, indexModule, indexModules)
  }
}

function generateUniqueKey<
  E extends IRT.EntityBase = IRT.EntityBase,
  C extends IRT.indexes.IndexImplConfig<E, any> = IRT.indexes.IndexImplConfig<
    E,
    any
  >,
  IX extends IRT.indexes.IndexImpl<E, any, C> = IRT.indexes.IndexImpl<
    E,
    any,
    C
  >,
>(index: IM.KeyedIndex, indexModule: IndexModule<E, C, IX>) {
  generateIndexKey(index, indexModule)
  indexModule.toKey = function (entity) {
    return indexModule.toIndexKey!(entity)
  }
}

function generateManyKey<
  E extends IRT.EntityBase = IRT.EntityBase,
  C extends IRT.indexes.IndexImplConfig<E, any> = IRT.indexes.IndexImplConfig<
    E,
    any
  >,
  IX extends IRT.indexes.IndexImpl<E, any, C> = IRT.indexes.IndexImpl<
    E,
    any,
    C
  >,
>(
  index: IM.KeyedIndex,
  indexModule: IndexModule<E, C, IX>,
  indexModules: IndexModules
) {
  generateIndexKey(index, indexModule)
  indexModule.toKey = function (entity) {
    return {
      indexKey: indexModule.toIndexKey!(entity),
      subindexKeys: indexModule.toSubindexKeys!(entity),
    }
  }
  indexModule.toSubindexKeys = function (entity) {
    const ret: {[subindex: string]: any} = {}
    for (const subindex of index.implSubindexes) {
      if (subindex.aliasToSibling == null) {
        if (subindex.index instanceof IM.KeyedIndex) {
          const subindexModule = indexModules.get(subindex)!
          ret[subindex.name] = subindexModule.toKey!(entity)
        }
      }
    }
    return ret
  }
}

function generateIndexKey<
  E extends IRT.EntityBase = IRT.EntityBase,
  C extends IRT.indexes.IndexImplConfig<E, any> = IRT.indexes.IndexImplConfig<
    E,
    any
  >,
  IX extends IRT.indexes.IndexImpl<E, any, C> = IRT.indexes.IndexImpl<
    E,
    any,
    C
  >,
>(index: IM.KeyedIndex, indexModule: IndexModule<E, C, IX>) {
  const {keyProperties} = index
  indexModule.toIndexKey = function (entity) {
    if (keyProperties.length === 1) {
      const p = keyProperties[0]!
      return keyPropertyValue(entity, p)
    } else {
      const ret: {[name: string]: any} = {}
      for (const p of keyProperties) {
        ret[p.property.name] = keyPropertyValue(entity, p)
      }
      return ret
    }
  }
}

function generateMapKey<
  E extends IRT.EntityBase = IRT.EntityBase,
  C extends IRT.indexes.IndexImplConfig<E, any> = IRT.indexes.IndexImplConfig<
    E,
    any
  >,
  IX extends IRT.indexes.IndexImpl<E, any, C> = IRT.indexes.IndexImpl<
    E,
    any,
    C
  >,
>(index: IM.MapIndex, indexModule: IndexModule<E, C, IX>) {
  const keyProperties = index.keyProperties
  indexModule.toMapKey = function (key) {
    if (keyProperties.length === 1) {
      return key
    } else {
      const keyVals = keyProperties.map((p) => key[p.property.name])
      return JSON.stringify(keyVals)
    }
  }
  indexModule.fromMapKey = function (mapKey) {
    if (keyProperties.length === 1) {
      return mapKey
    } else {
      const keyVals: Array<any> = JSON.parse(mapKey)
      const key: any = {}
      let ix = 0
      for (const p of keyProperties) {
        key[p.property.name] = keyVals[ix]
        ix++
      }
      return key
    }
  }
}

function propertyValue<E extends IRT.EntityBase = IRT.EntityBase>(
  entity: E,
  property: IM.Property
) {
  const entityProps = entity as {[name: string]: any}
  return entityProps[property.name]
}

function keyPropertyValue<E extends IRT.EntityBase = IRT.EntityBase>(
  entity: E,
  keyProperty: IM.KeyProperty
) {
  const {property, includeNull} = keyProperty
  const entityProps = entity as any
  if (property.requirement == "nullable" && !includeNull) {
    return IRT.assertNonNull(propertyValue(entity, property))
  } else {
    return propertyValue(entity, property)
  }
}

function createIndexValueImplClass<
  E extends IRT.EntityBase = IRT.EntityBase,
  C extends IRT.indexes.IndexImplConfig<E, any> = IRT.indexes.IndexImplConfig<
    E,
    any
  >,
  IX extends IRT.indexes.IndexImpl<E, any, C> = IRT.indexes.IndexImpl<
    E,
    any,
    C
  >,
  M extends IRT.ModelImplBase<any> = IRT.ModelImplBase<any>,
>(
  namedIndex: IM.NamedIndex,
  index: IM.KeyedIndex,
  indexModules: IndexModules,
  indexModule: IndexModule<E, C, IX>
): IndexValueImplClass<E, C, IX, M> {
  const clazz = class IndexValueImpl {
    constructor(
      public model: M,
      public context: IRT.indexes.IndexImplContext,
      public fixedKeys: any
    ) {
      // Create the subindexes
      for (const subindex of index.implSubindexes) {
        if (subindex.aliasToSibling == null) {
          const subindexModule = indexModules.get(subindex)
          ;(this as any)[`__${subindex.name}`] =
            subindexModule?.createIndexImpl(model, context, fixedKeys)
        }
      }
    }

    get allSubindex() {
      return (this as any)[`__${index.allSubindex!.name}`]
    }

    // IndexBase methods
    get count() {
      return this.allSubindex.count
    }

    get entities() {
      return this.allSubindex.entities
    }

    get entitiesArray() {
      return this.allSubindex.entitiesArray
    }

    add(addable: any) {
      return this.allSubindex.add(addable)
    }

    [Symbol.iterator]() {
      return this.allSubindex[Symbol.iterator]()
    }
  }

  // Add the getters for each index
  const clazzProto = clazz.prototype as any
  for (const subindex of index.implSubindexes) {
    Object.defineProperty(clazzProto, subindex.name, {
      get: function (this: any) {
        if (subindex.aliasToSibling == null) {
          return this[`__${subindex.name}`]
        } else {
          return this[`__${subindex.aliasToSibling.name}`]
        }
      },
      enumerable: true,
    })
  }

  // Assign a name that may help with error messages
  Object.defineProperty(clazz, "name", {
    value: `${namedIndex.name}IndexValueImpl`,
  })

  return clazz as any as IndexValueImplClass<E, C, IX, M>
}

function generateConfigCompareKeys(
  index: IM.SortIndex,
  key1: IndexKey,
  key2: IndexKey
): IRT.indexes.sorting.SortKeyOrdering {
  const isOnlyProperty = index.properties.length === 1
  for (const property of index.properties) {
    const result = generateCompareKeyProperty(
      property,
      isOnlyProperty,
      key1,
      key2
    )
    if (result !== IRT.indexes.sorting.SortKeyOrdering.KEY1_EQUALS_KEY2) {
      return result
    }
  }
  return IRT.indexes.sorting.SortKeyOrdering.KEY1_EQUALS_KEY2
}

function generateCompareKeyProperty(
  property: IM.SortIndexProperty,
  isOnlyProperty: boolean,
  k1: IndexKey,
  k2: IndexKey
): IRT.indexes.sorting.SortKeyOrdering {
  // FIXME - is there some way to memoize all of this?

  const name = property.property.name
  const key1 = isOnlyProperty ? k1 : k1[name]
  const key2 = isOnlyProperty ? k2 : k2[name]
  const compareFnc = getCompareFnc(property)
  return compareFnc(key1, key2)
}

function getCompareFnc(
  property: IM.SortIndexProperty
): IRT.indexes.sorting.CompareFunc {
  const baseFunc = getBaseCompareFnc(property.property.type)
  const dirFunc = getCompareWithDir(baseFunc, property.sortDirection)
  const orNullFunc = getCompareWithNull(
    dirFunc,
    property.includeNull,
    property.nullSortOrder
  )
  return orNullFunc
}

function getBaseCompareFnc(type: IM.Type): IRT.indexes.sorting.CompareFunc {
  if (type instanceof IM.PrimitiveType) {
    switch (type.typeName) {
      case "number":
        return IRT.indexes.sorting.compareNumbers
      case "boolean":
        return IRT.indexes.sorting.compareBooleans
      case "string":
        return IRT.indexes.sorting.compareStrings
      case "Date":
        return IRT.indexes.sorting.compareDates
      default:
        const unexpected: never = type.typeName
        throw new Error(`Unexpected type`)
    }
  } else {
    throw new Error(`type does not support comparison`)
  }
}

function getCompareWithDir(
  f: IRT.indexes.sorting.CompareFunc,
  dir: IM.SortDirection
): IRT.indexes.sorting.CompareFunc {
  switch (dir) {
    case "ascending":
      return IRT.indexes.sorting.toCompareAscending(f)
    case "descending":
      return IRT.indexes.sorting.toCompareDescending(f)
  }
}

function getCompareWithNull(
  f: IRT.indexes.sorting.CompareFunc,
  includeNull: boolean,
  nullSortOrder: IM.NullSortOrder
): IRT.indexes.sorting.CompareFunc | IRT.indexes.sorting.CompareFuncOrNull {
  if (includeNull) {
    switch (nullSortOrder) {
      case "nullFirst":
        return IRT.indexes.sorting.toCompareNullFirst(f)
      case "nullLast":
        return IRT.indexes.sorting.toCompareNullLast(f)
    }
  } else {
    return f
  }
}

function filterExpression(entity: any, filter: IM.IndexFilter): boolean {
  if (filter instanceof IM.OrIndexFilter) {
    for (const f of filter.expressions) {
      if (filterExpression(entity, f)) {
        return true
      }
    }
    return false
  } else if (filter instanceof IM.AndIndexFilter) {
    for (const f of filter.expressions) {
      if (!filterExpression(entity, f)) {
        return false
      }
    }
    return true
  } else if (filter instanceof IM.NotIndexFilter) {
    return !filterExpression(entity, filter)
  } else if (filter instanceof IM.PropertyIndexFilter) {
    return propertyValue(entity, filter.property)
  } else {
    throw new Error(`Unexpected IndexFilter type`)
  }
}

function generateRelationships(entity: IM.Entity, clazzProto: any) {
  for (const relationship of entity.declaredRelationships) {
    generateRelationship(relationship, entity, clazzProto)
  }
}

function generateRelationship(
  relationship: IM.Relationship,
  entity: IM.Entity,
  clazzProto: any
) {
  const {name} = relationship
  const getter = generateRelationshipGetter(relationship, entity)
  if (relationship.isSettable) {
    const setter = generateRelationshipSetter(relationship, entity)
    Object.defineProperty(clazzProto, name, {
      get: getter,
      set: setter,
      enumerable: true,
    })
  } else {
    Object.defineProperty(clazzProto, name, {
      get: getter,
      enumerable: true,
    })
  }
}

function generateRelationshipGetter(
  relationship: IM.Relationship,
  entity: IM.Entity
) {
  const {name, index} = relationship

  return function (this: any) {
    const indexAndKey = getRelationshipIndexAndKey(this, relationship)
    if (indexAndKey == null) {
      return null
    }
    const {ix, key} = indexAndKey

    // Lookup that key in the relationship's index
    if (relationship.isManyType) {
      const ret = ix.tryGet(key)
      if (ret == null) {
        return ix.createSubindexes(key)
      }
      return ret
    } else if (!relationship.optional) {
      const ret = ix.get(key)
      if (ret == null) {
        throw new Error(
          `Assertion failed - relationship value is expected to be non-null`
        )
      }
      return ret
    } else {
      return ix.tryGet(key)
    }
  }
}

type IndexAndKey = {
  ix: any
  key: any
}

function getRelationshipIndexAndKey(
  entity: any,
  relationship: IM.Relationship
): IndexAndKey | null {
  const {name, index} = relationship
  const {declaringEntity} = index
  const keyProps = relationship.relationshipKey
  const nullableKeyProps = keyProps.filter(
    (p) => p.ourProperty.requirement === "nullable"
  )

  // If any of the keyProps are optional on the entity, then we need
  // to check them for null
  for (const p of nullableKeyProps) {
    const keyVal = entity[p.ourProperty.name]
    if (keyVal == null) {
      return null
    }
  }

  // Get the relationship's index
  const entities = getEntities(entity, declaringEntity)
  const ix = entities[index.name]

  // Get the key into that index, based on our own values
  let key!: any
  if (keyProps.length === 1) {
    const keyProp = keyProps[0]!
    key = entity[keyProp.ourProperty.name]
  } else {
    key = {}
    for (const keyProp of keyProps) {
      key[keyProp.otherProperty.name] = entity[keyProp.ourProperty.name]
    }
  }

  return {ix, key}
}

function generateRelationshipSetter(
  relationship: IM.Relationship,
  entity: IM.Entity
) {
  return function (this: any, entity: any) {
    // If this is an owned relationship, remove the existing value
    if (relationship.isOwning) {
      const indexAndKey = getRelationshipIndexAndKey(this, relationship)
      if (indexAndKey == null) {
        return
      }
      const {ix, key} = indexAndKey
      const existing = ix.tryGet(key)
      if (existing != null && existing !== entity) {
        existing.remove()
      }
    }

    const keyProps = relationship.relationshipKey
    for (const keyProp of keyProps) {
      if (relationship.isHas) {
        entity[keyProp.otherProperty.name] = this[keyProp.ourProperty.name]
      } else {
        if (relationship.optional) {
          this[keyProp.ourProperty.name] =
            entity == null ? null : entity[keyProp.otherProperty.name]
        }
      }
    }
  }
}
