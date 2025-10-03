import * as esbuild from 'esbuild'

export async function runESBuild(builds, watch) {
  watch = true
  for (const build of builds) {
    const config = {
      "entryPoints": [build.entryPoint],
      "bundle": true,
      "outfile": build.outfile,
      "platform": "node",
      "target": "node18",
      "packages": "external",
      "sourcemap": true,
      "format": "esm",
      "logLevel": "info",
      "tsconfigRaw": {
        "compilerOptions": {
          "jsx": "preserve",
          "paths": {},
          "strict": true,
          "target": "esnext"
        }
      },
      "metafile": false
    }
    console.log(`[esbuild] Running initial build`)
    const context = await esbuild.context(config)
    await context.rebuild()
    console.log(`[esbuild] Initial build complete`)
    if (watch) {
      await context.watch()

      return async () => {
        console.log("[esbuild] Cleaning up...")
        await context.dispose()
      }
    }
    else {
      await context.dispose()
    }
  }
}
