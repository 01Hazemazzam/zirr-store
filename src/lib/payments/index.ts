import { cod } from "./cod";

export type PaymentOrder = { id: string; number: string; total: number; accessToken: string };
export type PaymentEvent = { reference: string; status: "collected" | "refunded" | "void" };

export interface PaymentProvider {
  id: string;
  /** Runs after the order is saved. A redirect sends the buyer to the provider's page. */
  start(order: PaymentOrder): Promise<{ redirectUrl: string | null }>;
  /** Returns an event only when the request really came from the provider. */
  verifyWebhook(request: Request): Promise<PaymentEvent | null>;
  refund(reference: string, amount: number): Promise<{ ok: boolean }>;
}

// A card gateway goes here: add its file next to cod.ts and register it below. Its orders stay
// "pending" until verifyWebhook confirms the money. Nothing in the app may mark a payment as paid on its own.
const providers: Record<string, PaymentProvider> = { [cod.id]: cod };

export const getPaymentProvider = (key: string): PaymentProvider | null => (Object.hasOwn(providers, key) ? providers[key] : null);
