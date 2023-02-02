import * as HM from "./HModel"
import * as TS from "./TSModel"

export class TSModelBuilder {
  model: TS.Model

  constructor(public src: HM.Model) {
    this.model = new TS.Model({})
  }

  static build(src: HM.Model) {
    return new TSModelBuilder(src).build()
  }

  build() {
    this.createEntitySourceFiles()
    return this.model
  }

  createEntitySourceFiles() {
    for(const hentity of this.src.entities) {
      this.createEntitySourceFile(hentity)
    }
  }

  createEntitySourceFile(src: HM.Entity) {
    const fileName = `${src.simpleName}`
    const entityClass = this.createEntityClass(src)
    const createProps = this.createEntityCreateProps(src)
    const ret = new TS.EntitySourceFile({
      fileName,
      entityClass,
      createProps,
    })
    return ret
  }

  createEntityClass(src: HM.Entity) {
    const ret = new TS.EntityClass({
    })
    return ret
  }

  createEntityCreateProps(src: HM.Entity) {
    const ret = new TS.EntityCreateProps({
    })
    return ret
  }
}
