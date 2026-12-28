import { AboutLink, PrivacyLink } from "./about-link";

/** For pages without BoardGameGeek's data. The others have SeoFooter, which credits it. */
export function PlainFooter({ children }: { children?: React.ReactNode }) {
  return (
    <footer className="mt-12 flex flex-wrap gap-x-6 gap-y-2 border-t pb-8 pt-2 text-sm text-muted-foreground">
      {children}
      <AboutLink className="inline-flex min-h-11 items-center hover:text-foreground" />
      <PrivacyLink className="inline-flex min-h-11 items-center hover:text-foreground" />
    </footer>
  );
}
