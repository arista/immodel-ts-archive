import * as IM from "../IModel.js"
import {removeExtension} from "./Utils.js"
import {SourceFile} from "./SourceFile.js"
import {Filenames} from "./Filenames.js"

export class IndexSourceFile extends SourceFile {
  constructor(public model: IM.Model) {
    super("IndexSourceFile.ts", Filenames.index)
  }

  doGenerate() {
    this.p(
      `export {createModel} from "${this.toImportName(Filenames.modelImpl)}"`
    )
    this.p(`export type {Model} from "${this.toImportName(Filenames.model)}"`)
    this.p(
      `export type {ModelConfig} from "${this.toImportName(
        Filenames.modelConfig
      )}"`
    )
    this.p(
      `export type {ModelEntities} from "${this.toImportName(
        Filenames.domain(this.model.topLevelDomain)
      )}"`
    )
    this.p(
      `export * as entities from "${this.toImportName(
        Filenames.domainIndex(this.model.topLevelDomain)
      )}"`
    )
  }
}
