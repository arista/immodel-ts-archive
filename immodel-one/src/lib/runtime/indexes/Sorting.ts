import {Integer} from "./Integer"

// Various methods and types used for sorting

export enum SortKeyOrdering {
  KEY1_BEFORE_KEY2,
  KEY1_AFTER_KEY2,
  KEY1_EQUALS_KEY2,
}

export type SortKeyCompare<K> = (key1: K, key2: K) => SortKeyOrdering

export function insertionPoint<K>(
  key: K,
  length: Integer,
  getKey: (ix: Integer) => K,
  compare: SortKeyCompare<K>
): Integer {
  let low = -1
  let high = length
  while (low + 1 < high) {
    const mid = Math.floor((low + high) / 2)
    const midKey = getKey(mid)
    const cmp = compare(key, getKey(mid))
    switch (cmp) {
      case SortKeyOrdering.KEY1_BEFORE_KEY2:
        high = mid
        break
      case SortKeyOrdering.KEY1_AFTER_KEY2:
        low = mid
        break
      case SortKeyOrdering.KEY1_EQUALS_KEY2:
        return mid
    }
  }
  return high
}

export interface FindOrInsertionPointResult {
  found: boolean
  insertionPoint: Integer
}

export function findOrInsertionPoint<K>(
  key: K,
  length: Integer,
  getKey: (ix: Integer) => K,
  compare: SortKeyCompare<K>
): FindOrInsertionPointResult {
  let low = -1
  let high = length
  while (low + 1 < high) {
    const mid = Math.floor((low + high) / 2)
    const midKey = getKey(mid)
    const cmp = compare(key, getKey(mid))
    switch (cmp) {
      case SortKeyOrdering.KEY1_BEFORE_KEY2:
        high = mid
        break
      case SortKeyOrdering.KEY1_AFTER_KEY2:
        low = mid
        break
      case SortKeyOrdering.KEY1_EQUALS_KEY2:
        return {
          found: true,
          insertionPoint: mid,
        }
    }
  }
  return {
    found: false,
    insertionPoint: high,
  }
}

// Returns the index of the first element whose key is greater than
// the given key.  Returns null if there are no such elements.
export function indexOfGT<T, K>(
  key: K,
  length: Integer,
  getKey: (ix: Integer) => K,
  compare: SortKeyCompare<K>
): Integer | null {
  let low = -1
  let high = length
  while (low < high - 1) {
    const mid = Math.floor((low + high) / 2)
    const cmp1 =
      mid > 0 ? compare(key, getKey(mid - 1)) : SortKeyOrdering.KEY1_AFTER_KEY2
    const cmp2 =
      mid < length
        ? compare(key, getKey(mid))
        : SortKeyOrdering.KEY1_BEFORE_KEY2
    if (
      cmp2 == SortKeyOrdering.KEY1_AFTER_KEY2 ||
      cmp2 == SortKeyOrdering.KEY1_EQUALS_KEY2
    ) {
      low = mid
    } else if (cmp1 == SortKeyOrdering.KEY1_BEFORE_KEY2) {
      high = mid
    } else {
      return mid
    }
  }
  return null
}

// Returns the index of the first element whose key is greater than
// or equal to the given key.  Returns null if there are no such
// elements.
export function indexOfGE<T, K>(
  key: K,
  length: Integer,
  getKey: (ix: Integer) => K,
  compare: SortKeyCompare<K>
): Integer | null {
  let low = -1
  let high = length
  while (low < high - 1) {
    const mid = Math.floor((low + high) / 2)
    const cmp1 =
      mid > 0 ? compare(key, getKey(mid - 1)) : SortKeyOrdering.KEY1_AFTER_KEY2
    const cmp2 =
      mid < length
        ? compare(key, getKey(mid))
        : SortKeyOrdering.KEY1_BEFORE_KEY2
    if (cmp2 == SortKeyOrdering.KEY1_AFTER_KEY2) {
      low = mid
    } else if (
      cmp1 == SortKeyOrdering.KEY1_BEFORE_KEY2 ||
      cmp1 == SortKeyOrdering.KEY1_EQUALS_KEY2
    ) {
      high = mid
    } else {
      return mid
    }
  }
  return null
}

// Returns the index of the last element whose key is less than the
// given key.  Returns null if there are no such elements.
export function indexOfLT<T, K>(
  key: K,
  length: Integer,
  getKey: (ix: Integer) => K,
  compare: SortKeyCompare<K>
): Integer | null {
  let low = -1
  let high = length
  while (low < high - 1) {
    const mid = Math.floor((low + high) / 2)
    const cmp1 =
      mid >= 0 ? compare(key, getKey(mid)) : SortKeyOrdering.KEY1_AFTER_KEY2
    const cmp2 =
      mid + 1 < length
        ? compare(key, getKey(mid + 1))
        : SortKeyOrdering.KEY1_BEFORE_KEY2
    if (cmp2 == SortKeyOrdering.KEY1_AFTER_KEY2) {
      low = mid
    } else if (
      cmp1 == SortKeyOrdering.KEY1_BEFORE_KEY2 ||
      cmp1 == SortKeyOrdering.KEY1_EQUALS_KEY2
    ) {
      high = mid
    } else {
      return mid
    }
  }
  return null
}

// Returns the index of the last element whose key is less or equal
// to the given key.  Returns null if there are no such elements.
export function indexOfLE<T, K>(
  key: K,
  length: Integer,
  getKey: (ix: Integer) => K,
  compare: SortKeyCompare<K>
): Integer | null {
  let low = -1
  let high = length
  while (low < high - 1) {
    const mid = Math.floor((low + high) / 2)
    const cmp1 =
      mid >= 0 ? compare(key, getKey(mid)) : SortKeyOrdering.KEY1_AFTER_KEY2
    const cmp2 =
      mid + 1 < length
        ? compare(key, getKey(mid + 1))
        : SortKeyOrdering.KEY1_BEFORE_KEY2
    if (
      cmp2 == SortKeyOrdering.KEY1_AFTER_KEY2 ||
      cmp2 == SortKeyOrdering.KEY1_EQUALS_KEY2
    ) {
      low = mid
    } else if (cmp1 == SortKeyOrdering.KEY1_BEFORE_KEY2) {
      high = mid
    } else {
      return mid
    }
  }
  return null
}

export type CompareFunc<T = any> = (val1: T, val2: T) => SortKeyOrdering
export type CompareFuncOrNull<T = any> = (
  val1: T | null,
  val2: T | null
) => SortKeyOrdering

export function toCompareDescending<
  T = any,
  F extends CompareFunc<T> = CompareFunc<T>,
>(f: F): F {
  return ((val1: T, val2: T) => f(val2, val1)) as any as F
}

export function toCompareAscending<
  T = any,
  F extends CompareFunc<T> = CompareFunc<T>,
>(f: F): F {
  return f as any as F
}

export function toCompareNullFirst<
  T = any,
  F extends CompareFunc<T> = CompareFunc<T>,
>(f: F): CompareFuncOrNull<T> {
  return (val1: T | null, val2: T | null) => {
    if (val1 == null || val2 == null) {
      return compareNullFirst(val1 == null, val2 == null)
    } else {
      return f(val1, val2)
    }
  }
}

export function toCompareNullLast<
  T = any,
  F extends CompareFunc<T> = CompareFunc<T>,
>(f: F): CompareFuncOrNull<T> {
  return (val1: T | null, val2: T | null) => {
    if (val1 == null || val2 == null) {
      return compareNullLast(val1 == null, val2 == null)
    } else {
      return f(val1, val2)
    }
  }
}

export function compareNullFirst(v1Null: boolean, v2Null: boolean) {
  if (v1Null && !v2Null) {
    return SortKeyOrdering.KEY1_BEFORE_KEY2
  } else if (v2Null && !v1Null) {
    return SortKeyOrdering.KEY1_AFTER_KEY2
  } else {
    return SortKeyOrdering.KEY1_EQUALS_KEY2
  }
}

export function compareNullLast(v1Null: boolean, v2Null: boolean) {
  if (v1Null && !v2Null) {
    return SortKeyOrdering.KEY1_AFTER_KEY2
  } else if (v2Null && !v1Null) {
    return SortKeyOrdering.KEY1_BEFORE_KEY2
  } else {
    return SortKeyOrdering.KEY1_EQUALS_KEY2
  }
}

export function compareIntegers(v1: Integer, v2: Integer) {
  if (v1 < v2) {
    return SortKeyOrdering.KEY1_BEFORE_KEY2
  } else if (v1 > v2) {
    return SortKeyOrdering.KEY1_AFTER_KEY2
  } else {
    return SortKeyOrdering.KEY1_EQUALS_KEY2
  }
}

export function compareIntegersNullFirst(
  v1: Integer | null | undefined,
  v2: Integer | null | undefined
) {
  return v1 == null || v2 == null
    ? compareNullFirst(v1 == null, v2 == null)
    : compareIntegers(v1, v2)
}

export function compareIntegersNullLast(
  v1: Integer | null | undefined,
  v2: Integer | null | undefined
) {
  return v1 == null || v2 == null
    ? compareNullLast(v1 == null, v2 == null)
    : compareIntegers(v1, v2)
}

export function compareNumbers(v1: number, v2: number) {
  if (v1 < v2) {
    return SortKeyOrdering.KEY1_BEFORE_KEY2
  } else if (v1 > v2) {
    return SortKeyOrdering.KEY1_AFTER_KEY2
  } else {
    return SortKeyOrdering.KEY1_EQUALS_KEY2
  }
}

export function compareNumbersNullFirst(
  v1: number | null | undefined,
  v2: number | null | undefined
) {
  return v1 == null || v2 == null
    ? compareNullFirst(v1 == null, v2 == null)
    : compareNumbers(v1, v2)
}

export function compareNumbersNullLast(
  v1: number | null | undefined,
  v2: number | null | undefined
) {
  return v1 == null || v2 == null
    ? compareNullLast(v1 == null, v2 == null)
    : compareIntegers(v1, v2)
}

export function compareStrings(v1: String, v2: String) {
  if (v1 < v2) {
    return SortKeyOrdering.KEY1_BEFORE_KEY2
  } else if (v1 > v2) {
    return SortKeyOrdering.KEY1_AFTER_KEY2
  } else {
    return SortKeyOrdering.KEY1_EQUALS_KEY2
  }
}

export function compareStringsNullFirst(
  v1: string | null | undefined,
  v2: string | null | undefined
) {
  return v1 == null || v2 == null
    ? compareNullFirst(v1 == null, v2 == null)
    : compareStrings(v1, v2)
}

export function compareStringsNullLast(
  v1: string | null | undefined,
  v2: string | null | undefined
) {
  return v1 == null || v2 == null
    ? compareNullLast(v1 == null, v2 == null)
    : compareStrings(v1, v2)
}

export function compareDates(v1: Date, v2: Date) {
  if (v1 < v2) {
    return SortKeyOrdering.KEY1_BEFORE_KEY2
  } else if (v1 > v2) {
    return SortKeyOrdering.KEY1_AFTER_KEY2
  } else {
    return SortKeyOrdering.KEY1_EQUALS_KEY2
  }
}

export function compareDatesNullFirst(
  v1: Date | null | undefined,
  v2: Date | null | undefined
) {
  return v1 == null || v2 == null
    ? compareNullFirst(v1 == null, v2 == null)
    : compareDates(v1, v2)
}

export function compareDatesNullLast(
  v1: Date | null | undefined,
  v2: Date | null | undefined
) {
  return v1 == null || v2 == null
    ? compareNullLast(v1 == null, v2 == null)
    : compareDates(v1, v2)
}

export function compareBooleans(v1: boolean, v2: boolean) {
  if (!v1 && v2) {
    return SortKeyOrdering.KEY1_BEFORE_KEY2
  } else if (v1 && !v2) {
    return SortKeyOrdering.KEY1_AFTER_KEY2
  } else {
    return SortKeyOrdering.KEY1_EQUALS_KEY2
  }
}

export function compareBooleansNullFirst(
  v1: boolean | null | undefined,
  v2: boolean | null | undefined
) {
  return v1 == null || v2 == null
    ? compareNullFirst(v1 == null, v2 == null)
    : compareBooleans(v1, v2)
}

export function compareBooleansNullLast(
  v1: boolean | null | undefined,
  v2: boolean | null | undefined
) {
  return v1 == null || v2 == null
    ? compareNullLast(v1 == null, v2 == null)
    : compareBooleans(v1, v2)
}

function toValueTypeStr(v: any): string {
  if (v === null || v === undefined) {
    return "null"
  } else if (Array.isArray(v)) {
    return "array"
  } else if (v instanceof Date) {
    return "Date"
  } else {
    return typeof v
  }
}

function isComparableTypeStr(type: string): boolean {
  return (
    type == "array" ||
    type == "boolean" ||
    type == "number" ||
    type == "string" ||
    type == "Date" ||
    type == "null"
  )
}

function checkComparableTypeStr(type: string) {
  if (!isComparableTypeStr(type)) {
    throw new Error(
      `Unable to compare value of type "${type}" - only arrays, booleans, numbers, strings, Dates, null, and undefined may be compared`
    )
  }
}

// Convenience function for comparing any two values, with some
// opinionated choices for rules:
//
// * only values of type array, boolean, number, string, Date, null, undefined may be sorted
// * values of the same type are compared as normal
// * null and undfined are considered equivalent, and are sorted after all other values
// * arrays are compared element by element
// * values of different types are ordered as array, boolean, number, string, null/undefined
export function compareValues(v1: any, v2: any): SortKeyOrdering {
  const t1 = toValueTypeStr(v1)
  const t2 = toValueTypeStr(v2)
  checkComparableTypeStr(t1)
  checkComparableTypeStr(t2)

  if (t1 !== t2) {
    if (t1 === "null") {
      return SortKeyOrdering.KEY1_AFTER_KEY2
    } else if (t2 === "null") {
      return SortKeyOrdering.KEY1_BEFORE_KEY2
    }
    return compareStrings(t1, t2)
  }
  if (t1 === "array" && t2 === "array") {
    for (let i = 0; i < v1.length && i < v2.length; i++) {
      const cmp = compareValues(v1[i], v2[i])
      if (cmp !== SortKeyOrdering.KEY1_EQUALS_KEY2) {
        return cmp
      }
    }
    if (v1.length < v2.length) {
      return SortKeyOrdering.KEY1_BEFORE_KEY2
    } else if (v2.length < v1.length) {
      return SortKeyOrdering.KEY1_AFTER_KEY2
    } else {
      return SortKeyOrdering.KEY1_EQUALS_KEY2
    }
  }
  if (t1 === "boolean" && t2 === "boolean") {
    return compareBooleans(v1, v2)
  }
  if (t1 === "number" && t2 === "number") {
    return compareNumbers(v1, v2)
  }
  if (t1 === "string" && t2 === "string") {
    return compareStrings(v1, v2)
  }
  if (t1 === "null" && t2 === "null") {
    return SortKeyOrdering.KEY1_EQUALS_KEY2
  }

  throw new Error(
    `Unable to compare value of type "${t1}" against value of type "${t2}"`
  )
}

export function compareValuesNullFirst(v1: any, v2: any): SortKeyOrdering {
  return v1 == null || v2 == null
    ? compareNullFirst(v1 == null, v2 == null)
    : compareValues(v1, v2)
}

export function compareValuesNullLast(v1: any, v2: any): SortKeyOrdering {
  return v1 == null || v2 == null
    ? compareNullLast(v1 == null, v2 == null)
    : compareValues(v1, v2)
}
