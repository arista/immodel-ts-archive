import {removeExtension} from "./Utils.js"
import {SourceFile} from "./SourceFile.js"
import {Filenames} from "./Filenames.js"
import * as IM from "../IModel.js"

export class DomainIndexSourceFile extends SourceFile {
  constructor(public domain: IM.Domain, public model: IM.Model) {
    super("DomainIndexSourceFile.ts", Filenames.domainIndex(domain), model)
  }

  doGenerate() {
    for (const entity of this.domain.entities) {
      this.generateEntity(entity)
    }
    for (const domain of this.domain.domains) {
      this.generateDomain(domain)
    }
  }

  generateEntity(entity: IM.Entity) {
    this.p(
      `export type {${entity.name}} from "${this.toImportName(
        Filenames.entity(entity)
      )}.js"`
    )
    this.p(
      `export type {${entity.name}ConstructProps} from "${this.toImportName(
        Filenames.entity(entity)
      )}.js"`
    )
    this.p(
      `export type {${entity.name}Entities} from "${this.toImportName(
        Filenames.entities(entity)
      )}.js"`
    )
  }

  generateDomain(domain: IM.NamedDomain) {
    this.p(
      `export * as ${domain.name} from "${this.toImportName(
        Filenames.domainIndex(domain)
      )}.js"`
    )
  }
}
