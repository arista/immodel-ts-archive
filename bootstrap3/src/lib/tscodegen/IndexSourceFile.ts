import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"

export class IndexSourceFile extends SourceFile {
  constructor() {
    super("IndexSourceFile.ts", Filenames.index)
  }

  doGenerate() {
    this.reserveName("Model")
    this.p(`export type Model = ${this.importFrom(Filenames.model, "Model")}`)
    this.reserveName("Entities")
    this.p(`export type Entities = ${this.importFrom(Filenames.entities, "Entities")}`)
  }
}
