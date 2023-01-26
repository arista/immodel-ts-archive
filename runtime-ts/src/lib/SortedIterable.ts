import {ChainableIterable} from "./ChainableIterable"

// Iterable providing access to the items in a sorted list.  The calls
// here can be chained, for example:
//
// iter.lessThan(20).greaterThan(10).reverse().forEach(...)
export interface SortedIterable<IK, E> extends ChainableIterable<E> {
  // Returns a SortedIterable that only yields values whose keys are
  // less than the given value.  Overrides any previous lt/le call.
  lt(value: IK): SortedIterable<IK, E>

  // Alias for lt
  lessThan(value: IK): SortedIterable<IK, E>

  // Returns a SortedIterable that only yields values whose keys are
  // less than or equal to the given value.  Overrides any previous
  // lt/le call.
  le(value: IK): SortedIterable<IK, E>

  // Alias for le
  lessThanOrEquals(value: IK): SortedIterable<IK, E>

  // Returns a SortedIterable that only yields values whose keys are
  // greater than the given value.  Overrides any previous gt/ge call.
  gt(value: IK): SortedIterable<IK, E>

  // Alias for gt
  greaterThan(value: IK): SortedIterable<IK, E>

  // Returns a SortedIterable that only yields values whose keys are
  // greater than or equal to the given value.  Overrides any previous
  // gt/ge call.
  ge(value: IK): SortedIterable<IK, E>

  // Alias for ge
  greaterThanOrEquals(value: IK): SortedIterable<IK, E>

  // Equivalent to ge(value).le(value)
  eq(value: IK): SortedIterable<IK, E>

  // Alias for eq
  equals(value: IK): SortedIterable<IK, E>

  // Returns a SortedIterable that yields values in reverse order.
  // Overrides any previous forward() call
  reverse(): SortedIterable<IK, E>

  // Returns a SortedIterable that yields values in forward order.
  // Overrides any previous reverse() call.
  forward(): SortedIterable<IK, E>
}
