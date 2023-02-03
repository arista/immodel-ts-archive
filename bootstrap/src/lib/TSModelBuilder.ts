import * as HM from "./HModel"
import * as TS from "./TSModel"

export class TSModelBuilder {
  constructor(public src: HM.Model) {
  }

  static build(src: HM.Model):TS.Model {
    return new TSModelBuilder(src).build()
  }

  build():TS.Model {
    const model = new TS.Model()
    return model
  }
}
