import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"
import * as IM from "../IModel"

export class EntityIndexSourceFile extends SourceFile {
  entityName: string

  constructor(public entity: IM.Entity, public namedIndex: IM.NamedIndex) {
    super("EntityIndexSourceFile.ts", Filenames.entityIndex(entity, namedIndex))
    this.entityName = this.importFrom(
      Filenames.entity(entity),
      `${entity.name}`
    )
  }

  doGenerate() {
    const irt = this.IRTImport
    this.reserveName(`${this.namedIndex.name}Index`)
    const baseClass = this.indexBaseClass
    this.b(
      `export interface ${this.namedIndex.name}Index extends ${baseClass} {`,
      `}`,
      () => {}
    )
  }

  get indexBaseClass() {
    const irt = this.IRTImport
    const typeParams = `${this.entityName}`
    return `${irt}.indexes.${this.indexBaseClassName}<${typeParams}>`
  }

  get indexBaseClassName() {
    const index = this.namedIndex.index
    if (index instanceof IM.HashSetIndex) {
      return "HashSetIndex"
    } else if (index instanceof IM.UnsortedListIndex) {
      return "UnsortedListIndex"
    } else if (index instanceof IM.HashMapIndex) {
      return index.unique ? "UniqueHashMapIndex" : "ManyHashMapIndex"
    } else if (index instanceof IM.SortedListIndex) {
      return index.unique ? "UniqueSortedListIndex" : "ManySortedListIndex"
    } else if (index instanceof IM.BTreeIndex) {
      return index.unique ? "UniqueBTreeIndex" : "ManyBTreeIndex"
    } else {
      throw new Error(`Unknown index class`)
    }
  }
}
