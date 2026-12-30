"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Card, CardContent, CardFooter, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";

const PRODUCT_SERVICE_URL =
  process.env.NEXT_PUBLIC_PRODUCT_SERVICE_URL ?? "http://localhost:8003";

type DbProduct = {
  id: string;
  name: string;
  price: number;
  images: Record<string, string>;
};

// No transactions data source exists yet in the repo.
const latestTransactions: {
  id: string;
  title: string;
  image: string;
  badge: string;
  count: number;
}[] = [];

const CardList = ({ title }: { title: string }) => {
  const [popularProducts, setPopularProducts] = useState<DbProduct[]>([]);

  useEffect(() => {
    if (title !== "Popular Products") return;
    fetch(`${PRODUCT_SERVICE_URL}/products?page=1&limit=5`)
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((body: { data: DbProduct[] }) => setPopularProducts(body.data))
      .catch((error) => console.error("Could not load products:", error));
  }, [title]);
console.log("popularProducts", popularProducts);
  return (
    <div className="">
      <h1 className="text-lg font-medium mb-6">{title}</h1>
      <div className="flex flex-col gap-2">
        {title === "Popular Products"
          ? popularProducts.map((item) => {
              // Use the first color image stored in the DB; show a placeholder if there is none.
              const imageUrl = Object.values(item.images ?? {})[0];
              return (
                <Card
                  key={item.id}
                  className="flex-row items-center justify-between gap-4 p-4"
                >
                  <div className="w-12 h-12 rounded-sm relative overflow-hidden bg-muted">
                    {imageUrl && (
                      <Image
                        src={imageUrl}
                        alt={item.name}
                        fill
                        unoptimized
                        className="object-cover"
                      />
                    )}
                  </div>
                  <CardContent className="flex-1 p-0">
                    <CardTitle className="text-sm font-medium">
                      {item.name}
                    </CardTitle>
                  </CardContent>
                  <CardFooter className="p-0">${item.price}</CardFooter>
                </Card>
              );
            })
          : latestTransactions.map((item) => (
              <Card
                key={item.id}
                className="flex-row items-center justify-between gap-4 p-4"
              >
                <div className="w-12 h-12 rounded-sm relative overflow-hidden">
                  <Image
                    src={item.image}
                    alt={item.title}
                    fill
                    className="object-cover"
                  />
                </div>
                <CardContent className="flex-1 p-0">
                  <CardTitle className="text-sm font-medium">
                    {item.title}
                  </CardTitle>
                  <Badge variant="secondary">{item.badge}</Badge>
                </CardContent>
                <CardFooter className="p-0">${item.count / 1000}K</CardFooter>
              </Card>
            ))}
      </div>
    </div>
  );
};

export default CardList;
