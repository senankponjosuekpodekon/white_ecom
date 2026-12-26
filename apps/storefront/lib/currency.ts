import { cookies } from "next/headers";

export const CURRENCY_COOKIE = "currency";

/** The currency the visitor picked, when this store sells in it. */
export async function visitorCurrency(config: {
  defaultCurrency: string;
  currencies?: string[];
}): Promise<string> {
  const wanted = (await cookies()).get(CURRENCY_COOKIE)?.value;
  return wanted && config.currencies?.includes(wanted)
    ? wanted
    : config.defaultCurrency;
}
