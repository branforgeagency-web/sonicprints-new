import { About } from "@/components/sections/about";
import { Audiences } from "@/components/sections/audiences";
import { Hero } from "@/components/sections/hero";
import { Marquee } from "@/components/sections/marquee";
import { Products } from "@/components/sections/products";
import { Reviews } from "@/components/sections/reviews";
import { Showcase } from "@/components/sections/showcase";

export default function Home() {
  return (
    <main>
      <Hero />
      <About />
      <Marquee />
      {/* <Showcase /> */}
      <Products />
      <Audiences />
      <Reviews />
    </main>
  );
}
