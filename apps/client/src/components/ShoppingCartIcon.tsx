"use client";

import { useAppSelector } from "@/store/hooks";
import {
  selectCartCount,
  selectCartHasHydrated,
} from "@/store/selectors";
import { ShoppingCart } from "lucide-react";
import Link from "next/link";

const ShoppingCartIcon = () => {
  const hasHydrated = useAppSelector(selectCartHasHydrated);
  const count = useAppSelector(selectCartCount);

  if (!hasHydrated) return null;
  return (
    <Link href="/cart" className="relative">
      <ShoppingCart className="w-4 h-4 text-gray-600" />
      <span className="absolute -top-3 -right-3 bg-amber-400 text-gray-600 rounded-full w-4 h-4 flex items-center justify-center text-xs font-medium">
        {count}
      </span>
    </Link>
  );
};

export default ShoppingCartIcon;
