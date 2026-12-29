/** Pack the built plugin into release/<id>-<version>.zip, the one asset of a
 * GitHub release. The names and layout follow LearnHarness's catalog rules:
 * files at the ZIP root, portable names, only root files and assets/. */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const dist = path.join(root, "dist"), release = path.join(root, "release");
const manifest = JSON.parse(fs.readFileSync(path.join(dist, "manifest.json"), "utf8"));
if (!/^\d+\.\d+\.\d+$/.test(manifest.version)) throw new Error(`The manifest version must be x.y.z, not ${manifest.version}.`);
const files = fs.readdirSync(dist, { recursive: true, withFileTypes: true }).filter(entry => !entry.isDirectory())
  .map(entry => {
    const name = path.relative(dist, path.join(entry.parentPath, entry.name)).split(path.sep).join("/");
    if (!entry.isFile()) throw new Error(`Not a regular file: ${name}`);
    if (!name.split("/").every(part => /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(part) && !part.endsWith("."))) throw new Error(`The catalog refuses this file name: ${name}`);
    if (name.includes("/") && !name.startsWith("assets/")) throw new Error(`LearnHarness would not install this file: ${name}`);
    return name;
  }).sort();
for (const name of ["manifest.json", manifest.main, manifest.backend, manifest.styles])
  if (!files.includes(name) || !fs.statSync(path.join(dist, name)).size) throw new Error(`Missing or empty: ${name}`);
fs.mkdirSync(release, { recursive: true });
const output = path.join(release, `${manifest.id}-${manifest.version}.zip`);
fs.rmSync(output, { force: true });
// -X leaves out owner and extended-attribute records.
const result = spawnSync("zip", ["-X", "-q", output, ...files], { cwd: dist, stdio: "inherit" });
if (result.error) throw result.error;
if (result.status !== 0) throw new Error(`zip failed (${result.status}).`);
console.log(`Packed ${files.length} files: ${output}`);
