import { redirect } from "next/navigation";

/**
 * Legacy Studio harness route redirects cleanly to the single main Builder harness
 * so old bookmarks never hit a dead legacy editor or redirect loop.
 */
export default function LegacyStudioRedirectPage() {
  redirect("/e2e/builder");
}
