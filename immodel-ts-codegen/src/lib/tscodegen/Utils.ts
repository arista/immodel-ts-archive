export function relativizeFilename(
  baseFilename: string,
  filename: string
): string {
  const baseFilenameParts = baseFilename.split("/")
  const filenameParts = filename.split("/")

  // See how many parts the names have in common
  let common = 0
  while (
    common < baseFilenameParts.length &&
    common < filenameParts.length &&
    baseFilenameParts[common] == filenameParts[common]
  ) {
    common++
  }

  // "../" up to the common parts, or "./" if all the directories are
  // in common
  let ret = ""
  const dotdots = baseFilenameParts.length - common - 1
  if (dotdots == 0) {
    ret += "./"
  } else {
    for (let i = 0; i < dotdots; i++) {
      ret += "../"
    }
  }
  // take the rest
  ret += filenameParts.slice(common).join("/")
  return ret
}

export function removeExtension(name: string): string {
  const lastSlashIx = name.lastIndexOf("/")
  const lastDotIx = name.lastIndexOf(".")
  if (lastDotIx >= 0 && lastDotIx > lastSlashIx) {
    return name.substring(0, lastDotIx)
  } else {
    return name
  }
}
