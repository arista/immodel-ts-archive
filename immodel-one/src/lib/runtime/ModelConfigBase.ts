export interface ModelConfigBase {
  // Specify these to override property auto-generation behavior
  generateAutoIncrement?: () => number
  generateAutoUuid?: () => string
  generateAutoShortuuid?: () => string
  generateAutoDate?: () => Date
}
