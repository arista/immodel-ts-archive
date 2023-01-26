import {Integer} from "./Integer"
import {SortedIterable} from "./SortedIterable"
import {ChainableIterable} from "./ChainableIterable"
import {ChainableIterableImpl} from "./ChainableIterableImpl"
import {ArrayRangeIterator} from "./ArrayRangeIterator"
import {indexOfLT} from "./Sorting"
import {indexOfLE} from "./Sorting"
import {indexOfGT} from "./Sorting"
import {indexOfGE} from "./Sorting"
import {SortKeyCompare} from "./Sorting"
import {EmptyIterator} from "./EmptyIterator"

// Implementation of SortedIterable
export class SortedIterableImpl<IK, E> implements SortedIterable<IK, E> {
  // starting index of the range, inclusive
  low: number | null
  // ending index of the range, exclusive
  high: number | null
  isReverse = false

  constructor(
    public length: Integer,
    public getKey: (i: number) => IK,
    public getElem: (i: number) => E,
    public compare: SortKeyCompare<IK>
  ) {
    this.low = 0
    this.high = this.length
  }

  [Symbol.iterator](): Iterator<E> {
    return this.toIterator()
  }

  toIterator(): Iterator<E> {
    if (this.low == null || this.high == null) {
      return new EmptyIterator()
    } else {
      return new ArrayRangeIterator(
        this.length,
        this.getElem,
        this.isReverse ? this.high : this.low,
        this.isReverse ? this.low : this.high,
        this.isReverse
      )
    }
  }

  lt(value: IK): SortedIterable<IK, E> {
    return this.lessThan(value)
  }

  lessThan(value: IK): SortedIterable<IK, E> {
    this.high = indexOfLT(value, this.length, this.getKey, this.compare)
    return this
  }

  le(value: IK): SortedIterable<IK, E> {
    return this.lessThanOrEquals(value)
  }

  lessThanOrEquals(value: IK): SortedIterable<IK, E> {
    this.high = indexOfLE(value, this.length, this.getKey, this.compare)
    return this
  }

  gt(value: IK): SortedIterable<IK, E> {
    return this.greaterThan(value)
  }

  greaterThan(value: IK): SortedIterable<IK, E> {
    this.low = indexOfGT(value, this.length, this.getKey, this.compare)
    return this
  }

  ge(value: IK): SortedIterable<IK, E> {
    return this.greaterThanOrEquals(value)
  }

  greaterThanOrEquals(value: IK): SortedIterable<IK, E> {
    this.low = indexOfGE(value, this.length, this.getKey, this.compare)
    return this
  }

  eq(value: IK): SortedIterable<IK, E> {
    return this.equals(value)
  }

  equals(value: IK): SortedIterable<IK, E> {
    return this.ge(value).le(value)
  }

  reverse(): SortedIterable<IK, E> {
    this.isReverse = true
    return this
  }

  forward(): SortedIterable<IK, E> {
    this.isReverse = false
    return this
  }

  // ChainableIterable methods

  toChainableIterable() {
    return new ChainableIterableImpl(this.toIterator())
  }

  get first(): E | null {
    return this.toChainableIterable().first
  }

  get count(): number {
    return this.toChainableIterable().count
  }

  get isEmpty(): boolean {
    return this.toChainableIterable().isEmpty
  }

  map<R>(f: (value: E) => R): ChainableIterable<R> {
    return this.toChainableIterable().map(f)
  }

  filter(f: (value: E) => boolean): ChainableIterable<E> {
    return this.toChainableIterable().filter(f)
  }

  take(count: number): ChainableIterable<E> {
    return this.toChainableIterable().take(count)
  }

  drop(count: number): ChainableIterable<E> {
    return this.toChainableIterable().drop(count)
  }

  slice(start: number | null, end: number | null): ChainableIterable<E> {
    return this.toChainableIterable().slice(start, end)
  }

  find(f: (value: E) => boolean): E | null {
    return this.toChainableIterable().find(f)
  }

  includes(value: E): boolean {
    return this.toChainableIterable().includes(value)
  }

  any(f: (value: E) => boolean): boolean {
    return this.toChainableIterable().any(f)
  }

  every(f: (value: E) => boolean): boolean {
    return this.toChainableIterable().every(f)
  }

  forEach(f: (value: E) => any): void {
    return this.toChainableIterable().forEach(f)
  }

  forEachWithIndex(f: (value: E, index: number) => any) {
    return this.toChainableIterable().forEachWithIndex(f)
  }

  join(separator?: string): string {
    return this.toChainableIterable().join(separator)
  }

  reduce<T>(f: (acc: T, value: E) => T, initialAcc: T): T {
    return this.toChainableIterable().reduce(f, initialAcc)
  }

  toArray(): Array<E> {
    return this.toChainableIterable().toArray()
  }

  toSet(): Set<E> {
    return this.toChainableIterable().toSet()
  }

  toMap<K, V>(toKey: (value: E) => K, toValue: (value: E) => V): Map<K, V> {
    return this.toChainableIterable().toMap(toKey, toValue)
  }
}
