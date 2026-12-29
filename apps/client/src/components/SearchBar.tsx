"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";

// Pages that show the product grid: typing filters them in place
const LIVE_SEARCH_PATHS = ["/", "/products"];
const PRODUCTS_PATH = "/products";
const DEBOUNCE_MS = 400;

// Builds a URL for `path` with the given search term, keeping other params only when staying on `path`
function buildSearchHref(path: string, query: string, term: string) {
  const params = new URLSearchParams(query);
  if (term) {
    params.set("search", term);
  } else {
    params.delete("search");
  }
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

const SearchBar = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlSearch = searchParams.get("search") ?? "";
  const currentQuery = searchParams.toString();
  const isLivePage = LIVE_SEARCH_PATHS.includes(pathname);

  const [value, setValue] = useState(urlSearch);
  // The last term we know the URL holds. Stops URL updates from overwriting what the user is still typing.
  const lastSyncedRef = useRef(urlSearch.trim());

  // Follow the URL when it changes outside this input (back/forward, category links, etc.)
  useEffect(() => {
    if (urlSearch.trim() === lastSyncedRef.current) return;
    lastSyncedRef.current = urlSearch.trim();
    setValue(urlSearch);
  }, [urlSearch]);

  // Live search: update the URL after the user pauses typing
  useEffect(() => {
    if (!isLivePage) return;
    const term = value.trim();
    if (term === urlSearch.trim()) return;

    const timer = setTimeout(() => {
      lastSyncedRef.current = term;
      router.replace(buildSearchHref(pathname, currentQuery, term), { scroll: false });
    }, DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [value, urlSearch, isLivePage, pathname, currentQuery, router]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const term = value.trim();
    lastSyncedRef.current = term;

    if (isLivePage) {
      router.push(buildSearchHref(pathname, currentQuery, term), { scroll: false });
    } else {
      // From other pages, searching opens the products page with only the search term
      router.push(buildSearchHref(PRODUCTS_PATH, "", term));
    }
  };

  const handleClear = () => {
    setValue("");
  };

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className="hidden sm:flex items-center gap-2 rounded-md ring-1 ring-gray-200 px-2 py-1 shadow-md focus-within:ring-gray-400 transition-all duration-300"
    >
      <Search className="w-4 h-4 text-gray-500 shrink-0" />
      <input
        id="search"
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search products..."
        aria-label="Search products"
        className="text-sm outline-none bg-transparent w-28 md:w-40 placeholder:text-gray-400"
      />
      {value && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Clear search"
          className="text-gray-400 hover:text-gray-700 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
      <button
        type="submit"
        className="ring-1 ring-gray-200 shadow-lg rounded-md px-2 py-1 text-sm cursor-pointer hover:text-white hover:bg-black transition-all duration-300"
      >
        Search
      </button>
    </form>
  );
};

export default SearchBar;
