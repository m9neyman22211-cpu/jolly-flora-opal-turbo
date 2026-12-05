import { createFileRoute } from "@tanstack/react-router";
import { NinjaOS } from "@/components/ninja-os";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <NinjaOS />;
}
