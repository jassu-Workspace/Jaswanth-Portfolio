// Fails the build if private application files reach the public output.
import { readdirSync } from "node:fs";

const leaked = readdirSync("out", { recursive: true }).filter((file) => /interpol|credential/i.test(String(file)));
if (leaked.length) {
  console.error("Private files in out/:", leaked.join(", "));
  process.exit(1);
}
console.log("out/ has no private files.");
