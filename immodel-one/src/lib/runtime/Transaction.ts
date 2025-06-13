// FIXME - see if this should eventually be an interface, a base class, whatever
export class Transaction {
  postTransactionSteps: Array<PostTransactionStep> | null = null

  addPostTransactionStep(step: PostTransactionStep) {
    if (this.postTransactionSteps == null) {
      this.postTransactionSteps = [step]
    } else {
      this.postTransactionSteps.push(step)
    }
  }

  executePostTransactionSteps() {
    const steps = this.postTransactionSteps
    if (steps != null) {
      // Treat the list of steps like a stack, popping them off and
      // running them until there are no more.  Keep in mind that
      // running a task (which usually is recomputing a property)
      // could set off a chain that ends up adding more tasks
      while (steps.length > 0) {
        const step = steps.pop()
        if (step != null) {
          step()
        }
      }
    }
  }
}

export type PostTransactionStep = () => void
