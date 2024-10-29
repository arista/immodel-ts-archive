import {removeExtension} from "./Utils.js"
import {SourceFile} from "./SourceFile.js"
import {Filenames} from "./Filenames.js"
import * as IM from "../IModel.js"

export class DomainSourceFile extends SourceFile {
  constructor(public domain: IM.Domain, model: IM.Model) {
    super("DomainSourceFile.ts", Filenames.domain(domain), model)
  }

  doGenerate() {
    this.b(`export interface ${this.className} {`, `}`, () => {
      for (const entity of this.domain.entities) {
        const entitiesName = this.importFrom(
          Filenames.entities(entity),
          `${entity.name}Entities`
        )
        this.p(`${entity.name}: ${entitiesName}`)
      }
      for (const domain of this.domain.domains) {
        const domainName = this.importFrom(
          Filenames.domain(domain),
          `${domain.name}`
        )
        this.p(`${domain.name}: ${domainName}`)
      }
    })
  }

  get className() {
    if (this.domain instanceof IM.TopLevelDomain) {
      return "ModelEntities"
    } else if (this.domain instanceof IM.NamedDomain) {
      return this.domain.name
    }
  }
}
