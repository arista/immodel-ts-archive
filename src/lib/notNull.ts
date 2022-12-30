export function notNull<T>(val: T | null | undefined): T {
  if (val == null) {
    throw new Error(`Unexpected null value`)
  }
  return val
}
