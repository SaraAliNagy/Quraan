/**
 * Catch-all route to surface a 404 when an unknown dashboard path is visited.
 */
import { notFound } from "next/navigation";

export default function DashboardCatchAll() {
  return notFound();
}
