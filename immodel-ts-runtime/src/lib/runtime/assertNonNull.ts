export function assertNonNull<T>(value: T | null | undefined): T {
  if (value == null) {
    throw new Error(`Assertion failed: value not expected to be null`)
  }
  return value
}
