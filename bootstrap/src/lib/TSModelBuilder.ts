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
    this.buildDomainIndexSourceFiles()
    return this.model
  }

  buildEntitySourceFiles() {
    for (const entity of this.src.allEntities) {
      this.buildEntitySourceFile(entity)
    }
  }

  // Returns the import source file for the given entity relative to
  // the given file
  entityImportSource(entity: HM.Entity, file: string): string {
    const fileParts = file.split("/")
    const fileDirParts = fileParts.slice(0, fileParts.length - 1)

    const entityParts = entity.fullName.split(".")

    // See how many parts are in common
    let i = 0
    while (
      i < fileDirParts.length &&
      i < entityParts.length &&
      fileDirParts[i] === entityParts[i]
    ) {
      i++
    }

    // Add enough ".." or "." to get to the common root
    const refParts = []
    for (let j = 0; j < fileDirParts.length - i; j++) {
      refParts.push("..")
    }
    if (refParts.length === 0) {
      refParts.push(".")
    }

    // Now proceed down from the common root
    for (let j = i; j < entityParts.length; j++) {
      refParts.push(entityParts[j])
    }

    return refParts.join("/")
  }

  fullNameToParts(fullName: string | null): Array<string> {
    return fullName == null ? [] : fullName.split(".")
  }

  buildEntitySourceFile(entity: HM.Entity) {
    const imports = new TS.SourceFileImports()
    const file = `${this.fullNameToParts(entity.fullName).join("/")}.ts`
    const entityClassName = `${entity.simpleName}`
    let entityClassExtends: string | null = null
    const createPropsName = `${entityClassName}CreateProps`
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

  buildDomainIndexSourceFiles() {
    this.buildDomainIndexSourceFile(this.src.topLevelDomain)
    for (const domain of this.src.allDomains) {
      this.buildDomainIndexSourceFile(domain)
    }
  }

  buildDomainIndexSourceFile(domain: HM.Domain) {
    if (!domain.empty) {
      const imports = new TS.SourceFileImports()
      const file = [...this.fullNameToParts(domain.fullName), `index.ts`].join(
        "/"
      )
      const f = new TS.DomainIndexSourceFile({imports, file})
      this.model.sourceFiles.push(f)

      const entityNames = domain.entities.map((e) => e.simpleName)
      const sortedEntityNames = [...entityNames]
      for (const entityName of entityNames) {
        const entity = domain.entityBySimpleName.get(entityName)
        if (entity != null) {
          const name = entity.simpleName
          const source = `./${name}`
          const e = new TS.DomainIndexEntityExport({source})
          f.entityExports.push(e)
        }
      }

      const domainNames = domain.domains.map((e) => e.simpleName)
      const sortedDomainNames = [...domainNames]
      for (const domainName of domainNames) {
        const childDomain = domain.domainBySimpleName.get(domainName)
        if (childDomain != null && !childDomain.empty) {
          const name = childDomain.simpleName
          const source = `./${name}/index`
          const e = new TS.DomainIndexDomainExport({name, source})
          f.domainExports.push(e)
        }
      }
    }
  }
}
