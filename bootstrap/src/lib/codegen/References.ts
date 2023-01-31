import {HM} from "../internal"

// Manages the global namespace for a file, handling the importing of
// references to other names
export class References {
}

type Reference = EntityReference | EntityCreatePropsReference

// Represents a reference to another entity
interface EntityReference {
  type: "EntityReference"
  entity: HM.Entity
}

// Represents a reference to another entity's CreateProps interface
interface EntityCreatePropsReference {
  type: "EntityCreatePropsReference"
  entity: HM.Entity
}
