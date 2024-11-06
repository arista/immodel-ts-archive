import * as IM from "../IModel.js"
import {SourceFile} from "./SourceFile.js"
import {Filenames} from "./Filenames.js"

export class ModelEntityJsonSourceFile extends SourceFile {
  constructor(public model: IM.Model) {
    super("ModelEntityJsonSourceFile.ts", Filenames.modelEntityJson, model)
  }

  doGenerate() {
    this.p(`export type ModelEntityJson =`)
    const entities = this.model.entities
    for (let i = 0; i < entities.length; i++) {
      const entity = entities[i]
      const isLast = i == entities.length - 1
      const entityJsonName = this.importFrom(
        Filenames.entity(entity),
        `${entity.name}Json`
      )
      this.p(`  ${entityJsonName}${isLast ? "" : " |"}`)
    }
  }
}
