import { useQueryClient } from "@tanstack/react-query";
import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { saveLastSearchCriteria, useLastSearchCriteria, useRecordSearch } from "./hooks";
import type { SearchCriteria } from "./types";

export function SearchPage() {
  const queryClient = useQueryClient();
  const lastCriteria = useLastSearchCriteria();
  const [draft, setDraft] = useState<SearchCriteria>(lastCriteria);
  const [applied, setApplied] = useState<SearchCriteria>(lastCriteria);

  const search = useRecordSearch(applied);
  const totalPages = Math.max(1, Math.ceil((search.data?.total ?? 0) / applied.pageSize));
  // isFetchedAfterMount is false when this page remounts and React Query
  // already has a fresh result — the case we care about after Back.
  const servedFromCacheOnThisMount =
    Boolean(search.data) && !search.isFetching && !search.isFetchedAfterMount;

  function applyCriteria(next: SearchCriteria) {
    saveLastSearchCriteria(queryClient, next);
    setApplied(next);
    setDraft(next);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    applyCriteria({ ...draft, page: 1 });
  }

  return (
    <section className="panel">
      <header className="panel-header">
        <div>
          <h1>Record search</h1>
          <p>
            Search results are cached by React Query using the full criteria object as the query key.
            Open a row, then use Back — the previous grid is restored from cache, not from the URL.
          </p>
        </div>
        <CacheBadge
          fetching={search.isFetching}
          fromCache={servedFromCacheOnThisMount}
          fetchedAt={search.data?.fetchedAt}
        />
      </header>

      <form className="search-form" onSubmit={onSubmit}>
        <label>
          Query
          <input
            value={draft.query}
            onChange={(event) => setDraft((current) => ({ ...current, query: event.target.value }))}
            placeholder="Name, email, or department"
          />
        </label>
        <label>
          Status
          <select
            value={draft.status}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                status: event.target.value as SearchCriteria["status"],
              }))
            }
          >
            <option value="all">All</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="pending">Pending</option>
          </select>
        </label>
        <button type="submit">Search</button>
      </form>

      {search.isLoading ? <p className="muted">Loading results…</p> : null}
      {search.isError ? <p className="error">Could not load records.</p> : null}

      {search.data ? (
        <>
          <p className="muted">
            {search.data.total} matching records · page {applied.page} of {totalPages}
          </p>
          <div className="grid-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Department</th>
                  <th>Status</th>
                  <th>Updated</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {search.data.items.map((record) => (
                  <tr key={record.id}>
                    <td>{record.name}</td>
                    <td>{record.email}</td>
                    <td>{record.department}</td>
                    <td>
                      <span className={`status status-${record.status}`}>{record.status}</span>
                    </td>
                    <td>{record.updatedAt}</td>
                    <td>
                      <Link to={`/records/${record.id}`}>Details</Link>
                    </td>
                  </tr>
                ))}
                {search.data.items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="muted">
                      No records matched this search.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
          <div className="pager">
            <button
              type="button"
              disabled={applied.page <= 1}
              onClick={() => applyCriteria({ ...applied, page: applied.page - 1 })}
            >
              Previous
            </button>
            <button
              type="button"
              disabled={applied.page >= totalPages}
              onClick={() => applyCriteria({ ...applied, page: applied.page + 1 })}
            >
              Next
            </button>
          </div>
        </>
      ) : null}
    </section>
  );
}

function CacheBadge({
  fetching,
  fromCache,
  fetchedAt,
}: {
  fetching: boolean;
  fromCache: boolean;
  fetchedAt?: string;
}) {
  if (fetching) {
    return <span className="badge badge-network">Network request in progress</span>;
  }
  if (fromCache && fetchedAt) {
    return <span className="badge badge-cache">Served from React Query cache · {fetchedAt}</span>;
  }
  if (fetchedAt) {
    return <span className="badge">Fetched from API · cached until stale · {fetchedAt}</span>;
  }
  return <span className="badge">Waiting for search</span>;
}
