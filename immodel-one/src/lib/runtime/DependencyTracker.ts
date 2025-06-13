import {ValueConsumer} from "./ValueConsumer"

export class DependencyTracker {
  currentConsumer: ValueConsumer | null = null

  get hasCurrentConsumer() {
    return this.currentConsumer != null
  }

  withConsumer<V>(consumer: ValueConsumer, f: () => V): V {
    const prevConsumer = this.currentConsumer
    this.currentConsumer = consumer
    try {
      return f()
    } finally {
      this.currentConsumer = prevConsumer
    }
  }
}
