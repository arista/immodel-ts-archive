import * as IM from "../IModel"

export class Modnames {
  static modNameToFilename(modName: string): string {
    const parts = modName.split("::")
    return `${parts.join("/")}.rs`
  }

  static model() {
    return `model`
  }

  static entity(entity: IM.Entity) {
    return `${this.model}::${entity.fullName.split(".").join("entities::")}`
  }

  static domainEntities(domain: IM.Domain) {
    if (domain instanceof IM.NamedDomain) {
      return `${this.domain(domain)}::entities`
    } else if (domain instanceof IM.TopLevelDomain) {
      return `${this.model}::entities`
    } else {
      throw new Error(`Unexpected domain type`)
    }
  }

  static domain(domain: IM.Domain) {
    if (domain instanceof IM.NamedDomain) {
      return `${this.model}::${domain.fullName.split(".").join("entities::")}`
    } else {
      throw new Error(`Unexpected domain type`)
    }
  }
}
