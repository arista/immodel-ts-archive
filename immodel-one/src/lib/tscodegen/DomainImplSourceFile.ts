// Generates impl/entities/.../{domain}Impl.ts

import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"
import * as IM from "../IModel"

export class DomainImplSourceFile extends SourceFile {
  constructor(
    public domain: IM.Domain,
    model: IM.Model
  ) {
    super("DomainImplSourceFile.ts", Filenames.domainImpl(domain), model)
  }

  doGenerate() {
    this.b(
      `export class ${this.className} implements ${this.implementsName} {`,
      `}`,
      () => {
        for (const entity of this.domain.entities) {
          const entitiesName = this.importFrom(
            Filenames.entitiesImpl(entity),
            `${entity.name}EntitiesImpl`
          )
          this.p(`${entity.name}: ${entitiesName}`)
        }
        for (const domain of this.domain.domains) {
          const domainName = this.importFrom(
            Filenames.domainImpl(domain),
            `${domain.name}Impl`
          )
          this.p(`${domain.name}: ${domainName}`)
        }
        this.p()
        const modelName = this.importFrom(Filenames.modelImpl, "ModelImpl")
        this.b(`constructor(public __model: ${modelName}) {`, `}`, () => {
          for (const entity of this.domain.entities) {
            const entitiesName = this.importFrom(
              Filenames.entitiesImpl(entity),
              `${entity.name}EntitiesImpl`
            )
            this.p(`this.${entity.name} = new ${entitiesName}(this.__model)`)
          }
          for (const domain of this.domain.domains) {
            const domainName = this.importFrom(
              Filenames.domainImpl(domain),
              `${domain.name}Impl`
            )
            this.p(`this.${domain.name} = new ${domainName}(this.__model)`)
          }
        })
      }
    )
  }

  get className() {
    if (this.domain instanceof IM.TopLevelDomain) {
      return "ModelEntitiesImpl"
    } else if (this.domain instanceof IM.NamedDomain) {
      return `${this.domain.name}Impl`
    } else {
      throw new Error(`Unexpected case`)
    }
  }

  get implementsName() {
    if (this.domain instanceof IM.TopLevelDomain) {
      return this.importFrom(Filenames.domain(this.domain), "ModelEntities")
    } else if (this.domain instanceof IM.NamedDomain) {
      return this.importFrom(
        Filenames.domain(this.domain),
        `${this.domain.name}`
      )
    } else {
      throw new Error(`Unexpected case`)
    }
  }
}
