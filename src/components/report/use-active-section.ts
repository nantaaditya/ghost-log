"use client";

import { useEffect, useState } from "react";

/** The band of the screen that decides which section you are reading: a strip a little below the top. */
const READING_BAND = "-20% 0px -70% 0px";

/** The section being read, following the scroll; `select` sets it at once after a tap. */
export function useActiveSection(ids: readonly string[]) {
  const [activeId, setActiveId] = useState(ids[0]);
  const key = ids.join(",");

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const seen = entries.find((entry) => entry.isIntersecting);
        if (seen) setActiveId(seen.target.id.replace(/^section-/, ""));
      },
      { rootMargin: READING_BAND },
    );
    for (const id of key.split(",")) {
      const section = document.getElementById(`section-${id}`);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, [key]);

  return { activeId, select: setActiveId };
}
