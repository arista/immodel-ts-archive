import {ValueConsumer} from "./ValueConsumer"

export class ValueSupplier {
  consumers: Array<ValueConsumer> | null = null

  addConsumer(consumer: ValueConsumer) {
    if (this.consumers == null) {
      this.consumers = [consumer]
    } else {
      // Add the consumer if it's not already there - FIXME optimize
      // this if the array gets too large
      if (this.consumers.indexOf(consumer) < 0) {
        this.consumers.push(consumer)
      }
    }
  }

  notifyValueChanged() {
    const consumers = this.consumers
    this.consumers = null

    if (consumers != null && consumers.length > 0) {
      if (consumers.length == 1) {
        consumers[0]!.onValueChanged()
      } else {
        for (const computedValue of consumers) {
          computedValue.onValueChanged()
        }
      }
    }
  }
}
