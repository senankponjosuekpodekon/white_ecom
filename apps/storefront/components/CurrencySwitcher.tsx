import { setCurrencyAction } from "@/lib/actions/currency";

export function CurrencySwitcher({
  current,
  currencies,
}: {
  current: string;
  currencies: string[];
}) {
  if (currencies.length < 2) return null;

  return (
    <form action={setCurrencyAction} className="flex items-center gap-1 text-sm">
      {currencies.map((code) => (
        <button
          key={code}
          name="currency"
          value={code}
          aria-pressed={code === current}
          className={
            code === current
              ? "px-1.5 py-0.5 rounded font-semibold text-[var(--color-primary)]"
              : "px-1.5 py-0.5 rounded text-[var(--color-muted)] hover:text-[var(--color-primary)]"
          }
        >
          {code.toUpperCase()}
        </button>
      ))}
    </form>
  );
}
