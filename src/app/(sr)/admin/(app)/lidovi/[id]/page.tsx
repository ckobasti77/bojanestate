import type { Metadata } from "next";
import { LeadDetail } from "@/components/admin/lead-detail/LeadDetail";

export const metadata: Metadata = { title: "Lid" };

export default function LeadDetailPage() {
  return <LeadDetail />;
}
