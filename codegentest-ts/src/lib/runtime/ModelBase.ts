import {DependencyTracker} from "./DependencyTracker"
import {Transaction} from "./Transaction"
import {assertNonNull} from "./assertNonNull"

export class ModelBase {
  dependencyTracker = new DependencyTracker()
  currentTransaction: Transaction | null = null

  get currentlyComputingValue() {
    return this.dependencyTracker.currentlyComputingValue
  }

  withTransaction<T>(f:(transaction:Transaction)=>T):T {
    // Get the current transaction, creating it if there isn't one
    const oldTransaction = this.currentTransaction
    if (oldTransaction == null) {
      this.currentTransaction = new Transaction()
    }
    try {
      return f(assertNonNull(this.currentTransaction))
    }
    finally {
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

  endTransaction(transaction:Transaction) {
    // FIXME - implement this
  }
}
