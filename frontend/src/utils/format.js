const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const compactCurrencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

export function formatCurrency(value) {
  return currencyFormatter.format(Number.isFinite(value) ? value : 0)
}

export function formatCompactCurrency(value) {
  const num = Number.isFinite(value) ? value : 0
  return num >= 10000 ? compactCurrencyFormatter.format(num) : currencyFormatter.format(num)
}

export function getStockMeta(quantity) {
  const qty = Number(quantity) || 0
  if (qty <= 0) {
    return {
      key: 'out',
      label: 'DEPLETED',
      humanLabel: 'Out of stock',
      badgeClass: 'bg-coral-soft text-coral border-coral/30',
      dotClass: 'bg-coral',
      barClass: 'bg-coral',
      barWidth: 0,
    }
  }
  if (qty <= 5) {
    return {
      key: 'low',
      label: 'LOW STOCK',
      humanLabel: 'Low stock',
      badgeClass: 'bg-amber-soft text-amber border-amber/30',
      dotClass: 'bg-amber',
      barClass: 'bg-amber',
      barWidth: Math.min(100, Math.max(14, (qty / 30) * 100)),
    }
  }
  return {
    key: 'in',
    label: 'IN STOCK',
    humanLabel: 'In stock',
    badgeClass: 'bg-mint-soft text-mint border-mint/25',
    dotClass: 'bg-mint',
    barClass: 'bg-mint',
    barWidth: Math.min(100, Math.max(24, (qty / 30) * 100)),
  }
}

export function formatSku(id) {
  const str = String(id ?? 0).padStart(4, '0')
  return `FS-${str}`
}
