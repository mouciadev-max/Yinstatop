import Link from "next/link";

const footerLinks = [
  { label: "Creator rankings", href: "/#rankings" },
  { label: "Campaigns", href: "/#campaigns" },
  { label: "About", href: "/#about" },
  { label: "Privacy", href: "/privacy" },
  { label: "Data deletion", href: "/data-deletion" },
];

export default function Footer() {
  return (
    <footer className="border-t border-[var(--color-rule)] bg-[var(--color-paper)] px-5 py-8 sm:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link href="/#home" className="text-base font-extrabold tracking-tight text-[var(--color-ink)]">
            <span className="text-[var(--color-accent)]">Y</span>instatop
          </Link>
          <p className="mt-1 text-xs text-[var(--color-muted)]">
            Creator discovery and brand partnerships.
          </p>
          <p className="mt-3 text-xs text-[var(--color-muted)]">
            © {new Date().getFullYear()} Yinstatop
          </p>
        </div>

        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-3 text-sm">
          {footerLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-[var(--color-ink-2)] transition-colors hover:text-[var(--color-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/login"
            className="font-semibold text-[var(--color-accent)] transition-colors hover:text-[var(--color-accent-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
          >
            Sign in
          </Link>
        </nav>
      </div>
    </footer>
  );
}
