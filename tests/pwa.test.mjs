import test from "node:test";import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
const read=(p)=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("manifest installable",()=>{
  const m=JSON.parse(read("manifest.webmanifest"));
  assert.equal(m.name,"Signal Hunt");assert.equal(m.display,"standalone");
  assert.ok(m.icons.some(i=>i.sizes==="192x192"));assert.ok(m.icons.some(i=>i.sizes==="512x512"));
  assert.ok(m.icons.some(i=>i.purpose==="maskable"));
});
test("icons exist",()=>{
  for(const f of ["icon-192.png","icon-512.png","maskable-512.png","apple-touch-icon.png","favicon-32.png","favicon.ico"])
    assert.ok(existsSync(new URL("../"+f,import.meta.url)),f);
});
test("sw precaches versioned shell, skipWaiting/claim",()=>{
  const sw=read("sw.js");
  assert.match(sw,/signal-hunt-20261224-sh00001/);assert.match(sw,/skipWaiting/);
  assert.match(sw,/clients\.claim/);assert.match(sw,/engine\.js\?v=20261224-sh00001/);
});
test("index: tutorial, howto, install, versioned assets",()=>{
  const html=read("index.html");
  assert.match(html,/How to play/);assert.match(html,/Install on your phone/);
  assert.match(html,/id="tutorial"/);assert.match(html,/app\.js\?v=20261224-sh00001/);
  assert.match(html,/apple-touch-icon/);assert.match(html,/manifest\.webmanifest/);
});
test("app: drag preview, window pointerup, daily streak, share",()=>{
  const app=read("src/app.js");
  assert.match(app,/window\.addEventListener\("pointerup"/);
  assert.match(app,/preview\(c\)/);assert.match(app,/daily\.streak/);
  assert.match(app,/navigator\.share/);assert.match(app,/setPointerCapture/);
});
