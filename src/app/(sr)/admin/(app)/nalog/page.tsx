import type { Metadata } from "next";
import { ChangePasswordForm } from "@/components/admin/ChangePasswordForm";
import { PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Nalog" };

export default function AccountPage() {
  return (
    <>
      <PageHeader title="Nalog" description="Promena lozinke za prijavu u CRM." />
      <ChangePasswordForm />
    </>
  );
}
