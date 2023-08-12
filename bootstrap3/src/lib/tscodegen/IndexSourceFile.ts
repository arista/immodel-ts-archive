import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"

export class IndexSourceFile extends SourceFile {
  constructor() {
    super("IndexSourceFile.ts", Filenames.index)
  }

  doGenerate() {
    this.p(`export type {Model} from "${Filenames.model}"`)
    this.p(`export type {Entities} from "${Filenames.entities}"`)
  }
}
