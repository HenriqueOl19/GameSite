import type { Metadata } from "next";
import { AdminPanel } from "@/components/AdminPanel";
import { ClubAdmin } from "@/components/clube/ClubAdmin";

export const metadata: Metadata = { title: "Admin — SavePoint", robots: { index: false, follow: false } };

export default function AdminPage() {
  return (
    <div className="max-w-3xl pt-8">
      <h1 className="font-display text-3xl font-bold text-white">Admin</h1>
      <AdminPanel />
      <ClubAdmin />
    </div>
  );
}
