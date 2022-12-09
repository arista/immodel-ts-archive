// Abstract view of a dependency tracking system.  This allows the
// indexes to supply values that other systems depend on, and to
// notify those systems when those values change.
export interface DependencyTracker {
  // Returns true if any potential dependents are currently tracking
  // their dependencies.  This is typically used as an optimization,
  // so that a ValueSupplier is only created if someone is actually
  // tracking dependencies
  get isTrackingDependencies(): boolean

  // Called by the supplier of a managed value to obtain a
  // ValueSupplier that the supplier can use to notify the system of
  // accesses and changes to the value.
  createValueSupplier(name: string | null): ValueSupplier
}

// Used by the supplier of a value to notify the dependency tracking
// system that the value has been accessed or changed.  The dependency
// tracking system is expected to manage dependents and notify them accordingly.
export interface ValueSupplier {
  // Called when the value has been accessed.  It's expected that the
  // dependency tracking system would respond by causing the current
  // dependent to subscribe to changes from the ValueSupplier
  valueAccessed(): void

  // Called when the value has changed, presumably notifying
  // dependents that had previously subscribed in respose to
  // valueAccessed() calls
  valueChanged(): void
}
