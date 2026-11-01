const { getPerformanceWindow } = require("./performance-window");

function getSeriesPriceOnDate(series, date) {
	let low = 0;
	let high = series.dates.length - 1;
	let match = -1;
	while (low <= high) {
		const middle = Math.floor((low + high) / 2);
		if (series.dates[middle].date <= date) {
			match = middle;
			low = middle + 1;
		} else {
			high = middle - 1;
		}
	}
	return match >= 0 ? series.dates[match].close : 0;
}

function findTradingSessionOnOrAfter(dates, date) {
	let low = 0;
	let high = dates.length - 1;
	let match = -1;
	while (low <= high) {
		const middle = Math.floor((low + high) / 2);
		if (dates[middle] >= date) {
			match = middle;
			high = middle - 1;
		} else {
			low = middle + 1;
		}
	}
	return match;
}

function getMepRateForDate(date, history) {
	let low = 0;
	let high = history.length - 1;
	let match = -1;
	while (low <= high) {
		const middle = Math.floor((low + high) / 2);
		if (history[middle].date <= date) {
			match = middle;
			low = middle + 1;
		} else {
			high = middle - 1;
		}
	}
	if (match < 0) return 0;
	const dayDifference = (Date.parse(`${date}T00:00:00Z`) - Date.parse(`${history[match].date}T00:00:00Z`)) / 86400000;
	return dayDifference <= 5 ? history[match].rate : 0;
}

function getHistoricalRequestStartDate(date) {
	const timestamp = Date.parse(`${date}T00:00:00Z`);
	if (!Number.isFinite(timestamp)) throw new Error("La fecha inicial del histórico no es válida.");
	return new Date(timestamp - 7 * 86400000).toISOString().slice(0, 10);
}

function needsUnderlyingHistoryFallback(type, transactions, series) {
	if (!String(type).toLowerCase().includes("cedear")) return false;
	const firstPurchaseDate = transactions
		.filter((transaction) => transaction.kind === "buy")
		.reduce((earliest, transaction) => !earliest || transaction.date < earliest ? transaction.date : earliest, "");
	return Boolean(firstPurchaseDate && (!series.dates.length || series.dates[0].date > firstPurchaseDate));
}

function calculateMonthlyPerformance(transactions, mepHistory, benchmark, seriesBySymbol, truncatedHistory = false) {
	if (!transactions.length) return { months: [], truncatedHistory: false };
	const tradingDates = benchmark.dates.map((item) => item.date);
	if (!tradingDates.length) throw new Error("SPY no tiene sesiones disponibles para el período de la cartera.");

	const transactionsByDate = new Map();
	const initialTransactions = [];
	for (const transaction of transactions) {
		const sessionIndex = findTradingSessionOnOrAfter(tradingDates, transaction.date);
		if (sessionIndex < 0) continue;
		if (sessionIndex === 0 && transaction.date < tradingDates[0]) {
			initialTransactions.push(transaction);
			continue;
		}
		const date = tradingDates[sessionIndex];
		if (!transactionsByDate.has(date)) transactionsByDate.set(date, []);
		transactionsByDate.get(date).push(transaction);
	}

	const holdings = new Map();
	const applyTransaction = (transaction) => {
		const currentQuantity = holdings.get(transaction.symbol) || 0;
		const nextQuantity = transaction.kind === "buy"
			? currentQuantity + transaction.quantity
			: currentQuantity - transaction.quantity;
		if (nextQuantity < -1e-8) {
			throw new Error(`El histórico de ventas de ${transaction.symbol} supera las compras disponibles.`);
		}
		if (nextQuantity <= 1e-8) holdings.delete(transaction.symbol);
		else holdings.set(transaction.symbol, nextQuantity);
	};
	for (const transaction of initialTransactions) applyTransaction(transaction);

	const incompleteSymbols = new Set();
	let incompleteHistory = false;
	const getPortfolioValue = (date) => {
		let value = 0;
		for (const [symbol, quantity] of holdings) {
			const series = seriesBySymbol.get(symbol);
			if (!series) throw new Error(`No hay una serie histórica para ${symbol}.`);
			const price = getSeriesPriceOnDate(series, date);
			if (!price) {
				incompleteHistory = true;
				incompleteSymbols.add(symbol);
				return null;
			}
			const priceUsd = series.currency === "ARS" ? price / getMepRateForDate(date, mepHistory) : price;
			if (!Number.isFinite(priceUsd) || priceUsd <= 0) {
				throw new Error(`No hay MEP válido para calcular el valor de ${symbol} el ${date}.`);
			}
			value += quantity * priceUsd;
		}
		return value;
	};

	let previousPortfolioValue = 0;
	let previousBenchmarkPrice = 0;
	const dailyReturns = [];
	for (const date of tradingDates) {
		const benchmarkPrice = getSeriesPriceOnDate(benchmark, date);
		if (!benchmarkPrice) continue;
		const portfolioValueBeforeTransactions = getPortfolioValue(date);

		const portfolioReturn = portfolioValueBeforeTransactions !== null && previousPortfolioValue > 0
			? (portfolioValueBeforeTransactions / previousPortfolioValue) - 1
			: null;
		const benchmarkReturn = portfolioReturn !== null && previousBenchmarkPrice > 0
			? (benchmarkPrice / previousBenchmarkPrice) - 1
			: null;
		if (portfolioReturn !== null && Number.isFinite(portfolioReturn) && Number.isFinite(benchmarkReturn)) {
			dailyReturns.push({ date, portfolioReturn, benchmarkReturn });
		}
		if (portfolioValueBeforeTransactions === null) incompleteHistory = true;

		for (const transaction of transactionsByDate.get(date) || []) applyTransaction(transaction);

		const portfolioValueAfterTransactions = getPortfolioValue(date);
		if (portfolioValueAfterTransactions === null) incompleteHistory = true;
		previousPortfolioValue = portfolioValueAfterTransactions ?? 0;
		previousBenchmarkPrice = portfolioValueAfterTransactions === null ? 0 : benchmarkPrice;
	}

	const months = new Map();
	for (const daily of dailyReturns) {
		const month = daily.date.slice(0, 7);
		if (!months.has(month)) months.set(month, { portfolioFactor: 1, benchmarkFactor: 1 });
		const monthly = months.get(month);
		monthly.portfolioFactor *= 1 + daily.portfolioReturn;
		monthly.benchmarkFactor *= 1 + daily.benchmarkReturn;
	}

	let cumulativePortfolioFactor = 1;
	let cumulativeBenchmarkFactor = 1;
	const monthlyResults = [...months.entries()].map(([month, values]) => {
		cumulativePortfolioFactor *= values.portfolioFactor;
		cumulativeBenchmarkFactor *= values.benchmarkFactor;
		return {
			month,
			portfolioReturnPct: (values.portfolioFactor - 1) * 100,
			benchmarkReturnPct: (values.benchmarkFactor - 1) * 100,
			cumulativePortfolioPct: (cumulativePortfolioFactor - 1) * 100,
			cumulativeBenchmarkPct: (cumulativeBenchmarkFactor - 1) * 100,
		};
	});
	return { months: monthlyResults, truncatedHistory, incompleteHistory, incompleteSymbols: [...incompleteSymbols] };
}

module.exports = {
	calculateMonthlyPerformance,
	getHistoricalRequestStartDate,
	getPerformanceWindow,
	needsUnderlyingHistoryFallback,
};
