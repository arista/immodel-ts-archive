import {DependencyTracker} from "./DependencyTracker"

export class ModelBase {
  dependencyTracker = new DependencyTracker()

  get currentlyComputingValue() {
    return this.dependencyTracker.currentlyComputingValue
  }
}
