import * as IM from "../IModel"
import * as IRT from "../runtime/index"

export type ModelFactory<
  C extends IRT.ModelConfigBase,
  M extends IRT.ModelBase<C>,
> = (config: C) => M

export function createModelFactory<
  C extends IRT.ModelConfigBase = IRT.ModelConfigBase,
  M extends IRT.ModelBase<C> = IRT.ModelBase<C>,
>(model: IM.Model): ModelFactory<C, M> {
  class ModelImpl extends IRT.ModelBase<C> {
    entities: any

    constructor(config: C) {
      super(config)
      // FIXME - implement this
      this.entities = null
    }

    entityFromJson(json: any): any {
      //      for (const entity of model.entities) {
      //        this.p(`case "${entity.fullName}":`)
      //        this.p(`  return this.entities.${entity.fullName}.add(json)`)
      //      }
      // FIXME - implement this
    }
  }

  return (config: C) => new ModelImpl(config) as any as M
}

type EntityImplType<T extends IRT.EntityBase = IRT.EntityBase> = new (
  __model: IRT.ModelBase<any>,
  props: any
) => T
type EntityImplsByName = Map<IM.Entity, EntityImplType>

function createEntityImpls(model: IM.Model): EntityImplsByName {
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
  entityImpls: EntityImplsByName
): EntityImplType {
  // See if the entity class has already been created.  This can
  // happen if createEntityImpl is called recurisvely when getting the
  // superclass
  const existing = entityImpls.get(entity)
  if (existing != null) {
    return existing
  }

  const {name, extendsEntity} = entity

  // Get the superclass, if any
  const extendsClass = extendsEntity
    ? createEntityImpl(model, extendsEntity, entityImpls)
    : IRT.EntityBase

  // Create the class
  const clazz: EntityImplType = class EntityImpl extends extendsClass {
    // FIXME - implement this
  }

  Object.defineProperty(clazz, "name", {value: `${name}Impl`}) // Helps with error messages

  entityImpls.set(entity, clazz)
  return clazz
}
