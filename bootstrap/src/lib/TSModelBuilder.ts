import * as HM from "./HModel"
import * as TS from "./TSModel"

export class TSModelBuilder {
  model = new TS.Model()

  constructor(public src: HM.Model) {}

  static build(src: HM.Model): TS.Model {
    return new TSModelBuilder(src).build()
  }

  build(): TS.Model {
    this.buildEntitySourceFiles()
    this.buildPackageIndexSourceFiles()
    return this.model
  }

  buildEntitySourceFiles() {
    for (const entity of this.src.entities) {
      this.buildEntitySourceFile(entity)
    }
  }

  // Returns the import source file for the given entity relative to
  // the given file
  entityImportSource(entity: HM.Entity, file: string): string {
    // FIXME - handle packages, etc.
    return `./${entity.simpleName}`
  }

  buildEntitySourceFile(entity: HM.Entity) {
    const imports = new TS.SourceFileImports()
    const file = `${entity.simpleName}.ts`
    const entityClassName = `${entity.simpleName}`
    let entityClassExtends: string | null = null
    const createPropsName = `${entity.simpleName}CreateProps`
    let createPropsExtends: string | null = null

    const extendsEntity = entity.extendsEntity
    if (extendsEntity != null) {
      const extendsEntityName = extendsEntity.simpleName
      const importSource = this.entityImportSource(extendsEntity, file)
      const entityClassExtendsName = `${extendsEntityName}`
      entityClassExtends = imports.importFromSource(
        importSource,
        entityClassExtendsName
      )
      const createPropsExtendsName = `${extendsEntityName}CreateProps`
      createPropsExtends = imports.importFromSource(
        importSource,
        createPropsExtendsName
      )
    }

    const ret = new TS.EntitySourceFile({
      imports,
      file,
      entityClassName,
      entityClassExtends,
      createPropsName,
      createPropsExtends,
    })

    // Add the properties
    for (const property of entity.declaredPropertyMembers) {
      const {name, type, requirement} = property.property
      const memberVariableName = `_p_${name}`
      const tsprop = new TS.EntityProperty({
        name,
        memberVariableName,
        type,
        requirement,
      })
      ret.properties.push(tsprop)
    }

    this.model.sourceFiles.push(ret)
  }

  buildPackageIndexSourceFiles() {
    this.buildPackageIndexSourceFile()
  }

  buildPackageIndexSourceFile() {
    const imports = new TS.SourceFileImports()
    const file = `entities.ts`
    const f = new TS.PackageIndexSourceFile({imports, file})
    this.model.sourceFiles.push(f)

    const entityNames = this.src.entities.map((e) => e.simpleName)
    const sortedEntityNames = [...entityNames]
    for (const entityName of entityNames) {
      const entity = this.src.entityByName.get(entityName)
      if (entity != null) {
        const name = entity.simpleName
        const source = `./${name}`
        const e = new TS.PackageIndexExport({name, source})
        f.exports.push(e)
      }
    }
  }
}
