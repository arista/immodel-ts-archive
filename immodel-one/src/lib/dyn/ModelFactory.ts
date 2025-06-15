import * as IM from "../IModel"
import * as IRT from "../runtime/index"

//--------------------------------------------------
// ModelFactory

export type ModelFactory<
  C extends IRT.ModelConfigBase = IRT.ModelConfigBase,
  M extends IRT.ModelBase<C> = IRT.ModelBase<C>,
> = (config: C) => M

export function createModelFactory<
  C extends IRT.ModelConfigBase = IRT.ModelConfigBase,
  M extends IRT.ModelBase<C> = IRT.ModelBase<C>,
>(model: IM.Model): ModelFactory<C, M> {
  const modelImpl = createModelImpl<C>(model)
  return (config: C) => new modelImpl(config) as any as M
}

//--------------------------------------------------
// ModelImpl

type ModelImplType<
  C extends IRT.ModelConfigBase = IRT.ModelConfigBase,
  M extends IRT.ModelBase<C> = IRT.ModelBase<C>,
> = new (config: C) => M

function createModelImpl<C extends IRT.ModelConfigBase = IRT.ModelConfigBase>(
  model: IM.Model
): ModelImplType<C> {
  const entityImpls = createEntityImpls(model)
  const entitiesImpls = createEntitiesImpls(model, entityImpls)
  const domainImpl = createDomainImpl(
    model,
    model.topLevelDomain,
    entitiesImpls
  )

  const clazz = class ModelImpl extends IRT.ModelBase<C> {
    entities: any

    constructor(config: C) {
      super(config)
      this.entities = new domainImpl(this)
    }

    entityFromJson(json: any): any {
      //      for (const entity of model.entities) {
      //        this.p(`case "${entity.fullName}":`)
      //        this.p(`  return this.entities.${entity.fullName}.add(json)`)
      //      }
      // FIXME - implement this
    }
  }

  // Assign a name that may help with error messages
  Object.defineProperty(clazz, "name", {value: `ModelImpl`})

  return clazz
}

//--------------------------------------------------
// EntityImpl

type EntityImplType<T extends IRT.EntityBase = IRT.EntityBase> = new (
  __model: IRT.ModelBase<any>,
  props: any
) => T
type EntityImpls = Map<IM.Entity, EntityImplType>

function createEntityImpls(model: IM.Model): EntityImpls {
  const {entities} = model
  const ret = new Map<IM.Entity, EntityImplType>()
  for (const entity of entities) {
    createEntityImpl(model, entity, ret)
  }
  return ret
}

function createEntityImpl(
  model: IM.Model,
  entity: IM.Entity,
  entityImpls: EntityImpls
): EntityImplType {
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
    ? createEntityImpl(model, extendsEntity, entityImpls)
    : IRT.EntityBase

  // Create the class
  const clazz: EntityImplType = class EntityImpl extends extendsClass {
    constructor(
      public __model: IRT.ModelBase<any>,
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
      // FIXME
      // this.generateAddToIndexes()
    }

    override __removeFromIndexes() {
      super.__removeFromIndexes()
      // FIXME
      // this.generateRemoveFromIndexes()
    }

    override __removeCascades() {
      super.__removeCascades()
      // FIXME
      // this.generateRemoveCascades()
    }

    toJson() {
      // FIXME
      // this.generateToJson()
    }
  }

  generateProperties(entity, clazz.prototype)

  // FIXME - implement this
  // this.generatePropertyIndexUpdaters()
  // this.generateRelationships()

  // Assign a name that may help with error messages
  Object.defineProperty(clazz, "name", {value: `${name}Impl`})

  entityImpls.set(entity, clazz)
  return clazz
}

function assignConstructorProperty<E extends IRT.EntityBase>(
  property: IM.Property,
  props: any,
  __model: IRT.ModelBase<any>,
  entity: E
) {
  const varName = `_${property.name}`
  const value = getConstructorPropertyValue(property, props, __model)
  switch (property.requirement) {
    case "nonNull":
      ;(entity as any)[varName] = value
      break
    case "nullable":
    case "nonNullAssertion":
      ;(entity as any)[varName] = value ?? null
      break
    default:
      const unexpected: never = property.requirement
      throw new Error(`Unexpected property.requirement`)
  }
}

function getConstructorPropertyValue<E extends IRT.EntityBase>(
  property: IM.Property,
  props: any,
  __model: IRT.ModelBase<any>
): any {
  if (property.auto == null) {
    return props[property.name]
  } else {
    switch (property.auto) {
      // FIXME - implement this
      //      case "auto":
      //        return `__model.config.entities.${this.entity.fullName}.auto.${property.name}(props, this)`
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

function generateProperties(entity: IM.Entity, clazzProto: any) {
  for (const property of entity.declaredProperties) {
    if (property.computed) {
      generateComputedProperty(entity, property, clazzProto)
    } else if (property.mutable) {
      generateMutableProperty(property, clazzProto)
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
  clazzProto[`_set${name}`] = generateComputedPropertySetter(property)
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
    const model = this.__model as IRT.ModelBase<any>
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

function generateComputedPropertySetter(property: IM.Property) {
  const {name} = property
  const valueField = `_${name}`
  const notifyValueSupplierMethod = `_notify${name}ValueSupplier`
  const removeFromIndexesMethod = `_removeFrom${name}Indexes`
  const addToIndexesMethod = `_addTo${name}Indexes`
  return function (this: any, value: any) {
    if (!this.__removed && value !== this[valueField]) {
      // Only call removeFrom/addTo...Indexes if there are indexes
      // that actually depend on this property
      if (property.hasDependentIndexes) {
        this[removeFromIndexesMethod]()
        this[valueField] = value
        this[addToIndexesMethod]()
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
        const model = this.__model as IRT.ModelBase<any>
        model.addPostTransactionStep(() => this[computeMethod]())
      }
    }
  }
}

function generateMutableProperty(property: IM.Property, clazzProto: any) {
  const {name} = property

  // add getter/setter
  Object.defineProperty(clazzProto, name, {
    get: generatePropertyGetter(property),
    set: generatePropertySetter(property),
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

function generatePropertySetter(property: IM.Property) {
  const {name} = property
  const valueField = `_${name}`
  const whileUpdatingIndexesMethod = `_whileUpdating${name}Indexes`
  const notifyValueSupplierMethod = `_notify${name}ValueSupplier`
  return function (this: any, value: any) {
    this.__checkRemoved()
    const currentValue = this[valueField]
    if (value !== currentValue) {
      if (property.hasDependentIndexes) {
        const model = this.__model as IRT.ModelBase<any>
        model.withTransaction((t) => {
          this[whileUpdatingIndexesMethod](() => {
            this[valueField] = value
          })
        })
      } else {
        this[valueField] = value
      }
      this[notifyValueSupplierMethod]()
    }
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

type EntitiesImplType<T = any> = new (__model: IRT.ModelBase<any>) => T
type EntitiesImpls = Map<IM.Entity, EntitiesImplType>

function createEntitiesImpls(
  model: IM.Model,
  entityImpls: EntityImpls
): EntitiesImpls {
  const {entities} = model
  const ret = new Map<IM.Entity, EntitiesImplType>()
  for (const entity of entities) {
    createEntitiesImpl(model, entity, ret, entityImpls)
  }
  return ret
}

function createEntitiesImpl(
  model: IM.Model,
  entity: IM.Entity,
  entitiesImpls: EntitiesImpls,
  entityImpls: EntityImpls
): EntitiesImplType {
  const {name} = entity

  const entityImpl = entityImpls.get(entity)!

  // Create the class
  const clazz: EntitiesImplType = class EntitiesImpl {
    constructor(public __model: IRT.ModelBase<any>) {
      // FIXME - implement this
    }

    add(props: any) {
      const entity = new entityImpl(this.__model, props)
      this.__model.withTransaction((t) => {
        entity.__initialAddToIndexes()
      })
      return entity
    }
  }

  // Assign a name that may help with error messages
  Object.defineProperty(clazz, "name", {value: `${name}EntitiesImpl`})

  entitiesImpls.set(entity, clazz)
  return clazz
}

//--------------------------------------------------
// DomainImpl

type DomainImplType<
  C extends IRT.ModelConfigBase = IRT.ModelConfigBase,
  M extends IRT.ModelBase<C> = IRT.ModelBase<C>,
  T = any,
> = new (__model: M) => T

function createDomainImpl<
  C extends IRT.ModelConfigBase = IRT.ModelConfigBase,
  M extends IRT.ModelBase<C> = IRT.ModelBase<C>,
  T = any,
>(
  model: IM.Model,
  domain: IM.Domain,
  entitiesImpls: EntitiesImpls
): DomainImplType<C, M, T> {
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

  return clazz as any as DomainImplType<C, M, T>
}

//--------------------------------------------------
// IndexImpl

function createIndexImpl(
  model: IM.Model,
  entity: IM.Entity,
  namedIndex: IM.NamedIndex
) {
  const baseClass = indexBaseClass(namedIndex.index)

  const clazz = class IndexImpl extends baseClass {
    constructor(config: any) {
      super(config)
    }
    // FIXME - implement this
  }
  // FIXME - implement this

  // Assign a name that may help with error messages
  Object.defineProperty(clazz, "name", {value: `${namedIndex.name}Impl`})

  return clazz
}

function indexBaseClass(index: IM.Index) {
  if (index instanceof IM.HashSetIndex) {
    return IRT.indexes.HashSetIndexImpl<any>
  } else if (index instanceof IM.ListSetIndex) {
    return IRT.indexes.ListSetIndexImpl<any>
  } else if (index instanceof IM.HashMapIndex) {
    return index.unique
      ? IRT.indexes.UniqueHashMapIndexImpl<any, any, any>
      : IRT.indexes.ManyHashMapIndexImpl<any, any, any, any, any>
  } else if (index instanceof IM.SortedListIndex) {
    return index.unique
      ? IRT.indexes.UniqueSortedListIndexImpl<any, any>
      : IRT.indexes.ManySortedListIndexImpl<any, any, any, any>
  } else if (index instanceof IM.BTreeIndex) {
    return index.unique
      ? IRT.indexes.UniqueBTreeIndexImpl<any, any>
      : IRT.indexes.ManyBTreeIndexImpl<any, any, any, any>
  } else {
    throw new Error(`Unknown index class`)
  }
}
