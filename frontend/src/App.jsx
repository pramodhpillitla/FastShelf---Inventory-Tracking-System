import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import AnimatedNumber from './components/AnimatedNumber'
import Barcode from './components/Barcode'
import DeleteModal from './components/DeleteModal'
import {
  BoxEmptyIcon,
  ChevronSortIcon,
  CloseIcon,
  EditIcon,
  GridIcon,
  LayersIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  ShelfMark,
  TableIcon,
  TrashIcon,
} from './components/Icons'
import ProductInspector from './components/ProductInspector'
import ProductModal from './components/ProductModal'
import ToastStack from './components/ToastStack'
import { SAMPLE_PRODUCTS } from './data/sampleProducts'
import {
  createProduct,
  deleteProduct,
  fetchProducts,
  updateProduct,
} from './services/productsApi'
import {
  formatCompactCurrency,
  formatCurrency,
  formatSku,
  getStockMeta,
} from './utils/format'

const NAV_ITEMS = [
  { key: 'all', label: 'All Inventory', dot: 'bg-volt' },
  { key: 'in', label: 'In Stock', dot: 'bg-mint' },
  { key: 'low', label: 'Low Stock', dot: 'bg-amber' },
  { key: 'out', label: 'Depleted', dot: 'bg-coral' },
]

function LoadingRows() {
  return (
    <div className="divide-y divide-line border-b border-line">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-4">
          <div className="skeleton-dark h-4 w-16 rounded-sm" />
          <div className="flex-1 space-y-2">
            <div className="skeleton-dark h-4 w-48 rounded-sm" />
            <div className="skeleton-dark h-3 w-72 max-w-full rounded-sm" />
          </div>
          <div className="skeleton-dark h-4 w-16 rounded-sm" />
          <div className="skeleton-dark h-5 w-20 rounded-sm" />
        </div>
      ))}
    </div>
  )
}

export default function App() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [apiStatus, setApiStatus] = useState('checking') // 'live' | 'preview' | 'offline' | 'checking'

  const [stockFilter, setStockFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('id')
  const [sortDir, setSortDir] = useState('asc')
  const [viewMode, setViewMode] = useState('table') // 'table' | 'tiles'
  const [selectedId, setSelectedId] = useState(null)

  const [modalState, setModalState] = useState({ open: false, mode: 'create', product: null })
  const [saving, setSaving] = useState(false)
  const [adjustingId, setAdjustingId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [toasts, setToasts] = useState([])

  const searchRef = useRef(null)
  const toastTimersRef = useRef(new Map())

  const pushToast = useCallback((tone, title, message = '') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    setToasts((prev) => [...prev.slice(-3), { id, tone, title, message }])
    const timer = setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
      toastTimersRef.current.delete(id)
    }, 3400)
    toastTimersRef.current.set(id, timer)
  }, [])

  const dismissToast = useCallback((id) => {
    const timer = toastTimersRef.current.get(id)
    if (timer) {
      clearTimeout(timer)
      toastTimersRef.current.delete(id)
    }
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  useEffect(() => {
    const timers = toastTimersRef.current
    return () => {
      timers.forEach((timer) => clearTimeout(timer))
      timers.clear()
    }
  }, [])

  const handleRefresh = useCallback(async () => {
    setRefreshing(true)
    try {
      const data = await fetchProducts()
      setProducts(data)
      setApiStatus('live')
      if (data.length > 0) setSelectedId((curr) => curr ?? data[0].id)
      pushToast('success', 'Synced with FastAPI', `${data.length} SKU(s) indexed`)
    } catch {
      setApiStatus((prev) => (prev === 'preview' ? 'preview' : 'offline'))
      pushToast('info', 'API unreachable', 'Start backend on :8000 or load demo catalog')
    } finally {
      setRefreshing(false)
    }
  }, [pushToast])

  useEffect(() => {
    let active = true
    fetchProducts()
      .then((data) => {
        if (!active) return
        setProducts(data)
        setApiStatus('live')
        if (data.length > 0) setSelectedId(data[0].id)
      })
      .catch(() => {
        if (!active) return
        setApiStatus('offline')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleLoadSample = () => {
    setProducts(SAMPLE_PRODUCTS)
    setSelectedId(SAMPLE_PRODUCTS[0].id)
    setApiStatus('preview')
    pushToast('info', 'Demo catalog loaded', 'In-memory mode until :8000 responds')
  }

  const counts = useMemo(() => {
    let inCount = 0
    let lowCount = 0
    let outCount = 0
    let totalUnits = 0
    let totalValue = 0

    for (const p of products) {
      const q = Number(p.quantity) || 0
      const pr = Number(p.price) || 0
      totalUnits += q
      totalValue += q * pr
      if (q <= 0) outCount += 1
      else if (q <= 5) lowCount += 1
      else inCount += 1
    }

    return {
      all: products.length,
      in: inCount,
      low: lowCount,
      out: outCount,
      totalUnits,
      totalValue,
      healthyPct: products.length ? (inCount / products.length) * 100 : 0,
      lowPct: products.length ? (lowCount / products.length) * 100 : 0,
      outPct: products.length ? (outCount / products.length) * 100 : 0,
    }
  }, [products])

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = products.filter((p) => {
      const meta = getStockMeta(p.quantity)
      if (stockFilter !== 'all' && meta.key !== stockFilter) return false
      if (!q) return true
      return (
        String(p.id).includes(q) ||
        formatSku(p.id).toLowerCase().includes(q) ||
        p.name?.toLowerCase().includes(q) ||
        p.description?.toLowerCase().includes(q)
      )
    })

    return [...list].sort((a, b) => {
      let cmp
      if (sortBy === 'name') cmp = (a.name || '').localeCompare(b.name || '')
      else if (sortBy === 'price') cmp = (Number(a.price) || 0) - (Number(b.price) || 0)
      else if (sortBy === 'quantity') cmp = (Number(a.quantity) || 0) - (Number(b.quantity) || 0)
      else cmp = (Number(a.id) || 0) - (Number(b.id) || 0)
      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [products, search, stockFilter, sortBy, sortDir])

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedId) ?? null,
    [products, selectedId],
  )

  const suggestedId = useMemo(() => {
    if (products.length === 0) return 201
    return Math.max(...products.map((p) => Number(p.id) || 0)) + 1
  }, [products])

  const existingIds = useMemo(() => products.map((p) => Number(p.id)), [products])

  // Keyboard shortcuts: "/" search, "n" new product, ArrowUp/ArrowDown navigate rows
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
      if (typing || modalState.open || deleteTarget) return

      if (e.key === '/') {
        e.preventDefault()
        searchRef.current?.focus()
      } else if (e.key.toLowerCase() === 'n') {
        e.preventDefault()
        setModalState({ open: true, mode: 'create', product: null })
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (filteredProducts.length === 0) return
        e.preventDefault()
        const idx = filteredProducts.findIndex((p) => p.id === selectedId)
        const nextIdx =
          e.key === 'ArrowDown'
            ? (idx + 1) % filteredProducts.length
            : (idx - 1 + filteredProducts.length) % filteredProducts.length
        setSelectedId(filteredProducts[nextIdx].id)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [filteredProducts, selectedId, modalState.open, deleteTarget])

  const handleSortClick = (field) => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortBy(field)
      setSortDir('asc')
    }
  }

  const handleModalSubmit = async (payload) => {
    setSaving(true)
    const isEdit = modalState.mode === 'edit'
    try {
      if (apiStatus === 'live') {
        if (isEdit) {
          const updated = await updateProduct(payload.id, payload)
          const item = updated?.id ? updated : payload
          setProducts((prev) => prev.map((p) => (p.id === payload.id ? item : p)))
          pushToast('success', 'Record updated', `${formatSku(payload.id)} saved`)
        } else {
          const created = await createProduct(payload)
          const item = created?.id ? created : payload
          setProducts((prev) => [...prev, item])
          setSelectedId(item.id)
          pushToast('success', 'SKU registered', `${formatSku(payload.id)} added`)
        }
      } else {
        setApiStatus('preview')
        if (isEdit) {
          setProducts((prev) => prev.map((p) => (p.id === payload.id ? payload : p)))
          pushToast('success', 'Updated (demo)', `${formatSku(payload.id)} modified locally`)
        } else {
          setProducts((prev) => [...prev, payload])
          setSelectedId(payload.id)
          pushToast('success', 'Added (demo)', `${formatSku(payload.id)} stored in memory`)
        }
      }
      setModalState((prev) => ({ ...prev, open: false }))
    } catch (err) {
      pushToast('error', 'Save failed', err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleAdjustQuantity = async (product, nextQty) => {
    setAdjustingId(product.id)
    const updatedPayload = { ...product, quantity: nextQty }
    try {
      if (apiStatus === 'live') {
        const res = await updateProduct(product.id, updatedPayload)
        const item = res?.id ? res : updatedPayload
        setProducts((prev) => prev.map((p) => (p.id === product.id ? item : p)))
      } else {
        setProducts((prev) => prev.map((p) => (p.id === product.id ? updatedPayload : p)))
      }
    } catch (err) {
      pushToast('error', 'Stock update failed', err.message)
    } finally {
      setAdjustingId(null)
    }
  }

  const handleConfirmDelete = async (product) => {
    setDeleting(true)
    try {
      if (apiStatus === 'live') {
        await deleteProduct(product.id)
      }
      setProducts((prev) => prev.filter((p) => p.id !== product.id))
      if (selectedId === product.id) setSelectedId(null)
      setDeleteTarget(null)
      pushToast('success', 'SKU deleted', `${formatSku(product.id)} removed`)
    } catch (err) {
      pushToast('error', 'Delete failed', err.message)
    } finally {
      setDeleting(false)
    }
  }

  const activeNavLabel = NAV_ITEMS.find((n) => n.key === stockFilter)?.label ?? 'All Inventory'

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-void text-chalk lg:flex-row">
      {/* Left Rail Sidebar */}
      <aside className="flex shrink-0 flex-col border-b border-line bg-panel lg:w-64 lg:border-r lg:border-b-0">
        {/* Brand */}
        <div className="flex h-16 items-center justify-between border-b border-line px-4">
          <div className="flex items-center gap-2.5">
            <ShelfMark className="h-8 w-8" />
            <div>
              <p className="font-display text-base leading-none font-bold tracking-tight text-chalk">
                FastShelf
              </p>
              <p className="mt-1 font-mono text-[10px] tracking-[0.14em] text-graphite uppercase">
                Stock Console
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="btn-snap rounded-md border border-line bg-surface p-1.5 text-pewter hover:border-line-strong hover:text-chalk cursor-pointer lg:hidden"
            aria-label="Sync API"
          >
            <RefreshIcon className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Filter Navigation */}
        <nav className="flex gap-1 overflow-x-auto px-3 py-3 lg:flex-col lg:gap-1 lg:overflow-visible">
          <p className="mb-1.5 hidden px-2.5 font-mono text-[10px] font-medium tracking-[0.14em] text-graphite uppercase lg:block">
            Views
          </p>
          {NAV_ITEMS.map((item) => {
            const active = stockFilter === item.key
            const count = counts[item.key]
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setStockFilter(item.key)}
                className={`btn-snap relative flex shrink-0 items-center justify-between gap-3 rounded-md px-2.5 py-2 text-left text-xs font-medium cursor-pointer ${
                  active
                    ? 'bg-elevated text-chalk'
                    : 'text-pewter hover:bg-surface hover:text-chalk'
                }`}
              >
                {active && (
                  <span className="hidden lg:block absolute top-1.5 bottom-1.5 left-0 w-[2.5px] rounded-r-full bg-volt" />
                )}
                <span className="flex items-center gap-2.5 pl-0 lg:pl-1">
                  <span className={`h-1.5 w-1.5 rounded-full ${item.dot}`} />
                  <span>{item.label}</span>
                </span>
                <span
                  className={`rounded-sm px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                    active ? 'bg-void text-volt' : 'bg-surface text-graphite'
                  }`}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </nav>

        {/* Telemetry Block (Desktop) */}
        <div className="mt-auto hidden space-y-3 border-t border-line p-4 lg:block">
          <p className="font-mono text-[10px] font-medium tracking-[0.14em] text-graphite uppercase">
            Telemetry
          </p>

          <div className="rounded-lg border border-line bg-surface p-3.5">
            <div className="flex items-baseline justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-graphite">
                Valuation
              </span>
              <span className="font-display text-lg font-bold text-volt tabular-nums">
                <AnimatedNumber
                  value={counts.totalValue}
                  formatter={(n) => formatCompactCurrency(n)}
                />
              </span>
            </div>

            <div className="mt-2.5 flex items-baseline justify-between border-t border-line pt-2.5">
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-graphite">
                Total Units
              </span>
              <span className="font-mono text-sm font-medium text-chalk tabular-nums">
                <AnimatedNumber
                  value={counts.totalUnits}
                  formatter={(n) => Math.round(n).toLocaleString()}
                />
              </span>
            </div>

            {/* Segmented health bar */}
            <div className="mt-3 flex h-1.5 w-full overflow-hidden rounded-xs bg-void">
              <div
                className="bg-mint transition-all duration-500"
                style={{ width: `${counts.healthyPct}%` }}
              />
              <div
                className="bg-amber transition-all duration-500"
                style={{ width: `${counts.lowPct}%` }}
              />
              <div
                className="bg-coral transition-all duration-500"
                style={{ width: `${counts.outPct}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between font-mono text-[9px] text-graphite uppercase">
              <span>{counts.in} ok</span>
              <span>{counts.low} low</span>
              <span>{counts.out} out</span>
            </div>
          </div>

          {/* API Connection Card */}
          <div className="rounded-lg border border-line bg-void p-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-mono text-[11px] font-medium text-chalk">
                <span
                  className={`h-2 w-2 rounded-full ${
                    apiStatus === 'live'
                      ? 'bg-mint anim-live-dot'
                      : apiStatus === 'preview'
                        ? 'bg-amber'
                        : apiStatus === 'offline'
                          ? 'bg-coral'
                          : 'bg-graphite'
                  }`}
                />
                {apiStatus === 'live'
                  ? 'API Live'
                  : apiStatus === 'preview'
                    ? 'Demo Mode'
                    : apiStatus === 'offline'
                      ? 'API Offline'
                      : 'Checking'}
              </span>
              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                className="btn-snap rounded p-1 text-graphite hover:bg-surface hover:text-chalk cursor-pointer"
                title="Retry / sync API"
              >
                <RefreshIcon className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              </button>
            </div>
            <p className="mt-1 font-mono text-[10px] text-graphite">
              localhost:8000/products
            </p>
            {apiStatus === 'offline' && (
              <button
                type="button"
                onClick={handleLoadSample}
                className="btn-snap mt-2.5 w-full rounded-md border border-line-strong bg-surface py-1.5 font-mono text-[10px] font-medium text-volt hover:bg-elevated cursor-pointer"
              >
                Load Demo Catalog
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Center Workspace + Right Inspector */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {/* Top Command Bar */}
        <header className="flex h-16 shrink-0 items-center gap-3 border-b border-line bg-panel/70 px-4 backdrop-blur-sm sm:px-6">
          <div className="hidden items-center gap-2 text-xs md:flex">
            <LayersIcon className="h-3.5 w-3.5 text-graphite" />
            <span className="text-graphite">Inventory</span>
            <span className="text-line-strong">/</span>
            <span className="font-medium text-chalk">{activeNavLabel}</span>
          </div>

          <div className="relative flex-1 md:mx-4 md:max-w-md">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-graphite" />
            <input
              ref={searchRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by SKU, name, or note..."
              className="w-full rounded-md border border-line bg-surface py-1.5 pr-12 pl-9 text-xs text-chalk placeholder:text-graphite focus:border-volt/60 focus:outline-none focus:ring-2 focus:ring-volt/15 transition-all sm:text-sm"
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-graphite hover:text-chalk cursor-pointer"
                aria-label="Clear search"
              >
                <CloseIcon className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded border border-line bg-void px-1.5 py-0.5 font-mono text-[10px] text-graphite sm:inline">
                /
              </kbd>
            )}
          </div>

          <div className="ml-auto flex items-center gap-2">
            {/* View Switcher */}
            <div className="hidden items-center rounded-md border border-line bg-surface p-0.5 sm:flex">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`btn-snap inline-flex items-center gap-1 rounded-sm px-2 py-1 text-[11px] font-medium cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-elevated text-volt'
                    : 'text-graphite hover:text-pewter'
                }`}
                aria-label="Index table view"
              >
                <TableIcon className="h-3.5 w-3.5" />
                <span>Index</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('tiles')}
                className={`btn-snap inline-flex items-center gap-1 rounded-sm px-2 py-1 text-[11px] font-medium cursor-pointer ${
                  viewMode === 'tiles'
                    ? 'bg-elevated text-volt'
                    : 'text-graphite hover:text-pewter'
                }`}
                aria-label="Spec tiles view"
              >
                <GridIcon className="h-3.5 w-3.5" />
                <span>Tiles</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setModalState({ open: true, mode: 'create', product: null })}
              className="btn-snap inline-flex items-center gap-1.5 rounded-md bg-volt px-3 py-1.5 text-xs font-semibold text-volt-ink hover:bg-volt-hover sm:px-3.5 sm:py-2 cursor-pointer"
            >
              <PlusIcon className="h-3.5 w-3.5" />
              <span>New SKU</span>
              <kbd className="ml-1 hidden rounded bg-volt-ink/15 px-1 font-mono text-[9px] font-bold lg:inline">
                N
              </kbd>
            </button>
          </div>
        </header>

        {/* Mobile Offline Banner */}
        {apiStatus === 'offline' && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber/30 bg-amber-soft px-4 py-2.5 text-xs lg:hidden">
            <span className="font-mono text-[11px] text-amber">
              Backend offline (:8000)
            </span>
            <button
              type="button"
              onClick={handleLoadSample}
              className="rounded-sm bg-volt px-2.5 py-1 font-mono text-[10px] font-semibold text-volt-ink cursor-pointer"
            >
              Load Demo
            </button>
          </div>
        )}

        {/* Split Content Area */}
        <div className="flex min-h-0 flex-1 overflow-hidden">
          {/* Primary List / Grid Scroll Region */}
          <main className="min-w-0 flex-1 overflow-y-auto">
            {loading ? (
              <LoadingRows />
            ) : filteredProducts.length === 0 ? (
              <div className="anim-panel flex h-full min-h-[360px] flex-col items-center justify-center px-6 py-16 text-center">
                <BoxEmptyIcon className="h-14 w-14" />
                <h2 className="mt-4 font-display text-xl font-semibold text-chalk">
                  {products.length === 0 ? 'Index is empty' : 'No matching SKUs'}
                </h2>
                <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-pewter">
                  {products.length === 0
                    ? 'Register your first product to begin tracking stock, or load the sample hardware catalog.'
                    : 'Clear your search query or switch back to All Inventory.'}
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                  {products.length === 0 ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setModalState({ open: true, mode: 'create', product: null })}
                        className="btn-snap inline-flex items-center gap-1.5 rounded-md bg-volt px-4 py-2 text-xs font-semibold text-volt-ink hover:bg-volt-hover cursor-pointer"
                      >
                        <PlusIcon className="h-3.5 w-3.5" />
                        Register SKU
                      </button>
                      {apiStatus !== 'live' && (
                        <button
                          type="button"
                          onClick={handleLoadSample}
                          className="btn-snap rounded-md border border-line-strong bg-surface px-4 py-2 text-xs font-medium text-chalk hover:bg-elevated cursor-pointer"
                        >
                          Load Demo Catalog
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setSearch('')
                        setStockFilter('all')
                      }}
                      className="btn-snap rounded-md border border-line-strong bg-surface px-4 py-2 text-xs font-medium text-chalk hover:bg-elevated cursor-pointer"
                    >
                      Reset filters
                    </button>
                  )}
                </div>
              </div>
            ) : viewMode === 'table' ? (
              <div className="anim-panel">
                {/* Offline banner on desktop when live table has items or offline with 0 handled above */}
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[620px] border-collapse text-left">
                    <thead className="sticky top-0 z-10 border-b border-line bg-panel/95 backdrop-blur-sm">
                      <tr className="font-mono text-[10px] font-medium tracking-[0.12em] text-graphite uppercase">
                        {[
                          { key: 'id', label: 'SKU' },
                          { key: 'name', label: 'Item' },
                          { key: 'price', label: 'Unit', align: 'text-right' },
                          { key: 'quantity', label: 'Stock' },
                        ].map((col) => (
                          <th key={col.key} className={`px-5 py-3 ${col.align ?? ''}`}>
                            <button
                              type="button"
                              onClick={() => handleSortClick(col.key)}
                              className="inline-flex items-center gap-1 hover:text-chalk cursor-pointer"
                            >
                              {col.label}
                              <ChevronSortIcon direction={sortBy === col.key ? sortDir : null} />
                            </button>
                          </th>
                        ))}
                        <th className="px-5 py-3 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {filteredProducts.map((product) => {
                        const stock = getStockMeta(product.quantity)
                        const selected = product.id === selectedId
                        return (
                          <tr
                            key={product.id}
                            onClick={() => setSelectedId(product.id)}
                            className={`group cursor-pointer transition-colors ${
                              selected
                                ? 'bg-elevated/90'
                                : 'hover:bg-surface/80'
                            }`}
                          >
                            <td className="relative px-5 py-3.5 align-middle">
                              {selected && (
                                <span className="absolute top-0 bottom-0 left-0 w-[2.5px] bg-volt" />
                              )}
                              <span
                                className={`font-mono text-xs font-medium ${
                                  selected ? 'text-volt' : 'text-pewter'
                                }`}
                              >
                                {formatSku(product.id)}
                              </span>
                            </td>
                            <td className="max-w-xs px-5 py-3.5 align-middle">
                              <p className="truncate font-display text-sm font-semibold text-chalk">
                                {product.name}
                              </p>
                              <p className="mt-0.5 truncate text-xs text-graphite">
                                {product.description}
                              </p>
                            </td>
                            <td className="px-5 py-3.5 text-right align-middle font-mono text-xs font-medium text-chalk tabular-nums">
                              {formatCurrency(Number(product.price))}
                            </td>
                            <td className="px-5 py-3.5 align-middle">
                              <div className="flex items-center gap-2.5">
                                <span className="w-7 font-mono text-xs font-medium text-chalk tabular-nums">
                                  {product.quantity}
                                </span>
                                <div className="h-1.5 w-16 overflow-hidden rounded-xs bg-void">
                                  <div
                                    className={`h-full transition-all duration-500 ${stock.barClass}`}
                                    style={{ width: `${stock.barWidth}%` }}
                                  />
                                </div>
                              </div>
                            </td>
                            <td className="px-5 py-3.5 text-right align-middle">
                              <div className="inline-flex items-center gap-2">
                                <span
                                  className={`inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-mono text-[10px] font-medium ${stock.badgeClass}`}
                                >
                                  <span className={`h-1.5 w-1.5 rounded-full ${stock.dotClass}`} />
                                  {stock.label}
                                </span>
                                <div className="hidden items-center gap-1 xl:group-hover:flex">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      setModalState({ open: true, mode: 'edit', product })
                                    }}
                                    className="rounded p-1 text-pewter hover:bg-void hover:text-volt cursor-pointer"
                                    aria-label={`Edit ${product.name}`}
                                  >
                                    <EditIcon className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      setDeleteTarget(product)
                                    }}
                                    className="rounded p-1 text-pewter hover:bg-void hover:text-coral cursor-pointer"
                                    aria-label={`Delete ${product.name}`}
                                  >
                                    <TrashIcon className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Keyboard shortcut footer */}
                <div className="flex items-center justify-between border-t border-line px-5 py-3 font-mono text-[10px] text-graphite">
                  <span>
                    Showing {filteredProducts.length} of {products.length} indexed SKUs
                  </span>
                  <span className="hidden items-center gap-3 sm:inline-flex">
                    <span>
                      <kbd className="rounded border border-line bg-surface px-1 py-0.5 text-pewter">↑↓</kbd> select
                    </span>
                    <span>
                      <kbd className="rounded border border-line bg-surface px-1 py-0.5 text-pewter">/</kbd> search
                    </span>
                    <span>
                      <kbd className="rounded border border-line bg-surface px-1 py-0.5 text-pewter">N</kbd> new
                    </span>
                  </span>
                </div>
              </div>
            ) : (
              <div className="anim-panel grid grid-cols-1 gap-3.5 p-5 sm:grid-cols-2">
                {filteredProducts.map((product) => {
                  const stock = getStockMeta(product.quantity)
                  const selected = product.id === selectedId
                  return (
                    <article
                      key={product.id}
                      onClick={() => setSelectedId(product.id)}
                      className={`tile-hover cursor-pointer rounded-lg border p-4 ${
                        selected
                          ? 'border-volt/70 bg-elevated'
                          : 'border-line bg-surface'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`font-mono text-[11px] font-medium ${selected ? 'text-volt' : 'text-pewter'}`}>
                          {formatSku(product.id)}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-mono text-[10px] font-medium ${stock.badgeClass}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${stock.dotClass}`} />
                          {stock.label}
                        </span>
                      </div>

                      <h3 className="mt-3 truncate font-display text-base font-semibold text-chalk">
                        {product.name}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-pewter">
                        {product.description}
                      </p>

                      <div className="mt-4 rounded-sm bg-void/90 px-2.5 py-2 text-chalk/75">
                        <Barcode value={product.id} height={20} />
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
                        <span className="font-mono text-sm font-semibold text-chalk tabular-nums">
                          {formatCurrency(Number(product.price))}
                        </span>
                        <span className="font-mono text-xs text-pewter tabular-nums">
                          {product.quantity} units
                        </span>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </main>

          {/* Desktop Right Inspector */}
          <div className="hidden lg:flex">
            <ProductInspector
              product={selectedProduct}
              adjustingId={adjustingId}
              onClose={() => setSelectedId(null)}
              onEdit={(p) => setModalState({ open: true, mode: 'edit', product: p })}
              onDelete={(p) => setDeleteTarget(p)}
              onAdjustQuantity={handleAdjustQuantity}
            />
          </div>
        </div>
      </div>

      {/* Mobile Inspector Overlay */}
      {selectedProduct && (
        <div className="fixed inset-0 z-40 flex justify-end lg:hidden">
          <button
            type="button"
            aria-label="Close inspector"
            onClick={() => setSelectedId(null)}
            className="anim-backdrop fixed inset-0 bg-black/70 backdrop-blur-xs cursor-pointer"
          />
          <div className="relative z-10 h-full w-full max-w-xs">
            <ProductInspector
              product={selectedProduct}
              adjustingId={adjustingId}
              onClose={() => setSelectedId(null)}
              onEdit={(p) => setModalState({ open: true, mode: 'edit', product: p })}
              onDelete={(p) => setDeleteTarget(p)}
              onAdjustQuantity={handleAdjustQuantity}
            />
          </div>
        </div>
      )}

      {/* Centered Add/Edit Modal */}
      {modalState.open && (
        <ProductModal
          key={`${modalState.mode}-${modalState.product?.id ?? 'new'}`}
          mode={modalState.mode}
          initialProduct={modalState.product}
          suggestedId={suggestedId}
          existingIds={existingIds}
          saving={saving}
          onClose={() => !saving && setModalState((prev) => ({ ...prev, open: false }))}
          onSubmit={handleModalSubmit}
        />
      )}

      <DeleteModal
        product={deleteTarget}
        deleting={deleting}
        onCancel={() => !deleting && setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}
