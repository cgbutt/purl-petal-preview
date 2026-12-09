import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const groups = [
  { title: "The shop", links: [["All creations", "/shop"], ["Bouquets", "/shop?category=bouquets"], ["Single stems", "/shop?category=flowers"], ["Dolls & plushies", "/shop?category=plushies"], ["Festive décor", "/shop?category=seasonal"]] },
  { title: "Here to help", links: [["Our story", "/about"], ["Track your order", "/track"], ["Yarn care & FAQ", "/faq"], ["Custom orders", "/contact"], ["Wishlist", "/wishlist"]] },
  { title: "Policies", links: [["Shipping", "/shipping-policy"], ["Returns", "/returns-policy"], ["Privacy", "/privacy-policy"], ["Terms", "/terms"]] },
];

export function Footer() {
  return (
    <footer className="nani-footer">
      <div className="wrap">
        <div className="nani-footer-grid">
          <div>
            <Link className="nani-footer-logo" href="/"><img src="/assets/nani-ki-dukaan.webp" alt="Nani Ki Dukaan" width={188} height={94} /></Link>
            <p>Crochet gifts, handmade in India.</p>
          </div>
          {groups.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h2>{group.title}</h2>
              <ul>{group.links.map(([label, href]) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>
            </nav>
          ))}
        </div>
        <div className="nani-footer-bottom"><p>© {new Date().getFullYear()} Nani Ki Dukaan</p><Link href="/shop">Visit the shop <ArrowUpRight size={16} aria-hidden="true" /></Link></div>
      </div>
    </footer>
  );
}
