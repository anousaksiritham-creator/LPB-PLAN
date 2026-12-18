const fs = require("fs");
const esbuild = require("esbuild");
for (const [font, variant] of [
  ["cormorant-garamond", "latin-300-normal"],
  ["cormorant-garamond", "latin-300-italic"],
  ["ibm-plex-mono", "latin-400-normal"],
  ["noto-serif-lao", "lao-400-normal"],
]) {
  fs.copyFileSync(
    "node_modules/@fontsource/" +
      font +
      "/files/" +
      font +
      "-" +
      variant +
      ".woff2",
    "./" + variant + ".woff2",
  );
}
esbuild.buildSync({
  entryPoints: ["app.jsx"],
  bundle: true,
  define: { "import.meta.url": "document.baseURI" },
  minify: true,
  outfile: "./story.js",
});
