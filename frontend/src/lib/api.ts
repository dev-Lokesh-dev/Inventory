const TOKEN_KEY = "inventory_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();

  const res = await fetch(`/api${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new ApiError(data.message || "Something went wrong.", res.status);
  }

  return data as T;
}

export interface AuthUser {
  id: string;
  email: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface Category {
  id: string;
  name: string;
  isDefault: boolean;
  itemCount: number;
  totalStock: number;
  createdAt?: string;
}

export interface LowStockItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  category: { id: string; name: string } | null;
}

export interface RecentDispatch {
  id: string;
  itemName: string;
  quantity: number;
  partyName: string;
  billNumber: string;
  dispatchDate: string;
}

export interface DashboardSummary {
  totalItems: number;
  totalCategories: number;
  totalStock: number;
  lowStockThreshold: number;
  lowStockItems: LowStockItem[];
  recentDispatches: RecentDispatch[];
  categoryCards: Category[];
}

export interface InventoryItem {
  id: string;
  name: string;
  category: { id: string; name: string } | null;
  quantity: number;
  unit: string;
  serialNumbers: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ListInventoryParams {
  search?: string;
  category?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortDir?: "asc" | "desc";
}

export interface InventoryItemInput {
  name: string;
  category: string;
  quantity: number;
  unit: string;
  serialNumbers: string[];
}

export interface DispatchRecordItem {
  id: string;
  item: string;
  itemName: string;
  quantity: number;
  partyName: string;
  billNumber: string;
  dispatchDate: string;
  checkedBy: string;
  notes: string;
  stockRemainingAfter: number;
  createdAt: string;
}

export interface DispatchInput {
  item: string;
  quantity: number;
  partyName: string;
  billNumber: string;
  dispatchDate?: string;
  checkedBy?: string;
  notes?: string;
}

export interface ListDispatchParams {
  search?: string;
  item?: string;
  itemName?: string;
  partyName?: string;
  billNumber?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

function filenameFromDisposition(header: string | null, fallback: string): string {
  const match = header?.match(/filename="?([^"]+)"?/);
  return match ? match[1] : fallback;
}

async function download(path: string, fallbackFilename: string): Promise<void> {
  const token = getToken();
  const res = await fetch(`/api${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new ApiError(data.message || "Couldn't download the file.", res.status);
  }

  const blob = await res.blob();
  const filename = filenameFromDisposition(res.headers.get("Content-Disposition"), fallbackFilename);

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export interface AppSettings {
  companyName: string;
  theme: "dark" | "light";
  lowStockThreshold: number;
}

export interface ReportFilters {
  categories?: string[];
  minQuantity?: string;
  maxQuantity?: string;
  from?: string;
  to?: string;
  lowStockOnly?: boolean;
  partyName?: string;
  billNumber?: string;
}

function reportFiltersToQuery(filters?: ReportFilters): string {
  if (!filters) return "";
  const qs = new URLSearchParams();
  if (filters.categories && filters.categories.length > 0) {
    qs.set("categories", filters.categories.join(","));
  }
  if (filters.minQuantity) qs.set("minQuantity", filters.minQuantity);
  if (filters.maxQuantity) qs.set("maxQuantity", filters.maxQuantity);
  if (filters.from) qs.set("from", filters.from);
  if (filters.to) qs.set("to", filters.to);
  if (filters.lowStockOnly) qs.set("lowStockOnly", "true");
  if (filters.partyName) qs.set("partyName", filters.partyName);
  if (filters.billNumber) qs.set("billNumber", filters.billNumber);
  return qs.toString();
}

export const api = {
  signup: (email: string, password: string) =>
    request<AuthResponse>("/auth/signup", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  login: (email: string, password: string) =>
    request<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  logout: () => request<{ message: string }>("/auth/logout", { method: "POST" }),

  me: () => request<{ user: AuthUser }>("/auth/me"),

  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ message: string }>("/auth/change-password", {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword }),
    }),

  getDashboard: () => request<DashboardSummary>("/dashboard/summary"),

  listCategories: () => request<{ categories: Category[] }>("/categories"),

  createCategory: (name: string) =>
    request<{ category: Category }>("/categories", {
      method: "POST",
      body: JSON.stringify({ name }),
    }),

  renameCategory: (id: string, name: string) =>
    request<{ category: Partial<Category> }>(`/categories/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ name }),
    }),

  deleteCategory: (id: string) =>
    request<{ message: string }>(`/categories/${id}`, { method: "DELETE" }),

  listInventory: (params: ListInventoryParams = {}) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set("search", params.search);
    if (params.category) qs.set("category", params.category);
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));
    if (params.sortBy) qs.set("sortBy", params.sortBy);
    if (params.sortDir) qs.set("sortDir", params.sortDir);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request<{ items: InventoryItem[]; pagination: Pagination }>(
      `/inventory${suffix}`
    );
  },

  createInventoryItem: (input: InventoryItemInput) =>
    request<{ item: InventoryItem }>("/inventory", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  updateInventoryItem: (id: string, input: Partial<InventoryItemInput>) =>
    request<{ item: InventoryItem }>(`/inventory/${id}`, {
      method: "PUT",
      body: JSON.stringify(input),
    }),

  deleteInventoryItem: (id: string) =>
    request<{ message: string }>(`/inventory/${id}`, { method: "DELETE" }),

  createDispatch: (input: DispatchInput) =>
    request<{ dispatch: DispatchRecordItem; remainingStock: number }>("/dispatch", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  listDispatches: (params: ListDispatchParams = {}) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set("search", params.search);
    if (params.item) qs.set("item", params.item);
    if (params.itemName) qs.set("itemName", params.itemName);
    if (params.partyName) qs.set("partyName", params.partyName);
    if (params.billNumber) qs.set("billNumber", params.billNumber);
    if (params.from) qs.set("from", params.from);
    if (params.to) qs.set("to", params.to);
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request<{ dispatches: DispatchRecordItem[]; pagination: Pagination }>(
      `/dispatch${suffix}`
    );
  },

  downloadPdfReport: (filters?: ReportFilters) => {
    const qs = reportFiltersToQuery(filters);
    return download(`/reports/pdf${qs ? `?${qs}` : ""}`, "inventory-report.pdf");
  },

  downloadCsv: (type: "inventory" | "dispatch", filters?: ReportFilters) => {
    const qs = reportFiltersToQuery(filters);
    const base = `/reports/csv?type=${type}`;
    return download(`${base}${qs ? `&${qs}` : ""}`, `${type}.csv`);
  },

  downloadExcel: (filters?: ReportFilters) => {
    const qs = reportFiltersToQuery(filters);
    return download(`/reports/excel${qs ? `?${qs}` : ""}`, "inventory-report.xlsx");
  },

  getSettings: () => request<{ settings: AppSettings }>("/settings"),

  updateSettings: (input: Partial<AppSettings>) =>
    request<{ settings: AppSettings }>("/settings", {
      method: "PUT",
      body: JSON.stringify(input),
    }),
};
