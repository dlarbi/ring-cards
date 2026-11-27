import type { ReactNode } from "react";

/** Astryx text components omit `lang`, so Thai runs carry it on their own span. */
export function Thai({ children }: { children: ReactNode }) {
  return <span lang="th">{children}</span>;
}
