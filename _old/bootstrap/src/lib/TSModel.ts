// Model used for code generation

import * as HM from "./HModel"
import {AST} from "./internal"

//--------------------------------------------------
// Model

export class Model {
  sourceFiles: Array<SourceFile> = []

  constructor() {}
}

//--------------------------------------------------
// SourceFileImports

export class SourceFileImports {
  imports: Array<ImportFromSource> = []
  importByImportedName = new Map<string, ImportFromSource>()
  importByExportedName = new Map<string, ImportFromSource>()
  importsBySource = new Map<string, ImportsFromSource>()
  importSources: Array<ImportsFromSource> = []

  importFromSource(
    source: string,
    exportedName: string,
    suggestedImportedName: string | null = null
  ): string {
    const existingSource = this.importsBySource.get(source)
    if (existingSource != null) {
      const existingImport =
        existingSource.importByExportedName.get(exportedName)
      if (existingImport != null) {
        return existingImport.importedName
      }
    }

    const baseImportedName =
      suggestedImportedName == null ? exportedName : suggestedImportedName
    const importedName = this.toUniqueImportedName(baseImportedName)
    const i: ImportFromSource = {source, exportedName, importedName}
    this.imports.push(i)
    this.importByImportedName.set(i.importedName, i)
    this.importByExportedName.set(i.exportedName, i)
    const sourceImports = this.getOrCreateImportsForSource(i.source)
    sourceImports.addImport(i)
    return i.importedName
  }

  toUniqueImportedName(exportedName: string): string {
    for (let i = 0; true; i++) {
      const tryName = i == 0 ? exportedName : `${exportedName}${i}`
      if (!this.importByImportedName.has(tryName)) {
        return tryName
      }
    }
  }

  getOrCreateImportsForSource(source: string) {
    const existing = this.importsBySource.get(source)
    if (existing != null) {
      return existing
    }
    const ret = new ImportsFromSource(source)
    this.importsBySource.set(source, ret)
    this.importSources.push(ret)
    return ret
  }
}

//--------------------------------------------------
// ImportsFromSource

class ImportsFromSource {
  nonStarImports: Array<ImportFromSource> = []
  starImports: Array<ImportFromSource> = []
  importByImportedName = new Map<string, ImportFromSource>()
  importByExportedName = new Map<string, ImportFromSource>()

  constructor(public source: string) {}

  addImport(i: ImportFromSource) {
    if (i.exportedName === "*") {
      this.starImports.push(i)
    } else {
      this.nonStarImports.push(i)
    }
    this.importByImportedName.set(i.importedName, i)
    this.importByExportedName.set(i.exportedName, i)
  }
}

//--------------------------------------------------
// ImportFromSource

export interface ImportFromSource {
  importedName: string
  exportedName: string
  source: string
}

//--------------------------------------------------
// SourceFile

export interface SourceFileProps {
  imports: SourceFileImports
  file: string
}

export class SourceFile {
  constructor(public props: SourceFileProps) {}

  get imports() {
    return this.props.imports
  }

  get file() {
    return this.props.file
  }
}

//--------------------------------------------------
// EntitySourceFile

export interface EntitySourceFileProps extends SourceFileProps {
  runtimeImport: string
  modelImport: string
  entityClassName: string
  entityClassFullName: string
  entityClassExtends: string | null
  entityClassExtendsFullName: string | null
  entitiesClassName: string
  createPropsName: string
  createPropsExtends: string | null
}

export class EntitySourceFile extends SourceFile {
  declaredProperties: Array<EntityProperty> = []
  allProperties: Array<EntityProperty> = []
  indexes: Array<EntityIndex> = []
  declaredRelationships: Array<EntityRelationship<any>> = []
  allRelationships: Array<EntityRelationship<any>> = []

  constructor(public props: EntitySourceFileProps) {
    super(props)
  }

  get runtimeImport() {
    return this.props.runtimeImport
  }

  get modelImport() {
    return this.props.modelImport
  }

  get entityClassName() {
    return this.props.entityClassName
  }

  get entityClassFullName() {
    return this.props.entityClassFullName
  }

  get entityClassExtendsFullName() {
    return this.props.entityClassExtendsFullName
  }

  get entityClassExtends() {
    return this.props.entityClassExtends
  }

  get entitiesClassName() {
    return this.props.entitiesClassName
  }

  get createPropsName() {
    return this.props.createPropsName
  }

  get createPropsExtends() {
    return this.props.createPropsExtends
  }
}

//--------------------------------------------------
// EntityProperty

export interface EntityPropertyProps {
  name: string
  memberVariableName: string
  type: HM.Type
  requirement: HM.Requirement
  dependentIndexes: Array<EntityPropertyDependentIndex>
  isOverride: boolean
}

export class EntityProperty {
  constructor(public props: EntityPropertyProps) {}

  get name() {
    return this.props.name
  }

  get memberVariableName() {
    return this.props.memberVariableName
  }

  get type() {
    return this.props.type
  }

  get requirement() {
    return this.props.requirement
  }

  get dependentIndexes() {
    return this.props.dependentIndexes
  }

  get isOverride() {
    return this.props.isOverride
  }
}

//--------------------------------------------------
// EntityPropertyDependentIndex

export interface EntityPropertyDependentIndexProps {
  indexFullName: string
  toKeyFunction: string
}

export class EntityPropertyDependentIndex {
  constructor(public props: EntityPropertyDependentIndexProps) {}

  get indexFullName() {
    return this.props.indexFullName
  }

  get toKeyFunction() {
    return this.props.toKeyFunction
  }
}

//--------------------------------------------------
// EntityRelationship

export interface EntityRelationshipProps {
  name: string
}

export class EntityRelationship<P extends EntityRelationshipProps> {
  constructor(public props: P) {}

  get name() {
    return this.props.name
  }
}

export interface EntityDeclaredRelationshipProps
extends EntityRelationshipProps {
  relationshipType: AST.RelationshipType
  indexValueType: string
  otherEntityFullName: string
  otherIndexName: string
  otherPropName: string
  otherPropNullable: boolean
  ourPropName: string
  optional: boolean
}

export class EntityDeclaredRelationship extends EntityRelationship<EntityDeclaredRelationshipProps> {
  constructor(props: EntityDeclaredRelationshipProps) {
    super(props)
  }

  get relationshipType() {
    return this.props.relationshipType
  }

  get indexValueType() {
    return this.props.indexValueType
  }

  get otherEntityFullName() {
    return this.props.otherEntityFullName
  }

  get otherIndexName() {
    return this.props.otherIndexName
  }

  get otherPropName() {
    return this.props.otherPropName
  }

  get otherPropNullable() {
    return this.props.otherPropNullable
  }

  get ourPropName() {
    return this.props.ourPropName
  }

  get optional() {
    return this.props.optional
  }
}

export interface EntityInheritedRelationshipProps
  extends EntityRelationshipProps {}

export class EntityInheritedRelationship extends EntityRelationship<EntityInheritedRelationshipProps> {
  constructor(props: EntityInheritedRelationshipProps) {
    super(props)
  }
}

//--------------------------------------------------
// DomainIndexSourceFile

export interface DomainIndexSourceFileProps extends SourceFileProps {}

export class DomainIndexSourceFile extends SourceFile {
  entityExports: Array<DomainIndexEntityExport> = []
  domainExports: Array<DomainIndexDomainExport> = []

  constructor(public props: DomainIndexSourceFileProps) {
    super(props)
  }
}

//--------------------------------------------------
// DomainIndexEntityExport

export interface DomainIndexEntityExportProps {
  source: string
}

export class DomainIndexEntityExport {
  constructor(public props: DomainIndexEntityExportProps) {}

  get source() {
    return this.props.source
  }
}

//--------------------------------------------------
// DomainIndexDomainExport

export interface DomainIndexDomainExportProps {
  name: string
  source: string
}

export class DomainIndexDomainExport {
  constructor(public props: DomainIndexDomainExportProps) {}

  get name() {
    return this.props.name
  }

  get source() {
    return this.props.source
  }
}

//--------------------------------------------------
// DomainEntitiesSourceFile

export interface DomainEntitiesSourceFileProps extends SourceFileProps {
  modelImport: string
  runtimeImport: string
}

export class DomainEntitiesSourceFile extends SourceFile {
  entitiesClasses: Array<DomainEntitiesClass> = []
  domains: Array<DomainEntitiesDomain> = []

  constructor(public props: DomainEntitiesSourceFileProps) {
    super(props)
  }

  get modelImport() {
    return this.props.modelImport
  }

  get runtimeImport() {
    return this.props.runtimeImport
  }
}

//--------------------------------------------------
// DomainEntitiesClass

export interface DomainEntitiesClassProps {
  name: string
  entitiesClassName: string
}

export class DomainEntitiesClass {
  constructor(public props: DomainEntitiesClassProps) {}

  get name() {
    return this.props.name
  }

  get entitiesClassName() {
    return this.props.entitiesClassName
  }
}

//--------------------------------------------------
// DomainEntitiesDomain

export interface DomainEntitiesDomainProps {
  name: string
  domainEntitiesClassName: string
}

export class DomainEntitiesDomain {
  constructor(public props: DomainEntitiesDomainProps) {}

  get name() {
    return this.props.name
  }

  get domainEntitiesClassName() {
    return this.props.domainEntitiesClassName
  }
}

//--------------------------------------------------
// ModelIndexSourceFile

export interface ModelIndexSourceFileProps extends SourceFileProps {}

export class ModelIndexSourceFile extends SourceFile {
  constructor(public props: ModelIndexSourceFileProps) {
    super(props)
  }
}

//--------------------------------------------------
// ModelSourceFile

export interface ModelSourceFileProps extends SourceFileProps {
  runtimeImport: string
  domainEntitiesClassName: string
}

export class ModelSourceFile extends SourceFile {
  constructor(public props: ModelSourceFileProps) {
    super(props)
  }

  get runtimeImport() {
    return this.props.runtimeImport
  }

  get domainEntitiesClassName() {
    return this.props.domainEntitiesClassName
  }
}

//--------------------------------------------------
// EntityIndex

export type EntityIndex =
  | EntityManyMappedIndex
  | EntityUniqueMappedIndex
  | EntitySortedIndex

export interface EntityIndexBase {
  runtimeImport: string
  name: string
  baseName: string
  fullName: string
}

export interface EntityMappedIndexBase extends EntityIndexBase {
  propertyName: string
  kType: HM.Type
  kNullable: boolean
  ikType: HM.Type
  ikNullable: boolean
  sortKeysCompareFnc: string | null
  sortKeys: HM.SortKeys
}

export interface EntityManyMappedIndex extends EntityMappedIndexBase {
  type: "EntityManyMappedIndex"
  secondaryIndexes: Array<SecondaryIndex>
}

export interface SecondaryIndex {
  name: string
  index: EntityIndex
}

export interface EntityUniqueMappedIndex extends EntityMappedIndexBase {
  type: "EntityUniqueMappedIndex"
}

export interface EntitySortedIndex extends EntityIndexBase {
  type: "EntitySortedIndex"
  properties: Array<EntitySortedIndexProperty>
}

export interface EntitySortedIndexProperty {
  propertyName: string
  direction: HM.SortDirection
  nullPolicy: HM.NullPolicy
  kType: HM.Type
  kNullable: boolean
  ikType: HM.Type
  ikNullable: boolean
  compareFnc: string
}
