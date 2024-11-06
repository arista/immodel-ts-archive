import * as IM from "../IModel.js"
import {SourceFile} from "./SourceFile.js"
import {Filenames} from "./Filenames.js"

export class ModelSourceFile extends SourceFile {
  constructor(public model: IM.Model) {
    super("ModelSourceFile.ts", Filenames.model, model)
  }

  doGenerate() {
    const modelConfigName = this.importFrom(
      Filenames.modelConfig,
      "ModelConfig"
    )
    const entityJsonName = this.importFrom(
      Filenames.modelEntityJson,
      "ModelEntityJson"
    )
    const entityName = this.importFrom(Filenames.modelEntity, "ModelEntity")
    this.b(`export interface Model {`, `}`, () => {
      this.p(
        `entities: ${this.importFrom(
          Filenames.domain(this.model.topLevelDomain),
          "ModelEntities"
        )}`
      )
      this.p(`entityFromJson(json: ${entityJsonName}): ${entityName}`)
    })
    this.p()
    this.p(`export type createModel = (props: ${modelConfigName}) => Model`)
  }
}
