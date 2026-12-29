import { getAuth } from "@/auth";
import { safeCallbackUrl } from "@/lib/callback-url";

export const dynamic = "force-dynamic";

/**
 * Auto-start GitHub OAuth. Header, footer and legacy `/login` links (including
 * claim and settings redirects that carry a validated `callbackUrl`) go
 * straight to GitHub's authorization screen; no interstitial page is rendered.
 * The session handshake cookies are set by the Auth.js helper before we return
 * the 303 redirect to the provider URL.
 */
export async function GET(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams;
  const callbackUrl = safeCallbackUrl(params.get("callbackUrl") ?? undefined, "/dashboard");
  const location = await getAuth().signIn("github", {
    redirect: false,
    redirectTo: callbackUrl,
  });
  return new Response(null, {
    status: 303,
    headers: { location, "cache-control": "no-store" },
  });
}
