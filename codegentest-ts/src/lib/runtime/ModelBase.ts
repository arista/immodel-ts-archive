import {DependencyTracker} from "./DependencyTracker"
import {ValueConsumer} from "./ValueConsumer"
import {Transaction} from "./Transaction"
import {PostTransactionStep} from "./Transaction"
import {assertNonNull} from "./assertNonNull"
import {IndexImplContext} from "./indexes2"

export class ModelBase {
  dependencyTracker = new DependencyTracker()
  currentTransaction: Transaction | null = null
  indexImplContext: IndexImplContext

  constructor() {
    this.indexImplContext = {
      dependencyTracker: this.dependencyTracker,
    }
  }

  get currentValueConsumer() {
    return this.dependencyTracker.currentConsumer
  }

  withValueConsumer<V>(consumer: ValueConsumer, f: () => V): V {
    return this.dependencyTracker.withConsumer(consumer, f)
  }

  withTransaction<T>(f: (transaction: Transaction) => T): T {
    // Get the current transaction, creating it if there isn't one
    const oldTransaction = this.currentTransaction
    if (oldTransaction == null) {
      this.currentTransaction = new Transaction()
    }
    try {
      return f(assertNonNull(this.currentTransaction))
    } finally {
      // If there was no old transaction, then this is the end of the
      // operation and we need to start winding down the transaction
      // and executing its deferred actions.  This could invoke
      // further operations that add to the operations the transaction
      // still needs to do
      if (oldTransaction == null) {
        this.endTransaction(assertNonNull(this.currentTransaction))
        this.currentTransaction = null
      }
      // Otherwise just restore the old transaction
      else {
        this.currentTransaction = oldTransaction
      }
    }
  }

  endTransaction(transaction: Transaction) {
    transaction.executePostTransactionSteps()
  }

  addPostTransactionStep(step: PostTransactionStep) {
    if (this.currentTransaction == null) {
      throw new Error(
        `Assertion failed - a Transaction is expected to be in place`
      )
    }
    this.currentTransaction.addPostTransactionStep(step)
  }
}
