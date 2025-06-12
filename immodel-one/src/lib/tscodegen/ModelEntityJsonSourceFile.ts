import * as IM from "../IModel"
import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"

export class ModelEntityJsonSourceFile extends SourceFile {
  constructor(model: IM.Model) {
    super("ModelEntityJsonSourceFile.ts", Filenames.modelEntityJson, model)
  }

  doGenerate() {
    this.p(`export type ModelEntityJson =`)
    const entities = this.model.entities
    for (let i = 0; i < entities.length; i++) {
      const entity = entities[i]!
      const isLast = i == entities.length - 1
      const entityJsonName = this.importFrom(
        Filenames.entity(entity),
        `${entity.name}Json`
      )
      this.p(`  ${entityJsonName}${isLast ? "" : " |"}`)
    }
  }
}
