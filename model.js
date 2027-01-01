// 所有名称、坐标、流量和供需值均为虚构示例。数量统一使用模拟单位。
(function () {
  "use strict";

  const products = [
    { id: "copper", name: "铜" },
    { id: "wheat", name: "小麦" },
    { id: "coffee", name: "咖啡" },
    { id: "gas", name: "天然气" }
  ];
  const years = [2091, 2092, 2093, 2094, 2095, 2096];
  const regions = [
    { id: "A", name: "云杉湾", lon: -110, lat: 53 },
    { id: "B", name: "红枫原", lon: -90, lat: 33 },
    { id: "C", name: "青藤港", lon: -54, lat: -10 },
    { id: "D", name: "雾岭",   lon: -69, lat: -33 },
    { id: "E", name: "白桦湾", lon: 15, lat: 53 },
    { id: "F", name: "金沙原", lon: 10, lat: 17 },
    { id: "G", name: "晨星港", lon: 27, lat: -23 },
    { id: "H", name: "琥珀岭", lon: 78, lat: 50 },
    { id: "I", name: "月桂湾", lon: 110, lat: 27 },
    { id: "J", name: "珊瑚原", lon: 135, lat: -25 }
  ];

  // local 按 A 到 J 排列，表示本地生产且在当地消费的基数。
  // 每条边的两个字母依次为出发地和目的地。不同商品使用不同的虚构网络。
  const scenarios = {
    copper: {
      local: [97, 225, 118, 106, 209, 87, 133, 171, 202, 129],
      edges: { AB: 86, BD: 31, DC: 76, CA: 42, BE: 58, EF: 39, FC: 55,
               CB: 63, FG: 21, GJ: 72, JI: 97, IH: 44, HF: 23, HE: 87 }
    },
    wheat: {
      local: [221, 194, 147, 176, 207, 122, 111, 208, 182, 101],
      edges: { AC: 69, CD: 39, DB: 71, BA: 91, BC: 47, CE: 58, EF: 95,
               FB: 34, EG: 64, GI: 68, IH: 42, HE: 89, GJ: 25, JI: 77 }
    },
    coffee: {
      local: [52, 91, 103, 72, 94, 89, 86, 47, 61, 43],
      edges: { AB: 25, BC: 31, CD: 52, DA: 23, CF: 39, FG: 37, GC: 44, FE: 69,
               EB: 41, BF: 33, EH: 22, HI: 21, IG: 16, GE: 68, IJ: 24, JH: 28 }
    },
    gas: {
      local: [142, 217, 105, 152, 219, 123, 121, 178, 227, 95],
      edges: { AD: 88, DC: 36, CB: 58, BA: 35, CE: 76, EG: 41, GF: 60,
               FC: 27, BE: 113, FH: 106, HI: 120, IJ: 56, JG: 96, EH: 42 }
    }
  };

  // 以平滑的周期变化和少量增长生成固定的六期样本，不依赖系统时钟或外部数据。
  function vary(base, period, phase) {
    const wave = Math.sin(phase * 1.71 + period * 0.83);
    return Math.round(base * (1 + period * 0.02 + wave * 0.16));
  }

  function snapshot(productId, year) {
    const product = products.findIndex(item => item.id === productId);
    const period = years.indexOf(year);
    if (product < 0 || period < 0) throw new RangeError("请选择示例中的商品与年份");
    const { local, edges } = scenarios[productId];
    const phase = product * 13;
    const rows = regions.map((region, i) => {
      const shared = vary(local[i], period, phase + i);
      return { ...region, production: shared, consumption: shared, exports: 0, imports: 0 };
    });
    const byId = new Map(rows.map(row => [row.id, row]));
    const flows = Object.entries(edges).map(([pair, base], i) => {
      const [from, to] = pair;
      const amount = vary(base, period, phase + i + regions.length);
      // 一笔流量同时增加起点的生产、出口以及终点的进口、消费。
      const origin = byId.get(from), destination = byId.get(to);
      origin.production += amount;
      origin.exports += amount;
      destination.consumption += amount;
      destination.imports += amount;
      return { from, to, amount };
    });
    flows.sort((a, b) => b.amount - a.amount);
    return { rows, flows };
  }

  for (const catalog of [products, regions, years]) {
    catalog.forEach(item => Object.freeze(item));
    Object.freeze(catalog);
  }
  const model = Object.freeze({ products, regions, years, snapshot });
  globalThis.AtlasModel = model;
  if (typeof module === "object" && module.exports) module.exports = model;
})();
