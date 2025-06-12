import * as IM from "../IModel"
import {removeExtension} from "./Utils"
import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"

export class IndexSourceFile extends SourceFile {
  constructor(model: IM.Model) {
    super("IndexSourceFile.ts", Filenames.index, model)
  }

  doGenerate() {
    this.p(
      `export {createModel} from "${this.toImportName(Filenames.modelImpl)}.js"`
    )
    this.p(
      `export type {Model} from "${this.toImportName(Filenames.model)}.js"`
    )
    this.p(
      `export type {ModelConfig} from "${this.toImportName(
        Filenames.modelConfig
      )}.js"`
    )
    this.p(
      `export type {ModelEntities} from "${this.toImportName(
        Filenames.domain(this.model.topLevelDomain)
      )}.js"`
    )
    this.p(
      `export type {ModelEntity} from "${this.toImportName(
        Filenames.modelEntity
      )}.js"`
    )
    this.p(
      `export type {ModelEntityJson} from "${this.toImportName(
        Filenames.modelEntityJson
      )}.js"`
    )
    this.p(
      `export * as entities from "${this.toImportName(
        Filenames.domainIndex(this.model.topLevelDomain)
      )}.js"`
    )
  }
}
