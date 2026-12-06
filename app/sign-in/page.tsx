import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { redirect } from "next/navigation";
import { Brand } from "@/components/landing/brand";
import { sharedProvider, legacyAdminProvider } from "@/components/landing/access";
import SignInForm from "./sign-in-form";
import styles from "./sign-in.module.css";

export const metadata = {
  title: "Sign in | Fire Guard",
  description: "Fire Guard sign-in for administrators, fire responders, and establishment owners.",
  robots: { index: false, follow: false },
};

export default function SignInPage() {
  if (sharedProvider) redirect(sharedProvider);
  const endpoint = process.env.FIRE_GUARD_SIGN_IN_POST_PATH?.trim();
  const action =
    endpoint && /^\/(?!\/)[^\\\s?#]+$/.test(endpoint) ? endpoint : undefined;

  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <Brand />
        <Link href="/" className={styles.back}>
          <ArrowLeft size={15} /> Back to home
        </Link>
      </header>
      <div className={styles.content}>
        <div className={styles.visual}>
          <Image
            src="/images/establishment.webp"
            width={1440}
            height={960}
            sizes="(max-width:760px) 1px, (max-width:1200px) 49vw, 550px"
            alt=""
          />
          <p className={styles.tagline}>
            Connected Protection.
            <br />
            <span>Faster Response.</span>
          </p>
        </div>
        <section className={styles.card} aria-labelledby="sign-in-heading">
          <span className={styles.icon}>
            <LockKeyhole size={21} aria-hidden="true" />
          </span>
          <h1 id="sign-in-heading">Sign in</h1>
          <p className={styles.intro}>
            Sign in with your Fire Guard account as an administrator, fire responder, or establishment owner.
          </p>
          <SignInForm action={action} />
          {legacyAdminProvider && (
            <Link className={styles.providerLink} href="/administrator-access">
              Continue to administrator sign-in
            </Link>
          )}
        </section>
      </div>
    </main>
  );
}
