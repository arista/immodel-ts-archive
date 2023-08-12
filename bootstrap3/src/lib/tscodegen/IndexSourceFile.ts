import {SourceFile} from "./SourceFile"

export class IndexSourceFile extends SourceFile {
  constructor() {
    super(`index.ts`)
  }

  generate() {
    this.p(`export type {Model} from "./types/Model"`)
  }
}
