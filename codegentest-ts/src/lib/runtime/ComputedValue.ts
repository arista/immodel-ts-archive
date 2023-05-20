import {DependencyTracker} from "./DependencyTracker"

export class ComputedValue<T> {
  isComputed = false
  value: T | null = null

  constructor(public dependencyTracker: DependencyTracker) {}
}
