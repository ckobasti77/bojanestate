import { Suspense } from "react";
import { StanoviViewer } from "@/components/sites/auravozdovac/sections/stanovi";
import { ViewerFallback } from "@/components/sites/auravozdovac/viewer/ViewerFallback";

export default function EnApartmentsPage() {
  return (
    <Suspense fallback={<ViewerFallback locale="en" />}>
      <StanoviViewer locale="en" />
    </Suspense>
  );
}
