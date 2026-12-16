import {mkdir,copyFile} from "node:fs/promises";
import {build} from "esbuild";
await mkdir("dist/src",{recursive:true});
await Promise.all([
  copyFile("web-game/index.html","dist/index.html"),
  copyFile("web-game/style.css","dist/style.css")
]);
await build({
  entryPoints:["web-game/src/main.js"],
  outfile:"dist/src/main.js",
  bundle:true,
  format:"esm",
  platform:"browser",
  target:"es2020",
  minify:true,
  legalComments:"eof",
  sourcemap:false
});
console.log("Static web game bundled to dist/");
