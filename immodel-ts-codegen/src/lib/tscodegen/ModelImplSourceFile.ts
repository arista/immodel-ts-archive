import {SourceFile} from "./SourceFile.js"
import {Filenames} from "./Filenames.js"
import * as IM from "../IModel.js"

export class ModelImplSourceFile extends SourceFile {
  constructor(public model: IM.Model) {
    super("ModelImplSourceFile.ts", Filenames.modelImpl, model)
  }

  doGenerate() {
    const irt = this.IRTImport
    const modelName = this.importFrom(Filenames.model, "Model")
    const modelConfigName = this.importFrom(
      Filenames.modelConfig,
      "ModelConfig"
    )
    const modelEntitiesImplName = this.importFrom(
      Filenames.domainImpl(this.model.topLevelDomain),
      "ModelEntitiesImpl"
    )
    const entityJsonName = this.importFrom(
      Filenames.modelEntityJson,
      "ModelEntityJson"
    )
    const entityName = this.importFrom(Filenames.modelEntity, "ModelEntity")

    this.b(
      `export class ModelImpl extends ${irt}.ModelBase<${modelConfigName}> implements ${modelName} {`,
      `}`,
      () => {
        this.p(`entities: ${modelEntitiesImplName}`)
        this.p(`dependencyTracker = new ${irt}.DependencyTracker()`)
        this.p()
        this.b(`constructor(config: ${modelConfigName}) {`, `}`, () => {
          this.p(`super(config)`)
          this.p(`this.entities = new ${modelEntitiesImplName}(this)`)
        })
        this.p()
        this.b(
          `entityFromJson(json: ${entityJsonName}): ${entityName} {`,
          `}`,
          () => {
            this.p(`switch(json["@type"]) {`)
            for (const entity of this.model.entities) {
              this.p(`case "${entity.fullName}":`)
              this.p(`  return this.entities.${entity.fullName}.add(json)`)
            }
            this.p(`}`)
          }
        )
      }
    )
    this.p()
    this.b(
      `export function createModel(config: ${modelConfigName}): ${modelName} {`,
      `}`,
      () => {
        this.p(`return new ModelImpl(config)`)
      }
    )
  }
}
