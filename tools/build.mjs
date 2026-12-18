import {mkdir,copyFile,readFile,writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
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
// Use content-derived asset versions on every deployment. An unchanged URL
// allowed a broken main.js to persist in browser caches after its code was fixed.
const [js,css,html]=await Promise.all([
 readFile("dist/src/main.js"),readFile("dist/style.css"),readFile("dist/index.html","utf8")
]);
const digest=data=>createHash("sha256").update(data).digest("hex").slice(0,16);
if(!/\.\/style\.css\?v=[^"]+/.test(html)||!/\.\/src\/main\.js\?v=[^"]+/.test(html))
 throw new Error("Cannot stamp deployment asset cache keys");
const versioned=html
 .replace(/\.\/style\.css\?v=[^"]+/,"./style.css?v="+digest(css))
 .replace(/\.\/src\/main\.js\?v=[^"]+/,"./src/main.js?v="+digest(js));
await writeFile("dist/index.html",versioned,"utf8");
console.log("Static web game bundled to dist/ with content-hashed JS and CSS URLs");
