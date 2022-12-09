import {Integer} from "./Integer"
import {ArrayRangeIterator} from "./ArrayRangeIterator"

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

export type SearchRange<SK> = {
  reverse?: boolean
  gt?: SK
  ge?: SK
  lt?: SK
  le?: SK
}

export function searchRangeToArrayIterator<T, SK>(
  range: SearchRange<SK>,
  length: Integer,
  getKey: (ix: Integer) => SK,
  getElem: (ix: Integer) => T,
  compare: SortKeyCompare<SK>
): ArrayRangeIterator<T> {
  const minIx = searchRangeMinIndex(range, length, getKey, compare)
  const maxIx = searchRangeMaxIndex(range, length, getKey, compare)
  if (range.reverse) {
    return new ArrayRangeIterator(length, getElem, maxIx, minIx, true)
  } else {
    return new ArrayRangeIterator(length, getElem, minIx, maxIx, false)
  }
}

function searchRangeMinIndex<T, SK>(
  range: SearchRange<SK>,
  length: Integer,
  getElem: (ix: Integer) => SK,
  compare: SortKeyCompare<SK>
) {
  if (range.gt != undefined && range.ge != undefined) {
    throw new Error(`Do not specify both gt and ge`)
  } else if (range.gt != undefined) {
    const ret = indexOfGT(range.gt, length, getElem, compare)
    return ret == null ? length : ret
  } else if (range.ge != undefined) {
    const ret = indexOfGE(range.ge, length, getElem, compare)
    return ret == null ? length : ret
  } else {
    return null
  }
}

function searchRangeMaxIndex<T, SK>(
  range: SearchRange<SK>,
  length: Integer,
  getElem: (ix: Integer) => SK,
  compare: SortKeyCompare<SK>
) {
  if (range.lt != undefined && range.le != undefined) {
    throw new Error(`Do not specify both lt and le`)
  } else if (range.lt) {
    const ret = indexOfLT(range.lt, length, getElem, compare)
    return ret == null ? -1 : ret
  } else if (range.le != undefined) {
    const ret = indexOfLE(range.le, length, getElem, compare)
    return ret == null ? -1 : ret
  } else {
    return null
  }
}
