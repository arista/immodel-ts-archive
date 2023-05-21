import {DependencyTracker} from "./DependencyTracker"

export class ModelBase {
  dependencyTracker = new DependencyTracker()
}
