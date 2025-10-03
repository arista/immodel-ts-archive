import * as esbuild from 'esbuild'

const builds = [
  { entryPoint: "./src/lib.ts", outfile: "./dist/lib/lib.es.js" },
  { entryPoint: "./src/cli.ts", outfile: "./dist/cli/cli.es.js" },
  { entryPoint: "./test/test.ts", outfile: "./dist/test/test.es.js" },
]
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
