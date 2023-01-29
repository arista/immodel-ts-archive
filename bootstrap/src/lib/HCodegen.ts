import {CodeFiles, Codegen} from "minicodegen"
import * as HM from "./HModel"

export class HCodegen {
  constructor(public model:HM.Model, public outDir:string) {
  }

  run() {
  }
  
  static generateCode(model:HM.Model, outDir:string) {
    new HCodegen(model, outDir).run()
  }
}
