import * as IM from "../IModel"

export class Filenames {
  static get index() {
    return "index.ts"
  }

  // Types files
  
  static get model() {
    return "types/Model.ts"
  }

  static get entities() {
    return "types/Entities.ts"
  }

  static entity(entity:IM.Entity) {
    return `types/entities/${entity.fullName.split(".").join("/")}.ts`
  }

  static domainIndex(domain:IM.Domain) {
    return `types/entities/${domain.fullName.split(".").join("/")}/index.ts`
  }

  static topLevelEntitiesIndex() {
    return `types/entities/index.ts`
  }

  // Impl files

  static get modelImpl() {
    return "impl/ModelImpl.ts"
  }

  static get entitiesImpl() {
    return "impl/EntitiesImpl.ts"
  }

}
