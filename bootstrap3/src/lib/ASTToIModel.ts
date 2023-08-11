import * as AST from "./AST"
import * as IM from "./IModel"

export class ASTToIModel {
  destModel = new IM.Model()

  constructor(public srcModel: AST.ModelFile) {}

  run() {
  }

  static run(src: AST.ModelFile): IM.Model {
    const instance = new ASTToIModel(src)
    instance.run()
    return instance.destModel
  }
}
