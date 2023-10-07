export function relativizeModName(
  baseModName: string,
  modName: string
): string {
  const baseModNameParts = baseModName.split("::")
  const modNameParts = modName.split("::")

  // See how many parts the names have in common
  let common = 0
  while (
    common < baseModNameParts.length &&
    common < modNameParts.length &&
    baseModNameParts[common] == modNameParts[common]
  ) {
    common++
  }

  // If there's nothing in common, assume it's an external module
  if (common === 0) {
    return modName
  } else {
    // "../" up to the common parts, or "./" if all the directories are
    // in common
    let ret = "super::"
    const dotdots = baseModNameParts.length - common - 1
    if (dotdots == 0) {
      ret += ""
    } else {
      for (let i = 0; i < dotdots; i++) {
        ret += "super::"
      }
    }
    // take the rest
    ret += modNameParts.slice(common).join("::")
    return ret
  }
}
