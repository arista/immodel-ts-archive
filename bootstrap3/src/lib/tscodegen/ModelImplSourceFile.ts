import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"

export class ModelImplSourceFile extends SourceFile {
  constructor() {
    super("ModelImplSourceFile.ts", Filenames.modelImpl)
  }

  doGenerate() {
    const modelName = this.importFrom(Filenames.model, "Model")
    const modelPropsName = this.importFrom(Filenames.model, "ModelConstructProps")
    const entitiesImplName = this.importFrom(Filenames.entitiesImpl, "EntitiesImpl")

    this.b(`export class ModelImpl implements ${modelName} {`, `}`, ()=>{
      this.p(`entities: ${entitiesImplName}`)
      this.p()
      this.b(`constructor(public props: ${modelPropsName}) {`, `}`, ()=>{
        this.p(`this.entities = new ${entitiesImplName}()`)
      })
    })
    this.p()
    this.b(`export function createModel(props: ${modelPropsName}): ${modelName} {`, `}`, ()=>{
      this.p(`return new ModelImpl(props)`)
    })
  }
}
