import type { Metadata } from "next";
import { Kits } from "@/components/sections/kits";

export const metadata: Metadata = {
  title: "Services — SonicPrints",
  description:
    "SonicPrints services — every product we print on, from business cards and mugs to packaging and signage, grouped by category. Order one piece or a full set.",
};

export default function ServicesPage() {
  return (
    <main>
      <Kits />
    </main>
  );
}
