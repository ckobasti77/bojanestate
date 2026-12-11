import type { Metadata } from "next";
import { Suspense } from "react";
import { LeadsScreen } from "@/components/admin/leads/LeadsScreen";

export const metadata: Metadata = { title: "Lidovi" };

export default function LeadsPage() {
  return (
    <Suspense fallback={null}>
      <LeadsScreen />
    </Suspense>
  );
}
