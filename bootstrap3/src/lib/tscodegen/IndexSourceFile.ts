import {removeExtension} from "./Utils"
import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"

export class IndexSourceFile extends SourceFile {
  constructor() {
    super("IndexSourceFile.ts", Filenames.index)
  }

  doGenerate() {
    this.p(`export type {Model} from "${removeExtension(this.relativizeFilename(Filenames.model))}"`)
    this.p(`export type {Entities} from "${removeExtension(this.relativizeFilename(Filenames.entities))}"`)
  }
}
