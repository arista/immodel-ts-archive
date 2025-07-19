import * as IM from "../IModel"
import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"

export class ModelSourceFile extends SourceFile {
  constructor(model: IM.Model) {
    super("ModelSourceFile.ts", Filenames.model, model)
  }

  doGenerate() {
    const irt = this.IRTImport
    const modelConfigName = this.importFrom(
      Filenames.modelConfig,
      "ModelConfig"
    )
    const entityJsonName = this.importFrom(
      Filenames.modelEntityJson,
      "ModelEntityJson"
    )
    const entityName = this.importFrom(Filenames.modelEntity, "ModelEntity")
    this.b(`export interface Model extends ${irt}.ModelBase {`, `}`, () => {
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
