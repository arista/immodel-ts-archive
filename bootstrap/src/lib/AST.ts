export interface ModelFile {
  items: Array<TopLevelItem>
}

export type TopLevelItem = Import | Entity

export interface Import {
  type: "Import"
  name: string
  source: string
}

export interface Entity {
  type: "Entity"
  name: string
  extendsEntity: string | null
  //  items: Array<EntityItem>
}
