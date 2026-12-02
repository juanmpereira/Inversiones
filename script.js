const COLORS = ["#5977b5", "#52a886", "#e2aa55", "#8d78bd", "#de7e83", "#56a7b4", "#71849e", "#9bb478"];
const EXCLUDED_ALLOCATION_ASSETS = new Set(["blatam", "binome t-bill"]);
const LIQUIDITY_TARGET_SYMBOL = "__LIQUIDITY__";
const MAX_MONTHLY_HISTORY_LABEL = "10 años";
const moneyFormatter = new Intl.NumberFormat("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const numberFormatter = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 4 });
const percentageFormatter = new Intl.NumberFormat("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const elements = {
	authScreen: document.querySelector("#auth-screen"),
	setupScreen: document.querySelector("#setup-screen"),
	dashboard: document.querySelector("#dashboard"),
	homeView: document.querySelector("#home-view"),
	portfolioView: document.querySelector("#portfolio-view"),
	operationsView: document.querySelector("#operations-view"),
	homeNav: document.querySelector("#home-nav"),
	portfolioNav: document.querySelector("#portfolio-nav"),
	operationsNav: document.querySelector("#operations-nav"),
	targetsNav: document.querySelector("#targets-nav"),
	performanceNav: document.querySelector("#performance-nav"),
	allocationTargetView: document.querySelector("#allocation-target-view"),
	performanceView: document.querySelector("#performance-view"),
	pageEyebrow: document.querySelector("#page-eyebrow"),
	pageTitle: document.querySelector("#page-title"),
	pageSubtitle: document.querySelector("#page-subtitle"),
	loginTab: document.querySelector("#login-tab"),
	registerTab: document.querySelector("#register-tab"),
	loginForm: document.querySelector("#login-form"),
	registerForm: document.querySelector("#register-form"),
	authMessage: document.querySelector("#auth-message"),
	setupMessage: document.querySelector("#setup-message"),
	setupForm: document.querySelector("#setup-form"),
	sheetLink: document.querySelector("#sheet-link"),
	serviceAccountEmail: document.querySelector("#service-account-email"),
	copyServiceEmail: document.querySelector("#copy-service-email"),
	setupLogout: document.querySelector("#setup-logout"),
	dashboardLogout: document.querySelector("#dashboard-logout"),
	signedInUser: document.querySelector("#signed-in-user"),
	refresh: document.querySelector("#refresh-button"),
	updated: document.querySelector("#last-updated"),
	notice: document.querySelector("#notice"),
	totalCurrent: document.querySelector("#total-current"),
	currentInvestmentsValue: document.querySelector("#current-investments-value"),
	openInvestmentsDetail: document.querySelector("#open-investments-detail"),
	cumulativeGain: document.querySelector("#cumulative-gain"),
	cumulativeGainTooltip: document.querySelector("#cumulative-gain-tooltip"),
	holdingsCount: document.querySelector("#holdings-count"),
	priceTargetAlerts: document.querySelector("#price-target-alerts"),
	priceTargetAlertList: document.querySelector("#price-target-alert-list"),
	bestPerformer: document.querySelector("#best-performer"),
	bestPerformerFoot: document.querySelector("#best-performer-foot"),
	allocationChart: document.querySelector("#allocation-chart"),
	allocationCount: document.querySelector("#allocation-count"),
	allocationLegend: document.querySelector("#allocation-legend"),
	allocationTargetsBody: document.querySelector("#allocation-targets-body"),
	targetPortfolioValue: document.querySelector("#target-portfolio-value"),
	targetPercentTotal: document.querySelector("#target-percent-total"),
	targetPercentRemaining: document.querySelector("#target-percent-remaining"),
	targetPercentRemainingLabel: document.querySelector("#target-percent-remaining-label"),
	performancePeriodTag: document.querySelector("#performance-period-tag"),
	performanceStatus: document.querySelector("#performance-status"),
	performancePeriodSelect: document.querySelector("#performance-period-select"),
	performanceYearLabel: document.querySelector("#performance-year-label"),
	performanceYearSelect: document.querySelector("#performance-year-select"),
	monthlyPerformanceChart: document.querySelector("#monthly-performance-chart"),
	monthlyReturnsChart: document.querySelector("#monthly-returns-chart"),
	movementDialog: document.querySelector("#movement-dialog"),
	closeMovementDialog: document.querySelector("#close-movement-dialog"),
	movementMonthTitle: document.querySelector("#movement-month-title"),
	movementSummaryTag: document.querySelector("#movement-summary-tag"),
	movementSummary: document.querySelector("#movement-summary"),
	transactionForm: document.querySelector("#transaction-form"),
	transactionKind: document.querySelector("#transaction-kind"),
	transactionDate: document.querySelector("#transaction-date"),
	transactionSymbolInput: document.querySelector("#transaction-symbol-input"),
	transactionSymbolSelect: document.querySelector("#transaction-symbol-select"),
	transactionInstrumentLabel: document.querySelector("#transaction-instrument-label"),
	transactionInstrumentType: document.querySelector("#transaction-instrument-type"),
	transactionCurrencyNote: document.querySelector("#transaction-currency-note"),
	transactionQuantity: document.querySelector("#transaction-quantity"),
	transactionUnitPrice: document.querySelector("#transaction-unit-price"),
	transactionTargetField: document.querySelector("#transaction-target-field"),
	transactionTargetPrice: document.querySelector("#transaction-target-price"),
	transactionSubmit: document.querySelector("#transaction-submit"),
	transactionStatus: document.querySelector("#transaction-status"),
	targetStatus: document.querySelector("#target-status"),
	saveTargets: document.querySelector("#save-targets-button"),
	calculateTargets: document.querySelector("#calculate-targets-button"),
	targetAddForm: document.querySelector("#target-add-form"),
	targetSymbolInput: document.querySelector("#target-symbol-input"),
	targetInstrumentType: document.querySelector("#target-instrument-type"),
	addTargetAssetButton: document.querySelector("#add-target-asset-button"),
	positionsBody: document.querySelector("#positions-body"),
	liquidityPanel: document.querySelector("#liquidity-panel"),
	liquidityCount: document.querySelector("#liquidity-count"),
	liquidityBody: document.querySelector("#liquidity-body"),
	companyBody: document.querySelector("#company-body"),
	companyPanel: document.querySelector("#company-panel"),
	salesBody: document.querySelector("#sales-body"),
	salesTotalTag: document.querySelector("#sales-total-tag"),
	salesPanel: document.querySelector("#sales-panel"),
};

let allocationTargets = [];
let allocationRows = [];
let allocationTotalUsd = 0;
let allocationMep = 0;
let allocationPortfolioAssets = [];
let allocationPortfolioLiquidity = [];
const allocationQuoteCache = new Map();
let targetQuoteRequestSequence = 0;
let monthlyPerformanceLoaded = false;
let monthlyPerformanceRequestId = 0;
let monthlyPerformancePayload = null;
let selectedMovementMonth = "";
let portfolioTransactions = [];

function parseNumber(value) {
	if (typeof value === "number") return Number.isFinite(value) ? value : 0;
	if (value === null || value === undefined || value === "") return 0;

	let text = String(value).trim().replace(/\s/g, "").replace(/%$/, "");
	if (!text) return 0;

	const comma = text.lastIndexOf(",");
	const dot = text.lastIndexOf(".");
	if (comma >= 0 && dot >= 0) {
		text = comma > dot ? text.replace(/\./g, "").replace(",", ".") : text.replace(/,/g, "");
	} else if (comma >= 0) {
		text = text.replace(",", ".");
	}

	const parsed = Number(text);
	return Number.isFinite(parsed) ? parsed : 0;
}

function normalizeHeader(value) {
	return String(value || "")
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.trim()
		.toLowerCase();
}

function normalizeAsset(value) {
	return String(value || "").trim().replace(/\s+/g, " ");
}

function isExcludedFromAllocation(asset) {
	if (asset.inAllocation !== undefined) return !asset.inAllocation;
	return asset.isFci || EXCLUDED_ALLOCATION_ASSETS.has(normalizeAsset(asset.name).toLocaleLowerCase("es"));
}

function formatUSD(value) {
	return `US$ ${moneyFormatter.format(value)}`;
}

function formatARS(value) {
	return `ARS ${moneyFormatter.format(value)}`;
}

function formatMoney(value) {
	return formatUSD(value);
}

function formatQuotePrice(value, currency) {
	return currency === "ARS" ? formatARS(value) : formatUSD(value);
}

function roundMoney(value) {
	return Math.round((value + Number.EPSILON) * 100) / 100;
}

function formatPercent(value) {
	return `${percentageFormatter.format(value)}%`;
}

function escapeHtml(value) {
	return String(value).replace(/[&<>"']/g, (character) => ({
		"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
	})[character]);
}

function applySignClass(element, value) {
	element.classList.toggle("positive", value > 0);
	element.classList.toggle("negative", value < 0);
}

function showScreen(screen) {
	elements.authScreen.hidden = screen !== "auth";
	elements.setupScreen.hidden = screen !== "setup";
	elements.dashboard.hidden = screen !== "dashboard";
	if (screen === "dashboard") setDashboardView("home", false);
}

function setDashboardView(view, scroll = true) {
	const isHome = view === "home";
	const isPortfolio = view === "portfolio";
	const isOperations = view === "operations";
	const isTargets = view === "targets";
	const isPerformance = view === "performance";
	elements.homeView.hidden = !isHome;
	elements.portfolioView.hidden = !isPortfolio;
	elements.operationsView.hidden = !isOperations;
	elements.allocationTargetView.hidden = !isTargets;
	elements.performanceView.hidden = !isPerformance;
	elements.homeNav.classList.toggle("active", isHome);
	elements.portfolioNav.classList.toggle("active", isPortfolio);
	elements.operationsNav.classList.toggle("active", isOperations);
	elements.targetsNav.classList.toggle("active", isTargets);
	elements.performanceNav.classList.toggle("active", isPerformance);
	if (isHome) {
		elements.homeNav.setAttribute("aria-current", "page");
		elements.portfolioNav.removeAttribute("aria-current");
		elements.operationsNav.removeAttribute("aria-current");
		elements.targetsNav.removeAttribute("aria-current");
		elements.performanceNav.removeAttribute("aria-current");
		elements.pageEyebrow.textContent = "TU RESUMEN FINANCIERO";
		elements.pageTitle.textContent = "Inicio";
		elements.pageSubtitle.textContent = "Una mirada clara a tus inversiones y su evolución.";
	} else if (isPortfolio) {
		elements.portfolioNav.setAttribute("aria-current", "page");
		elements.homeNav.removeAttribute("aria-current");
		elements.operationsNav.removeAttribute("aria-current");
		elements.targetsNav.removeAttribute("aria-current");
		elements.performanceNav.removeAttribute("aria-current");
		elements.pageEyebrow.textContent = "TUS POSICIONES";
		elements.pageTitle.textContent = "Mi cartera";
		elements.pageSubtitle.textContent = "Posiciones abiertas, liquidez y operaciones realizadas.";
	} else if (isOperations) {
		elements.operationsNav.setAttribute("aria-current", "page");
		elements.homeNav.removeAttribute("aria-current");
		elements.portfolioNav.removeAttribute("aria-current");
		elements.targetsNav.removeAttribute("aria-current");
		elements.performanceNav.removeAttribute("aria-current");
		elements.pageEyebrow.textContent = "REGISTRO DE OPERACIONES";
		elements.pageTitle.textContent = "Operaciones";
		elements.pageSubtitle.textContent = "Cargá una compra o una venta en tu archivo conectado.";
	} else if (isTargets) {
		elements.targetsNav.setAttribute("aria-current", "page");
		elements.homeNav.removeAttribute("aria-current");
		elements.portfolioNav.removeAttribute("aria-current");
		elements.operationsNav.removeAttribute("aria-current");
		elements.performanceNav.removeAttribute("aria-current");
		elements.pageEyebrow.textContent = "REBALANCEO INFORMATIVO";
		elements.pageTitle.textContent = "Composición objetivo";
		elements.pageSubtitle.textContent = "Compará tu distribución actual con la que querés alcanzar.";
	} else {
		elements.performanceNav.setAttribute("aria-current", "page");
		elements.homeNav.removeAttribute("aria-current");
		elements.portfolioNav.removeAttribute("aria-current");
		elements.operationsNav.removeAttribute("aria-current");
		elements.targetsNav.removeAttribute("aria-current");
		elements.pageEyebrow.textContent = "EVOLUCIÓN MENSUAL";
		elements.pageTitle.textContent = "Rendimiento mensual";
		elements.pageSubtitle.textContent = "Compará el desempeño de tus posiciones con el S&P 500.";
	}
	if (scroll) window.scrollTo({ top: 0, behavior: "smooth" });
}

function showMessage(element, message) {
	element.textContent = message;
	element.classList.toggle("hidden", !message);
}

function setAuthMode(mode) {
	const isLogin = mode === "login";
	elements.loginForm.hidden = !isLogin;
	elements.registerForm.hidden = isLogin;
	elements.loginTab.classList.toggle("active", isLogin);
	elements.registerTab.classList.toggle("active", !isLogin);
	elements.loginTab.setAttribute("aria-selected", String(isLogin));
	elements.registerTab.setAttribute("aria-selected", String(!isLogin));
	showMessage(elements.authMessage, "");
}

async function requestJson(url, options = {}) {
	const response = await fetch(url, {
		credentials: "same-origin",
		...options,
		headers: { "Content-Type": "application/json", ...(options.headers || {}) },
	});
	const payload = await response.json();
	if (!response.ok) throw new Error(payload.error || "No se pudo completar la solicitud.");
	return payload;
}

async function showSetup(username) {
	showScreen("setup");
	elements.signedInUser.textContent = username || "";
	showMessage(elements.setupMessage, "");
	try {
		const config = await requestJson("/api/config");
		elements.serviceAccountEmail.textContent = config.serviceAccountEmail || "No está configurada en el servidor";
	} catch (error) {
		elements.serviceAccountEmail.textContent = error.message;
	}
}

async function handleAuthSubmit(event, endpoint) {
	event.preventDefault();
	const form = event.currentTarget;
	const submit = form.querySelector("button[type='submit']");
	const formData = new FormData(form);
	submit.disabled = true;
	showMessage(elements.authMessage, "");

	try {
		const result = await requestJson(endpoint, {
			method: "POST",
			body: JSON.stringify({ username: formData.get("username"), password: formData.get("password") }),
		});
		if (result.needsSetup) {
			await showSetup(result.username);
		} else {
			showScreen("dashboard");
			elements.signedInUser.textContent = result.username;
			await loadPortfolio();
		}
	} catch (error) {
		showMessage(elements.authMessage, error.message);
	} finally {
		submit.disabled = false;
	}
}

async function initializeApp() {
	showScreen("auth");
	try {
		const session = await requestJson("/api/session");
		if (!session.authenticated) return;
		if (session.needsSetup) {
			await showSetup(session.username);
			return;
		}
		elements.signedInUser.textContent = session.username;
		showScreen("dashboard");
		await loadPortfolio();
	} catch (error) {
		showMessage(elements.authMessage, error.message);
	}
}

async function logout() {
	try {
		await requestJson("/api/logout", { method: "POST", body: "{}" });
	} finally {
		elements.loginForm.reset();
		elements.registerForm.reset();
		setAuthMode("login");
		showScreen("auth");
	}
}

function renderSummary(assets, sales, liquidity, companyShares) {
	const totalInvestedUsd = roundMoney(assets.reduce((sum, asset) => sum + asset.costUsd, 0));
	const currentInvestmentsUsd = roundMoney(assets.reduce((sum, asset) => sum + asset.currentValueUsd, 0));
	const totalCurrentUsd = roundMoney(
		assets.reduce((sum, asset) => sum + asset.currentValueUsd, 0) +
		liquidity.reduce((sum, item) => sum + item.currentValueUsd, 0) +
		companyShares.reduce((sum, share) => sum + share.currentValueUsd, 0),
	);
	const totalCurrentArs = roundMoney(
		assets.reduce((sum, asset) => sum + asset.currentValueArs, 0) +
		liquidity.reduce((sum, item) => sum + item.currentValueArs, 0) +
		companyShares.reduce((sum, share) => sum + share.currentValueArs, 0),
	);
	const unrealizedUsd = roundMoney(assets.reduce((sum, asset) => sum + asset.gainUsd, 0));
	const unrealizedArs = roundMoney(assets.reduce((sum, asset) => sum + asset.gainArs, 0));
	const realizedUsd = roundMoney(sales.reduce((sum, sale) => sum + sale.gainUsd, 0));
	const realizedArs = roundMoney(sales.reduce((sum, sale) => sum + sale.gainArs, 0));
	const cumulativeUsd = roundMoney(unrealizedUsd + realizedUsd);
	const cumulativeArs = roundMoney(unrealizedArs + realizedArs);
	const bestReturn = assets.filter((asset) => asset.costUsd > 0 && !asset.isFci).sort((a, b) => b.returnPct - a.returnPct)[0];
	renderPriceTargetAlerts(assets);

	elements.totalCurrent.textContent = formatUSD(totalCurrentUsd);
	elements.holdingsCount.textContent = `${formatARS(totalCurrentArs)} · inversiones, efectivo y empresa`;
	elements.currentInvestmentsValue.textContent = formatUSD(currentInvestmentsUsd);
	const unrealizedSign = unrealizedUsd >= 0 ? "+" : "−";
	elements.openInvestmentsDetail.textContent = `Invertido ${formatUSD(totalInvestedUsd)} · Ganancia abierta ${unrealizedSign}${formatUSD(Math.abs(unrealizedUsd))}`;
	applySignClass(elements.openInvestmentsDetail, unrealizedUsd);
	elements.cumulativeGain.textContent = formatUSD(cumulativeUsd);
	applySignClass(elements.cumulativeGain, cumulativeUsd);
	const realizedSign = realizedUsd >= 0 ? "+" : "−";
	elements.cumulativeGainTooltip.textContent = `Ganancia abierta: ${unrealizedSign}${formatUSD(Math.abs(unrealizedUsd))} + Ganancia de ventas realizadas: ${realizedSign}${formatUSD(Math.abs(realizedUsd))} = Ganancia total: ${formatUSD(cumulativeUsd)}.`;
	elements.cumulativeGain.nextElementSibling.textContent = `Equivalente: ${formatARS(cumulativeArs)}`;

	if (bestReturn) {
		elements.bestPerformer.textContent = bestReturn.symbol;
		elements.bestPerformerFoot.textContent = `${formatPercent(bestReturn.returnPct)} en USD`;
		applySignClass(elements.bestPerformerFoot, bestReturn.returnPct);
	} else {
		elements.bestPerformer.textContent = "—";
		elements.bestPerformerFoot.textContent = "Sin posiciones con costo";
	}
}

function renderPriceTargetAlerts(assets) {
	const reachedTargets = assets.filter((asset) => asset.targetReached);
	elements.priceTargetAlerts.hidden = reachedTargets.length === 0;
	elements.priceTargetAlertList.innerHTML = reachedTargets.map((asset) => `
		<li class="price-target-alert-item">
			<strong>${escapeHtml(asset.symbol)}</strong>
			<span>Objetivo: ${formatQuotePrice(asset.targetPrice, asset.targetPriceCurrency)} · acción subyacente: ${formatQuotePrice(asset.targetCurrentPrice, asset.targetCurrentPriceCurrency)}</span>
		</li>
	`).join("");
}

function renderAllocation(assets, liquidity) {
	const { rows: allocationAssets, totalUsd: total } = window.getAllocationSnapshot(
		assets,
		liquidity,
		[...EXCLUDED_ALLOCATION_ASSETS],
	);
	const sorted = [...allocationAssets].sort((a, b) => b.currentValueUsd - a.currentValueUsd);
	const visible = sorted.slice(0, 10);
	if (sorted.length > 10) {
		const others = sorted.slice(10).reduce((sum, asset) => sum + Math.max(asset.currentValueUsd, 0), 0);
		if (others > 0) visible.push({ name: "Otros", currentValueUsd: others });
	}

	let cursor = 0;
	const segments = visible.map((asset, index) => {
		const percentage = total ? (Math.max(asset.currentValueUsd, 0) / total) * 100 : 0;
		const start = cursor;
		cursor += percentage;
		return `${COLORS[index % COLORS.length]} ${start}% ${cursor}%`;
	});
	elements.allocationChart.style.background = segments.length
		? `conic-gradient(${segments.join(", ")})`
		: "conic-gradient(#e9edf4 0 100%)";
	elements.allocationCount.textContent = String(allocationAssets.length);
	elements.allocationLegend.innerHTML = visible.length
		? visible.map((asset, index) => {
			const share = total ? (Math.max(asset.currentValueUsd, 0) / total) * 100 : 0;
			return `<div class="legend-item"><i class="legend-dot" style="background:${COLORS[index % COLORS.length]}"></i><span class="legend-label">${escapeHtml(asset.name)}</span><span class="legend-value">${formatPercent(share)}</span></div>`;
		}).join("")
		: '<span class="empty-state">Sin datos para mostrar</span>';
}

function getAllocationTargetInputs() {
	return [...elements.allocationTargetsBody.querySelectorAll("[data-target-symbol]")];
}

function getAllocationTargetPercentages() {
	return getAllocationTargetInputs().map((input) => ({
		symbol: input.dataset.targetSymbol,
		targetPercent: Number(input.value || 0),
		instrumentType: elements.allocationTargetsBody.querySelector(`[data-instrument-symbol="${CSS.escape(input.dataset.targetSymbol)}"]`)?.value
			|| input.dataset.targetInstrumentType,
	}));
}

function captureAllocationTargetsFromForm() {
	allocationTargets = getAllocationTargetPercentages();
}

function getAllocationTargetTotal() {
	return getAllocationTargetPercentages().reduce((sum, target) => sum + target.targetPercent, 0);
}

function hasValidAllocationTargetTotal() {
	const inputs = getAllocationTargetInputs();
	const valuesAreValid = inputs.length > 0 && inputs.every((input) => {
		const value = Number(input.value || 0);
		return Number.isFinite(value) && value >= 0 && value <= 100;
	});
	return valuesAreValid && Math.abs(getAllocationTargetTotal() - 100) <= 0.005;
}

function updateAllocationTargetControls(message = "", isError = false) {
	const total = getAllocationTargetTotal();
	const valid = hasValidAllocationTargetTotal();
	const difference = 100 - total;
	elements.targetPercentTotal.textContent = formatPercent(total);
	elements.targetPercentRemainingLabel.textContent = difference >= 0 ? "Te falta para completar" : "Te pasaste por";
	elements.targetPercentRemaining.textContent = formatPercent(Math.abs(difference));
	elements.saveTargets.disabled = !valid;
	const rowsMissingQuotes = allocationRows.filter((row) => row.instrumentType !== "LIQUIDITY" && !row.quote);
	elements.calculateTargets.disabled = !valid || allocationTotalUsd <= 0 || rowsMissingQuotes.length > 0;
	elements.targetStatus.classList.toggle("error", isError);
	elements.targetStatus.textContent = message || (valid
		? allocationTotalUsd <= 0
			? "No hay valor de cartera disponible para calcular."
			: rowsMissingQuotes.length
				? `Falta una cotización válida para ${rowsMissingQuotes.map((row) => row.symbol).join(", ")}; no se puede calcular todavía.`
				: "La distribución suma 100%. Ya podés guardar o calcular."
		: "La suma de los porcentajes debe ser 100%.");
}

function clearAllocationTargetResults() {
	for (const row of allocationRows) {
		const cell = elements.allocationTargetsBody.querySelector(`[data-allocation-row="${CSS.escape(row.symbol)}"] .target-result`);
		if (!cell) continue;
		cell.textContent = row.quoteError || "—";
		cell.classList.remove("positive", "negative");
	}
}

function getTargetInstrumentLabel(instrumentType) {
	return instrumentType === "CEDEAR" ? "CEDEAR · ARS" : "Acción · USD";
}

function isValidTargetSymbol(symbol) {
	return /^[A-Z0-9.^=_-]{1,20}$/.test(symbol);
}

function getAllocationQuoteKey(symbol, instrumentType) {
	return `${symbol}|${instrumentType}`;
}

async function fetchAllocationTargetQuote(symbol, instrumentType) {
	return requestJson("/api/allocation-target-quote", {
		method: "POST",
		body: JSON.stringify({ symbol, instrumentType }),
	});
}

async function renderAllocationTargets(assets, liquidity, currentMep, refreshQuotes = false) {
	allocationPortfolioAssets = assets;
	allocationPortfolioLiquidity = liquidity;
	allocationMep = currentMep;
	const targetAssets = assets
		.filter((asset) => !asset.isFci && !isExcludedFromAllocation(asset))
		.sort((a, b) => a.symbol.localeCompare(b.symbol, "es"));
	const currentAllocation = window.getAllocationSnapshot(assets, liquidity, [...EXCLUDED_ALLOCATION_ASSETS]);
	const currentCashUsd = currentAllocation.rows
		.filter((row) => row.isLiquidity)
		.reduce((sum, row) => sum + row.currentValueUsd, 0);
	const savedTargetsBySymbol = new Map(allocationTargets.map((target) => [target.symbol.toUpperCase(), target]));
	const heldSymbols = new Set(targetAssets.map((asset) => asset.symbol.toUpperCase()));
	allocationRows = [
		...targetAssets.map((asset) => ({
			symbol: asset.symbol.toUpperCase(),
			name: asset.symbol,
			instrumentType: normalizeHeader(asset.type).includes("cedear") ? "CEDEAR" : "Acción EEUU",
			currentValueUsd: Math.max(asset.currentValueUsd, 0),
			asset,
			quote: {
				currentPrice: asset.currentPrice,
				currentPriceCurrency: asset.currentPriceCurrency,
			},
		})),
		...allocationTargets
			.filter((target) => target.symbol !== LIQUIDITY_TARGET_SYMBOL && !heldSymbols.has(target.symbol.toUpperCase()))
			.map((target) => ({
				symbol: target.symbol.toUpperCase(),
				name: target.symbol.toUpperCase(),
				instrumentType: target.instrumentType || "CEDEAR",
				currentValueUsd: 0,
				asset: null,
				quote: refreshQuotes ? null : allocationQuoteCache.get(getAllocationQuoteKey(target.symbol.toUpperCase(), target.instrumentType || "CEDEAR")) || null,
				quoteError: "",
			})),
		{
			symbol: LIQUIDITY_TARGET_SYMBOL,
			name: "Liquidez",
			instrumentType: "LIQUIDITY",
			currentValueUsd: currentCashUsd,
			asset: null,
			quote: null,
		},
	];
	allocationTotalUsd = currentAllocation.totalUsd;
	allocationMep = currentMep;
	elements.targetPortfolioValue.textContent = formatUSD(allocationTotalUsd);
	elements.allocationTargetsBody.innerHTML = allocationRows.map((row) => {
		const target = savedTargetsBySymbol.get(row.symbol);
		const currentPercent = allocationTotalUsd ? (row.currentValueUsd / allocationTotalUsd) * 100 : 0;
		return `<tr data-allocation-row="${escapeHtml(row.symbol)}">
			<td><span class="asset-cell">${escapeHtml(row.name)}</span></td>
			<td>${row.instrumentType === "LIQUIDITY"
				? "Efectivo"
				: row.asset
					? escapeHtml(getTargetInstrumentLabel(row.instrumentType))
					: `<select class="target-instrument-select" data-instrument-symbol="${escapeHtml(row.symbol)}" aria-label="Tipo de ${escapeHtml(row.name)}"><option value="CEDEAR" ${row.instrumentType === "CEDEAR" ? "selected" : ""}>CEDEAR · ARS</option><option value="Acción EEUU" ${row.instrumentType === "Acción EEUU" ? "selected" : ""}>Acción · USD</option></select>`}</td>
			<td>${formatUSD(row.currentValueUsd)}</td>
			<td>${formatPercent(currentPercent)}</td>
			<td><label class="target-input-wrap"><input class="target-percent-input" data-target-symbol="${escapeHtml(row.symbol)}" data-target-instrument-type="${escapeHtml(row.instrumentType)}" type="number" min="0" max="100" step="0.01" value="${target ? target.targetPercent : 0}" aria-label="Porcentaje objetivo para ${escapeHtml(row.name)}"><span>%</span></label></td>
			<td class="target-value">—</td>
			<td class="target-result">${row.quoteError ? escapeHtml(row.quoteError) : "—"}</td>
			<td>${row.asset || row.instrumentType === "LIQUIDITY" ? "" : `<button class="target-remove-button" data-remove-target="${escapeHtml(row.symbol)}" type="button" aria-label="Quitar ${escapeHtml(row.name)} de objetivos">Quitar</button>`}</td>
		</tr>`;
	}).join("");

	const unquotedRows = allocationRows.filter((row) => row.instrumentType !== "LIQUIDITY" && !row.quote);
	await Promise.all(unquotedRows.map(async (row) => {
		try {
			const quote = await fetchAllocationTargetQuote(row.symbol, row.instrumentType);
			allocationQuoteCache.set(getAllocationQuoteKey(row.symbol, row.instrumentType), quote);
			row.quote = quote;
		} catch (error) {
			row.quoteError = error.message;
		}
	}));
	for (const row of unquotedRows) {
		const resultCell = elements.allocationTargetsBody.querySelector(`[data-allocation-row="${CSS.escape(row.symbol)}"] .target-result`);
		if (resultCell) resultCell.textContent = row.quoteError || "Cotización lista";
	}
	const allQuotesAvailable = allocationRows.every((row) => row.instrumentType === "LIQUIDITY" || row.quote);
	if (hasValidAllocationTargetTotal() && allQuotesAvailable && allocationTotalUsd > 0) {
		calculateAllocationTargets();
	} else {
		updateAllocationTargetControls();
	}
}

function calculateAllocationTargets() {
	if (!hasValidAllocationTargetTotal() || allocationTotalUsd <= 0) {
		updateAllocationTargetControls();
		return;
	}

	const percentages = new Map(getAllocationTargetPercentages().map((target) => [target.symbol, target.targetPercent]));
	const targetValues = new Map(allocationRows.map((row) => [
		row.symbol,
		allocationTotalUsd * (percentages.get(row.symbol) || 0) / 100,
	]));
	const trades = new Map();
	let netPurchasesUsd = 0;

	for (const row of allocationRows) {
		if (row.instrumentType === "LIQUIDITY") continue;
		const differenceUsd = targetValues.get(row.symbol) - row.currentValueUsd;
		const quote = row.quote || row.asset;
		const priceUsd = quote.currentPriceCurrency === "ARS"
			? quote.currentPrice / allocationMep
			: quote.currentPrice;
		if (Math.abs(differenceUsd) < 0.01 || !Number.isFinite(priceUsd) || priceUsd <= 0) {
			trades.set(row.symbol, { differenceUsd, priceUsd, quote, units: 0, tradeUsd: 0 });
			continue;
		}

		const unitsNeeded = Math.floor((Math.abs(differenceUsd) + 1e-9) / priceUsd);
		const availableUnits = row.asset ? Math.floor(row.asset.quantity + 1e-9) : 0;
		const units = differenceUsd > 0 ? unitsNeeded : Math.min(unitsNeeded, availableUnits);
		const tradeUsd = units * priceUsd * (differenceUsd > 0 ? 1 : -1);
		trades.set(row.symbol, { differenceUsd, priceUsd, quote, units, tradeUsd });
		netPurchasesUsd += tradeUsd;
	}

	for (const row of allocationRows) {
		const targetValueUsd = targetValues.get(row.symbol);
		const targetValueCell = elements.allocationTargetsBody.querySelector(`[data-allocation-row="${CSS.escape(row.symbol)}"] .target-value`);
		const resultCell = elements.allocationTargetsBody.querySelector(`[data-allocation-row="${CSS.escape(row.symbol)}"] .target-result`);
		targetValueCell.textContent = formatUSD(targetValueUsd);
		resultCell.classList.remove("positive", "negative");

		if (row.instrumentType === "LIQUIDITY") {
			const projectedCashUsd = row.currentValueUsd - netPurchasesUsd;
			const cashGapUsd = projectedCashUsd - targetValueUsd;
			if (Math.abs(cashGapUsd) < 0.01) {
				resultCell.textContent = `Liquidez estimada: ${formatUSD(projectedCashUsd)}; objetivo alineado`;
			} else if (cashGapUsd < 0) {
				resultCell.textContent = `Quedarían ${formatUSD(projectedCashUsd)}; ${formatUSD(Math.abs(cashGapUsd))} por debajo del objetivo`;
				resultCell.classList.add("positive");
			} else {
				resultCell.textContent = `Quedarían ${formatUSD(projectedCashUsd)}; ${formatUSD(cashGapUsd)} por encima del objetivo`;
				resultCell.classList.add("negative");
			}
			continue;
		}

		const trade = trades.get(row.symbol);
		if (Math.abs(trade.differenceUsd) < 0.01) {
			resultCell.textContent = "Mantener";
			continue;
		}

		if (!Number.isFinite(trade.priceUsd) || trade.priceUsd <= 0) {
			resultCell.textContent = "Sin cotización válida";
			resultCell.classList.add("negative");
			continue;
		}
		if (trade.units === 0) {
			const remaining = Math.abs(trade.differenceUsd);
			const nativeUnitPrice = trade.quote.currentPriceCurrency === "ARS"
				? formatARS(trade.quote.currentPrice)
				: formatUSD(trade.quote.currentPrice);
			if (trade.differenceUsd > 0) {
				resultCell.textContent = `No alcanza para 1 unidad (${nativeUnitPrice}); faltan ${formatUSD(Math.max(0, trade.priceUsd - remaining))} para comprarla`;
			} else if (row.asset && Math.floor(row.asset.quantity + 1e-9) === 0) {
				resultCell.textContent = `No hay unidades enteras para vender; quedan ${formatUSD(remaining)} por encima del objetivo`;
			} else {
				resultCell.textContent = `El exceso no alcanza para vender 1 unidad (${nativeUnitPrice}); quedan ${formatUSD(remaining)} por encima del objetivo`;
			}
			resultCell.classList.add(trade.differenceUsd > 0 ? "positive" : "negative");
			continue;
		}

		const action = trade.differenceUsd > 0 ? "Comprar" : "Vender";
		const remainingUsd = Math.abs(trade.differenceUsd - trade.tradeUsd);
		const nativePrice = trade.quote.currentPriceCurrency === "ARS"
			? formatARS(trade.quote.currentPrice)
			: formatUSD(trade.quote.currentPrice);
		const nativeTotal = trade.quote.currentPriceCurrency === "ARS"
			? formatARS(trade.quote.currentPrice * trade.units)
			: formatUSD(trade.quote.currentPrice * trade.units);
		const remainingAmount = trade.quote.currentPriceCurrency === "ARS"
			? `${formatARS(remainingUsd * allocationMep)} (≈ ${formatUSD(remainingUsd)})`
			: formatUSD(remainingUsd);
		const remainingLabel = trade.differenceUsd > 0 ? "por debajo" : "por encima";
		resultCell.textContent = `${action} ${numberFormatter.format(trade.units)} un. a ${nativePrice} c/u (${nativeTotal}); quedan ${remainingAmount} ${remainingLabel} del objetivo`;
		resultCell.classList.add(trade.differenceUsd > 0 ? "positive" : "negative");
	}
	updateAllocationTargetControls("Estimación informativa calculada con las cotizaciones actuales.");
}

function formatMonth(month) {
	const date = new Date(`${month}-01T12:00:00`);
	return date.toLocaleDateString("es-AR", { month: "short", year: "numeric" });
}

function getChartDomain(values) {
	const finiteValues = values.filter(Number.isFinite);
	const minValue = Math.min(0, ...finiteValues);
	const maxValue = Math.max(0, ...finiteValues);
	const padding = Math.max((maxValue - minValue) * 0.1, 2);
	return {
		min: Math.floor((minValue - padding) / 5) * 5,
		max: Math.ceil((maxValue + padding) / 5) * 5,
	};
}

function renderChartEmpty(svg, message, height = 360) {
	svg.innerHTML = `<text x="480" y="${height / 2}" text-anchor="middle">${escapeHtml(message)}</text>`;
}

function formatMonthAxis(month) {
	const date = new Date(`${month}-01T12:00:00`);
	return date.toLocaleDateString("es-AR", { month: "short" }).replace(".", "");
}

function renderPerformanceChart(months) {
	const svg = elements.monthlyPerformanceChart;
	const period = elements.performancePeriodSelect.value;
	const selectedYear = elements.performanceYearSelect.value;
	const windowMonths = window.getPerformanceWindow(months, period, selectedYear);
	if (!windowMonths.length) {
		renderChartEmpty(svg, "Todavía no hay meses disponibles para este período.");
		renderChartEmpty(elements.monthlyReturnsChart, "Todavía no hay meses disponibles para este período.", 300);
		selectedMovementMonth = "";
		elements.performancePeriodTag.textContent = "Sin datos";
		elements.performanceStatus.textContent = "Probá con otro período o cargá operaciones en Compras y Ventas.";
		return;
	}
	if (!windowMonths.some((month) => month.month === selectedMovementMonth)) selectedMovementMonth = "";

	const width = 960;
	const height = 400;
	const left = 82;
	const right = 24;
	const top = 34;
	const bottom = 70;
	const plotWidth = width - left - right;
	const plotHeight = height - top - bottom;
	const values = windowMonths.flatMap((month) => [month.portfolioWindowPct, month.benchmarkWindowPct]);
	const domain = getChartDomain([0, ...values]);
	const yFor = (value) => top + ((domain.max - value) / (domain.max - domain.min)) * plotHeight;
	const xFor = (index) => left + (index / windowMonths.length) * plotWidth;
	const ticks = Array.from({ length: 5 }, (_, index) => domain.min + ((domain.max - domain.min) * index) / 4);
	const grid = ticks.map((value) => {
		const y = yFor(value);
		const lineClass = Math.abs(value) < 0.0001 ? "chart-zero-line" : "chart-grid-line";
		return `<line class="${lineClass}" x1="${left}" y1="${y}" x2="${width - right}" y2="${y}"></line><text x="${left - 10}" y="${y + 4}" text-anchor="end">${formatPercent(value)}</text>`;
	}).join("");
	const portfolioValues = [0, ...windowMonths.map((month) => month.portfolioWindowPct)];
	const benchmarkValues = [0, ...windowMonths.map((month) => month.benchmarkWindowPct)];
	const portfolioPoints = portfolioValues.map((value, index) => `${xFor(index)},${yFor(value)}`).join(" ");
	const benchmarkPoints = benchmarkValues.map((value, index) => `${xFor(index)},${yFor(value)}`).join(" ");
	const monthPoints = windowMonths.map((month, index) => {
		const x = xFor(index + 1);
		const portfolioY = yFor(month.portfolioWindowPct);
		const benchmarkY = yFor(month.benchmarkWindowPct);
		const label = formatMonth(month.month);
		const selected = selectedMovementMonth === month.month;
		return `<g class="chart-month-target${selected ? " selected" : ""}" data-performance-month="${month.month}" role="button" tabindex="0" aria-pressed="${selected}" aria-label="Ver compras y ventas de ${escapeHtml(label)}">
			<circle class="portfolio-point" cx="${x}" cy="${portfolioY}" r="4"><title>${escapeHtml(label)} · Tu cartera: ${formatPercent(month.portfolioWindowPct)}</title></circle>
			<circle class="benchmark-point" cx="${x}" cy="${benchmarkY}" r="4"><title>${escapeHtml(label)} · S&amp;P 500: ${formatPercent(month.benchmarkWindowPct)}</title></circle>
			<text class="chart-value-label portfolio-value-label" x="${x - 5}" y="${portfolioY - 10}" text-anchor="end">${formatPercent(month.portfolioWindowPct)}</text>
			<text class="chart-value-label benchmark-value-label" x="${x + 5}" y="${benchmarkY + 18}" text-anchor="start">${formatPercent(month.benchmarkWindowPct)}</text>
			<text class="chart-month-label" x="${x}" y="${height - 34}" text-anchor="middle">${escapeHtml(formatMonthAxis(month.month))}</text>
		</g>`;
	}).join("");
	const rangeStart = formatMonth(windowMonths[0].month);
	const rangeEnd = formatMonth(windowMonths[windowMonths.length - 1].month);
	const chartTitle = period === "year" ? selectedYear : `${rangeStart} – ${rangeEnd}`;
	elements.performancePeriodTag.textContent = chartTitle;
	elements.performanceStatus.classList.remove("error");
	const missingSymbols = monthlyPerformancePayload.incompleteSymbols || [];
	const fallbackSymbols = monthlyPerformancePayload.underlyingFallbackSymbols || [];
	const historyNote = monthlyPerformancePayload.incompleteHistory
		? ` Se omitieron fechas sin cotización${missingSymbols.length ? ` de ${missingSymbols.join(", ")}` : ""}.`
		: "";
	const fallbackNote = fallbackSymbols.length
		? ` Se usó el histórico de la acción subyacente para ${fallbackSymbols.join(", ")} porque Yahoo Finance no ofreció suficiente histórico del CEDEAR.`
		: "";
	elements.performanceStatus.textContent = `En este período: tu cartera ${formatPercent(windowMonths.at(-1).portfolioWindowPct)} · S&P 500 ${formatPercent(windowMonths.at(-1).benchmarkWindowPct)}.${historyNote}${fallbackNote}${monthlyPerformancePayload.truncatedHistory ? ` El histórico está limitado a ${MAX_MONTHLY_HISTORY_LABEL}.` : ""}`;
	svg.innerHTML = `${grid}
		<line class="chart-zero-line" x1="${left}" y1="${yFor(0)}" x2="${width - right}" y2="${yFor(0)}"></line>
		<polyline class="portfolio-line" points="${portfolioPoints}"></polyline>
		<polyline class="benchmark-line" points="${benchmarkPoints}"></polyline>
		<circle class="portfolio-point" cx="${xFor(0)}" cy="${yFor(0)}" r="4"><title>Inicio del período: 0%</title></circle>
		<circle class="benchmark-point" cx="${xFor(0)}" cy="${yFor(0)}" r="4"><title>Inicio del período: 0%</title></circle>
		<text class="chart-value-label" x="${xFor(0)}" y="${yFor(0) - 12}" text-anchor="middle">0,00%</text>
		<text class="chart-month-label" x="${xFor(0)}" y="${height - 34}" text-anchor="middle">Inicio</text>${monthPoints}
		<text class="chart-axis-title" transform="rotate(-90 18 ${top + plotHeight / 2})" x="18" y="${top + plotHeight / 2}" text-anchor="middle">Rendimiento acumulado (%)</text>
		<text class="chart-axis-title" x="${left + plotWidth / 2}" y="${height - 7}" text-anchor="middle">Mes</text>`;
	renderMonthlyReturnsChart(windowMonths);
	renderMovementSummary();
}

function renderMonthlyReturnsChart(windowMonths) {
	const svg = elements.monthlyReturnsChart;
	const width = 960;
	const height = 300;
	const left = 82;
	const right = 24;
	const top = 28;
	const bottom = 54;
	const plotWidth = width - left - right;
	const plotHeight = height - top - bottom;
	const values = windowMonths.flatMap((month) => [month.portfolioReturnPct, month.benchmarkReturnPct]);
	const domain = getChartDomain([0, ...values]);
	const yFor = (value) => top + ((domain.max - value) / (domain.max - domain.min)) * plotHeight;
	const groupWidth = plotWidth / windowMonths.length;
	const barWidth = Math.min(18, groupWidth * 0.26);
	const gap = Math.min(5, groupWidth * 0.08);
	const ticks = Array.from({ length: 5 }, (_, index) => domain.min + ((domain.max - domain.min) * index) / 4);
	const grid = ticks.map((value) => {
		const y = yFor(value);
		const lineClass = Math.abs(value) < 0.0001 ? "chart-zero-line" : "chart-grid-line";
		return `<line class="${lineClass}" x1="${left}" y1="${y}" x2="${width - right}" y2="${y}"></line><text x="${left - 10}" y="${y + 4}" text-anchor="end">${formatPercent(value)}</text>`;
	}).join("");
	const bars = windowMonths.map((month, index) => {
		const center = left + groupWidth * (index + 0.5);
		const valuesForMonth = [
			{ value: month.portfolioReturnPct, className: "portfolio-bar", x: center - gap / 2 - barWidth },
			{ value: month.benchmarkReturnPct, className: "benchmark-bar", x: center + gap / 2 },
		];
		const chartBars = valuesForMonth.map(({ value, className, x }) => {
			const zeroY = yFor(0);
			const valueY = yFor(value);
			const barY = Math.min(zeroY, valueY);
			const barHeight = Math.max(Math.abs(zeroY - valueY), 1);
			return { value, className, x, barY, barHeight };
		});
		const barsMarkup = chartBars.map(({ value, className, x, barY, barHeight }) => {
			return `<rect class="${className}" x="${x}" y="${barY}" width="${barWidth}" height="${barHeight}" rx="3"><title>${escapeHtml(formatMonth(month.month))} · ${className === "portfolio-bar" ? "Tu cartera" : "S&amp;P 500"}: ${formatPercent(value)}</title></rect>`;
		}).join("");
		const labelPositions = chartBars.map(({ value, barY, barHeight }) =>
			value >= 0 ? barY - 6 : barY + barHeight + 13,
		);
		if (Math.abs(labelPositions[0] - labelPositions[1]) < 14) {
			if (chartBars.every(({ value }) => value >= 0)) {
				const highestBar = Math.min(...chartBars.map(({ barY }) => barY));
				labelPositions[0] = highestBar - 6;
				labelPositions[1] = highestBar - 22;
			} else if (chartBars.every(({ value }) => value < 0)) {
				const lowestBar = Math.max(...chartBars.map(({ barY, barHeight }) => barY + barHeight));
				labelPositions[0] = lowestBar + 13;
				labelPositions[1] = lowestBar + 29;
			} else {
				labelPositions[0] = yFor(0) - 8;
				labelPositions[1] = yFor(0) + 18;
			}
		}
		const labelsMarkup = chartBars.map(({ value, className, x }, barIndex) =>
			`<text class="chart-value-label ${className}-label" x="${x + barWidth / 2}" y="${labelPositions[barIndex]}" text-anchor="middle">${formatPercent(value)}</text>`,
		).join("");
		const selected = selectedMovementMonth === month.month;
		return `<g class="chart-month-target${selected ? " selected" : ""}" data-performance-month="${month.month}" role="button" tabindex="0" aria-pressed="${selected}" aria-label="Ver compras y ventas de ${escapeHtml(formatMonth(month.month))}">${barsMarkup}${labelsMarkup}<text class="chart-month-label" x="${center}" y="${height - 26}" text-anchor="middle">${escapeHtml(formatMonthAxis(month.month))}</text></g>`;
	}).join("");
	svg.innerHTML = `${grid}
		<line class="chart-zero-line" x1="${left}" y1="${yFor(0)}" x2="${width - right}" y2="${yFor(0)}"></line>
		${bars}
		<text class="chart-axis-title" transform="rotate(-90 18 ${top + plotHeight / 2})" x="18" y="${top + plotHeight / 2}" text-anchor="middle">Variación mensual (%)</text>
		<text class="chart-axis-title" x="${left + plotWidth / 2}" y="${height - 5}" text-anchor="middle">Mes</text>`;
}

function renderMovementSummary() {
	const selectedMonth = selectedMovementMonth;
	if (!selectedMonth) return;

	const performanceTransactions = monthlyPerformancePayload?.transactions;
	const allTransactions = Array.isArray(performanceTransactions) && performanceTransactions.length
		? performanceTransactions
		: portfolioTransactions;
	const transactions = allTransactions
		.filter((transaction) => String(transaction.date || "").slice(0, 7) === selectedMonth)
		.sort((a, b) => a.date.localeCompare(b.date) || a.symbol.localeCompare(b.symbol));
	const purchases = transactions.filter((transaction) => transaction.kind === "buy");
	const sales = transactions.filter((transaction) => transaction.kind === "sell");
	const totalUsd = transactions.reduce((sum, transaction) => sum + transaction.amountUsd, 0);
	elements.movementMonthTitle.textContent = `Movimientos de ${formatMonth(selectedMonth)}`;
	elements.movementSummaryTag.textContent = transactions.length
		? `${purchases.length} ${purchases.length === 1 ? "compra" : "compras"} · ${sales.length} ${sales.length === 1 ? "venta" : "ventas"} · ${formatUSD(totalUsd)} operados`
		: "Sin operaciones registradas";

	const renderTable = (title, rows) => {
		if (!rows.length) return "";
		return `<section class="movement-group">
			<h3>${title} <span>${rows.length} ${rows.length === 1 ? "operación" : "operaciones"}</span></h3>
			<div class="table-wrap"><table class="movement-table">
				<thead><tr><th>Fecha</th><th>Activo</th><th>Unidades</th><th>Precio unitario</th><th>Importe</th><th>Equivalente</th></tr></thead>
				<tbody>${rows.map((transaction) => `<tr>
					<td>${escapeHtml(formatTransactionDate(transaction.date))}</td>
					<td>${escapeHtml(transaction.symbol)}</td>
					<td>${numberFormatter.format(transaction.quantity)}</td>
					<td>${escapeHtml(formatQuotePrice(transaction.unitPrice, transaction.currency))}</td>
					<td>${escapeHtml(formatQuotePrice(transaction.amountNative, transaction.currency))}</td>
					<td>${formatUSD(transaction.amountUsd)}</td>
				</tr>`).join("")}</tbody>
			</table></div>
		</section>`;
	};
	elements.movementSummary.innerHTML = transactions.length
		? `${renderTable("Compras", purchases)}${renderTable("Ventas", sales)}`
		: '<p class="movement-empty">No hay compras ni ventas registradas en este mes.</p>';
}

function formatTransactionDate(date) {
	return new Date(`${date}T12:00:00`).toLocaleDateString("es-AR", { day: "2-digit", month: "short", year: "numeric" });
}

function renderMonthlyPerformance(payload) {
	monthlyPerformancePayload = payload;
	const months = payload.months || [];
	const years = [...new Set(months.map((month) => month.month.slice(0, 4)))].sort();
	const previousYear = elements.performanceYearSelect.value;
	elements.performanceYearSelect.innerHTML = years.map((year) => `<option value="${year}">${year}</option>`).join("");
	elements.performanceYearSelect.value = years.includes(previousYear) ? previousYear : years.at(-1) || "";
	elements.performancePeriodSelect.disabled = !months.length;
	elements.performanceYearSelect.disabled = !years.length;
	elements.performanceYearLabel.hidden = elements.performancePeriodSelect.value !== "year";
	if (!months.length) {
		elements.performancePeriodTag.textContent = "Sin períodos";
		elements.performanceStatus.classList.remove("error");
		elements.performanceStatus.textContent = "Todavía no hay meses con posiciones para comparar. Cargá operaciones en Compras y Ventas.";
		renderChartEmpty(elements.monthlyPerformanceChart, "Todavía no hay meses con posiciones para comparar.");
		renderChartEmpty(elements.monthlyReturnsChart, "Todavía no hay meses para mostrar.", 300);
		selectedMovementMonth = "";
		return;
	}
	renderPerformanceChart(months);
}

elements.performancePeriodSelect.addEventListener("change", () => {
	elements.performanceYearLabel.hidden = elements.performancePeriodSelect.value !== "year";
	if (monthlyPerformancePayload) renderMonthlyPerformance(monthlyPerformancePayload);
});
elements.performanceYearSelect.addEventListener("change", () => {
	if (monthlyPerformancePayload) renderMonthlyPerformance(monthlyPerformancePayload);
});
const handlePerformanceMonthSelection = (event) => {
	const target = event.target.closest("[data-performance-month]");
	if (!target) return;
	selectedMovementMonth = target.dataset.performanceMonth;
	if (monthlyPerformancePayload) renderMonthlyPerformance(monthlyPerformancePayload);
	renderMovementSummary();
	if (!elements.movementDialog.open) elements.movementDialog.showModal();
};
const handlePerformanceMonthKeydown = (event) => {
	if (event.key !== "Enter" && event.key !== " ") return;
	const target = event.target.closest("[data-performance-month]");
	if (!target) return;
	event.preventDefault();
	selectedMovementMonth = target.dataset.performanceMonth;
	if (monthlyPerformancePayload) renderMonthlyPerformance(monthlyPerformancePayload);
	renderMovementSummary();
	if (!elements.movementDialog.open) elements.movementDialog.showModal();
};
elements.closeMovementDialog.addEventListener("click", () => elements.movementDialog.close());
elements.movementDialog.addEventListener("click", (event) => {
	if (event.target === elements.movementDialog) elements.movementDialog.close();
});
for (const chart of [elements.monthlyPerformanceChart, elements.monthlyReturnsChart]) {
	chart.addEventListener("click", handlePerformanceMonthSelection);
	chart.addEventListener("keydown", handlePerformanceMonthKeydown);
}

async function loadMonthlyPerformance(force = false) {
	if (monthlyPerformanceLoaded && !force) return;
	const requestId = ++monthlyPerformanceRequestId;
	elements.performanceStatus.classList.remove("error");
	elements.performanceStatus.textContent = "Consultando cotizaciones históricas…";
	renderChartEmpty(elements.monthlyPerformanceChart, "Cargando histórico…");
	renderChartEmpty(elements.monthlyReturnsChart, "Cargando histórico…", 300);
	elements.movementSummary.innerHTML = '<p class="movement-empty">Cargando movimientos…</p>';
	try {
		const payload = await requestJson("/api/monthly-performance");
		if (requestId !== monthlyPerformanceRequestId) return;
		renderMonthlyPerformance(payload);
		monthlyPerformanceLoaded = true;
	} catch (error) {
		if (requestId !== monthlyPerformanceRequestId) return;
		elements.performancePeriodTag.textContent = "No disponible";
		elements.performanceStatus.textContent = error.message;
		elements.performanceStatus.classList.add("error");
		renderChartEmpty(elements.monthlyPerformanceChart, "No se pudo cargar el histórico.");
		renderChartEmpty(elements.monthlyReturnsChart, "No se pudo cargar el histórico.", 300);
	}
}

function renderPositions(assets, liquidity) {
	const totalCurrent = assets
		.filter((asset) => !isExcludedFromAllocation(asset))
		.reduce((sum, asset) => sum + asset.currentValueUsd, 0) +
		liquidity.filter((item) => item.inAllocation).reduce((sum, item) => sum + item.currentValueUsd, 0);
	const sortedAssets = [...assets].sort((a, b) => b.returnPct - a.returnPct || b.gainUsd - a.gainUsd);
	elements.positionsBody.innerHTML = sortedAssets.length
		? sortedAssets.map((asset) => {
			const sign = asset.gainUsd > 0 ? "positive" : asset.gainUsd < 0 ? "negative" : "neutral";
			const initials = escapeHtml(asset.symbol.slice(0, 2).toUpperCase());
			const excludedFromAllocation = isExcludedFromAllocation(asset);
			const portfolioWeight = totalCurrent && !excludedFromAllocation ? (asset.currentValueUsd / totalCurrent) * 100 : 0;
			const age = formatHoldingAge(asset.averagePurchaseDate);
			return `<tr>
				<td><span class="asset-cell"><span class="asset-avatar">${initials}</span>${escapeHtml(asset.symbol)}</span></td>
				<td>${excludedFromAllocation ? '<span class="panel-tag">Reserva</span>' : formatPercent(portfolioWeight)}</td>
				<td class="gain-cell ${sign}">${formatUSD(asset.gainUsd)}</td>
				<td><span class="return-pill ${sign}">${asset.costUsd ? formatPercent(asset.returnPct) : "s/c"}</span></td>
				<td>${age}</td>
			</tr>`;
		}).join("")
		: '<tr><td colspan="5" class="empty-state">No hay posiciones abiertas para mostrar.</td></tr>';
}

function formatHoldingAge(acquisitionDate) {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(acquisitionDate || "")) return "—";
	const [year, month, day] = acquisitionDate.split("-").map(Number);
	const parsedDate = new Date(Date.UTC(year, month - 1, day));
	if (parsedDate.getUTCFullYear() !== year || parsedDate.getUTCMonth() !== month - 1 || parsedDate.getUTCDate() !== day) return "—";
	const now = new Date();
	let months = (now.getFullYear() - year) * 12 + now.getMonth() + 1 - month;
	if (now.getDate() < day) months -= 1;
	if (months < 0) return "—";
	if (months === 0) return "Menos de 1 mes";
	return `${months} ${months === 1 ? "mes" : "meses"}`;
}

function renderLiquidity(liquidity) {
	elements.liquidityBody.innerHTML = liquidity.length
		? liquidity.map((item) => `<tr>
			<td><span class="asset-cell">${escapeHtml(item.name)}</span></td>
			<td>${escapeHtml(item.category)}</td>
			<td>${escapeHtml(item.currency)}</td>
			<td>${item.currency === "ARS" ? formatARS(item.amount) : formatUSD(item.amount)}</td>
			<td>${formatUSD(item.currentValueUsd)}</td>
			<td>${item.inAllocation ? "Sí" : "No, reserva"}</td>
		</tr>`).join("")
		: '<tr><td colspan="6" class="empty-state">No hay saldos registrados en Liquidez.</td></tr>';
}

function renderCompanyShares(shares) {
	elements.companyBody.innerHTML = shares.length
		? shares.map((share) => {
			const quote = share.currentPriceCurrency === "ARS" ? formatARS(share.currentPrice) : formatUSD(share.currentPrice);
			const status = share.quantityMissing ? `Completá cantidad (actual: ${escapeHtml(share.quantityInput || "vacía")})` : "Cotización actual";
			return `<tr>
				<td><span class="asset-cell">${escapeHtml(share.symbol)}</span></td>
				<td>${share.quantityMissing ? "—" : numberFormatter.format(share.quantity)}</td>
				<td>${quote}</td>
				<td>${formatUSD(share.currentValueUsd)}</td>
				<td>${formatARS(share.currentValueArs)}</td>
				<td>${status}</td>
			</tr>`;
		}).join("")
		: '<tr><td colspan="6" class="empty-state">No hay tenencias registradas en Empresa.</td></tr>';
}

function renderSales(sales) {
	elements.salesTotalTag.textContent = `${sales.reduce((sum, sale) => sum + sale.transactions, 0)} operaciones`;
	elements.salesBody.innerHTML = sales.length
		? sales.map((sale) => {
			const sign = sale.gainUsd > 0 ? "positive" : sale.gainUsd < 0 ? "negative" : "neutral";
			return `<tr>
				<td><span class="asset-cell">${escapeHtml(sale.symbol)}</span></td>
				<td>${sale.transactions}</td>
				<td>${numberFormatter.format(sale.quantity)}</td>
				<td>${formatUSD(sale.costBasisUsd)}</td>
				<td>${formatUSD(sale.proceedsUsd)}</td>
				<td class="gain-cell ${sign}">${formatUSD(sale.gainUsd)}</td>
				<td class="gain-cell ${sale.gainArs > 0 ? "positive" : sale.gainArs < 0 ? "negative" : ""}">${formatARS(sale.gainArs)}</td>
				<td><span class="return-pill ${sign}">${sale.costBasisUsd ? formatPercent(sale.returnPct) : "s/c"}</span></td>
			</tr>`;
		}).join("")
		: '<tr><td colspan="8" class="empty-state">No hay operaciones cerradas registradas en la pestaña Ventas.</td></tr>';
}

function renderTransactionForm(assets) {
	const saleAssets = assets
		.filter((asset) => !asset.isFci && asset.quantity > 0)
		.sort((a, b) => a.symbol.localeCompare(b.symbol, "es"));
	elements.transactionSymbolSelect.innerHTML = saleAssets.map((asset) =>
		`<option value="${escapeHtml(asset.symbol)}" data-instrument-type="${escapeHtml(asset.type)}" data-quantity="${asset.quantity}">${escapeHtml(asset.symbol)} · ${numberFormatter.format(asset.quantity)} un. disponibles</option>`,
	).join("");
	if (!saleAssets.length) {
		elements.transactionSymbolSelect.innerHTML = '<option value="">No hay posiciones para vender</option>';
	}
	updateTransactionFormFields();
}

function updateTransactionFormFields() {
	const isSale = elements.transactionKind.value === "sell";
	elements.transactionSymbolInput.hidden = isSale;
	elements.transactionSymbolInput.required = !isSale;
	elements.transactionSymbolInput.disabled = isSale;
	elements.transactionSymbolSelect.hidden = !isSale;
	elements.transactionSymbolSelect.disabled = !isSale || !elements.transactionSymbolSelect.options.length || !elements.transactionSymbolSelect.options[0].value;
	elements.transactionInstrumentLabel.hidden = isSale;
	elements.transactionInstrumentType.hidden = isSale;
	elements.transactionTargetField.hidden = isSale;
	elements.transactionTargetPrice.disabled = isSale;
	elements.transactionTargetPrice.required = false;
	if (isSale) {
		const selectedOption = elements.transactionSymbolSelect.selectedOptions[0];
		const isCedear = normalizeHeader(selectedOption?.dataset.instrumentType).includes("cedear");
		elements.transactionQuantity.max = selectedOption?.dataset.quantity || "";
		elements.transactionCurrencyNote.textContent = `Precio unitario en ${isCedear ? "ARS" : "USD"} · el tipo y el MEP se completan automáticamente.`;
		return;
	}
	elements.transactionQuantity.removeAttribute("max");
	const isCedear = elements.transactionInstrumentType.value === "CEDEAR";
	elements.transactionCurrencyNote.textContent = `Precio unitario en ${isCedear ? "ARS" : "USD"} · el MEP se completa automáticamente según la fecha.`;
}

function setTransactionStatus(message, isError = false) {
	elements.transactionStatus.textContent = message;
	elements.transactionStatus.classList.toggle("error", isError);
}

function getLocalDateInputValue() {
	const now = new Date();
	now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
	return now.toISOString().slice(0, 10);
}

async function loadPortfolio() {
	elements.refresh.disabled = true;
	elements.refresh.innerHTML = "⟳ Actualizando…";
	elements.notice.classList.add("hidden");
	elements.updated.textContent = "Leyendo datos de Drive…";

	try {
		const response = await fetch("/api/portfolio", { cache: "no-store" });
		const payload = await response.json();
		if (!response.ok) throw new Error(payload.error || "No se pudo cargar la hoja.");

		const assets = payload.positions || [];
		const sales = payload.sales || [];
		const liquidity = payload.liquidity || [];
		const companyShares = payload.companyShares || [];
		portfolioTransactions = Array.isArray(payload.historyTransactions) ? payload.historyTransactions : [];
		monthlyPerformanceLoaded = false;
		const targetPayload = await requestJson("/api/allocation-targets");
		allocationTargets = targetPayload.targets || [];
		const hasSalesSheet = payload.hasSalesSheet !== false;
		elements.salesPanel.hidden = !hasSalesSheet;
		elements.liquidityPanel.hidden = payload.hasLiquiditySheet === false;
		elements.companyPanel.hidden = payload.hasCompanySheet === false;
		renderSummary(assets, sales, liquidity, companyShares);
		renderAllocation(assets, liquidity);
		await renderAllocationTargets(assets, liquidity, payload.currentMep, true);
		renderPositions(assets, liquidity);
		renderLiquidity(liquidity);
		renderCompanyShares(companyShares);
		renderSales(sales);
		renderTransactionForm(assets);
		const quoteDate = payload.quoteUpdatedAt ? new Date(`${payload.quoteUpdatedAt}T12:00:00`).toLocaleDateString("es-AR") : "sin fecha";
		elements.updated.textContent = `Actualizado ${new Date(payload.updatedAt).toLocaleString("es-AR", { dateStyle: "medium", timeStyle: "short" })} · cotizaciones ${quoteDate} · MEP ${moneyFormatter.format(payload.currentMep)}`;
		if (!elements.performanceView.hidden) await loadMonthlyPerformance(true);
	} catch (error) {
		elements.updated.textContent = "No se pudieron actualizar los datos";
		elements.notice.textContent = `${error.message} Los datos de la cartera y los pesos pueden estar desactualizados.`;
		elements.notice.classList.remove("hidden");
		renderTransactionForm([]);
		elements.positionsBody.innerHTML = '<tr><td colspan="5" class="empty-state">No hay datos conectados todavía.</td></tr>';
		elements.liquidityBody.innerHTML = '<tr><td colspan="6" class="empty-state">No hay datos conectados todavía.</td></tr>';
		elements.companyBody.innerHTML = '<tr><td colspan="6" class="empty-state">No hay datos conectados todavía.</td></tr>';
		elements.salesBody.innerHTML = '<tr><td colspan="8" class="empty-state">No hay datos conectados todavía.</td></tr>';
	} finally {
		elements.refresh.disabled = false;
		elements.refresh.innerHTML = "<span aria-hidden=\"true\">⟳</span> Actualizar";
	}
}

elements.refresh.addEventListener("click", loadPortfolio);
elements.homeNav.addEventListener("click", () => setDashboardView("home"));
elements.portfolioNav.addEventListener("click", () => setDashboardView("portfolio"));
elements.operationsNav.addEventListener("click", () => setDashboardView("operations"));
elements.targetsNav.addEventListener("click", () => {
	setDashboardView("targets");
	loadPortfolio();
});
elements.performanceNav.addEventListener("click", () => {
	setDashboardView("performance");
	loadMonthlyPerformance();
});
elements.transactionKind.addEventListener("change", updateTransactionFormFields);
elements.transactionInstrumentType.addEventListener("change", updateTransactionFormFields);
elements.transactionSymbolSelect.addEventListener("change", updateTransactionFormFields);
elements.transactionForm.addEventListener("submit", async (event) => {
	event.preventDefault();
	if (!elements.transactionForm.reportValidity()) return;

	const kind = elements.transactionKind.value;
	const symbol = kind === "sell"
		? elements.transactionSymbolSelect.value
		: elements.transactionSymbolInput.value.trim().toUpperCase();
	const operation = {
		kind,
		date: elements.transactionDate.value,
		symbol,
		instrumentType: elements.transactionInstrumentType.value,
		quantity: Number(elements.transactionQuantity.value),
		unitPrice: Number(elements.transactionUnitPrice.value),
		targetPrice: kind === "buy" ? elements.transactionTargetPrice.value : "",
	};
	elements.transactionSubmit.disabled = true;
	setTransactionStatus("Guardando la operación en tu archivo de Drive…");
	try {
		const result = await requestJson("/api/transactions", {
			method: "POST",
			body: JSON.stringify(operation),
		});
		elements.transactionForm.reset();
		elements.transactionDate.value = getLocalDateInputValue();
		elements.transactionKind.value = "buy";
		elements.transactionInstrumentType.value = "CEDEAR";
		updateTransactionFormFields();
		const location = result.operation.savedRange ? ` en ${result.operation.savedRange}` : "";
		setTransactionStatus(`${result.operation.kind === "buy" ? "Compra" : "Venta"} de ${result.operation.symbol} guardada${location}. Actualizando cartera…`);
		await loadPortfolio();
		setTransactionStatus(`${result.operation.kind === "buy" ? "Compra" : "Venta"} de ${result.operation.symbol} guardada correctamente${location}.`);
	} catch (error) {
		setTransactionStatus(error.message, true);
	} finally {
		elements.transactionSubmit.disabled = false;
	}
});
elements.allocationTargetsBody.addEventListener("input", (event) => {
	if (!event.target.matches("[data-target-symbol]")) return;
	clearAllocationTargetResults();
	updateAllocationTargetControls();
});
elements.allocationTargetsBody.addEventListener("change", async (event) => {
	if (event.target.matches("[data-instrument-symbol]")) {
		const symbol = event.target.dataset.instrumentSymbol;
		const row = allocationRows.find((item) => item.symbol === symbol);
		if (!row) return;
		row.instrumentType = event.target.value;
		row.quote = null;
		row.quoteError = "";
		const requestId = ++targetQuoteRequestSequence;
		row.quoteRequestId = requestId;
		const input = elements.allocationTargetsBody.querySelector(`[data-target-symbol="${CSS.escape(symbol)}"]`);
		input.dataset.targetInstrumentType = row.instrumentType;
		const resultCell = elements.allocationTargetsBody.querySelector(`[data-allocation-row="${CSS.escape(symbol)}"] .target-result`);
		clearAllocationTargetResults();
		resultCell.textContent = "Consultando cotización…";
		updateAllocationTargetControls();
		try {
			const quote = await fetchAllocationTargetQuote(symbol, row.instrumentType);
			if (row.quoteRequestId !== requestId) return;
			row.quote = quote;
			allocationQuoteCache.set(getAllocationQuoteKey(symbol, row.instrumentType), quote);
			resultCell.textContent = "Cotización lista";
		} catch (error) {
			if (row.quoteRequestId !== requestId) return;
			row.quoteError = error.message;
			resultCell.textContent = error.message;
		}
		clearAllocationTargetResults();
		updateAllocationTargetControls();
		return;
	}
});
elements.allocationTargetsBody.addEventListener("click", async (event) => {
	const button = event.target.closest("[data-remove-target]");
	if (!button) return;
	captureAllocationTargetsFromForm();
	allocationTargets = allocationTargets.filter((target) => target.symbol !== button.dataset.removeTarget);
	await renderAllocationTargets(allocationPortfolioAssets, allocationPortfolioLiquidity, allocationMep);
});
elements.targetAddForm.addEventListener("submit", async (event) => {
	event.preventDefault();
	const symbol = elements.targetSymbolInput.value.trim().toUpperCase();
	const instrumentType = elements.targetInstrumentType.value;
	if (!isValidTargetSymbol(symbol)) {
		updateAllocationTargetControls("Ingresá un símbolo válido.", true);
		return;
	}
	if (allocationRows.some((row) => row.symbol === symbol)) {
		updateAllocationTargetControls(`${symbol} ya aparece en los objetivos.`, true);
		return;
	}
	elements.addTargetAssetButton.disabled = true;
	elements.targetStatus.classList.remove("error");
	elements.targetStatus.textContent = `Consultando cotización de ${symbol}…`;
	try {
		const quote = await fetchAllocationTargetQuote(symbol, instrumentType);
		allocationQuoteCache.set(getAllocationQuoteKey(symbol, instrumentType), quote);
		captureAllocationTargetsFromForm();
		allocationTargets.push({ symbol, targetPercent: 0, instrumentType });
		elements.targetAddForm.reset();
		elements.targetInstrumentType.value = "CEDEAR";
		await renderAllocationTargets(allocationPortfolioAssets, allocationPortfolioLiquidity, allocationMep);
		const row = allocationRows.find((item) => item.symbol === symbol);
		if (row) row.quote = quote;
		updateAllocationTargetControls(`${symbol} agregado. Asignale un porcentaje objetivo.`);
	} catch (error) {
		updateAllocationTargetControls(error.message, true);
	} finally {
		elements.addTargetAssetButton.disabled = false;
	}
});
elements.saveTargets.addEventListener("click", async () => {
	elements.saveTargets.disabled = true;
	elements.targetStatus.classList.remove("error");
	elements.targetStatus.textContent = "Guardando porcentajes…";
	try {
		await requestJson("/api/allocation-targets", {
			method: "PUT",
			body: JSON.stringify({ targets: getAllocationTargetPercentages() }),
		});
		allocationTargets = getAllocationTargetPercentages();
		updateAllocationTargetControls("Porcentajes guardados en tu cuenta.");
	} catch (error) {
		updateAllocationTargetControls(error.message, true);
	} finally {
		elements.saveTargets.disabled = !hasValidAllocationTargetTotal();
	}
});
elements.calculateTargets.addEventListener("click", calculateAllocationTargets);
elements.loginTab.addEventListener("click", () => setAuthMode("login"));
elements.registerTab.addEventListener("click", () => setAuthMode("register"));
elements.loginForm.addEventListener("submit", (event) => handleAuthSubmit(event, "/api/login"));
elements.registerForm.addEventListener("submit", (event) => handleAuthSubmit(event, "/api/register"));
elements.setupForm.addEventListener("submit", async (event) => {
	event.preventDefault();
	const submit = elements.setupForm.querySelector("button[type='submit']");
	submit.disabled = true;
	showMessage(elements.setupMessage, "");
	try {
		await requestJson("/api/setup", {
			method: "POST",
			body: JSON.stringify({ sheetUrl: elements.sheetLink.value }),
		});
		elements.setupForm.reset();
		showScreen("dashboard");
		await loadPortfolio();
	} catch (error) {
		showMessage(elements.setupMessage, error.message);
	} finally {
		submit.disabled = false;
	}
});
elements.setupLogout.addEventListener("click", logout);
elements.dashboardLogout.addEventListener("click", logout);
elements.transactionDate.value = getLocalDateInputValue();
updateTransactionFormFields();
elements.copyServiceEmail.addEventListener("click", async () => {
	const email = elements.serviceAccountEmail.textContent;
	if (!email || email.includes("No está configurada")) return;
	try {
		await navigator.clipboard.writeText(email);
		elements.copyServiceEmail.textContent = "Copiado";
		setTimeout(() => { elements.copyServiceEmail.textContent = "Copiar"; }, 1500);
	} catch {
		showMessage(elements.setupMessage, "No pude copiarlo automáticamente. Seleccioná el correo y copialo manualmente.");
	}
});
initializeApp();
