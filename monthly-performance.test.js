const assert = require("node:assert/strict");
const test = require("node:test");
const {
	calculateMonthlyPerformance,
	getHistoricalRequestStartDate,
	getPerformanceWindow,
	needsUnderlyingHistoryFallback,
} = require("./monthly-performance");

function quoteSeries(currency, values) {
	return {
		currency,
		dates: Object.entries(values).map(([date, close]) => ({ date, close })),
	};
}

function transaction(kind, date, symbol, type, quantity) {
	return { kind, date, symbol, type, quantity };
}

test("historical requests include the prior trading session", () => {
	assert.equal(getHistoricalRequestStartDate("2026-08-03"), "2026-07-27");
});

test("uses underlying history when a CEDEAR series starts after its first purchase", () => {
	const transactions = [
		transaction("buy", "2026-06-30", "META", "CEDEAR", 3),
		transaction("buy", "2026-10-08", "META", "CEDEAR", 3),
	];
	assert.equal(needsUnderlyingHistoryFallback("CEDEAR", transactions, quoteSeries("ARS", {
		"2026-10-30": 48400,
	})), true);
	assert.equal(needsUnderlyingHistoryFallback("CEDEAR", transactions, quoteSeries("ARS", {
		"2026-06-29": 36000,
		"2026-10-30": 48400,
	})), false);
	assert.equal(needsUnderlyingHistoryFallback("Accion USA", transactions, quoteSeries("USD", {
		"2026-10-30": 700,
	})), false);
});

test("performance window compounds and resets at the selected year or rolling 12 months", () => {
	const months = [
		{ month: "2025-12", portfolioReturnPct: 10, benchmarkReturnPct: 5 },
		{ month: "2026-01", portfolioReturnPct: 10, benchmarkReturnPct: 5 },
		{ month: "2026-02", portfolioReturnPct: -10, benchmarkReturnPct: 5 },
	];
	const yearWindow = getPerformanceWindow(months, "year", "2026");
	assert.equal(yearWindow.length, 2);
	assert.ok(Math.abs(yearWindow[0].portfolioWindowPct - 10) < 1e-8);
	assert.ok(Math.abs(yearWindow[1].portfolioWindowPct - (-1)) < 1e-8);
	assert.ok(Math.abs(yearWindow[1].benchmarkWindowPct - 10.25) < 1e-8);
	assert.deepEqual(getPerformanceWindow(months).map((month) => month.month), months.map((month) => month.month));
});

test("skips dates before an asset's first quote and resumes calculating later", () => {
	const result = calculateMonthlyPerformance(
		[transaction("buy", "2026-07-30", "META", "Accion USA", 1)],
		[],
		quoteSeries("USD", {
			"2026-07-30": 100,
			"2026-07-31": 101,
			"2026-08-03": 102,
			"2026-08-04": 103,
		}),
		new Map([["META", quoteSeries("USD", { "2026-08-03": 200, "2026-08-04": 220 })]]),
	);

	assert.equal(result.incompleteHistory, true);
	assert.deepEqual(result.incompleteSymbols, ["META"]);
	assert.equal(result.months.length, 1);
	assert.equal(result.months[0].month, "2026-08");
	assert.ok(Math.abs(result.months[0].portfolioReturnPct - 10) < 1e-8);
	assert.ok(Math.abs(result.months[0].benchmarkReturnPct - (103 / 102 - 1) * 100) < 1e-8);
});

test("monthly returns exclude purchases as contributions, even when adding many units after a gain", () => {
	const result = calculateMonthlyPerformance(
		[
			transaction("buy", "2026-01-02", "ABC", "Accion USA", 1),
			transaction("buy", "2026-01-05", "ABC", "Accion USA", 100),
		],
		[],
		quoteSeries("USD", { "2026-01-02": 100, "2026-01-05": 110, "2026-01-06": 121 }),
		new Map([["ABC", quoteSeries("USD", { "2026-01-02": 100, "2026-01-05": 110, "2026-01-06": 121 })]]),
	);

	assert.equal(result.months.length, 1);
	assert.ok(Math.abs(result.months[0].portfolioReturnPct - 21) < 1e-8);
	assert.ok(Math.abs(result.months[0].benchmarkReturnPct - 21) < 1e-8);

	const resultWithTargetPrice = calculateMonthlyPerformance(
		[
			{ ...transaction("buy", "2026-01-02", "ABC", "Accion USA", 1), targetPrice: 0 },
			{ ...transaction("buy", "2026-01-05", "ABC", "Accion USA", 100), targetPrice: 700 },
		],
		[],
		quoteSeries("USD", { "2026-01-02": 100, "2026-01-05": 110, "2026-01-06": 121 }),
		new Map([["ABC", quoteSeries("USD", { "2026-01-02": 100, "2026-01-05": 110, "2026-01-06": 121 })]]),
	);
	assert.deepEqual(resultWithTargetPrice.months, result.months);
});

test("monthly returns exclude sold units and compound across months", () => {
	const result = calculateMonthlyPerformance(
		[
			transaction("buy", "2026-01-02", "ABC", "Accion USA", 2),
			transaction("sell", "2026-02-02", "ABC", "Accion USA", 1),
		],
		[],
		quoteSeries("USD", {
			"2026-01-02": 100,
			"2026-01-30": 110,
			"2026-02-02": 120,
			"2026-02-03": 132,
		}),
		new Map([["ABC", quoteSeries("USD", {
			"2026-01-02": 100,
			"2026-01-30": 110,
			"2026-02-02": 120,
			"2026-02-03": 132,
		})]]),
	);

	assert.equal(result.months.length, 2);
	assert.ok(Math.abs(result.months[0].portfolioReturnPct - 10) < 1e-8);
	assert.ok(Math.abs(result.months[1].portfolioReturnPct - 20) < 1e-8);
	assert.ok(Math.abs(result.months[1].cumulativePortfolioPct - 32) < 1e-8);
});

test("CEDEAR monthly value is converted with the historical MEP", () => {
	const result = calculateMonthlyPerformance(
		[transaction("buy", "2026-01-02", "ABC", "CEDEAR", 1)],
		[
			{ date: "2026-01-02", rate: 1000 },
			{ date: "2026-01-05", rate: 1100 },
		],
		quoteSeries("USD", { "2026-01-02": 100, "2026-01-05": 100 }),
		new Map([["ABC", quoteSeries("ARS", { "2026-01-02": 100000, "2026-01-05": 110000 })]]),
	);

	assert.equal(result.months.length, 1);
	assert.equal(result.months[0].portfolioReturnPct, 0);
});
