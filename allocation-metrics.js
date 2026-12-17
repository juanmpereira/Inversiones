function normalizeAssetName(value) {
	return String(value || "")
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.trim()
		.replace(/\s+/g, " ")
		.toLocaleLowerCase("es");
}

function getAllocationSnapshot(assets, liquidity, excludedAssetNames = []) {
	const excludedAssets = new Set(excludedAssetNames.map(normalizeAssetName));
	const rows = [
		...assets
			.filter((asset) => asset.inAllocation !== undefined
				? asset.inAllocation
				: !asset.isFci && !excludedAssets.has(normalizeAssetName(asset.name)))
			.map((asset) => ({
				symbol: asset.symbol,
				name: asset.name,
				currentValueUsd: Math.max(asset.currentValueUsd, 0),
				isLiquidity: false,
			})),
		...liquidity
			.filter((item) => item.inAllocation)
			.map((item) => ({
				symbol: item.symbol,
				name: item.name,
				currentValueUsd: Math.max(item.currentValueUsd, 0),
				isLiquidity: true,
			})),
	];
	return {
		rows,
		totalUsd: rows.reduce((sum, row) => sum + row.currentValueUsd, 0),
	};
}

function getAllocationChartRows(rows, limit = 20) {
	if (!Number.isInteger(limit) || limit < 1) throw new Error("El límite del gráfico debe ser un entero positivo.");
	const sortedRows = [...rows].sort((a, b) => b.currentValueUsd - a.currentValueUsd);
	const assetRows = sortedRows.filter((row) => !row.isLiquidity);
	if (assetRows.length <= limit) return sortedRows;
	const visibleAssets = assetRows.slice(0, limit);
	const visibleSymbols = new Set(visibleAssets.map((row) => row.symbol));
	const otherRows = assetRows.slice(limit);
	const visibleRows = [
		...sortedRows.filter((row) => row.isLiquidity || visibleSymbols.has(row.symbol)),
	];
	const otherValue = otherRows.reduce((sum, row) => sum + row.currentValueUsd, 0);
	if (otherValue > 0) visibleRows.push({ symbol: "__OTHER__", name: "Otros", currentValueUsd: otherValue });
	return visibleRows.sort((a, b) => b.currentValueUsd - a.currentValueUsd);
}

function calculateUnitsToReachWeight(portfolioValueUsd, currentValueUsd, unitPriceUsd, targetPercent, availableUnits = Infinity) {
	if (![portfolioValueUsd, currentValueUsd, unitPriceUsd, targetPercent].every(Number.isFinite)
		|| portfolioValueUsd <= 0 || currentValueUsd < 0 || unitPriceUsd <= 0 || targetPercent <= 0 || targetPercent >= 100
		|| !Number.isFinite(availableUnits) && availableUnits !== Infinity || availableUnits < 0) {
		throw new Error("Los valores para calcular el objetivo no son válidos.");
	}
	const targetFraction = targetPercent / 100;
	const currentWeight = currentValueUsd / portfolioValueUsd;
	if (Math.abs(currentWeight - targetFraction) < 1e-10) {
		return { action: "hold", units: 0, tradeValueUsd: 0, projectedWeight: currentWeight * 100 };
	}
	if (currentWeight < targetFraction) {
		const exactUnits = ((targetFraction * portfolioValueUsd) - currentValueUsd) / (unitPriceUsd * (1 - targetFraction));
		const units = Math.max(0, Math.ceil(exactUnits - 1e-10));
		const tradeValueUsd = units * unitPriceUsd;
		return {
			action: "buy",
			units,
			tradeValueUsd,
			projectedWeight: ((currentValueUsd + tradeValueUsd) / (portfolioValueUsd + tradeValueUsd)) * 100,
		};
	}
	const exactUnits = (currentValueUsd - (targetFraction * portfolioValueUsd)) / (unitPriceUsd * (1 - targetFraction));
	const requiredUnits = Math.max(0, Math.ceil(exactUnits - 1e-10));
	const units = Math.min(availableUnits, requiredUnits);
	const tradeValueUsd = units * unitPriceUsd;
	return {
		action: "sell",
		units,
		tradeValueUsd,
		limited: units < requiredUnits,
		projectedWeight: tradeValueUsd >= currentValueUsd || tradeValueUsd >= portfolioValueUsd
			? 0
			: ((currentValueUsd - tradeValueUsd) / (portfolioValueUsd - tradeValueUsd)) * 100,
	};
}

function applySimulatedPurchases(rows, purchases, mepRate) {
	if (!Number.isFinite(mepRate) || mepRate <= 0 || !Array.isArray(purchases) || !purchases.length) {
		throw new Error("Las compras simuladas o la cotización MEP no son válidas.");
	}
	const projectedRows = rows.map((row) => ({ ...row }));
	let purchaseValueArs = 0;
	for (const purchase of purchases) {
		if (!/^[A-Z0-9.^=_-]{1,20}$/.test(purchase.symbol)
			|| !Number.isInteger(purchase.quantity) || purchase.quantity <= 0
			|| !Number.isFinite(purchase.priceArs) || purchase.priceArs <= 0) {
			throw new Error("Cada compra debe tener un símbolo válido, unidades enteras y un precio positivo.");
		}
		const valueArs = purchase.quantity * purchase.priceArs;
		const purchaseValueUsd = valueArs / mepRate;
		const existingRow = projectedRows.find((row) => !row.isLiquidity && row.symbol.toUpperCase() === purchase.symbol);
		if (existingRow) existingRow.currentValueUsd += purchaseValueUsd;
		else projectedRows.push({
			symbol: purchase.symbol,
			name: purchase.symbol,
			currentValueUsd: purchaseValueUsd,
			isLiquidity: false,
		});
		purchaseValueArs += valueArs;
	}
	return {
		rows: projectedRows,
		totalUsd: projectedRows.reduce((sum, row) => sum + row.currentValueUsd, 0),
		purchaseValueArs,
	};
}

if (typeof module !== "undefined" && module.exports) {
	module.exports = {
		applySimulatedPurchases,
		calculateUnitsToReachWeight,
		getAllocationChartRows,
		getAllocationSnapshot,
	};
}
if (typeof window !== "undefined") {
	window.applySimulatedPurchases = applySimulatedPurchases;
	window.calculateUnitsToReachWeight = calculateUnitsToReachWeight;
	window.getAllocationChartRows = getAllocationChartRows;
	window.getAllocationSnapshot = getAllocationSnapshot;
}
