function parseOperationNumber(value) {
	if (typeof value === "number") return Number.isFinite(value) ? value : 0;
	if (value === null || value === undefined || value === "") return 0;
	let text = String(value).trim().replace(/\s/g, "").replace(/%$/, "");
	const comma = text.lastIndexOf(",");
	const dot = text.lastIndexOf(".");
	if (comma >= 0 && dot >= 0) {
		text = comma > dot ? text.replace(/\./g, "").replace(",", ".") : text.replace(/,/g, "");
	} else if (comma >= 0) {
		text = text.replace(",", ".");
	}
	const number = Number(text);
	return Number.isFinite(number) ? number : 0;
}

function normalizeOperationDate(value) {
	const text = String(value || "").trim();
	const match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
	if (!match) return "";
	const date = new Date(`${text}T00:00:00Z`);
	return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text ? text : "";
}

function validateOperationBody(body, today = new Date().toISOString().slice(0, 10)) {
	const kind = body.kind === "buy" || body.kind === "sell" ? body.kind : "";
	const date = normalizeOperationDate(body.date);
	const symbol = String(body.symbol || "").trim().toUpperCase();
	const quantity = parseOperationNumber(body.quantity);
	const unitPrice = parseOperationNumber(body.unitPrice);
	const targetPriceInput = String(body.targetPrice ?? "").trim();
	const targetPrice = targetPriceInput ? parseOperationNumber(body.targetPrice) : 0;
	const instrumentType = String(body.instrumentType || "").trim();

	if (!kind) throw new Error("Elegí si querés registrar una compra o una venta.");
	if (!date) throw new Error("Ingresá una fecha válida en formato AAAA-MM-DD.");
	if (date > today) throw new Error("La fecha de la operación no puede estar en el futuro.");
	if (!/^[A-Z0-9.^_-]{1,20}$/.test(symbol)) throw new Error("Ingresá un símbolo válido.");
	if (!Number.isFinite(quantity) || quantity <= 0) throw new Error("La cantidad debe ser mayor que cero.");
	if (!Number.isFinite(unitPrice) || unitPrice <= 0) throw new Error("El precio unitario debe ser mayor que cero.");
	if (targetPriceInput && (!Number.isFinite(targetPrice) || targetPrice <= 0)) {
		throw new Error("El precio objetivo debe ser mayor que cero o quedar vacío.");
	}
	if (kind === "buy" && !["CEDEAR", "Acción EEUU"].includes(instrumentType)) {
		throw new Error("Elegí CEDEAR o Acción EEUU para la compra.");
	}

	return { kind, date, symbol, quantity, unitPrice, targetPrice, instrumentType };
}

function parseStoredTargetPrice(value, symbol) {
	const text = String(value ?? "").trim();
	if (!text) return { targetPrice: 0, warning: "" };
	const targetPrice = parseOperationNumber(value);
	if (targetPrice <= 0) {
		return { targetPrice: 0, warning: `El precio objetivo de ${symbol} no es válido y se ignoró.` };
	}
	return { targetPrice, warning: "" };
}

function buildOperationRow(columns, values, sheetName) {
	const row = Array(columns.length).fill("");
	for (const [name, value, required = true] of values) {
		const normalizedName = String(name).normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
		const index = columns.indexOf(normalizedName);
		if (index < 0) {
			if (required) throw new Error(`Falta la columna «${name}» en la pestaña «${sheetName}».`);
			continue;
		}
		row[index] = value;
	}
	return row;
}

function getNextDataRowNumber(rows, headerRowIndex, transactionColumns) {
	let lastTransactionRowNumber = headerRowIndex + 1;
	for (let index = headerRowIndex + 1; index < rows.length; index += 1) {
		if (transactionColumns.every((column) => {
			const value = rows[index][column];
			return value !== null && value !== undefined && !(typeof value === "string" && !value.trim());
		})) {
			lastTransactionRowNumber = index + 1;
		}
	}
	return lastTransactionRowNumber + 1;
}

module.exports = { buildOperationRow, getNextDataRowNumber, parseStoredTargetPrice, validateOperationBody };
