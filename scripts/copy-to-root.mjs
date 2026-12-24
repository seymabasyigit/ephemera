// Puts the finished site (index.html and site/) in the repository root as well, so GitHub Pages
// opens it even when it is set to "Deploy from a branch". Both are generated: edit src/ and public/.
import { cp, rm } from "node:fs/promises";
await rm("site", { recursive: true, force: true });
await cp("dist/site", "site", { recursive: true });
await cp("dist/index.html", "index.html");
console.log("index.html and site/ updated in the repository root");
