import type { Metadata } from "next";
import { NewLeadForm } from "@/components/admin/new-lead/NewLeadForm";

export const metadata: Metadata = { title: "Novi lid" };

export default function NewLeadPage() {
  return <NewLeadForm />;
}
