import Link from "next/link";
import { ABOUT_PATH } from "@/lib/site";

/** Stands at the foot of every page. */
export function AboutLink({ className }: { className?: string }) {
  return (
    <Link href={ABOUT_PATH} prefetch={false} className={className}>
      About this site
    </Link>
  );
}
