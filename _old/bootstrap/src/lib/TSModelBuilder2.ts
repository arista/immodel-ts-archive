import {HM, TS} from "./internal"

export class TSModelBuilder {
  tsmodel = new TS.Model()
  
  constructor(public hmodel: HM.Model) {
  }

  run() {
  }

  static build(hmodel: HM.Model): TS.Model {
    const builder = new TSModelBuilder(hmodel)
    builder.run()
    return builder.tsmodel
  }
}
