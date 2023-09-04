import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"
import * as IM from "../IModel"

export class ModelImplSourceFile extends SourceFile {
  constructor(public model: IM.Model) {
    super("ModelImplSourceFile.ts", Filenames.modelImpl)
  }

  doGenerate() {
    const irt = this.IRTImport
    const modelName = this.importFrom(Filenames.model, "Model")
    const modelPropsName = this.importFrom(
      Filenames.model,
      "ModelConstructProps"
    )
    const modelEntitiesImplName = this.importFrom(
      Filenames.domainImpl(this.model.topLevelDomain),
      "ModelEntitiesImpl"
    )

    this.b(`export class ModelImpl implements ${modelName} {`, `}`, () => {
      this.p(`entities: ${modelEntitiesImplName}`)
      this.p(`dependencyTracker = new ${irt}.DependencyTracker()`)
      this.p()
      this.b(`constructor(public props: ${modelPropsName}) {`, `}`, () => {
        this.p(`this.entities = new ${modelEntitiesImplName}(this)`)
      })
    })
    this.p()
    this.b(
      `export function createModel(props: ${modelPropsName}): ${modelName} {`,
      `}`,
      () => {
        this.p(`return new ModelImpl(props)`)
      }
    )
  }
}
