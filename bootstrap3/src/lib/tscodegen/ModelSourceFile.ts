import * as IM from "../IModel"
import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"

export class ModelSourceFile extends SourceFile {
  constructor(public model: IM.Model) {
    super("ModelSourceFile.ts", Filenames.model)
  }

  doGenerate() {
    this.b(`export interface Model {`, `}`, () => {
      this.p(
        `entities: ${this.importFrom(
          Filenames.domain(this.model.topLevelDomain),
          "ModelEntities"
        )}`
      )
    })
    this.p()
    this.b(`export interface ModelConstructProps {`, `}`, () => {})
    this.p()
    this.p(`export type createModel = (props: ModelConstructProps) => Model`)
  }
}
