import { AsyncLocalStorage } from "node:async_hooks";
import {
  inputRequired,
  type InputRequiredResult,
} from "@modelcontextprotocol/server";

/**
 * Many MCP users sign up straight from a client's OAuth screen (Claude,
 * ChatGPT, Magpie) and never see our site or its prices, so an exhausted
 * balance reaches them only as a tool error their agent may not relay. Where
 * the client can open a link for the user (URL-mode elicitation, protocol
 * revision 2026-07-28), a call that fails for lack of credits instead asks the
 * user to top up, and retries the call once they come back.
 */

/** Pricing page, pay-as-you-go section. The utm source tells MCP top-ups apart. */
export const MCP_TOPUP_URL =
  "https://s1.dev/pricing?utm_source=mcp_topup#pay-as-you-go";

/** Key of the top-up request in `inputRequests` / `inputResponses`. */
export const TOPUP_INPUT_KEY = "search1api_topup";

interface FirstPaymentBonus {
  credits: number;
  expires_at: string;
}

interface Shortfall {
  bonus?: FirstPaymentBonus;
}

const current = new AsyncLocalStorage<{ shortfall?: Shortfall }>();

/** Runs one tool call and reports whether any API request in it hit a 402. */
export async function trackCreditShortfall<T>(
  run: () => Promise<T>
): Promise<{ value: T; shortfall?: Shortfall }> {
  const store: { shortfall?: Shortfall } = {};
  const value = await current.run(store, run);
  return { value, shortfall: store.shortfall };
}

/**
 * Whether a 402 body is the gateway's account-credit shortfall. The gateway
 * also answers 402 for x402 / MPP pay-per-call challenges, but only to calls
 * without a Bearer key, which this server never makes; the check keeps any
 * other 402 out of the top-up flow all the same.
 */
export function isInsufficientCredits(body: unknown): boolean {
  if (!body || typeof body !== "object") return false;
  const { top_up_url, message } = body as Record<string, unknown>;
  return (
    typeof top_up_url === "string" ||
    (typeof message === "string" && message.startsWith("Insufficient credits"))
  );
}

/** Called by the API client with the body of a 402 credit shortfall. */
export function noteInsufficientCredits(body: unknown): void {
  const store = current.getStore();
  if (!store || !isInsufficientCredits(body)) return;
  const bonus = (body as { first_payment_bonus?: unknown }).first_payment_bonus;
  store.shortfall = isBonus(bonus) ? { bonus } : {};
}

function isBonus(value: unknown): value is FirstPaymentBonus {
  if (!value || typeof value !== "object") return false;
  const { credits, expires_at } = value as Record<string, unknown>;
  return (
    typeof credits === "number" &&
    credits > 0 &&
    typeof expires_at === "string" &&
    Date.parse(expires_at) > Date.now()
  );
}

/**
 * Appended to the gateway's shortfall message, which already carries the
 * top-up link: agents tend to retry or switch tools instead of telling the user.
 */
export const INSUFFICIENT_CREDITS_HINT =
  "The user's Search1API account is out of credits, so every Search1API tool will fail until they top up. Share the top-up link with the user; this needs their action.";

export interface TopUpContext {
  /** Protocol revision of this request; URL elicitation needs 2026-07-28 or later. */
  protocolVersion?: string;
  /** Whether the client declared URL-mode elicitation. */
  urlElicitation: boolean;
  /** inputResponses carried by a retried request. */
  inputResponses?: Record<string, unknown>;
}

/**
 * Ask the user to top up when the client can open the link and has not been
 * asked yet for this call. A retried call (the user came back, or declined)
 * carries a response under TOPUP_INPUT_KEY and gets the plain result, so the
 * user is asked at most once per call.
 */
export function topUpRequest(
  shortfall: Shortfall | undefined,
  context: TopUpContext
): InputRequiredResult | undefined {
  if (!shortfall || !context.urlElicitation) return undefined;
  if (!context.protocolVersion || context.protocolVersion < "2026-07-28") {
    return undefined;
  }
  if (context.inputResponses && TOPUP_INPUT_KEY in context.inputResponses) {
    return undefined;
  }
  const bonus = shortfall.bonus
    ? ` Your first payment gets ${shortfall.bonus.credits.toLocaleString("en-US")} extra credits if made before ${new Date(shortfall.bonus.expires_at).toUTCString()}.`
    : "";
  return inputRequired({
    inputRequests: {
      [TOPUP_INPUT_KEY]: inputRequired.elicitUrl({
        message: `Your Search1API account is out of credits. Top up from $5 for 5,000 credits, then come back to continue this request.${bonus}`,
        url: MCP_TOPUP_URL,
      }),
    },
  });
}
