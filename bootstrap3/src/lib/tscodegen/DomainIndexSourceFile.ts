import {removeExtension} from "./Utils"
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
    const fname = removeExtension(this.relativizeFilename(Filenames.entity(entity)))
    this.p(`export type {${entity.name}} from "${fname}"`)
  }

  generateDomain(domain:IM.Domain) {
    const fname = removeExtension(this.relativizeFilename(Filenames.domainIndex(domain)))
    this.p(`export * as ${domain.name} from "${fname}"`)
  }
}
