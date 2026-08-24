import { Link, useParams } from "react-router-dom";
import { useRecordDetail } from "./hooks";

export function RecordDetailPage() {
  const { id } = useParams<{ id: string }>();
  const detail = useRecordDetail(id);

  return (
    <section className="panel">
      <p>
        <Link to="/">← Back to search results</Link>
      </p>
      {detail.isLoading ? <p className="muted">Loading record…</p> : null}
      {detail.isError ? <p className="error">Record not found.</p> : null}
      {detail.data ? (
        <>
          <h1>{detail.data.name}</h1>
          <dl className="detail">
            <dt>Email</dt>
            <dd>{detail.data.email}</dd>
            <dt>Department</dt>
            <dd>{detail.data.department}</dd>
            <dt>Status</dt>
            <dd>{detail.data.status}</dd>
            <dt>Phone</dt>
            <dd>{detail.data.phone}</dd>
            <dt>Notes</dt>
            <dd>{detail.data.notes}</dd>
          </dl>
          <p className="muted">
            The search grid is still in the QueryClient cache. Clicking back remounts the search page
            with the last criteria (`queryKeys.lastSearch`) and the matching results query key —
            no query-string round trip and no extra search API call while data is fresh.
          </p>
        </>
      ) : null}
    </section>
  );
}
