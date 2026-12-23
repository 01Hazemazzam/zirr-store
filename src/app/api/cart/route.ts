import { cartToken, readCart } from "@/lib/cart/server";

/** The number on the cart button. Pages stay cached, so the header asks for this after loading. */
export async function GET() {
  const count = (await cartToken()) ? (await readCart()).count : 0;
  return Response.json({ count }, { headers: { "Cache-Control": "private, no-store" } });
}
