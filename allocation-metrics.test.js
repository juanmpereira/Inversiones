const assert = require("node:assert/strict");
const test = require("node:test");
const { getAllocationSnapshot } = require("./allocation-metrics");

test("allocation weights share the same included assets and cash rows", () => {
	const assets = [
		{ symbol: "AAPL", name: "AAPL", currentValueUsd: 600, isFci: false },
		{ symbol: "FCI", name: "FCI", currentValueUsd: 300, isFci: true },
		{ symbol: "BLATAM", name: "Blatam", currentValueUsd: 200, isFci: false },
	];
	const liquidity = [
		{ symbol: "ARS Liquidez", name: "ARS Liquidez", currentValueUsd: 200, inAllocation: true },
		{ symbol: "USD Reserva", name: "USD Reserva", currentValueUsd: 100, inAllocation: false },
	];

	const snapshot = getAllocationSnapshot(assets, liquidity, ["blatam", "binome t-bill"]);
	assert.equal(snapshot.totalUsd, 800);
	assert.deepEqual(snapshot.rows.map((row) => [row.symbol, row.currentValueUsd, row.isLiquidity]), [
		["AAPL", 600, false],
		["ARS Liquidez", 200, true],
	]);
	const assetWeight = snapshot.rows.find((row) => row.symbol === "AAPL").currentValueUsd / snapshot.totalUsd * 100;
	assert.equal(assetWeight, 75);
});

test("explicit allocation inclusion takes precedence over asset category", () => {
	const snapshot = getAllocationSnapshot([
		{ symbol: "SPECIAL", name: "Special", currentValueUsd: 50, isFci: true, inAllocation: true },
		{ symbol: "EXCLUDED", name: "Excluded", currentValueUsd: 50, inAllocation: false },
	], []);
	assert.equal(snapshot.totalUsd, 50);
	assert.deepEqual(snapshot.rows.map((row) => row.symbol), ["SPECIAL"]);
});
