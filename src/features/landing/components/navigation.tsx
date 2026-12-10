"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Brand } from "@/components/shared/brand";

const links = [
  ["Home", "home"],
  ["About", "about"],
  ["Features", "features"],
  ["How It Works", "workflow"],
  ["Localization", "localization"],
  ["FAQ", "faq"],
];
export default function Navigation({ access }: { access: string }) {
  const [active, setActive] = useState("home");
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    function update() {
      const current = links
        .filter(
          ([, id]) =>
            (document.getElementById(id)?.getBoundingClientRect().top ??
              Infinity) <= 150,
        )
        .at(-1);
      setActive(current?.[1] || "home");
      setScrolled(window.scrollY > 16);
    }
    function close(e: KeyboardEvent) {
      if (
        e.key === "Escape" &&
        header.current?.contains(document.activeElement)
      ) {
        setOpen(false);
        toggle.current?.focus();
      }
    }
    function outside(e: PointerEvent) {
      if (!header.current?.contains(e.target as Node)) setOpen(false);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    document.addEventListener("keydown", close);
    document.addEventListener("pointerdown", outside);
    return () => {
      window.removeEventListener("scroll", update);
      document.removeEventListener("keydown", close);
      document.removeEventListener("pointerdown", outside);
    };
  }, []);
  return (
    <header ref={header} className={scrolled ? "topbar frosted" : "topbar"}>
      <div className="wrap nav-row">
        <Brand />
        <nav
          aria-label="Main navigation"
          id="site-navigation"
          className={open ? "navigation open" : "navigation"}
        >
          {links.map(([label, id]) => (
            <a
              key={id}
              href={"#" + id}
              aria-current={active === id ? "location" : undefined}
              onClick={() => setOpen(false)}
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="nav-actions">
          <a className="signin" href={access}>
            Sign In <ArrowUpRight size={15} />
          </a>
          <button
            ref={toggle}
            className="mobile-toggle"
            type="button"
            onClick={() => setOpen(!open)}
            aria-label={open ? "Close navigation" : "Open navigation"}
            aria-controls="site-navigation"
            aria-expanded={open}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
