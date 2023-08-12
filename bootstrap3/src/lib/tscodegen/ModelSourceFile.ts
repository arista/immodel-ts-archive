import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"

export class ModelSourceFile extends SourceFile {
  constructor() {
    super("ModelSourceFile.ts", Filenames.model)
  }

  doGenerate() {
    this.b(`export interface Model {`, `}`, ()=>{
      this.p(`entities: ${this.importFrom(Filenames.modelEntities, "ModelEntities")}`)
    })
    this.p()
    this.b(`export interface ModelConstructProps {`, `}`, ()=>{
    })
    this.p()
    this.p(`export type createModel = (props: ModelConstructProps) => Model`)
  }
}
