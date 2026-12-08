import { createFileRoute } from "@tanstack/react-router";
import { SiteHome } from "@/components/site-home";

export const Route = createFileRoute("/class/ninjalearning")({
  component: SiteHome,
});
