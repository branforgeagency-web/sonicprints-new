import { About } from "@/components/sections/about";
import { Audiences } from "@/components/sections/audiences";
import { BrandVision } from "@/components/sections/brand-vision";
// import { Hero } from "@/components/sections/hero";
import { HeroV2 } from "@/components/sections/hero-v2";
import { Marquee } from "@/components/sections/marquee";
import { Products } from "@/components/sections/products";
import { Reviews } from "@/components/sections/reviews";
// import { Showcase } from "@/components/sections/showcase";

export default function Home() {
  return (
    <main>
      {/* <Hero /> */}
      <HeroV2 />
      <About />
      <Marquee />
      <BrandVision />
      {/* <Showcase /> */}
      <Products />
      <Audiences />
      <Reviews />
    </main>
  );
}
