import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"
import * as IM from "../IModel"

export class DomainIndexSourceFile extends SourceFile {
  constructor(public domain:IM.Domain) {
    super("DomainIndexSourceFile.ts", Filenames.domainIndex(domain))
  }

  doGenerate() {
    for(const entity of this.domain.entities) {
      this.generateEntity(entity)
    }
    for(const domain of this.domain.domains) {
      this.generateDomain(domain)
    }
  }

  generateEntity(entity:IM.Entity) {
    const entityName = this.importFrom(Filenames.entity(entity), entity.name)
    this.p(`export ${entityName}`)
  }

  generateDomain(domain:IM.Domain) {
    const domainName = this.importAllFrom(Filenames.domainIndex(domain), domain.name)
    this.p(`export ${domainName}`)
  }
}
