import Link from "next/link";
import { Stethoscope } from "lucide-react";

const navLinks = [
  { href: "/how-it-works", label: "How it Works" },
  { href: "/services", label: "Services" },
  { href: "/for-doctors", label: "For Doctors" },
  { href: "/about-us", label: "About Us" },
  { href: "/faqs", label: "FAQs" },
  { href: "/contact", label: "Contact" },
];

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2 font-bold text-primary-700">
          <Stethoscope className="h-6 w-6" />
          <span className="text-lg">Elajnow</span>
        </Link>
        <nav className="hidden items-center gap-6 md:flex">
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href} className="text-sm font-medium text-slate-600 hover:text-primary-700">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <Link
            href="/patient/login"
            className="hidden text-sm font-medium text-slate-600 hover:text-primary-700 sm:inline-block"
          >
            Log in
          </Link>
          <Link
            href="/patient/signup"
            className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700"
          >
            Consult a Doctor
          </Link>
        </div>
      </div>
    </header>
  );
}
