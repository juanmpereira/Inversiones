function getPerformanceWindow(months, period = "12m", year = "") {
	const selectedMonths = period === "year"
		? months.filter((month) => month.month.startsWith(`${year}-`))
		: months.slice(-12);
	let portfolioFactor = 1;
	let benchmarkFactor = 1;
	return selectedMonths.map((month) => {
		portfolioFactor *= 1 + month.portfolioReturnPct / 100;
		benchmarkFactor *= 1 + month.benchmarkReturnPct / 100;
		return {
			...month,
			portfolioWindowPct: (portfolioFactor - 1) * 100,
			benchmarkWindowPct: (benchmarkFactor - 1) * 100,
		};
	});
}

if (typeof module !== "undefined" && module.exports) {
	module.exports = { getPerformanceWindow };
}
if (typeof window !== "undefined") {
	window.getPerformanceWindow = getPerformanceWindow;
}
