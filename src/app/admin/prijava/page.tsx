import type { Metadata } from "next";
import { SignInForm } from "@/components/admin/SignInForm";

export const metadata: Metadata = { title: "Prijava" };

export default function AdminSignInPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <SignInForm />
    </main>
  );
}
