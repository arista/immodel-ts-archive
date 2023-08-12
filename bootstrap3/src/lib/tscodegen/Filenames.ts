import * as IM from "../IModel"

export class Filenames {
  static get index() {
    return "index.ts"
  }

  // Types files
  
  static get model() {
    return "types/Model.ts"
  }

  static get modelEntities() {
    return "types/ModelEntities.ts"
  }

  static entity(entity:IM.Entity) {
    return `types/entities/${entity.fullName.split(".").join("/")}.ts`
  }

  static entities(entity:IM.Entity) {
    return `types/entities/${entity.fullName.split(".").join("/")}Entities.ts`
  }

  static domain(domain:IM.Domain) {
    return `types/entities/${domain.fullName.split(".").join("/")}.ts`
  }

  static domainIndex(domain:IM.Domain) {
    return `types/entities/${domain.fullName.split(".").join("/")}/index.ts`
  }

  static get topLevelEntitiesIndex() {
    return `types/entities/index.ts`
  }

  // Impl files

  static get modelImpl() {
    return "impl/ModelImpl.ts"
  }

  static get modelEntitiesImpl() {
    return "impl/ModelEntitiesImpl.ts"
  }

  static entityImpl(entity:IM.Entity) {
    return `impl/entities/${entity.fullName.split(".").join("/")}Impl.ts`
  }

  static entitiesImpl(entity:IM.Entity) {
    return `impl/entities/${entity.fullName.split(".").join("/")}EntitiesImpl.ts`
  }

  static domainImpl(domain:IM.Domain) {
    return `impl/entities/${domain.fullName.split(".").join("/")}Impl.ts`
  }
}
