import Link from "next/link";

const columns = [
  {
    title: "Platform",
    links: [
      { href: "/how-it-works", label: "How it Works" },
      { href: "/services", label: "Services" },
      { href: "/for-doctors", label: "For Doctors" },
      { href: "/faqs", label: "FAQs" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about-us", label: "About Us" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacy", label: "Privacy Policy" },
      { href: "/terms", label: "Terms & Conditions" },
      { href: "/refund-policy", label: "Refund Policy" },
    ],
  },
];

export function PublicFooter() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          <div>
            <p className="text-lg font-bold text-primary-700">Elajnow</p>
            <p className="mt-2 max-w-xs text-sm text-slate-500">
              Describe your health concern and get matched with a suitable available doctor for a secure online
              consultation.
            </p>
          </div>
          {columns.map((col) => (
            <div key={col.title}>
              <p className="text-sm font-semibold text-slate-900">{col.title}</p>
              <ul className="mt-3 space-y-2">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm text-slate-500 hover:text-primary-700">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 border-t border-slate-200 pt-6 text-sm text-slate-500">
          <p>
            &copy; {new Date().getFullYear()} Elajnow. All rights reserved. Elajnow is not for medical emergencies —
            if you are experiencing a life-threatening emergency, call your local emergency services immediately.
          </p>
        </div>
      </div>
    </footer>
  );
}
