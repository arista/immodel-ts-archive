import {ValueConsumer} from "./ValueConsumer"

export class DependencyTracker {
  currentConsumer: ValueConsumer | null = null

  get hasCurrentConsumer() {
    return this.currentConsumer != null
  }

  withConsumer<V>(value: ValueConsumer, f: () => V): V {
    const prevValue = this.currentConsumer
    this.currentConsumer = value
    try {
      return f()
    } finally {
      this.currentConsumer = prevValue
    }
  }
}
