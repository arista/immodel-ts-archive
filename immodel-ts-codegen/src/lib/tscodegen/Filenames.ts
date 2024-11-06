import * as IM from "../IModel.js"

export class Filenames {
  static get index() {
    return "index.ts"
  }

  static get imports() {
    return "imports.ts"
  }

  // Types files

  static get model() {
    return "types/Model.ts"
  }

  static get modelConfig() {
    return "types/ModelConfig.ts"
  }

  static get modelEntity() {
    return "types/ModelEntity.ts"
  }

  static get modelEntityJson() {
    return "types/ModelEntityJson.ts"
  }

  static entity(entity: IM.Entity) {
    return `types/entities/${this.entityPrefix(entity)}.ts`
  }

  static entities(entity: IM.Entity) {
    return `types/entities/${this.entityPrefix(entity)}/Entities.ts`
  }

  static domain(domain: IM.Domain) {
    if (domain instanceof IM.TopLevelDomain) {
      return `types/ModelEntities.ts`
    } else if (domain instanceof IM.NamedDomain) {
      return `types/entities/${this.domainPrefix(domain)}.ts`
    } else {
      throw new Error(`Unexpected domain type`)
    }
  }

  static domainIndex(domain: IM.Domain) {
    if (domain instanceof IM.NamedDomain) {
      return `types/entities/${this.domainPrefix(domain)}/index.ts`
    } else if (domain instanceof IM.TopLevelDomain) {
      return `types/entities/index.ts`
    } else {
      throw new Error(`Unexpected domain type`)
    }
  }

  static entityPrefix(entity: IM.Entity) {
    return entity.fullName.split(".").join("/")
  }

  static domainPrefix(domain: IM.Domain) {
    if (domain instanceof IM.NamedDomain) {
      return domain.fullName.split(".").join("/")
    } else if (domain instanceof IM.TopLevelDomain) {
      return ""
    } else {
      throw new Error(`Unexpected domain type`)
    }
  }

  // Impl files

  static get modelImpl() {
    return "impl/ModelImpl.ts"
  }

  static entityImpl(entity: IM.Entity) {
    return `impl/entities/${this.entityPrefix(entity)}Impl.ts`
  }

  static entitiesImpl(entity: IM.Entity) {
    return `impl/entities/${this.entityPrefix(entity)}/EntitiesImpl.ts`
  }

  static domainImpl(domain: IM.Domain) {
    if (domain instanceof IM.TopLevelDomain) {
      return `impl/ModelEntitiesImpl.ts`
    } else if (domain instanceof IM.NamedDomain) {
      return `impl/entities/${this.domainPrefix(domain)}Impl.ts`
    } else {
      throw new Error(`Unexpected domain type`)
    }
  }

  static entityIndex(entity: IM.Entity, index: IM.NamedIndex) {
    const entityPrefix = this.entityPrefix(entity)
    const indexPath = index.indexPathName.split(".").join("/")
    return `types/entities/${entityPrefix}/indexes/${indexPath}Index.ts`
  }

  static entityIndexImpl(entity: IM.Entity, index: IM.NamedIndex) {
    const entityPrefix = this.entityPrefix(entity)
    const indexPath = index.indexPathName.split(".").join("/")
    return `impl/entities/${entityPrefix}/indexes/${indexPath}Impl.ts`
  }
}
