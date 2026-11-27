import { writeFileSync, mkdirSync } from "node:fs";
import { associationDocuments, encoreMobile } from "../src/lib/mobile-config";
const docs = associationDocuments(encoreMobile.appleTeamId, encoreMobile.androidSigningSha256);
mkdirSync("public/.well-known", { recursive: true });
writeFileSync("public/.well-known/apple-app-site-association", JSON.stringify(docs.apple, null, 2));
writeFileSync("public/.well-known/assetlinks.json", JSON.stringify(docs.android, null, 2));
console.log(
  docs.apple.applinks.details.length && docs.android.length
    ? "Association files generated; verify on signed native builds."
    : "Association files deny all associations until the owner supplies real team/signing identifiers.",
);
