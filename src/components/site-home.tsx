import { useState } from "react";
import { NinjaLearning } from "@/components/ninja-learning";
import { NinjaOS } from "@/components/ninja-os";

export function SiteHome() {
  const [os, setOs] = useState(false);
  if (!os) return <NinjaLearning onEnter={() => setOs(true)} />;
  return <NinjaOS />;
}
