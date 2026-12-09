import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="nani-about">
      <div className="wrap nani-story-inner">
        <div>
          <p className="nani-kicker">Our story</p>
          <h1>It starts with Nani.</h1>
          <img src="/assets/nani-ki-dukaan.webp" alt="Nani Ki Dukaan" width={340} />
        </div>
        <div>
          <p>Nani’s handmade gifts are at the heart of this dukaan. A crochet hook and a ball of yarn can become a bouquet for someone you love, a doll to keep close, or a little piece of décor for your favourite corner.</p>
          <p>Every piece carries the small variations that come from working by hand. That’s part of what makes each one yours.</p>
          <Link className="nani-button" href="/shop">Explore the shop <ArrowRight size={18} aria-hidden="true" /></Link>
        </div>
      </div>
    </div>
  );
}
