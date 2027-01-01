"use strict";

// 在项目根目录运行 node test.cjs。只读取随附的合成模型。
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const model = require("./model.js");
const { products, regions, years, snapshot } = model;
const sandbox = {};
vm.runInNewContext(fs.readFileSync(require.resolve("./model.js"), "utf8"), sandbox);
assert.equal(globalThis.AtlasModel, model);
assert.deepEqual(years, [2091, 2092, 2093, 2094, 2095, 2096]);
assert.deepEqual(products.map(p => p.id), ["copper", "wheat", "coffee", "gas"]);
assert.equal(regions.map(r => r.id).join(""), "ABCDEFGHIJ");
assert.equal(new Set(regions.map(r => r.name)).size, regions.length);
for (const region of regions) {
  assert.ok(Math.abs(region.lon) <= 180 && Math.abs(region.lat) <= 90);
}
for (const [id, year] of [["copper", 2090], ["wheat", 2097], ["gas", 2093.5],
  ["coffee", "2095"], ["unknown", 2091], ["constructor", 2091], [null, 2091]]) {
  assert.throws(() => snapshot(id, year), RangeError);
}

const sum = (entries, key) => entries.reduce((n, row) => n + row[key], 0);
const positive = x => Number.isSafeInteger(x) && x > 0;
const ids = new Set(regions.map(r => r.id));
const networks = new Set();
const versions = new Set();

for (const { id } of products) {
  const orders = new Set();
  for (const year of years) {
    const sample = snapshot(id, year);
    const { rows, flows } = sample;
    versions.add(JSON.stringify(sample));
    assert.equal(JSON.stringify(sandbox.AtlasModel.snapshot(id, year)), JSON.stringify(sample));
    assert.deepEqual(rows.map(({ id, name, lon, lat }) => ({ id, name, lon, lat })), regions);
    assert.ok(10 <= flows.length && flows.length <= 16);
    const routes = new Set();
    let previous = Infinity;
    for (const { from, to, amount } of flows) {
      assert.ok(ids.has(from) && ids.has(to) && from !== to);
      assert.ok(!routes.has(from + to) && !routes.has(to + from));
      routes.add(from + to);
      assert.ok(positive(amount) && amount <= previous);
      previous = amount;
    }
    networks.add([...routes].sort().join(" "));
    assert.equal(sum(rows, "production"), sum(rows, "consumption"));
    assert.equal(sum(flows, "amount"), sum(rows, "imports"));
    assert.equal(sum(flows, "amount"), sum(rows, "exports"));
    for (const region of rows) {
      const { production, consumption, exports, imports } = region;
      assert.ok([production, consumption, exports, imports].every(positive));
      assert.equal(production + imports, consumption + exports);
      assert.equal(imports, sum(flows.filter(f => f.to === region.id), "amount"));
      assert.equal(exports, sum(flows.filter(f => f.from === region.id), "amount"));
    }
    orders.add([...rows].sort((a,b) => b.production - a.production).map(r => r.id).join(""));
    const copy = snapshot(id, year);
    copy.rows[0].production = 0;
    copy.flows[0].amount = 0;
    assert.deepEqual(snapshot(id, year), sample);
  }
  assert.ok(orders.size > 1, "每种商品在六期中至少有一次生产排名变化");
}
assert.equal(networks.size, products.length);
assert.equal(versions.size, products.length * years.length);
console.log("通过 24 组合成样本检查，含区域平衡、流量守恒、边界、去重、差异性和可重复性。");
