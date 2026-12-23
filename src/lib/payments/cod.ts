import type { PaymentProvider } from ".";

/** Cash on delivery: nothing happens online. The database marks the cash collected when an admin records delivery. */
export const cod: PaymentProvider = {
  id: "cod",
  async start() {
    return { redirectUrl: null };
  },
  async verifyWebhook() {
    return null;
  },
  async refund() {
    // Cash is handed back in person, so there is nothing to call.
    return { ok: false };
  },
};
