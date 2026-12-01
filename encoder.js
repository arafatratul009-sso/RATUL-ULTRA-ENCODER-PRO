import JavaScriptObfuscator from "javascript-obfuscator";
import crypto from "node:crypto";

export function encodeHTML(html, mode = "standard") {
  if (typeof html !== "string" || !html.trim()) {
    throw new Error("Invalid HTML input");
  }

  // HTML content is protected using Base64 packaging.
  const encodedHTML = Buffer.from(html, "utf8").toString("base64");

  const loader = `
(function(){
 const data="${encodedHTML}";
 const decoded=atob(data);
 const bytes=Uint8Array.from(decoded,c=>c.charCodeAt(0));
 const html=new TextDecoder().decode(bytes);
 document.open();
 document.write(html);
 document.close();
})();
`;

  const result = JavaScriptObfuscator.obfuscate(loader, {
    compact: true,
    controlFlowFlattening: mode === "heavy",
    controlFlowFlatteningThreshold: mode === "heavy" ? 0.7 : 0,
    stringArray: true,
    stringArrayEncoding: ["base64"],
    stringArrayThreshold: 0.8,
    identifierNamesGenerator: "hexadecimal"
  }).getObfuscatedCode();

  const hash = crypto
    .createHash("sha256")
    .update(html)
    .digest("hex");

  return {
    output: `<!DOCTYPE html><html><head><meta charset="UTF-8"></head><body><script>${result}<\/script></body></html>`,
    integrity: hash,
    mode
  };
}
