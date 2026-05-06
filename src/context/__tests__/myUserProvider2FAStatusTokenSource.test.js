import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(resolve(__dirname, "../MyUserProvider.jsx"), "utf8");
const fetchStart = source.indexOf("const fetch2FAStatus = async");
const refreshStart = source.indexOf("const refresh2FAStatus = async");
assert.notEqual(fetchStart, -1, "fetch2FAStatus should exist");
assert.notEqual(refreshStart, -1, "refresh2FAStatus should exist");
const fetchBlock = source.slice(fetchStart, refreshStart);
const refreshBlock = source.slice(refreshStart, source.indexOf("const updateUser", refreshStart));

assert(
  fetchBlock.includes("const firebaseUser =") &&
    fetchBlock.includes("auth.currentUser") &&
    fetchBlock.includes("if (!firebaseUser)") &&
    fetchBlock.includes("await firebaseUser.getIdToken()"),
  "2FA status refresh should use the live Firebase auth user as the token source",
);

assert(
  !refreshBlock.includes("await fetch2FAStatus(user);") &&
    refreshBlock.includes("await fetch2FAStatus(auth.currentUser);"),
  "refresh2FAStatus must not pass the merged app user into fetch2FAStatus because it may not have getIdToken",
);

console.log("myUserProvider 2FA token source assertions passed");
