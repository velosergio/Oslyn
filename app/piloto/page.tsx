import { auth } from "@/auth";
import { PilotoClient } from "@/components/piloto/PilotoClient";
import { redirect } from "next/navigation";

export default async function PilotoPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/");
  }

  return <PilotoClient />;
}
