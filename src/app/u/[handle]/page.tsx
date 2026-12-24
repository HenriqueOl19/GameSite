import type { Metadata } from "next";
import { ProfileView } from "@/components/perfil/ProfileView";

export const revalidate = 86400;

// Nenhum perfil gerado no build; os dados carregam no navegador.
export async function generateStaticParams() {
  return [];
}

export const metadata: Metadata = {
  title: "Perfil — SavePoint",
  robots: { index: false, follow: true },
};

export default async function ProfilePage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  return (
    <div className="max-w-5xl pt-6 sm:pt-8">
      <ProfileView handle={handle} />
    </div>
  );
}
