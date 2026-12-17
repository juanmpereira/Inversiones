const assert = require("node:assert/strict");
const test = require("node:test");
const {
	applySimulatedPurchases,
	calculateUnitsToReachWeight,
	getAllocationChartRows,
	getAllocationSnapshot,
} = require("./allocation-metrics");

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

test("allocation chart only groups assets beyond the first twenty", () => {
	const twentyRows = Array.from({ length: 20 }, (_, index) => ({
		symbol: `ASSET${index}`,
		name: `ASSET${index}`,
		currentValueUsd: 10,
	}));
	assert.equal(getAllocationChartRows(twentyRows).length, 20);
	const twentyAssetsAndCash = getAllocationChartRows([
		...twentyRows,
		{ symbol: "CASH", name: "Liquidez", currentValueUsd: 5, isLiquidity: true },
	]);
	assert.equal(twentyAssetsAndCash.length, 21);
	assert.equal(twentyAssetsAndCash.some((row) => row.name === "Otros"), false);
	const chartRows = getAllocationChartRows([
		...twentyRows,
		{ symbol: "ASSET20", name: "ASSET20", currentValueUsd: 25 },
		{ symbol: "CASH", name: "Liquidez", currentValueUsd: 5, isLiquidity: true },
	]);
	assert.equal(chartRows.length, 22);
	assert.equal(chartRows.some((row) => row.name === "ASSET20"), true);
	assert.equal(chartRows.some((row) => row.name === "Otros" && row.currentValueUsd === 10), true);
	assert.equal(chartRows.some((row) => row.name === "Liquidez"), true);
});

test("target purchase units account for the portfolio value added by the purchase", () => {
	const target = calculateUnitsToReachWeight(1000, 100, 10, 20);
	assert.equal(target.action, "buy");
	assert.equal(target.units, 13);
	assert.ok(target.projectedWeight >= 20);
	assert.equal(calculateUnitsToReachWeight(1000, 200, 10, 20).action, "hold");
	assert.equal(calculateUnitsToReachWeight(1000, 250, 10, 20).action, "sell");
});

test("target sale units account for the portfolio value removed by the sale", () => {
	const target = calculateUnitsToReachWeight(1000, 450, 10, 40, 50);
	assert.equal(target.action, "sell");
	assert.equal(target.units, 9);
	assert.ok(target.projectedWeight <= 40);
	const limited = calculateUnitsToReachWeight(1000, 450, 10, 40, 5);
	assert.equal(limited.units, 5);
	assert.ok(limited.projectedWeight > 40);
});

test("purchase simulation updates existing assets, adds new assets, and converts ARS to USD", () => {
	const result = applySimulatedPurchases([
		{ symbol: "AAPL", name: "AAPL", currentValueUsd: 500, isLiquidity: false },
		{ symbol: "CASH", name: "Cash", currentValueUsd: 500, isLiquidity: true },
	], [
		{ symbol: "AAPL", quantity: 2, priceArs: 5000 },
		{ symbol: "META", quantity: 1, priceArs: 10000 },
	], 1000);
	assert.equal(result.rows.find((row) => row.symbol === "AAPL").currentValueUsd, 510);
	assert.equal(result.rows.find((row) => row.symbol === "META").currentValueUsd, 10);
	assert.equal(result.totalUsd, 1020);
	assert.equal(result.purchaseValueArs, 20000);
});
