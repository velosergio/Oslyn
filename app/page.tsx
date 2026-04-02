import { auth } from "@/auth";
import { IntroStage } from "@/components/game/IntroStage";
import { redirect } from "next/navigation";

export default async function Home() {
  const session = await auth();
  if (session?.user) {
    redirect("/menu");
  }

  return <IntroStage />;
}
