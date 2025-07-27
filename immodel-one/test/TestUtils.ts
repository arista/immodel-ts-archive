export function setsEqual<T = any>(
  s1: ToSettable<T>,
  s2: ToSettable<T>
): boolean {
  const ss1 = toSet(s1)
  const ss2 = toSet(s2)
  for (const e of ss1) {
    if (!ss2.has(e)) {
      return false
    }
  }
  for (const e of ss2) {
    if (!ss1.has(e)) {
      return false
    }
  }
  return true
}

export type ToSettable<T> = Set<T> | Iterable<T>

export function toSet<T>(val: ToSettable<T>): Set<T> {
  return val instanceof Set ? val : new Set([...val])
}
