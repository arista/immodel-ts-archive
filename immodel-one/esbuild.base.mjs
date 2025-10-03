import * as esbuild from 'esbuild'

export async function runESBuild(builds) {
  for (const build of builds) {
    await esbuild.build({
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
    })
  }
}
