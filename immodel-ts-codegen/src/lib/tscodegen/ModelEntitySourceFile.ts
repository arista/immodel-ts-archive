import * as IM from "../IModel.js"
import {SourceFile} from "./SourceFile.js"
import {Filenames} from "./Filenames.js"

export class ModelEntitySourceFile extends SourceFile {
  constructor(public model: IM.Model) {
    super("ModelEntitySourceFile.ts", Filenames.modelEntity, model)
  }

  doGenerate() {
    this.p(`export type ModelEntity =`)
    const entities = this.model.entities
    for (let i = 0; i < entities.length; i++) {
      const entity = entities[i]
      const isLast = i == entities.length - 1
      const entityName = this.importFrom(
        Filenames.entity(entity),
        `${entity.name}`
      )
      this.p(`  ${entityName}${isLast ? "" : " |"}`)
    }
  }
}
