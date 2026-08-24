export type RecordStatus = "active" | "inactive" | "pending";

export type RecordSummary = {
  id: string;
  name: string;
  email: string;
  department: string;
  status: RecordStatus;
  updatedAt: string;
};

export type RecordDetail = RecordSummary & {
  phone: string;
  notes: string;
};

export type SearchCriteria = {
  query: string;
  status: "all" | RecordStatus;
  page: number;
  pageSize: number;
};

export type SearchResult = {
  items: RecordSummary[];
  total: number;
  fetchedAt: string;
  fromNetwork: true;
};

export const defaultSearchCriteria: SearchCriteria = {
  query: "",
  status: "all",
  page: 1,
  pageSize: 8,
};

export const queryKeys = {
  lastSearch: ["search", "lastCriteria"] as const,
  search: (criteria: SearchCriteria) => ["search", "results", criteria] as const,
  record: (id: string) => ["records", id] as const,
};
