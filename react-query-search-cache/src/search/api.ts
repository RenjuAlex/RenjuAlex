import type { RecordDetail, RecordStatus, RecordSummary, SearchCriteria, SearchResult } from "./types";

const DEPARTMENTS = ["Engineering", "Sales", "Support", "Finance", "Operations"];
const STATUSES: RecordStatus[] = ["active", "inactive", "pending"];

const ALL_RECORDS: RecordDetail[] = Array.from({ length: 42 }, (_, index) => {
  const id = String(index + 1);
  const status = STATUSES[index % STATUSES.length];
  const department = DEPARTMENTS[index % DEPARTMENTS.length];

  return {
    id,
    name: `Record ${id.padStart(2, "0")}`,
    email: `record${id}@example.com`,
    department,
    status,
    updatedAt: `2026-08-${String((index % 28) + 1).padStart(2, "0")}`,
    phone: `555-01${id.padStart(2, "0")}`,
    notes: `${department} ${status} record used to demonstrate React Query caching.`,
  };
});

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function searchRecords(criteria: SearchCriteria): Promise<SearchResult> {
  await delay(700);

  const q = criteria.query.trim().toLowerCase();
  const filtered = ALL_RECORDS.filter((record) => {
    const matchesQuery =
      !q ||
      record.name.toLowerCase().includes(q) ||
      record.email.toLowerCase().includes(q) ||
      record.department.toLowerCase().includes(q);
    const matchesStatus = criteria.status === "all" || record.status === criteria.status;
    return matchesQuery && matchesStatus;
  });

  const start = (criteria.page - 1) * criteria.pageSize;

  return {
    items: filtered.slice(start, start + criteria.pageSize).map(
      ({ id, name, email, department, status, updatedAt }): RecordSummary => ({
        id,
        name,
        email,
        department,
        status,
        updatedAt,
      }),
    ),
    total: filtered.length,
    fetchedAt: new Date().toISOString(),
    fromNetwork: true,
  };
}

export async function getRecordById(id: string): Promise<RecordDetail> {
  await delay(400);
  const record = ALL_RECORDS.find((item) => item.id === id);
  if (!record) {
    throw new Error(`Record ${id} was not found`);
  }
  return record;
}
