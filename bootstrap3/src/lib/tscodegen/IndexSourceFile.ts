import {removeExtension} from "./Utils"
import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"

export class IndexSourceFile extends SourceFile {
  constructor() {
    super("IndexSourceFile.ts", Filenames.index)
  }

  doGenerate() {
    this.p(`export {createModel} from "${this.toImportName(Filenames.modelImpl)}"`)
    this.b(`export type {`, `} from "${this.toImportName(Filenames.model)}"`, ()=>{
      this.p(`Model,`)
      this.p(`ModelConstructProps`)
    })
    this.p(`export type {ModelEntities} from "${this.toImportName(Filenames.modelEntities)}"`)
    this.p(`export * as entities from "${this.toImportName(Filenames.topLevelEntitiesIndex)}"`)
  }
}
