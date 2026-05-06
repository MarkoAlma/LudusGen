import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const authComponents = [
  "../Enable2FA.jsx",
  "../ResetPassword.jsx",
  "../TwoFactorLogin.jsx",
  "../UpdatePassword.jsx",
];

for (const componentPath of authComponents) {
  const source = readFileSync(resolve(__dirname, componentPath), "utf8");
  assert(
    !source.includes("<style jsx>"),
    `${componentPath} should not pass the non-standard jsx boolean attribute to a DOM style tag`,
  );
}

console.log("auth style tag React DOM assertions passed");
