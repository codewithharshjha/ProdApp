"use client";

import { useEffect, useState } from "react";
import Categories from "./Categories";
import Filter from "./Filter";
import InfiniteProductGrid from "./InfiniteProductGrid";
import { useProducts } from "@/hooks/useProducts";
import Link from "next/link";
import type { ProductsType } from "@/types";

interface ProductListProps {
  category?: string;
  search?: string;
  params: "homepage" | "products";
}

export default function ProductList({
  category,
  search,
  params,
}: ProductListProps) {
  const { getProducts } = useProducts();

  const [initialProducts, setInitialProducts] = useState<ProductsType>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);

  const searchTerm = search?.trim() ?? "";

  const viewAllParams = new URLSearchParams();
  if (category) viewAllParams.set("category", category);
  if (searchTerm) viewAllParams.set("search", searchTerm);
  const viewAllQuery = viewAllParams.toString();
  const viewAllHref = viewAllQuery ? `/products?${viewAllQuery}` : "/products";

  useEffect(() => {
    // Ignore responses from earlier requests, so fast typing can't show stale results
    let cancelled = false;

    async function fetchInitialProducts() {
      setFetching(true);
      try {
        const result = await getProducts(1, 12, category, searchTerm);
        if (cancelled) return;

        setInitialProducts(result.data);
        setTotalPages(result?.pagination?.totalPages);
        setTotal(result?.pagination?.total ?? 0);
      } catch (error) {
        if (!cancelled) console.error("Failed to fetch products:", error);
      } finally {
        if (!cancelled) {
          setLoading(false);
          setFetching(false);
        }
      }
    }

    fetchInitialProducts();
    return () => {
      cancelled = true;
    };
  }, [category, searchTerm, getProducts]);

  if (loading) {
    return <div className="py-10 text-center">Loading products...</div>;
  }

  return (
    <div className="w-full">
      <Categories />

      {params === "products" && <Filter />}

      {searchTerm && (
        <p className="text-sm text-gray-500 mb-4">
          {total === 1 ? "1 product" : `${total} products`} found for &ldquo;{searchTerm}&rdquo;
        </p>
      )}

      {searchTerm && !fetching && initialProducts.length === 0 ? (
        <div className="py-16 text-center text-sm text-gray-500">
          <p className="font-medium text-gray-700 mb-1">No products match &ldquo;{searchTerm}&rdquo;</p>
          <p>Try a different name, or check the spelling.</p>
        </div>
      ) : (
        <div className={`transition-opacity duration-300 ${fetching ? "opacity-50" : "opacity-100"}`}>
          <InfiniteProductGrid
            initialProducts={initialProducts}
            totalPages={totalPages}
            category={category}
            search={searchTerm}
          />
        </div>
      )}

      {params === "homepage" && (
        <Link
          href={viewAllHref}
          className="flex justify-end mt-4 underline text-sm text-gray-500"
        >
          View all products
        </Link>
      )}
    </div>
  );
}