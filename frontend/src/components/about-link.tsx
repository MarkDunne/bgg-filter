import Link from "next/link";
import { ABOUT_PATH, PRIVACY_ID } from "@/lib/site";

/** Both stand at the foot of every other page. */
export function AboutLink({ className }: { className?: string }) {
  return (
    <Link href={ABOUT_PATH} prefetch={false} className={className}>
      About this site
    </Link>
  );
}

/** Leads to what we record about a visit, and to the button that stops it. */
export function PrivacyLink({ className }: { className?: string }) {
  return (
    <Link href={`${ABOUT_PATH}#${PRIVACY_ID}`} prefetch={false} className={className}>
      Privacy
    </Link>
  );
}
