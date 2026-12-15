export function calculateHoldingsSummary(holdings = []) {
  const totalInvestment = holdings.reduce(
    (sum, stock) => sum + Number(stock.avg || 0) * Number(stock.qty || 0),
    0
  );
  const currentValue = holdings.reduce(
    (sum, stock) => sum + Number(stock.price || 0) * Number(stock.qty || 0),
    0
  );
  const pnl = currentValue - totalInvestment;
  const pnlPercent =
    totalInvestment > 0 ? (pnl / totalInvestment) * 100 : 0;

  return {
    count: holdings.length,
    totalInvestment,
    currentValue,
    pnl,
    pnlPercent,
  };
}

export function splitCurrencyParts(value) {
  const safe = Number.isFinite(value) ? value : 0;
  const fixed = safe.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const [integerPart, decimalPart = "00"] = fixed.split(".");
  return { integerPart, decimalPart };
}

export function formatCurrency(value) {
  const safe = Number.isFinite(value) ? value : 0;
  return safe.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatCompactCurrency(value) {
  const safe = Number.isFinite(value) ? value : 0;
  if (Math.abs(safe) >= 1000) {
    return `${(safe / 1000).toFixed(2)}k`;
  }
  return safe.toFixed(2);
}
