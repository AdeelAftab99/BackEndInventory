"use client";

import {
  Activity,
  AlertTriangle,
  ArrowDownToLine,
  ArrowDownUp,
  ArrowLeft,
  ArrowRight,
  Bell,
  Boxes,
  Check,
  ChevronDown,
  CircleHelp,
  LayoutDashboard,
  ListFilter,
  MapPin,
  PackageCheck,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Truck,
  Warehouse,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ApiError,
  fetchInventory,
  fetchSummary,
  removeInventory,
  saveInventory,
  type InventorySummary,
} from "@/lib/api-client";
import { categories, getInventoryStatus, type InventoryInput, type InventoryItem } from "@/lib/inventory";

const emptyForm: InventoryInput = {
  sku: "",
  name: "",
  category: "Components",
  supplier: "",
  quantity: 0,
  reorderLevel: 5,
  unitCost: 0,
  location: "",
};

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const preciseCurrency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 });
const number = new Intl.NumberFormat("en-US");

export default function InventoryDashboard() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [summary, setSummary] = useState<InventorySummary | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [pageInfo, setPageInfo] = useState({ total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<InventoryItem | null>(null);
  const [form, setForm] = useState<InventoryInput>(emptyForm);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setLoadError("");
      try {
        const params = new URLSearchParams({ q: query, category, status, page: String(page), pageSize: "8" });
        const [inventoryResponse, summaryResponse] = await Promise.all([fetchInventory(params), fetchSummary()]);
        if (!active) return;
        setItems(inventoryResponse.data ?? []);
        setPageInfo({ total: inventoryResponse.meta?.total ?? 0, totalPages: inventoryResponse.meta?.totalPages ?? 1 });
        setSummary(summaryResponse.data);
      } catch (error) {
        if (active) setLoadError(error instanceof Error ? error.message : "Inventory could not be loaded.");
      } finally {
        if (active) setLoading(false);
      }
    }, 180);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, category, status, page, refreshKey]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setFieldErrors({});
    setFormError("");
    setModalOpen(true);
  }

  function openEdit(item: InventoryItem) {
    setEditing(item);
    setForm({
      sku: item.sku,
      name: item.name,
      category: item.category,
      supplier: item.supplier,
      quantity: item.quantity,
      reorderLevel: item.reorderLevel,
      unitCost: item.unitCost,
      location: item.location,
    });
    setFieldErrors({});
    setFormError("");
    setModalOpen(true);
  }

  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFieldErrors({});
    setFormError("");
    try {
      await saveInventory(form, editing?.id);
      setModalOpen(false);
      if (!editing) setPage(1);
      setRefreshKey((key) => key + 1);
    } catch (error) {
      if (error instanceof ApiError) {
        setFieldErrors(error.fields ?? {});
        setFormError(error.message);
      } else {
        setFormError("The item could not be saved. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function deleteItem(item: InventoryItem) {
    if (!window.confirm(`Remove ${item.name} (${item.sku}) from inventory?`)) return;
    try {
      await removeInventory(item.id);
      setRefreshKey((key) => key + 1);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "The item could not be removed.");
    }
  }

  async function exportCsv() {
    const columns: (keyof InventoryItem)[] = ["sku", "name", "category", "supplier", "quantity", "reorderLevel", "unitCost", "location", "updatedAt"];
    try {
      const params = new URLSearchParams({ q: query, category, status, page: "1", pageSize: "100" });
      const firstPage = await fetchInventory(params);
      const allItems = [...(firstPage.data ?? [])];
      const remainingPages = Array.from({ length: Math.max(0, (firstPage.meta?.totalPages ?? 1) - 1) }, (_, index) => index + 2);
      const rest = await Promise.all(remainingPages.map((pageNumber) => {
        const nextParams = new URLSearchParams(params);
        nextParams.set("page", String(pageNumber));
        return fetchInventory(nextParams);
      }));
      allItems.push(...rest.flatMap((response) => response.data ?? []));
      const escapeCsv = (value: string | number) => {
        const text = String(value);
        const safeText = /^[\s]*[=+@\-]/.test(text) ? `'${text}` : text;
        return `"${safeText.replaceAll('"', '""')}"`;
      };
      const rows = [columns.join(","), ...allItems.map((item) => columns.map((column) => escapeCsv(item[column])).join(","))];
      const url = URL.createObjectURL(new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "inventoryhub-stock.csv";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "The export could not be created.");
    }
  }

  const lowStockShare = summary ? Math.round((summary.lowStockCount / Math.max(summary.itemCount, 1)) * 100) : 0;
  const healthyShare = summary ? Math.round(((summary.itemCount - summary.lowStockCount - summary.outOfStockCount) / Math.max(summary.itemCount, 1)) * 100) : 100;
  const units = summary?.totalUnits ?? 0;
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a href="#overview" className="brand" aria-label="InventoryHub home">
          <span className="brand-mark"><Boxes size={21} strokeWidth={2.3} /></span>
          <span>inventory<span className="brand-light">hub</span><small>STOCK CONTROL</small></span>
        </a>
        <div className="workspace-label">WORKSPACE</div>
        <button className="workspace-switch"><span className="workspace-icon">N</span><span className="workspace-copy">Northstar Studio<small>Operations team</small></span><ChevronDown size={15} /></button>
        <div className="nav-label">MANAGE</div>
        <nav className="primary-nav" aria-label="Main navigation">
          <a href="#overview" className="nav-link active"><LayoutDashboard size={18} />Overview</a>
          <a href="#inventory" className="nav-link"><PackageCheck size={18} />Inventory<span className="nav-count">{summary?.itemCount ?? "—"}</span></a>
          <a href="#categories" className="nav-link"><ShoppingBag size={18} />Categories</a>
          <a href="#suppliers" className="nav-link"><Truck size={18} />Suppliers</a>
          <a href="#activity" className="nav-link"><Activity size={18} />Activity</a>
        </nav>
        <div className="sidebar-spacer" />
        <div className="sync-card"><span className="sync-indicator" /><span>All changes saved<small>Synced just now</small></span><ShieldCheck size={16} /></div>
        <button className="nav-link settings-link"><Settings2 size={18} />Settings</button>
        <div className="user-profile"><span className="avatar">JM</span><span className="user-copy">Jordan Miller<small>Inventory manager</small></span><ChevronDown size={15} /></div>
      </aside>

      <main className="main-area" id="overview">
        <header className="topbar">
          <div className="mobile-brand"><span className="brand-mark"><Boxes size={19} /></span><strong>inventoryhub</strong></div>
          <div className="breadcrumbs"><span>Workspace</span><span className="crumb-divider">/</span><strong>Overview</strong></div>
          <div className="topbar-actions"><span className="live-status"><i />Live data</span><button className="icon-button notification-button" aria-label="Notifications"><Bell size={18} /><i /></button><span className="top-avatar">JM</span></div>
        </header>

        <div className="page-content">
          <div className="page-heading">
            <div><div className="eyebrow"><span className="eyebrow-line" />LIVE STOCK · NORTHSTAR STUDIO</div><h1>Inventory overview</h1><p>A clear picture of what’s in stock, and what needs attention.</p></div>
            <button className="primary-button" onClick={openCreate}><Plus size={17} strokeWidth={2.4} />Add item</button>
          </div>

          {loadError && <div className="alert-banner" role="alert"><AlertTriangle size={18} /><span>{loadError}</span><button onClick={() => setRefreshKey((key) => key + 1)}>Try again</button></div>}

          <section className="metric-grid" aria-label="Inventory summary">
            <article className="metric-card value-card"><div className="metric-top"><span className="metric-label">TOTAL STOCK VALUE</span><span className="metric-icon value-icon"><span>$</span></span></div><div className="metric-value">{summary ? currency.format(summary.stockValue) : "—"}</div><div className="metric-foot"><span className="positive-trend"><ArrowDownUp size={13} />Live valuation</span><span>at unit cost</span></div><div className="value-stripe" /></article>
            <article className="metric-card"><div className="metric-top"><span className="metric-label">UNITS ON HAND</span><span className="metric-icon units-icon"><Boxes size={17} /></span></div><div className="metric-value">{number.format(units)}</div><div className="metric-foot"><span className="metric-caption">Across all tracked items</span></div><div className="mini-bars" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div></article>
            <article className="metric-card"><div className="metric-top"><span className="metric-label">ACTIVE PRODUCTS</span><span className="metric-icon products-icon"><PackageCheck size={17} /></span></div><div className="metric-value">{summary?.itemCount ?? "—"}<small>SKUs</small></div><div className="metric-foot"><span className="metric-caption">Across {summary?.categories.length ?? 0} categories</span></div><div className="metric-category-dots"><i /><i /><i /><i /><i /><i /></div></article>
            <article className="metric-card alert-metric"><div className="metric-top"><span className="metric-label">NEEDS REORDER</span><span className="metric-icon alert-icon"><AlertTriangle size={17} /></span></div><div className="metric-value">{summary?.lowStockCount ?? "—"}<small>items</small></div><div className="metric-foot"><span className="alert-caption">{summary?.outOfStockCount ?? 0} out of stock</span><button className="text-link" onClick={() => { setStatus("Low stock"); setPage(1); }}>Review <ArrowRight size={13} /></button></div><div className="alert-track"><i style={{ width: `${Math.max(lowStockShare, 5)}%` }} /></div></article>
          </section>

          <section className="content-grid">
            <div className="stock-panel" id="inventory">
              <div className="panel-heading"><div><div className="section-kicker">CATALOG</div><h2>Stock overview</h2></div><div className="panel-actions"><button className="secondary-button export-button" onClick={exportCsv} disabled={!items.length}><ArrowDownToLine size={15} />Export</button><button className="filter-button" aria-label="Inventory filters"><SlidersHorizontal size={16} /></button></div></div>
              <div className="table-toolbar"><label className="search-box"><Search size={16} /><input ref={searchInputRef} aria-label="Search inventory" placeholder="Search by name, SKU, supplier..." value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} /><kbd>⌘ K</kbd></label><label className="select-wrap"><ListFilter size={14} /><select aria-label="Filter by category" value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }}><option value="all">All categories</option>{categories.map((value) => <option key={value}>{value}</option>)}</select><ChevronDown size={14} /></label><label className="select-wrap status-select"><select aria-label="Filter by stock status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="all">All status</option><option>In stock</option><option>Low stock</option><option>Out of stock</option></select><ChevronDown size={14} /></label></div>
              <div className="table-wrap"><table><thead><tr><th><span>ITEM</span><ArrowDownUp size={12} /></th><th>SKU</th><th>CATEGORY</th><th>ON HAND</th><th>UNIT COST</th><th>STATUS</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>
                {loading && items.length === 0 ? <tr><td colSpan={7} className="table-message"><span className="loading-dot" />Loading inventory...</td></tr> : items.length ? items.map((item, index) => {
                  const itemStatus = getInventoryStatus(item);
                  return <tr key={item.id} style={{ animationDelay: `${index * 35}ms` }}><td><div className="item-cell"><span className={`product-mark product-${categories.indexOf(item.category) % 6}`}><PackageCheck size={16} /></span><span className="item-name">{item.name}<small><MapPin size={11} />{item.location}</small></span></div></td><td className="sku-cell">{item.sku}</td><td><span className="category-label"><i className={`category-dot dot-${categories.indexOf(item.category) % 6}`} />{item.category}</span></td><td><span className={`quantity-cell ${itemStatus !== "In stock" ? "quantity-alert" : ""}`}>{number.format(item.quantity)}<small> / {number.format(item.reorderLevel)} min</small></span></td><td className="cost-cell">{preciseCurrency.format(item.unitCost)}</td><td><span className={`status-pill ${itemStatus.toLowerCase().replaceAll(" ", "-")}`}><i />{itemStatus}</span></td><td><div className="row-actions"><button aria-label={`Edit ${item.name}`} title="Edit item" onClick={() => openEdit(item)}><Settings2 size={15} /></button><button aria-label={`Delete ${item.name}`} title="Remove item" onClick={() => deleteItem(item)}><X size={15} /></button></div></td></tr>;
                }) : <tr><td colSpan={7} className="table-message">No inventory matches those filters.</td></tr>}
              </tbody></table></div>
              <div className="table-footer"><span>Showing <strong>{pageInfo.total ? Math.min((page - 1) * 8 + 1, pageInfo.total) : 0}–{Math.min(page * 8, pageInfo.total)}</strong> of <strong>{pageInfo.total}</strong> items</span><div className="pagination"><button aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}><ArrowLeft size={14} /></button><span>Page <strong>{page}</strong> of {pageInfo.totalPages}</span><button aria-label="Next page" disabled={page >= pageInfo.totalPages} onClick={() => setPage((value) => value + 1)}><ArrowRight size={14} /></button></div></div>
            </div>

            <aside className="insights-column">
              <section className="health-panel" id="categories"><div className="aside-heading"><div><div className="section-kicker">AT A GLANCE</div><h2>Stock health</h2></div><button className="icon-button small-icon" aria-label="Stock health details"><CircleHelp size={16} /></button></div>
                <div className="health-summary"><div className="health-ring" style={{ "--health": `${healthyShare}%` } as React.CSSProperties}><div><strong>{healthyShare}<small>%</small></strong><span>healthy</span></div></div><div className="health-legend"><div><i className="legend-green" /><span>In stock</span><strong>{Math.max(0, (summary?.itemCount ?? 0) - (summary?.lowStockCount ?? 0) - (summary?.outOfStockCount ?? 0))}</strong></div><div><i className="legend-amber" /><span>Low stock</span><strong>{summary?.lowStockCount ?? 0}</strong></div><div><i className="legend-red" /><span>Out of stock</span><strong>{summary?.outOfStockCount ?? 0}</strong></div></div></div>
                <div className="health-note"><Sparkles size={15} /><span>Stock levels are looking <strong>{(summary?.lowStockCount ?? 0) > 2 ? "a little tight" : "steady"}</strong>.</span></div>
              </section>
              <section className="category-panel"><div className="aside-heading"><div><div className="section-kicker">WHERE IT LIVES</div><h2>By category</h2></div><button className="text-link category-link" onClick={() => { setCategory("all"); setPage(1); }}>View all <ArrowRight size={13} /></button></div><div className="category-list">{(summary?.categories ?? []).slice(0, 5).map((entry, index) => <button className="category-row" key={entry.name} onClick={() => { setCategory(entry.name); setPage(1); }}><span className={`category-icon category-icon-${index}`}><PackageCheck size={15} /></span><span className="category-name">{entry.name}<small>{entry.count} {entry.count === 1 ? "product" : "products"}</small></span><span className="category-bar"><i style={{ width: `${Math.max(12, (entry.count / Math.max(summary?.itemCount ?? 1, 1)) * 100)}%` }} /></span><ArrowRight className="category-arrow" size={14} /></button>)}</div></section>
              <section className="tip-panel" id="activity"><span className="tip-icon"><Sparkles size={16} /></span><div><strong>A small heads-up</strong><p>{summary?.outOfStockCount ? `${summary.outOfStockCount} item${summary.outOfStockCount === 1 ? " is" : "s are"} completely out of stock. Add them to your next purchase order.` : "Your catalog is in good shape. Keep an eye on items nearing their reorder point."}</p></div></section>
              <div className="warehouse-foot"><Warehouse size={14} /><span>MAIN WAREHOUSE</span><span className="warehouse-dot" /><span>Last synced 2 min ago</span></div>
            </aside>
          </section>
          <footer className="page-footer"><span>InventoryHub <i />Northstar Studio</span><span>Made for the details <span className="footer-heart">+</span></span></footer>
        </div>
      </main>

      {modalOpen && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModalOpen(false); }}><section className="item-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-header"><div><div className="section-kicker">CATALOG ENTRY</div><h2 id="modal-title">{editing ? "Edit item" : "Add an item"}</h2></div><button className="icon-button" aria-label="Close dialog" onClick={() => setModalOpen(false)}><X size={19} /></button></div><p className="modal-intro">Keep the details accurate and your stock picture stays useful.</p>{formError && <div className="form-error" role="alert"><AlertTriangle size={16} />{formError}</div>}<form onSubmit={submitForm} className="item-form"><div className="form-grid"><label className="form-field"><span>Item name</span><input autoFocus required maxLength={100} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Wireless mouse" />{fieldErrors.name && <small>{fieldErrors.name}</small>}</label><label className="form-field"><span>SKU</span><input required maxLength={40} value={form.sku} onChange={(event) => setForm({ ...form, sku: event.target.value.toUpperCase() })} placeholder="e.g. PER-4412" />{fieldErrors.sku && <small>{fieldErrors.sku}</small>}</label><label className="form-field"><span>Category</span><select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{categories.map((value) => <option key={value}>{value}</option>)}</select></label><label className="form-field"><span>Supplier</span><input required maxLength={100} value={form.supplier} onChange={(event) => setForm({ ...form, supplier: event.target.value })} placeholder="Supplier name" />{fieldErrors.supplier && <small>{fieldErrors.supplier}</small>}</label><label className="form-field"><span>Quantity on hand</span><input type="number" required min="0" step="1" value={form.quantity} onChange={(event) => setForm({ ...form, quantity: Number(event.target.value) })} />{fieldErrors.quantity && <small>{fieldErrors.quantity}</small>}</label><label className="form-field"><span>Reorder point</span><input type="number" required min="0" step="1" value={form.reorderLevel} onChange={(event) => setForm({ ...form, reorderLevel: Number(event.target.value) })} />{fieldErrors.reorderLevel && <small>{fieldErrors.reorderLevel}</small>}</label><label className="form-field"><span>Unit cost</span><div className="input-prefix"><span>$</span><input type="number" required min="0" step="0.01" value={form.unitCost} onChange={(event) => setForm({ ...form, unitCost: Number(event.target.value) })} /></div>{fieldErrors.unitCost && <small>{fieldErrors.unitCost}</small>}</label><label className="form-field"><span>Storage location</span><input required maxLength={24} value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value.toUpperCase() })} placeholder="e.g. A-01-04" />{fieldErrors.location && <small>{fieldErrors.location}</small>}</label></div><div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setModalOpen(false)}>Cancel</button><button type="submit" className="primary-button" disabled={saving}>{saving ? "Saving..." : <><Check size={16} />{editing ? "Save changes" : "Add to inventory"}</>}</button></div></form></section></div>}
    </div>
  );
}