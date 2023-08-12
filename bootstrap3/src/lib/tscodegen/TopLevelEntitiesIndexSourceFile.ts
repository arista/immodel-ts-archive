import {removeExtension} from "./Utils"
import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"
import * as IM from "../IModel"

export class TopLevelEntitiesIndexSourceFile extends SourceFile {
  constructor(public model:IM.Model) {
    super("TopLevelEntitiesIndexSourceFile.ts", Filenames.topLevelEntitiesIndex)
  }

  doGenerate() {
    for(const entity of this.model.topLevelEntities) {
      this.generateEntity(entity)
    }
    for(const domain of this.model.topLevelDomains) {
      this.generateDomain(domain)
    }
  }

  generateEntity(entity:IM.Entity) {
    this.p(`export type {${entity.name}} from "${this.toImportName(Filenames.entity(entity))}"`)
    this.p(`export type {${entity.name}Entities} from "${this.toImportName(Filenames.entities(entity))}"`)
  }

  generateDomain(domain:IM.Domain) {
    this.p(`export * as ${domain.name} from "${this.toImportName(Filenames.domainIndex(domain))}"`)
  }
}
