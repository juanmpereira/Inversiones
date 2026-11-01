const assert = require("node:assert/strict");
const test = require("node:test");
const {
	buildOperationRow,
	getNextDataRowNumber,
	parseStoredTargetPrice,
	validateOperationBody,
} = require("./transaction-operations");

test("validates and normalizes a CEDEAR purchase", () => {
	const operation = validateOperationBody({
		kind: "buy",
		date: "2026-10-30",
		symbol: "spy",
		instrumentType: "CEDEAR",
		quantity: "2",
		unitPrice: "12345.50",
		targetPrice: "700",
	}, "2026-11-01");

	assert.deepEqual(operation, {
		kind: "buy",
		date: "2026-10-30",
		symbol: "SPY",
		quantity: 2,
		unitPrice: 12345.5,
		targetPrice: 700,
		instrumentType: "CEDEAR",
	});
});

test("rejects future dates, formula symbols, and non-positive prices", () => {
	assert.throws(() => validateOperationBody({
		kind: "buy", date: "2026-11-02", symbol: "AAPL", instrumentType: "Acción EEUU", quantity: 1, unitPrice: 10,
	}, "2026-11-01"), /no puede estar en el futuro/);
	assert.throws(() => validateOperationBody({
		kind: "buy", date: "2026-11-01", symbol: "=A1", instrumentType: "Acción EEUU", quantity: 1, unitPrice: 10,
	}, "2026-11-01"), /símbolo válido/);
	assert.throws(() => validateOperationBody({
		kind: "sell", date: "2026-11-01", symbol: "AAPL", quantity: 1, unitPrice: 0,
	}, "2026-11-01"), /mayor que cero/);
});

test("writes optional purchase price target only when the sheet has that header", () => {
	const values = [
		["Fecha", "2026-10-30"],
		["Simbolo", "SPY"],
		["Tipo", "CEDEAR"],
		["Cantidad", 2],
		["Moneda", "ARS"],
		["Precio unitario", 12345],
		["Mep", 1500],
		["Precio objetivo", 700, false],
	];
	const fullHeader = ["fecha", "simbolo", "tipo", "cantidad", "moneda", "precio unitario", "mep", "precio objetivo"];
	const oldHeader = fullHeader.slice(0, 7);

	assert.deepEqual(buildOperationRow(fullHeader, values, "Compras"), ["2026-10-30", "SPY", "CEDEAR", 2, "ARS", 12345, 1500, 700]);
	assert.deepEqual(buildOperationRow(oldHeader, values, "Compras"), ["2026-10-30", "SPY", "CEDEAR", 2, "ARS", 12345, 1500]);
	assert.throws(() => buildOperationRow(oldHeader, [["Comisión", 10]], "Ventas"), /Falta la columna/);
});

test("maps a sale into the existing Ventas columns", () => {
	const headers = ["Fecha", "Simbolo", "Cantidad", "Moneda", "Precio Unitario", "Mep"];
	const values = [
		["Fecha", "2026-10-30"],
		["Simbolo", "AAPL"],
		["Cantidad", 2],
		["Moneda", "ARS"],
		["Precio Unitario", 12345],
		["Mep", 1500],
	];
	assert.deepEqual(buildOperationRow(headers.map((header) => header.toLowerCase()), values, "Ventas"), [
		"2026-10-30", "AAPL", 2, "ARS", 12345, 1500,
	]);
});

test("appends XLSX operations after the last populated row, ignoring formatted blanks", () => {
	const rows = [
		["Fecha", "Simbolo", "Cantidad"],
		["2026-08-27", "IBIT", 39],
		["2026-09-15", "META", 1],
		[],
		["", null, undefined],
		...Array.from({ length: 10 }, () => ["", null, undefined]),
		["Caja", "1000?"],
		["Banco"],
		["Objetivos", "Precio aprox"],
	];
	assert.equal(getNextDataRowNumber(rows, 0, [0, 1, 2]), 4);
	assert.equal(getNextDataRowNumber([], 0, [0, 1, 2]), 2);
});

test("ignores an invalid optional price target without blocking portfolio reads", () => {
	assert.deepEqual(parseStoredTargetPrice("", "AAPL"), { targetPrice: 0, warning: "" });
	assert.deepEqual(parseStoredTargetPrice("no es un precio", "APPL"), {
		targetPrice: 0,
		warning: "El precio objetivo de APPL no es válido y se ignoró.",
	});
	assert.deepEqual(parseStoredTargetPrice("700", "AAPL"), { targetPrice: 700, warning: "" });
});
