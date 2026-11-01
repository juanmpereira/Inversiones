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

if (typeof module !== "undefined" && module.exports) {
	module.exports = { getAllocationSnapshot };
}
if (typeof window !== "undefined") {
	window.getAllocationSnapshot = getAllocationSnapshot;
}
