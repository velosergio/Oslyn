import { auth } from "@/auth";
import { EventManagerClient } from "@/components/event-manager/EventManagerClient";
import { redirect } from "next/navigation";

export default async function EventManagerPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/");
  }
  if (session.user.role !== "ADMIN") {
    redirect("/menu");
  }

  return (
    <main className="min-h-dvh bg-[#0a0a0a]">
      <EventManagerClient />
    </main>
  );
}
