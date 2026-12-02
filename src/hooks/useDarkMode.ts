
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

// Helper: parse "dark" from a query string (starting with ?)
function getDarkParam(queryString: string): boolean {
  if (!queryString) return false;
  // Remove leading ? or #
  let qs = queryString;
  if (qs.startsWith("?") || qs.startsWith("#")) qs = qs.slice(1);
  const urlParams = new URLSearchParams(qs);
  return urlParams.get("dark") === "1";
}

export const useDarkMode = () => {
  const location = useLocation();
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    // Check ?dark=1 in both search and hash
    const darkInSearch = getDarkParam(location.search);
    let darkInHash = false;
    // Location.hash may look like "#/foo?dark=1"
    if (location.hash && location.hash.includes("?")) {
      const qIdx = location.hash.indexOf("?");
      const hashQs = location.hash.substring(qIdx);
      darkInHash = getDarkParam(hashQs);
    }
    const shouldUseDarkMode = darkInSearch || darkInHash;
    setIsDarkMode(shouldUseDarkMode);

    // Apply or remove dark mode class on document
    if (shouldUseDarkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [location.search, location.hash]);

  return isDarkMode;
};
