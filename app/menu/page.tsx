import { auth } from "@/auth";
import { MainMenu } from "@/components/menu/MainMenu";
import { redirect } from "next/navigation";

export default async function MenuPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/");
  }

  const user = session.user;
  const userLabel =
    (user.name && user.name.trim()) || user.email || "Usuario";

  return (
    <main className="min-h-dvh">
      <MainMenu userLabel={userLabel} isAdmin={user.role === "ADMIN"} />
    </main>
  );
}
