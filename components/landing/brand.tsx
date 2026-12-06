import Link from "next/link";
import Image from "next/image";

export function Logo({ size = 38 }: { size?: number }) {
  return (
    <Image
      src="/images/Fire-Guard-Logo.webp"
      alt=""
      width={size}
      height={size}
      className="logo"
    />
  );
}

export function Brand() {
  return (
    <Link className="brand" href="/#home" aria-label="Fire Guard home">
      <Logo />
      <span>
        Fire <b>Guard</b>
      </span>
    </Link>
  );
}
