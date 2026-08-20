import TransactionSearchForm from "./components/TransactionSearchForm";

export default function App() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-8 md:py-12">
      <div className="mb-8 flex flex-col gap-2">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-700">
          Payments operations
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900 md:text-4xl">
          Find any transaction in seconds
        </h1>
        <p className="max-w-2xl text-slate-600">
          Search by merchant, order, card, or date range. Saved filters and live
          chips keep every lookup fast and easy to scan.
        </p>
      </div>
      <TransactionSearchForm />
    </main>
  );
}
