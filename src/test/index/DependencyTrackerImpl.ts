// Crude implementation of DependencyTracker for use with the test
// harness

import {DependencyTracker, ValueSupplier} from "@lib/index/packageIndex"

export class DependencyTrackerImpl implements DependencyTracker {
  currentDependent: ValueDependentImpl | null = null

  public constructor(onChange: () => void) {
    this.currentDependent = new ValueDependentImpl(onChange)
  }

  get isTrackingDependencies() {
    return this.currentDependent != null
  }

  createValueSupplier() {
    return new ValueSupplierImpl(this)
  }

  withDependent<T>(dependent: ValueDependentImpl | null, f: () => T): T {
    const previousDependent = this.currentDependent
    try {
      this.currentDependent = dependent
      return f()
    } finally {
      this.currentDependent = previousDependent
    }
  }
}

export class ValueSupplierImpl implements ValueSupplier {
  dependents = new Set<ValueDependentImpl>()

  constructor(public tracker: DependencyTrackerImpl) {}

  valueAccessed() {
    const d = this.tracker.currentDependent
    if (d != null && !this.dependents.has(d)) {
      this.dependents.add(d)
      d.dependencies.add(this)
    }
  }

  valueChanged() {
    const s = this.dependents
    this.dependents = new Set()
    for (const d of s) {
      d.onValueChange()
    }
  }
}

export class ValueDependentImpl {
  dependencies = new Set<ValueSupplierImpl>()

  constructor(public onChange: () => void) {}

  onValueChange() {
    // Remove from all dependencies
    for (const d of this.dependencies) {
      d.dependents.delete(this)
    }

    this.dependencies = new Set()
    this.onChange()
  }
}
