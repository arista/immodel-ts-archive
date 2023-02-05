import * as TS from "./TSModel"
import * as HM from "./HModel"
import {CodeFiles, Codegen} from "minicodegen"

export class TSCodegen {
  files = new CodeFiles()

  constructor(public src: TS.Model, public outDir: string) {}

  static generateCode(src: TS.Model, outDir: string) {
    return new TSCodegen(src, outDir).run()
  }

  run() {
    this.generateSourceFiles()
    this.writeFiles()
  }

  writeFiles() {
    this.files.write({
      rootPath: this.outDir,
      log: true,
      dryRun: false,
    })
  }

  generateSourceFiles() {
    for (const sourceFile of this.src.sourceFiles) {
      this.generateSourceFile(sourceFile)
    }
  }

  generateSourceFile(sourceFile: TS.SourceFile) {
    const cg = Codegen()
    cg.addToCodeFiles(this.files, sourceFile.file)

    this.generateImports(sourceFile.imports, cg)

    if (sourceFile instanceof TS.EntitySourceFile) {
      this.generateEntitySourceFile(sourceFile, cg)
    } else if (sourceFile instanceof TS.DomainIndexSourceFile) {
      this.generateDomainIndexSourceFile(sourceFile, cg)
    }
  }

  generateImports(imports: TS.SourceFileImports, cg: Codegen) {
    let hadImports = false
    const sortedSources = [...imports.importSources].sort()
    for (const source of sortedSources) {
      const importedNames = source.imports.map((i) => i.importedName)
      const sortedImportNames = [...importedNames].sort()
      if (sortedImportNames.length > 1) {
        cg.println(`import {`)
        cg.indent(() => {
          for (let j = 0; j < sortedImportNames.length; j++) {
            const importedName = sortedImportNames[j]
            const i = source.importByImportedName.get(importedName)
            if (i != null) {
              if (i.importedName === i.exportedName) {
                cg.print(`${i.importedName}`)
              } else {
                cg.print(`${i.exportedName} as ${i.importedName}`)
              }
              if (j < sortedImportNames.length - 1) {
                cg.println(`,`)
              } else {
                cg.println(``)
              }
            }
          }
        })
        cg.println(`} from "${source.source}"`)
        hadImports = true
      } else if (sortedImportNames.length == 1) {
        const importedName = sortedImportNames[0]
        const i = source.importByImportedName.get(importedName)
        if (i != null) {
          if (i.importedName === i.exportedName) {
            cg.println(`import {${i.importedName}} from "${i.source}"`)
          } else {
            cg.println(
              `import {${i.exportedName} as ${i.importedName}} from "${i.source}"`
            )
          }
        }
        hadImports = true
      }
    }
    if (hadImports) {
      cg.println(``)
    }
  }

  generateEntitySourceFile(sourceFile: TS.EntitySourceFile, cg: Codegen) {
    this.generateEntityClass(sourceFile, cg)
    cg.println(``)
    this.generateEntityCreateProps(sourceFile, cg)
  }

  generateEntityClass(sourceFile: TS.EntitySourceFile, cg: Codegen) {
    cg.print(`export class ${sourceFile.entityClassName}`)
    if (sourceFile.entityClassExtends != null) {
      cg.print(` extends ${sourceFile.entityClassExtends}`)
    }
    cg.println(` {`)
    cg.indent(() => {
      this.generateEntityClassProperties(sourceFile, cg)
      cg.println(``)
      this.generateEntityClassConstructor(sourceFile, cg)
      this.generateEntityPropertyGettersAndSetters(sourceFile, cg)
    })
    cg.println(`}`)
  }

  generateEntityClassProperties(entity: TS.EntitySourceFile, cg: Codegen) {
    for (const property of entity.properties) {
      this.generateEntityClassProperty(entity, property, cg)
    }
  }

  generateEntityClassProperty(
    sourceFile: TS.EntitySourceFile,
    property: TS.EntityProperty,
    cg: Codegen
  ) {
    cg.print(`${property.memberVariableName}: `)
    this.generateType(sourceFile, property.type, cg)
    if (
      property.requirement === "nullable" ||
      property.requirement == "nonNullAssertion"
    ) {
      cg.print(` | null`)
    }
    cg.println(``)
  }

  generateEntityCreateProps(sourceFile: TS.EntitySourceFile, cg: Codegen) {
    cg.print(`export interface ${sourceFile.createPropsName}`)
    if (sourceFile.entityClassExtends != null) {
      cg.print(` extends ${sourceFile.createPropsExtends}`)
    }
    cg.println(` {`)
    cg.indent(() => {
      this.generateEntityCreatePropsProperties(sourceFile, cg)
    })
    cg.println(`}`)
  }

  generateEntityCreatePropsProperties(
    entity: TS.EntitySourceFile,
    cg: Codegen
  ) {
    for (const property of entity.properties) {
      this.generateEntityCreatePropsProperty(entity, property, cg)
    }
  }

  generateEntityCreatePropsProperty(
    sourceFile: TS.EntitySourceFile,
    property: TS.EntityProperty,
    cg: Codegen
  ) {
    cg.print(`${property.name}`)
    if (
      property.requirement === "nullable" ||
      property.requirement == "nonNullAssertion"
    ) {
      cg.print(`?`)
    }
    cg.print(`: `)
    this.generateType(sourceFile, property.type, cg)
    if (
      property.requirement === "nullable" ||
      property.requirement == "nonNullAssertion"
    ) {
      cg.print(` | null | undefined`)
    }
    cg.println(``)
  }

  generateEntityClassConstructor(entity: TS.EntitySourceFile, cg: Codegen) {
    cg.println(`constructor(props: ${entity.createPropsName}) {`)
    cg.indent(() => {
      if (entity.entityClassExtends != null) {
        cg.println(`super(props)`)
      }
      for (const property of entity.properties) {
        this.generateEntityClassConstructorProperty(entity, property, cg)
      }
    })
    cg.println(`}`)
  }

  generateEntityClassConstructorProperty(
    sourceFile: TS.EntitySourceFile,
    property: TS.EntityProperty,
    cg: Codegen
  ) {
    if (
      property.requirement === "nullable" ||
      property.requirement == "nonNullAssertion"
    ) {
      cg.println(
        `this.${property.memberVariableName} = (props.${property.name} == null) ? null : props.${property.name}`
      )
    } else if (property.requirement === "nonNull") {
      cg.println(`this.${property.memberVariableName} = props.${property.name}`)
    }
  }

  generateType(sourceFile: TS.EntitySourceFile, type: HM.Type, cg: Codegen) {
    if (type instanceof HM.PrimitiveType) {
      cg.print(type.typeName)
    } else if (type instanceof HM.ImportedType) {
      throw new Error(`ImportedType not supported`)
    }
  }

  generateEntityPropertyGettersAndSetters(
    entity: TS.EntitySourceFile,
    cg: Codegen
  ) {
    for (const property of entity.properties) {
      cg.println(``)
      this.generateEntityPropertyGetter(entity, property, cg)
      cg.println(``)
      this.generateEntityPropertySetter(entity, property, cg)
    }
  }

  generateEntityPropertyGetter(
    sourceFile: TS.EntitySourceFile,
    property: TS.EntityProperty,
    cg: Codegen
  ) {
    cg.print(`get ${property.name}():`)
    this.generateType(sourceFile, property.type, cg)
    if (property.requirement === "nullable") {
      cg.print(` | null`)
    }
    cg.println(` {`)
    cg.indent(() => {
      if (property.requirement === "nonNullAssertion") {
        cg.println(`const ret = this.${property.memberVariableName}`)
        cg.println(`if (ret == null) {`)
        cg.println(`  throw new Error("Unexpected null value")`)
        cg.println(`}`)
        cg.println(`return ret`)
      } else {
        cg.println(`return this.${property.memberVariableName}`)
      }
    })
    cg.println(`}`)
  }

  generateEntityPropertySetter(
    sourceFile: TS.EntitySourceFile,
    property: TS.EntityProperty,
    cg: Codegen
  ) {
    cg.print(`set ${property.name}(value: `)
    this.generateType(sourceFile, property.type, cg)
    if (property.requirement === "nullable") {
      cg.print(` | null`)
    }
    cg.println(`) {`)
    cg.indent(() => {
      cg.println(`if (value !== this.${property.memberVariableName}) {`)
      cg.println(`  this.${property.memberVariableName} = value`)
      cg.println(`}`)
    })
    cg.println(`}`)
  }

  generateDomainIndexSourceFile(
    sourceFile: TS.DomainIndexSourceFile,
    cg: Codegen
  ) {
    for (const e of sourceFile.entityExports) {
      cg.println(`export * from "${e.source}"`)
    }
    if (
      sourceFile.entityExports.length > 0 &&
      sourceFile.domainExports.length > 0
    ) {
      cg.println(``)
    }
    for (const e of sourceFile.domainExports) {
      cg.println(`export * as ${e.name} from "${e.source}"`)
    }
  }
}
