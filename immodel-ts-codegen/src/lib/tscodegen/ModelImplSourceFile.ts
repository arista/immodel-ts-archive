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
