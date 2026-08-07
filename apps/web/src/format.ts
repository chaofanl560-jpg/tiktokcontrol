export function formatNumber(value?: number) {
  if (value === undefined) return "--";
  return new Intl.NumberFormat("zh-CN", { notation: value >= 10000 ? "compact" : "standard", maximumFractionDigits: 1 }).format(value);
}

export function formatDate(value: string, includeTime: unknown = true) {
  const shouldIncludeTime = includeTime !== false;
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    ...(shouldIncludeTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(new Date(value));
}

export function formatPercent(value: number) {
  return `${value.toFixed(2)}%`;
}
