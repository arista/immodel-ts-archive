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
    return `${this.model()}::entities::${entity.fullName.split(".").join("::")}`
  }

  static domain(domain: IM.Domain) {
    if (domain instanceof IM.NamedDomain) {
      return `${this.model()}::domains::${domain.fullName
        .split(".")
        .join("::domains::")}`
    } else {
      throw new Error(`Unexpected domain type`)
    }
  }

  static modelImpls() {
    return `model::impls`
  }

  static entityImpl(entity: IM.Entity) {
    return `${this.modelImpls()}::entities::${entity.fullName
      .split(".")
      .join("::")}`
  }

  static domainImpl(domain: IM.Domain) {
    if (domain instanceof IM.NamedDomain) {
      return `${this.modelImpls()}::domains::${domain.fullName
        .split(".")
        .join("::domains::")}`
    } else {
      throw new Error(`Unexpected domain type`)
    }
  }
}
