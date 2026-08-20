import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useForm, Controller, type Control, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  addDays,
  endOfMonth,
  endOfWeek,
  format,
  isAfter,
  isBefore,
  isSameDay,
  startOfMonth,
  startOfWeek,
  startOfDay,
  subMonths,
  subDays,
} from "date-fns";
import {
  Bookmark,
  CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Hash,
  Landmark,
  Loader2,
  Mail,
  Plus,
  Receipt,
  Search,
  Store,
  Undo2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const TRANSACTION_TYPES = [
  { value: "all", label: "All types" },
  { value: "sale", label: "Sale" },
  { value: "refund", label: "Refund" },
  { value: "authorization", label: "Authorization" },
  { value: "capture", label: "Capture" },
] as const;

const DATE_PRESETS = [
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "this_week", label: "This week" },
  { id: "this_month", label: "This month" },
  { id: "last_month", label: "Last month" },
] as const;

type DatePreset = (typeof DATE_PRESETS)[number]["id"];
type OptionalField = "cardNumber" | "customerEmail";

const schema = z.object({
  merchantId: z.string().optional(),
  transactionType: z.string().default("all"),
  orderNumber: z.string().optional(),
  gatewayTransactionId: z.string().optional(),
  membershipNumber: z.string().optional(),
  cardNumber: z.string().optional(),
  customerEmail: z.string().optional(),
  fromDate: z.date().optional(),
  toDate: z.date().optional(),
});

export type SearchFormValues = z.infer<typeof schema>;

type SavedSearch = {
  id: string;
  name: string;
  values: Omit<SearchFormValues, "fromDate" | "toDate"> & {
    fromDate?: string;
    toDate?: string;
  };
  optional: OptionalField[];
};

type MockResult = {
  id: string;
  orderNumber: string;
  type: string;
  amount: string;
  merchantId: string;
  status: "Settled" | "Pending" | "Refunded";
  date: string;
};

const OPTIONAL_FILTERS: {
  id: OptionalField;
  label: string;
  placeholder: string;
  icon: typeof CreditCard;
}[] = [
  {
    id: "cardNumber",
    label: "Card number",
    placeholder: "Enter last 4 or full PAN",
    icon: CreditCard,
  },
  {
    id: "customerEmail",
    label: "Customer email",
    placeholder: "name@company.com",
    icon: Mail,
  },
];

const DEFAULT_VALUES: SearchFormValues = {
  merchantId: "",
  transactionType: "all",
  orderNumber: "",
  gatewayTransactionId: "",
  membershipNumber: "",
  cardNumber: "",
  customerEmail: "",
  fromDate: undefined,
  toDate: undefined,
};

function rangeForPreset(preset: DatePreset): { from: Date; to: Date } {
  const now = new Date();
  if (preset === "today") return { from: startOfDay(now), to: now };
  if (preset === "yesterday") {
    const y = startOfDay(subDays(now, 1));
    return { from: y, to: addDays(y, 1) };
  }
  if (preset === "this_week") {
    return { from: startOfWeek(now, { weekStartsOn: 1 }), to: now };
  }
  if (preset === "this_month") return { from: startOfMonth(now), to: now };
  const last = subMonths(now, 1);
  return { from: startOfMonth(last), to: endOfMonth(last) };
}

function detectPreset(from?: Date, to?: Date): DatePreset | null {
  if (!from || !to) return null;
  for (const preset of DATE_PRESETS) {
    const range = rangeForPreset(preset.id);
    if (isSameDay(from, range.from) && isSameDay(to, range.to)) return preset.id;
  }
  return null;
}

export default function TransactionSearchForm() {
  const [visibleOptionalFields, setVisibleOptionalFields] = useState<
    Set<OptionalField>
  >(new Set());
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [savedOpen, setSavedOpen] = useState(false);
  const [savePrompt, setSavePrompt] = useState(false);
  const [saveName, setSaveName] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<MockResult[] | null>(null);
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("txn-saved-searches") ?? "[]");
    } catch {
      return [];
    }
  });

  const form = useForm<SearchFormValues>({
    resolver: zodResolver(schema),
    defaultValues: DEFAULT_VALUES,
  });

  const values = form.watch();
  const activePreset = detectPreset(values.fromDate, values.toDate);

  useEffect(() => {
    localStorage.setItem("txn-saved-searches", JSON.stringify(savedSearches));
  }, [savedSearches]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(t);
  }, [toast]);

  const chips = useMemo(() => {
    const items: { key: string; label: string; onClear: () => void }[] = [];
    const add = (key: keyof SearchFormValues, label: string, display: string) => {
      items.push({
        key,
        label: `${label}: ${display}`,
        onClear: () => {
          if (key === "fromDate" || key === "toDate") {
            form.setValue(key, undefined);
            return;
          }
          if (key === "transactionType") {
            form.setValue(key, "all");
            return;
          }
          form.setValue(key, "");
        },
      });
    };
    if (values.merchantId) add("merchantId", "Merchant", values.merchantId);
    if (values.transactionType && values.transactionType !== "all") {
      const type = TRANSACTION_TYPES.find((t) => t.value === values.transactionType);
      add("transactionType", "Type", type?.label ?? values.transactionType);
    }
    if (values.orderNumber) add("orderNumber", "Order", values.orderNumber);
    if (values.gatewayTransactionId) {
      add("gatewayTransactionId", "Gateway", values.gatewayTransactionId);
    }
    if (values.membershipNumber) {
      add("membershipNumber", "Member", values.membershipNumber);
    }
    if (values.cardNumber) add("cardNumber", "Card", values.cardNumber);
    if (values.customerEmail) add("customerEmail", "Email", values.customerEmail);
    if (values.fromDate) {
      add("fromDate", "From", format(values.fromDate, "MMM d, yyyy"));
    }
    if (values.toDate) add("toDate", "To", format(values.toDate, "MMM d, yyyy"));
    return items;
  }, [form, values]);

  const setDateRange = (preset: DatePreset) => {
    const range = rangeForPreset(preset);
    form.setValue("fromDate", range.from, { shouldDirty: true });
    form.setValue("toDate", range.to, { shouldDirty: true });
  };

  const addOptionalField = (id: OptionalField) => {
    setVisibleOptionalFields((prev) => new Set(prev).add(id));
    setAddMenuOpen(false);
  };

  const removeOptionalField = (id: OptionalField) => {
    setVisibleOptionalFields((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    form.setValue(id, "");
  };

  const handleSave = () => {
    setSavePrompt(true);
    setSaveName("");
  };

  const confirmSave = () => {
    const name = saveName.trim() || `Search ${savedSearches.length + 1}`;
    const current = form.getValues();
    const entry: SavedSearch = {
      id: crypto.randomUUID(),
      name,
      optional: [...visibleOptionalFields],
      values: {
        ...current,
        fromDate: current.fromDate?.toISOString(),
        toDate: current.toDate?.toISOString(),
      },
    };
    setSavedSearches((prev) => [entry, ...prev].slice(0, 8));
    setSavePrompt(false);
    setToast("Search saved on this device");
  };

  const loadSaved = (saved: SavedSearch) => {
    form.reset({
      ...DEFAULT_VALUES,
      ...saved.values,
      fromDate: saved.values.fromDate ? new Date(saved.values.fromDate) : undefined,
      toDate: saved.values.toDate ? new Date(saved.values.toDate) : undefined,
    });
    setVisibleOptionalFields(new Set(saved.optional));
    setSavedOpen(false);
    setToast(`Loaded “${saved.name}”`);
  };

  const onSubmit = (data: SearchFormValues) => {
    setSearching(true);
    setResults(null);
    window.setTimeout(() => {
      const types = data.transactionType === "all" ? ["sale", "refund", "authorization", "capture"] : [data.transactionType];
      const mock: MockResult[] = Array.from({ length: 5 }, (_, i) => {
        const type = types[i % types.length];
        return {
          id: `TXN-${920184 + i}`,
          orderNumber: data.orderNumber || `ORD-${45021 + i}`,
          type,
          amount: ["$128.40", "$56.00", "$1,240.18", "$9.99", "$74.25"][i],
          merchantId: data.merchantId || "84729103",
          status: (["Settled", "Pending", "Refunded", "Settled", "Settled"] as const)[i],
          date: format(data.toDate ?? new Date(), "MMM d, yyyy"),
        };
      });
      setResults(mock);
      setSearching(false);
    }, 700);
  };

  const hiddenOptionals = OPTIONAL_FILTERS.filter(
    (f) => !visibleOptionalFields.has(f.id)
  );

  return (
    <section className="overflow-hidden rounded-3xl border border-white/70 bg-white/90 shadow-card backdrop-blur">
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <header className="relative overflow-hidden border-b border-slate-100 bg-gradient-to-br from-slate-950 via-slate-900 to-brand-800 px-6 py-6 text-white md:px-8">
          <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-brand-400/30 blur-3xl" />
          <div className="relative flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20">
                <Search className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-2xl font-semibold tracking-tight">
                  Transaction search
                </h2>
                <p className="mt-1 text-sm text-slate-300">
                  Combine identifiers, type, and dates. Active filters stay
                  visible so you always know what you are searching.
                </p>
              </div>
            </div>
            <div className="relative">
              <button
                type="button"
                onClick={() => setSavedOpen((v) => !v)}
                className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-medium ring-1 ring-white/15 transition hover:bg-white/15"
              >
                <Bookmark className="h-4 w-4" />
                Saved searches
                <span className="rounded-full bg-white/15 px-2 py-0.5 text-xs">
                  {savedSearches.length}
                </span>
              </button>
              {savedOpen && (
                <div className="absolute right-0 z-20 mt-2 w-72 animate-pop rounded-2xl border border-slate-200 bg-white p-2 text-slate-900 shadow-xl">
                  {savedSearches.length === 0 ? (
                    <p className="px-3 py-4 text-sm text-slate-500">
                      No saved searches yet. Run a search, then save it.
                    </p>
                  ) : (
                    savedSearches.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => loadSaved(item)}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm hover:bg-slate-50"
                      >
                        <span className="font-medium">{item.name}</span>
                        <button
                          type="button"
                          className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSavedSearches((prev) =>
                              prev.filter((s) => s.id !== item.id)
                            );
                          }}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          {chips.length > 0 && (
            <div className="relative mt-5 flex flex-wrap gap-2">
              {chips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onClear}
                  className="group inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-xs font-medium ring-1 ring-white/15 transition hover:bg-white/20"
                >
                  {chip.label}
                  <X className="h-3 w-3 opacity-70 group-hover:opacity-100" />
                </button>
              ))}
              <span className="self-center text-xs text-slate-300">
                {chips.length} active filter{chips.length === 1 ? "" : "s"}
              </span>
            </div>
          )}
        </header>

        <div className="space-y-8 px-6 py-7 md:px-8">
          <section>
            <SectionTitle
              icon={<Store className="h-4 w-4" />}
              title="Identifiers"
              hint="Match a merchant, order, gateway, or membership record"
            />
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              <TextField
                control={form.control}
                name="merchantId"
                label="Merchant ID"
                placeholder="e.g. 12345678"
                icon={<Landmark className="h-4 w-4" />}
              />
              <TextField
                control={form.control}
                name="orderNumber"
                label="Order number"
                placeholder="e.g. ORD-98765"
                icon={<Receipt className="h-4 w-4" />}
              />
              <TextField
                control={form.control}
                name="gatewayTransactionId"
                label="Gateway transaction ID"
                placeholder="Enter gateway ID"
                icon={<Hash className="h-4 w-4" />}
              />
              <TextField
                control={form.control}
                name="membershipNumber"
                label="Membership number"
                placeholder="Enter membership number"
                icon={<Hash className="h-4 w-4" />}
              />
            </div>
          </section>

          <section>
            <SectionTitle
              icon={<Receipt className="h-4 w-4" />}
              title="Transaction type"
              hint="Tap a type to narrow results instantly"
            />
            <Controller
              control={form.control}
              name="transactionType"
              render={({ field }) => (
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {TRANSACTION_TYPES.map((type) => {
                    const selected = field.value === type.value;
                    return (
                      <button
                        key={type.value}
                        type="button"
                        onClick={() => field.onChange(type.value)}
                        className={cn(
                          "rounded-2xl border px-3 py-2.5 text-sm font-medium transition",
                          selected
                            ? "border-brand-600 bg-brand-600 text-white shadow-glow"
                            : "border-slate-200 bg-slate-50 text-slate-700 hover:border-brand-200 hover:bg-white"
                        )}
                      >
                        {type.label}
                      </button>
                    );
                  })}
                </div>
              )}
            />
          </section>

          <section>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <SectionTitle
                icon={<Plus className="h-4 w-4" />}
                title="More filters"
                hint="Add card or customer details only when you need them"
              />
              {hiddenOptionals.length > 0 && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setAddMenuOpen((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:border-brand-400 hover:text-brand-700"
                  >
                    <Plus className="h-4 w-4" />
                    Add filter
                  </button>
                  {addMenuOpen && (
                    <div className="absolute right-0 z-10 mt-2 w-56 animate-pop rounded-2xl border border-slate-200 bg-white p-1 shadow-xl">
                      {hiddenOptionals.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => addOptionalField(opt.id)}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-slate-50"
                        >
                          <opt.icon className="h-4 w-4 text-slate-500" />
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {visibleOptionalFields.size > 0 && (
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                {OPTIONAL_FILTERS.filter((f) =>
                  visibleOptionalFields.has(f.id)
                ).map((field) => (
                  <div key={field.id} className="animate-fade-up">
                    <TextField
                      control={form.control}
                      name={field.id}
                      label={field.label}
                      placeholder={field.placeholder}
                      icon={<field.icon className="h-4 w-4" />}
                      onRemove={() => removeOptionalField(field.id)}
                    />
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <SectionTitle
              icon={<CalendarIcon className="h-4 w-4" />}
              title="Date range"
              hint="Use a preset or pick exact start and end dates"
            />
            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
              <Controller
                control={form.control}
                name="fromDate"
                render={({ field }) => (
                  <DateField
                    label="From date"
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="Pick a start date"
                    max={values.toDate}
                  />
                )}
              />
              <Controller
                control={form.control}
                name="toDate"
                render={({ field }) => (
                  <DateField
                    label="To date"
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="Pick an end date"
                    min={values.fromDate}
                  />
                )}
              />
              <div className="lg:pb-0.5">
                <p className="mb-2 text-sm font-medium text-slate-700">
                  Quick select
                </p>
                <div className="flex flex-wrap gap-2">
                  {DATE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setDateRange(preset.id)}
                      className={cn(
                        "rounded-full px-3 py-1.5 text-sm font-medium transition",
                        activePreset === preset.id
                          ? "bg-slate-900 text-white"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      )}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>

        <footer className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/80 px-6 py-4 sm:flex-row sm:items-center sm:justify-between md:px-8">
          <p className="text-sm text-slate-500">
            {chips.length === 0
              ? "No filters yet — search all recent activity, or add criteria."
              : `${chips.length} filter${chips.length === 1 ? "" : "s"} will be applied.`}
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                form.reset(DEFAULT_VALUES);
                setVisibleOptionalFields(new Set());
                setResults(null);
              }}
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-white hover:text-slate-900"
            >
              <Undo2 className="h-4 w-4" />
              Clear
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-slate-300"
            >
              <Bookmark className="h-4 w-4" />
              Save search
            </button>
            <button
              type="submit"
              disabled={searching}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand-600/25 transition hover:bg-brand-700 disabled:opacity-70"
            >
              {searching ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
              {searching ? "Searching…" : "Search"}
            </button>
          </div>
        </footer>
      </form>

      {savePrompt && (
        <div className="border-t border-slate-100 bg-brand-50 px-6 py-4 md:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              autoFocus
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              placeholder="Name this search, e.g. Refunds this month"
              className="h-11 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none ring-brand-500/20 focus:border-brand-500 focus:ring-4"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSavePrompt(false)}
                className="rounded-xl px-3 py-2 text-sm text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmSave}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white"
              >
                <Check className="h-4 w-4" />
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {results && (
        <div className="border-t border-slate-100 px-6 py-5 md:px-8">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-semibold text-slate-900">
              {results.length} matching transactions
            </h3>
            <p className="text-xs text-slate-500">Demo results for this UI</p>
          </div>
          <div className="overflow-hidden rounded-2xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Transaction</th>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {results.map((row) => (
                  <tr
                    key={row.id}
                    className="border-t border-slate-100 transition hover:bg-slate-50"
                  >
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {row.id}
                      <div className="text-xs font-normal text-slate-500">
                        {row.date} · MID {row.merchantId}
                      </div>
                    </td>
                    <td className="px-4 py-3">{row.orderNumber}</td>
                    <td className="px-4 py-3 capitalize">{row.type}</td>
                    <td className="px-4 py-3 font-medium">{row.amount}</td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-1 text-xs font-medium",
                          row.status === "Settled" && "bg-emerald-50 text-emerald-700",
                          row.status === "Pending" && "bg-amber-50 text-amber-700",
                          row.status === "Refunded" && "bg-slate-100 text-slate-600"
                        )}
                      >
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {toast && (
        <div className="pointer-events-none fixed bottom-6 right-6 z-50 animate-fade-up rounded-2xl bg-slate-900 px-4 py-3 text-sm text-white shadow-xl">
          {toast}
        </div>
      )}
    </section>
  );
}

function SectionTitle({
  icon,
  title,
  hint,
}: {
  icon: ReactNode;
  title: string;
  hint: string;
}) {
  return (
    <div>
      <div className="flex items-center gap-2 text-slate-900">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
          {icon}
        </span>
        <h3 className="text-base font-semibold">{title}</h3>
      </div>
      <p className="mt-1 text-sm text-slate-500">{hint}</p>
    </div>
  );
}

function TextField({
  control,
  name,
  label,
  placeholder,
  icon,
  onRemove,
}: {
  control: Control<SearchFormValues>;
  name: FieldPath<SearchFormValues>;
  label: string;
  placeholder: string;
  icon: ReactNode;
  onRemove?: () => void;
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <label className="block">
          <span className="mb-1.5 flex items-center justify-between text-sm font-medium text-slate-700">
            {label}
            {onRemove && (
              <button
                type="button"
                onClick={onRemove}
                className="text-xs font-medium text-slate-400 hover:text-rose-600"
              >
                Remove
              </button>
            )}
          </span>
          <span className="relative block">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
              {icon}
            </span>
            <input
              value={typeof field.value === "string" ? field.value : ""}
              onChange={field.onChange}
              onBlur={field.onBlur}
              name={field.name}
              placeholder={placeholder}
              className={cn(
                "h-11 w-full rounded-xl border bg-white pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400",
                fieldState.error
                  ? "border-rose-400 ring-4 ring-rose-100"
                  : "border-slate-200 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
              )}
            />
          </span>
          {fieldState.error && (
            <span className="mt-1 block text-xs text-rose-600">
              {fieldState.error.message}
            </span>
          )}
        </label>
      )}
    />
  );
}

function DateField({
  label,
  value,
  onChange,
  placeholder,
  min,
  max,
}: {
  label: string;
  value?: Date;
  onChange: (date?: Date) => void;
  placeholder: string;
  min?: Date;
  max?: Date;
}) {
  const [open, setOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(value ?? new Date());
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const start = startOfWeek(startOfMonth(visibleMonth), { weekStartsOn: 1 });
  const end = endOfWeek(endOfMonth(visibleMonth), { weekStartsOn: 1 });
  const days: Date[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) days.push(d);

  return (
    <div ref={ref} className="relative">
      <p className="mb-1.5 text-sm font-medium text-slate-700">{label}</p>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex h-11 w-full items-center rounded-xl border border-slate-200 bg-white px-3 text-left text-sm transition hover:border-slate-300",
          open && "border-brand-500 ring-4 ring-brand-500/15",
          !value && "text-slate-400"
        )}
      >
        <CalendarIcon className="mr-2 h-4 w-4 text-slate-400" />
        {value ? format(value, "PPP") : placeholder}
      </button>
      {open && (
        <div className="absolute z-30 mt-2 w-[280px] animate-pop rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              className="rounded-lg p-1 hover:bg-slate-100"
              onClick={() => setVisibleMonth(subMonths(visibleMonth, 1))}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <p className="text-sm font-semibold">
              {format(visibleMonth, "MMMM yyyy")}
            </p>
            <button
              type="button"
              className="rounded-lg p-1 hover:bg-slate-100"
              onClick={() => setVisibleMonth(addMonthsSafe(visibleMonth, 1))}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium uppercase text-slate-400">
            {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {days.map((day) => {
              const outside = day.getMonth() !== visibleMonth.getMonth();
              const selected = value && isSameDay(day, value);
              const disabled =
                day > startOfDay(new Date()) ||
                day < new Date("1900-01-01") ||
                (min && isBefore(day, startOfDay(min))) ||
                (max && isAfter(day, startOfDay(max)));
              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    onChange(day);
                    setOpen(false);
                  }}
                  className={cn(
                    "h-8 rounded-lg text-sm transition",
                    outside && "text-slate-300",
                    selected && "bg-brand-600 font-semibold text-white",
                    !selected && !disabled && "hover:bg-brand-50",
                    disabled && "cursor-not-allowed opacity-30"
                  )}
                >
                  {format(day, "d")}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function addMonthsSafe(date: Date, amount: number) {
  const next = new Date(date);
  next.setMonth(next.getMonth() + amount);
  return next;
}
