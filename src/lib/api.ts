import type {
  CompanyProfile,
  Contact,
  CustomerPo,
  DashboardSummary,
  FiscalYear,
  Item,
  Payment,
  ProcessedEmailPo,
  PurchaseOrder,
  SalesOrder,
  StockAdjustment,
  TenantSummary,
  UserRecord,
} from '../types';

const TENANT_STORAGE_KEY = 'n3rah_active_tenant_id';

export function getActiveTenantId(): string {
  try {
    return localStorage.getItem(TENANT_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setActiveTenantId(tenantId: string): void {
  try {
    if (tenantId) {
      localStorage.setItem(TENANT_STORAGE_KEY, tenantId);
    } else {
      localStorage.removeItem(TENANT_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function getTenantDownloadUrl(endpointPath: string): string {
  const tid = getActiveTenantId();
  if (!tid) return endpointPath;
  const sep = endpointPath.includes('?') ? '&' : '?';
  return `${endpointPath}${sep}tenantId=${encodeURIComponent(tid)}`;
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const activeTenantId = getActiveTenantId();
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(activeTenantId ? { 'X-Tenant-Id': activeTenantId } : {}),
      ...(options?.headers || {}),
    },
    ...options,
  });
  const contentType = res.headers.get('content-type') || '';
  const text = await res.text();
  let data: unknown = null;
  let parsedJson = false;
  if (text) {
    try {
      data = JSON.parse(text);
      parsedJson = true;
    } catch {
      data = text;
    }
  }
  if (!res.ok) {
    const msg =
      typeof data === 'object' && data && 'error' in data
        ? String((data as { error: unknown }).error)
        : `Request failed (${res.status})`;
    throw new Error(msg);
  }
  if (text && !parsedJson && !contentType.includes('application/json')) {
    throw new Error('Server returned an unexpected response format. Please reload and try again.');
  }
  return data as T;
}

export interface BootstrapResponse {
  activeTenantId: string;
  tenants: TenantSummary[];
  companyProfile: CompanyProfile;
  fiscalYears: FiscalYear[];
  activeFiscalYear: FiscalYear;
  users: UserRecord[];
  lastSyncedAt: string | null;
}

export const api = {
  getTenants: () =>
    request<{ tenants: TenantSummary[]; defaultTenantId: string }>('/api/tenants'),
  createTenant: (payload: {
    name: string;
    gstin?: string;
    pan?: string;
    address?: string;
    city?: string;
    state?: string;
    stateCode?: string;
    pincode?: string;
    phone?: string;
    email?: string;
    bankName?: string;
    accountNumber?: string;
    ifscCode?: string;
    branchName?: string;
    upiId?: string;
    invoicePrefix?: string;
    logoDataUrl?: string;
    watermarkDataUrl?: string;
    watermarkOpacity?: number;
    seedSampleData?: boolean;
  }) =>
    request<TenantSummary>('/api/tenants', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteTenant: (id: string) =>
    request<{ deleted: boolean; nextDefaultTenantId: string }>(`/api/tenants/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  bootstrap: () => request<BootstrapResponse>('/api/bootstrap'),
  dashboard: (fiscalYearId?: number) =>
    request<DashboardSummary>(
      fiscalYearId ? `/api/dashboard?fiscalYearId=${fiscalYearId}` : '/api/dashboard',
    ),

  updateCompanyProfile: (payload: Partial<CompanyProfile>) =>
    request<CompanyProfile>('/api/company-profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  createFiscalYear: (payload: { label: string; startDate: string; endDate: string }) =>
    request<FiscalYear>('/api/fiscal-years', { method: 'POST', body: JSON.stringify(payload) }),
  activateFiscalYear: (id: number) =>
    request<FiscalYear[]>(`/api/fiscal-years/${id}/activate`, { method: 'POST' }),
  closeFiscalYear: (id: number) =>
    request<FiscalYear>(`/api/fiscal-years/${id}/close`, { method: 'POST' }),

  createUser: (payload: {
    username: string;
    email: string;
    fullName: string;
    role: 'admin' | 'user';
    password: string;
  }) => request<UserRecord>('/api/users', { method: 'POST', body: JSON.stringify(payload) }),
  verifyUser: (payload: { username: string; password: string }) =>
    request<{ user: UserRecord }>('/api/auth/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getItems: () => request<Item[]>('/api/items'),
  createItem: (payload: Partial<Item>) =>
    request<Item>('/api/items', { method: 'POST', body: JSON.stringify(payload) }),
  updateItem: (id: number, payload: Partial<Item>) =>
    request<Item>(`/api/items/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteItem: (id: number) =>
    request<{ deleted: boolean }>(`/api/items/${id}`, { method: 'DELETE' }),
  bulkImportItems: (rows: Record<string, unknown>[]) =>
    request<{ created: number; updated: number; total: number }>('/api/items/bulk-import', {
      method: 'POST',
      body: JSON.stringify({ rows }),
    }),

  getStockAdjustments: () => request<StockAdjustment[]>('/api/stock-adjustments'),
  createStockAdjustment: (payload: {
    itemId: number;
    adjustmentType: 'IN' | 'OUT';
    reason: string;
    quantity: number;
    referenceCode?: string;
    notes?: string;
  }) =>
    request<{ adjustment: StockAdjustment; item: Item }>('/api/stock-adjustments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getContacts: () => request<Contact[]>('/api/contacts'),
  createContact: (payload: Partial<Contact>) =>
    request<Contact>('/api/contacts', { method: 'POST', body: JSON.stringify(payload) }),
  updateContact: (id: number, payload: Partial<Contact>) =>
    request<Contact>(`/api/contacts/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteContact: (id: number) =>
    request<{ deleted: boolean }>(`/api/contacts/${id}`, { method: 'DELETE' }),
  bulkImportContacts: (rows: Record<string, unknown>[]) =>
    request<{ created: number }>('/api/contacts/bulk-import', {
      method: 'POST',
      body: JSON.stringify({ rows }),
    }),
  searchGstTaxpayer: (query: string) =>
    request<import('../types').GstLookupResponse>('/api/gst/search-taxpayer', {
      method: 'POST',
      body: JSON.stringify({ query }),
    }),

  getSales: () => request<SalesOrder[]>('/api/sales'),
  createSale: (payload: Record<string, unknown>) =>
    request<SalesOrder>('/api/sales', { method: 'POST', body: JSON.stringify(payload) }),

  getPurchases: () => request<PurchaseOrder[]>('/api/purchases'),
  createPurchase: (payload: Record<string, unknown>) =>
    request<PurchaseOrder>('/api/purchases', { method: 'POST', body: JSON.stringify(payload) }),
  receivePurchase: (id: number) =>
    request<PurchaseOrder>(`/api/purchases/${id}/receive`, { method: 'POST' }),

  getCustomerPos: () => request<CustomerPo[]>('/api/customer-pos'),
  createCustomerPo: (payload: Record<string, unknown>) =>
    request<CustomerPo>('/api/customer-pos', { method: 'POST', body: JSON.stringify(payload) }),
  dispatchCustomerPo: (
    id: number,
    payload: {
      dispatchDate: string;
      vehicleNumber: string;
      notes: string;
      createInvoice: boolean;
      items: { customerPoItemId: number; qtyDispatched: number }[];
    },
  ) =>
    request<{
      customerPo: CustomerPo;
      dispatch: CustomerPo['dispatches'][number];
      generatedSalesOrder: SalesOrder | null;
    }>(`/api/customer-pos/${id}/dispatch`, { method: 'POST', body: JSON.stringify(payload) }),

  getPayments: () => request<Payment[]>('/api/payments'),
  createPayment: (payload: Record<string, unknown>) =>
    request<Payment>('/api/payments', { method: 'POST', body: JSON.stringify(payload) }),

  getEmailPos: () => request<ProcessedEmailPo[]>('/api/email-pos'),
  parsePoWithAi: (payload: {
    rawText?: string;
    fileBase64?: string;
    mimeType?: string;
    emailSubject?: string;
    senderEmail?: string;
  }) =>
    request<ProcessedEmailPo>('/api/ai/parse-po', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  importEmailPo: (id: number) =>
    request<{ emailPo: ProcessedEmailPo; customerPo: CustomerPo }>(`/api/email-pos/${id}/import`, {
      method: 'POST',
    }),
  dismissEmailPo: (id: number) =>
    request<ProcessedEmailPo>(`/api/email-pos/${id}/dismiss`, { method: 'POST' }),

  restoreBackup: (snapshot: Record<string, unknown>) =>
    request<{ restored: boolean; itemsCount: number; contactsCount: number; salesCount: number }>(
      '/api/backup/restore',
      { method: 'POST', body: JSON.stringify(snapshot) },
    ),
  resetSeed: () => request<{ reset: boolean }>('/api/backup/reset', { method: 'POST' }),

  getPostgresConfig: () => request<import('../types').PostgresConfigPublic>('/api/postgres/config'),
  updatePostgresConfig: (payload: {
    connectionString?: string;
    host?: string;
    port?: number;
    database?: string;
    user?: string;
    password?: string;
    schema?: string;
    ssl?: boolean;
  }) =>
    request<import('../types').PostgresConfigPublic>('/api/postgres/config', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  clearPostgresConfig: () =>
    request<import('../types').PostgresConfigPublic>('/api/postgres/config', {
      method: 'DELETE',
    }),
  testPostgresConnection: () =>
    request<import('../types').PostgresTestResult>('/api/postgres/test', { method: 'POST' }),
  pullFromPostgres: (payload: {
    mode: 'merge' | 'replace';
    scope: 'all' | 'inventory_only';
    customItemsTable?: string;
  }) =>
    request<import('../types').PostgresPullResult>('/api/postgres/pull', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  pushToPostgres: () =>
    request<import('../types').PostgresPushResult>('/api/postgres/push', { method: 'POST' }),
};
