export class DependencyTracker {
  currentlyComputingValue: ComputedValue<any> | null = null

  get isCurrentlyComputingValue() {
    return this.currentlyComputingValue != null
  }

  whileComputingValue<V>(value: ComputedValue<any>, f: () => V): V {
    const prevValue = this.currentlyComputingValue
    this.currentlyComputingValue = value
    try {
      return f()
    } finally {
      this.currentlyComputingValue = prevValue
    }
  }
}

export class ValueSupplier {
  computedValues: Array<ComputedValue<any>> | null = null

  addComputedValue(computedValue: ComputedValue<any>) {
    if (this.computedValues == null) {
      this.computedValues = [computedValue]
    } else {
      // Add the computed value if it's not already there - FIXME
      // optimize this if the array gets too large
      if (this.computedValues.indexOf(computedValue) < 0) {
        this.computedValues.push(computedValue)
      }
    }
  }

  notifyValueChanged() {
    const computedValues = this.computedValues
    this.computedValues = null

    if (computedValues != null && computedValues.length > 0) {
      if (computedValues.length == 1) {
        computedValues[0].invalidateValue()
      } else {
        for (const computedValue of computedValues) {
          computedValue.invalidateValue()
        }
      }
    }
  }
}

export interface ValueSupplierAccessors<E> {
  getter: (e: E) => ValueSupplier | null
  setter: (e: E, v: ValueSupplier) => void
}

export function updateValueSupplier<E>(
  accessors: ValueSupplierAccessors<E>,
  e: E,
  dependencyTracker: DependencyTracker | null
) {
  if (dependencyTracker != null) {
    const currentlyComputingValue = dependencyTracker.currentlyComputingValue
    if (currentlyComputingValue != null) {
      const valueSupplier = accessors.getter(e)
      if (valueSupplier != null) {
        valueSupplier.addComputedValue(currentlyComputingValue)
      } else {
        const newValueSupplier = new ValueSupplier()
        accessors.setter(e, newValueSupplier)
        newValueSupplier.addComputedValue(currentlyComputingValue)
      }
    }
  }
}

export function notifyValueSupplier<E>(
  accessors: ValueSupplierAccessors<E>,
  e: E
) {
  const valueSupplier = accessors.getter(e)
  if (valueSupplier != null) {
    valueSupplier.notifyValueChanged()
  }
}

export class ComputedValue<T> {
  isComputing = false
  isComputed = false
  value!: T
  valueSupplier: ValueSupplier | null = null

  constructor(
    public dependencyTracker: DependencyTracker,
    public computeValueFunc: () => T
  ) {}

  get() {
    if (!this.isComputed) {
      this.dependencyTracker.whileComputingValue(this, () =>
        this.computeValue()
      )
    }
    const computingValue = this.dependencyTracker.currentlyComputingValue
    if (computingValue != null) {
      if (this.valueSupplier == null) {
        this.valueSupplier = new ValueSupplier()
      }
      this.valueSupplier.addComputedValue(computingValue)
    }
    return this.value
  }

  invalidateValue() {
    this.isComputed = false
    ;(this as any).value = null
    if (this.valueSupplier != null) {
      this.valueSupplier.notifyValueChanged()
      this.valueSupplier = null
    }
  }

  computeValue() {
    if (this.isComputing) {
      throw new Error(`Circular dependency detected`)
    }
    this.isComputing = true
    try {
      this.value = this.computeValueFunc()
      this.isComputed = true
    } finally {
      this.isComputing = false
    }
  }
}
