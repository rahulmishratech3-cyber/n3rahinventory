import {
  ArrowLeftRight,
  BarChart3,
  Bot,
  Box,
  Building2,
  Check,
  ChevronsUpDown,
  ClipboardCheck,
  CreditCard,
  FileSpreadsheet,
  LayoutDashboard,
  Menu,
  Plus,
  ReceiptText,
  Settings,
  ShoppingCart,
  Users,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { api, setActiveTenantId } from './lib/api';
import type {
  CompanyProfile,
  Contact,
  CustomerPo,
  DashboardSummary,
  FiscalYear,
  Item,
  ModuleKey,
  Payment,
  ProcessedEmailPo,
  PurchaseOrder,
  SalesOrder,
  StockAdjustment,
  TenantSummary,
  UserRecord,
} from './types';
import { AutomationsView } from './views/AutomationsView';
import { ContactsView } from './views/ContactsView';
import { CustomerPosView } from './views/CustomerPosView';
import { DashboardView } from './views/DashboardView';
import { ItemsView } from './views/ItemsView';
import { PaymentsView } from './views/PaymentsView';
import { PurchasesView } from './views/PurchasesView';
import { ReportsView } from './views/ReportsView';
import { SalesView } from './views/SalesView';
import { SettingsView } from './views/SettingsView';
import { StockView } from './views/StockView';
import { TenantsView } from './views/TenantsView';

interface NavSection {
  heading: string;
  items: { key: ModuleKey; label: string; icon: React.ComponentType<{ className?: string }> }[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    heading: 'Overview',
    items: [{ key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    heading: 'Inventory & CRM',
    items: [
      { key: 'items', label: 'Item Master', icon: Box },
      { key: 'stock', label: 'Stock Ledger', icon: ArrowLeftRight },
      { key: 'contacts', label: 'CRM / Contacts', icon: Users },
    ],
  },
  {
    heading: 'Billing & Orders',
    items: [
      { key: 'sales', label: 'GST Tax Invoices', icon: ReceiptText },
      { key: 'customer_pos', label: 'Customer POs', icon: ClipboardCheck },
      { key: 'purchases', label: 'Supplier POs', icon: ShoppingCart },
    ],
  },
  {
    heading: 'Finance & Automation',
    items: [
      { key: 'payments', label: 'Payments & Cashflow', icon: CreditCard },
      { key: 'reports', label: 'Reports & Excel', icon: FileSpreadsheet },
      { key: 'automations', label: 'AI PO & PG Sync', icon: Bot },
      { key: 'tenants', label: 'Firms / Tenants', icon: Building2 },
      { key: 'settings', label: 'Company & Settings', icon: Settings },
    ],
  },
];

const MODULE_TITLES: Record<ModuleKey, { title: string; subtitle: string }> = {
  dashboard: { title: 'Dashboard', subtitle: 'Real-time revenue, inventory valuation, and alerts' },
  items: { title: 'Item Master', subtitle: 'Product catalog, HSN codes, GST slabs, and reorder levels' },
  stock: { title: 'Stock Ledger', subtitle: 'Inward/outward inventory audit trail and adjustments' },
  contacts: { title: 'CRM / Contacts', subtitle: 'Customers, suppliers, GSTIN verification, and balances' },
  sales: { title: 'GST Tax Invoices', subtitle: 'B2B & B2C invoicing with automatic CGST/SGST vs IGST split' },
  customer_pos: {
    title: 'Customer PO Tracking',
    subtitle: 'Multi-lot partial deliveries and dispatch-to-invoice fulfillment',
  },
  purchases: { title: 'Supplier Purchase Orders', subtitle: 'Procurement orders and goods receipt inwarding' },
  payments: { title: 'Payments & Cashflow', subtitle: 'Accounts receivable receipts and supplier payouts' },
  reports: { title: 'Reports & Exports', subtitle: 'GSTR-1, HSN summary, stock valuation, and Excel exports' },
  automations: {
    title: 'AI PO Parser & PostgreSQL Sync',
    subtitle: 'Gemini document extraction, email PO queue, PostgreSQL SQL sync, and backups',
  },
  tenants: {
    title: 'Multi-Tenant Firms',
    subtitle: 'Create, switch, and manage isolated firm workspaces with separate inventory and invoice branding',
  },
  settings: {
    title: 'Company Profile & Settings',
    subtitle: 'Organization GSTIN, invoice logo & watermark, bank details, fiscal years, and user accounts',
  },
};

export default function App() {
  const [activeModule, setActiveModule] = useState<ModuleKey>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const [activeTenantId, setActiveTenantIdState] = useState<string>('');
  const [tenants, setTenants] = useState<TenantSummary[]>([]);
  const [tenantMenuOpen, setTenantMenuOpen] = useState(false);

  const [company, setCompany] = useState<CompanyProfile | null>(null);
  const [fiscalYears, setFiscalYears] = useState<FiscalYear[]>([]);
  const [activeFy, setActiveFy] = useState<FiscalYear | null>(null);
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [stockAdjustments, setStockAdjustments] = useState<StockAdjustment[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [sales, setSales] = useState<SalesOrder[]>([]);
  const [purchases, setPurchases] = useState<PurchaseOrder[]>([]);
  const [customerPos, setCustomerPos] = useState<CustomerPo[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [emailPos, setEmailPos] = useState<ProcessedEmailPo[]>([]);

  const notify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(t);
  }, [toast]);

  const loadAll = useCallback(async () => {
    try {
      let boot;
      try {
        boot = await api.bootstrap();
      } catch {
        // Fallback if stored tenant ID was removed on server
        setActiveTenantId('');
        boot = await api.bootstrap();
      }
      setActiveTenantId(boot.activeTenantId);
      setActiveTenantIdState(boot.activeTenantId);
      setTenants(boot.tenants || []);
      setCompany(boot.companyProfile);
      setFiscalYears(boot.fiscalYears);
      setActiveFy(boot.activeFiscalYear);
      setUsers(boot.users);
      setLastSyncedAt(boot.lastSyncedAt);

      const [dash, it, adj, ct, sl, pu, cpo, pay, epo] = await Promise.all([
        api.dashboard(boot.activeFiscalYear?.id),
        api.getItems(),
        api.getStockAdjustments(),
        api.getContacts(),
        api.getSales(),
        api.getPurchases(),
        api.getCustomerPos(),
        api.getPayments(),
        api.getEmailPos(),
      ]);

      setDashboard(dash);
      setItems(it);
      setStockAdjustments(adj);
      setContacts(ct);
      setSales(sl);
      setPurchases(pu);
      setCustomerPos(cpo);
      setPayments(pay);
      setEmailPos(epo);
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Failed to load workspace data', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSwitchTenant = useCallback(
    async (tenantId: string) => {
      setActiveTenantId(tenantId);
      setActiveTenantIdState(tenantId);
      setTenantMenuOpen(false);
      setLoading(true);
      await loadAll();
      const matched = tenants.find((t) => t.id === tenantId);
      notify(`Switched workspace to ${matched?.name || 'selected firm'}`);
    },
    [loadAll, notify, tenants],
  );

  async function handleSwitchFiscalYear(idStr: string) {
    try {
      await api.activateFiscalYear(Number(idStr));
      await loadAll();
      notify('Switched active fiscal year');
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Could not switch fiscal year', 'error');
    }
  }

  const lowStockCount = items.filter((i) => i.currentStock <= i.reorderLevel).length;
  const pendingEmailPosCount = emailPos.filter((e) => e.status === 'Pending Review').length;
  const activeMeta = MODULE_TITLES[activeModule];

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-slate-50 text-slate-900">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden no-print"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Desktop Navigation Rail */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col bg-slate-900 text-slate-200 transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white p-0.5 shadow-xs">
              <img
                src="/assets/aistudio/Gemini_Generated_Image_ptslosptslosptsl_44b2e386.png"
                alt="N3Rah Book"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="truncate font-display text-sm font-bold tracking-tight text-white">
                N3RAH BOOK
              </div>
              <div className="truncate text-[10px] font-medium tracking-wide text-slate-400">
                Inventory Management
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded p-1.5 text-slate-400 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Multi-Tenant Firm Switcher */}
        <div className="relative border-b border-slate-800 px-3 py-2.5">
          <button
            type="button"
            onClick={() => setTenantMenuOpen((o) => !o)}
            className="flex w-full items-center justify-between gap-2 rounded-md border border-slate-700/80 bg-slate-800/75 px-2.5 py-2 text-left transition-colors hover:border-slate-600 hover:bg-slate-800"
          >
            <div className="flex min-w-0 items-center gap-2">
              {company?.logoDataUrl ? (
                <img
                  src={company.logoDataUrl}
                  alt={company.companyName}
                  className="h-7 w-7 shrink-0 rounded bg-white object-contain p-0.5"
                />
              ) : (
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-blue-600/20 font-display text-[11px] font-bold text-blue-300">
                  {(company?.companyName || 'NB').slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-white">
                  {company?.companyName || 'Active Firm'}
                </div>
                <div className="truncate font-mono text-[10px] text-slate-400">
                  {tenants.length} {tenants.length === 1 ? 'Firm' : 'Firms'} ·{' '}
                  {company?.gstin || 'Switch Tenant'}
                </div>
              </div>
            </div>
            <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          </button>

          {tenantMenuOpen && (
            <div className="absolute right-3 left-3 z-50 mt-1.5 overflow-hidden rounded-md border border-slate-700 bg-slate-900 shadow-xl">
              <div className="max-h-56 overflow-y-auto p-1">
                {tenants.map((t) => {
                  const isCurrent = t.id === activeTenantId;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        if (isCurrent) {
                          setTenantMenuOpen(false);
                        } else {
                          handleSwitchTenant(t.id);
                        }
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded px-2.5 py-2 text-left text-xs transition-colors ${
                        isCurrent
                          ? 'bg-blue-700 text-white'
                          : 'text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        {t.logoDataUrl ? (
                          <img
                            src={t.logoDataUrl}
                            alt={t.name}
                            className="h-5 w-5 shrink-0 rounded bg-white object-contain p-0.5"
                          />
                        ) : (
                          <Building2 className="h-3.5 w-3.5 shrink-0 opacity-75" />
                        )}
                        <div className="min-w-0">
                          <div className="truncate font-medium">{t.name}</div>
                          <div
                            className={`truncate font-mono text-[10px] ${
                              isCurrent ? 'text-blue-100' : 'text-slate-400'
                            }`}
                          >
                            {t.gstin || t.state}
                          </div>
                        </div>
                      </div>
                      {isCurrent && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
              <div className="border-t border-slate-800 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setTenantMenuOpen(false);
                    setActiveModule('tenants');
                    setSidebarOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-xs font-medium text-blue-300 hover:bg-slate-800 hover:text-blue-200"
                >
                  <Plus className="h-3.5 w-3.5" /> Add / Manage Firms
                </button>
              </div>
            </div>
          )}
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {NAV_SECTIONS.map((section) => (
            <div key={section.heading}>
              <div className="mb-1.5 px-3 text-[11px] font-medium text-slate-400">
                {section.heading}
              </div>
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeModule === item.key;
                  const badgeCount =
                    item.key === 'items' && lowStockCount > 0
                      ? lowStockCount
                      : item.key === 'automations' && pendingEmailPosCount > 0
                        ? pendingEmailPosCount
                        : null;

                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        setActiveModule(item.key);
                        setSidebarOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-[13px] font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-blue-700 text-white'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon className="h-4 w-4 shrink-0 opacity-85" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {badgeCount !== null && (
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            active ? 'text-blue-100' : 'text-amber-400'
                          }`}
                        >
                          {badgeCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Quiet Company Identity Footer */}
        <div className="border-t border-slate-800 px-4 py-3 text-xs text-slate-400">
          <div className="truncate font-medium text-slate-200">
            {company?.companyName || 'N3RAH Precision'}
          </div>
          <div className="mt-0.5 truncate font-mono text-[11px] text-slate-400">
            GSTIN {company?.gstin || '27AABCN3842K1Z5'}
          </div>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean 1-Row Responsive Top Bar */}
        <header className="no-print sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-slate-400 md:inline whitespace-nowrap">N3RAH BOOK</span>
              <span className="hidden text-slate-300 md:inline">/</span>
              <h1 className="truncate font-display text-sm font-semibold text-slate-900 sm:text-base">
                {activeMeta.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {fiscalYears.length > 0 && (
              <select
                aria-label="Active Fiscal Year"
                value={activeFy?.id ?? ''}
                onChange={(e) => handleSwitchFiscalYear(e.target.value)}
                className="h-8 max-w-[132px] rounded-md border border-slate-300 bg-white px-2 font-mono text-xs text-slate-700 focus:border-blue-600 focus:outline-none sm:max-w-none sm:px-2.5"
              >
                {fiscalYears.map((fy) => (
                  <option key={fy.id} value={fy.id}>
                    FY {fy.label} {fy.isClosed ? '(Closed)' : ''}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => setActiveModule('sales')}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-blue-700 px-2.5 text-xs font-medium text-white hover:bg-blue-800 sm:px-3 whitespace-nowrap shrink-0"
            >
              <BarChart3 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New Invoice</span>
              <span className="sm:hidden">Invoice</span>
            </button>
          </div>
        </header>

        {/* Page Subtitle + Active View */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
          <div className="no-print mb-5">
            <p className="text-sm text-slate-500">{activeMeta.subtitle}</p>
          </div>

          {activeModule === 'dashboard' && (
            <DashboardView
              summary={dashboard}
              loading={loading}
              fiscalYearLabel={activeFy?.label || '2026-2027'}
              onNavigate={setActiveModule}
            />
          )}

          {activeModule === 'items' && (
            <ItemsView items={items} onRefresh={loadAll} onNotify={notify} />
          )}

          {activeModule === 'stock' && (
            <StockView
              items={items}
              adjustments={stockAdjustments}
              onRefresh={loadAll}
              onNotify={notify}
            />
          )}

          {activeModule === 'contacts' && (
            <ContactsView
              contacts={contacts}
              companyStateCode={company?.stateCode || '27'}
              onRefresh={loadAll}
              onNotify={notify}
            />
          )}

          {activeModule === 'sales' && company && (
            <SalesView
              sales={sales}
              contacts={contacts}
              items={items}
              company={company}
              onRefresh={loadAll}
              onNotify={notify}
            />
          )}

          {activeModule === 'purchases' && (
            <PurchasesView
              purchases={purchases}
              contacts={contacts}
              items={items}
              onRefresh={loadAll}
              onNotify={notify}
            />
          )}

          {activeModule === 'customer_pos' && (
            <CustomerPosView
              customerPos={customerPos}
              contacts={contacts}
              items={items}
              onRefresh={loadAll}
              onNotify={notify}
            />
          )}

          {activeModule === 'payments' && (
            <PaymentsView
              payments={payments}
              contacts={contacts}
              sales={sales}
              purchases={purchases}
              onRefresh={loadAll}
              onNotify={notify}
            />
          )}

          {activeModule === 'reports' && (
            <ReportsView
              sales={sales}
              purchases={purchases}
              items={items}
              contacts={contacts}
              fiscalYearLabel={activeFy?.label || '2026-2027'}
              onNotify={notify}
            />
          )}

          {activeModule === 'automations' && company && (
            <AutomationsView
              key={activeTenantId || 'default'}
              emailPos={emailPos}
              company={company}
              lastSyncedAt={lastSyncedAt}
              onRefresh={loadAll}
              onNotify={notify}
            />
          )}

          {activeModule === 'tenants' && (
            <TenantsView
              tenants={tenants}
              activeTenantId={activeTenantId}
              onSwitchTenant={handleSwitchTenant}
              onOpenSettings={() => setActiveModule('settings')}
              onRefresh={loadAll}
              onNotify={notify}
            />
          )}

          {activeModule === 'settings' && company && (
            <SettingsView
              company={company}
              fiscalYears={fiscalYears}
              users={users}
              onRefresh={loadAll}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`no-print fixed right-5 bottom-5 z-50 flex items-center gap-3 rounded-md border px-4 py-3 text-xs font-medium shadow-lg ${
            toast.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-slate-800 bg-slate-900 text-white'
          }`}
        >
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="opacity-70 hover:opacity-100"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
