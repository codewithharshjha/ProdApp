import { prisma } from "@repo/product-db";
import type { CreateProductInput, UpdateProductInput, ListProductsQuery } from "../validators/productValidator";
import { redis,clearProductCache } from "../utils/redis";
import { findProductByCategory, indexProduct, removeProductFromIndex, searchProductIds } from "../utils/elastic";

type ProductRow = Awaited<ReturnType<typeof prisma.product.findUnique>>;

function toProductDto(row: NonNullable<ProductRow>) {
  return {
    id: row.id,
    name: row.name,
    shortDescription: row.shortDescription,
    description: row.description,
    price: Number(row.price),
    category: row.category ?? undefined,
    sizes: row.sizes,
    colors: row.colors,
    images: (row.images as Record<string, string>) ?? {},
  };
}

// Postgres is the source of truth, so a failed index update must not fail the request.
// If the index drifts, restarting the service re-fills it (see initSearchIndex).
async function syncSearchIndex(label: string, task: () => Promise<unknown>) {
  try {
    await task();
  } catch (error) {
    console.error(`❌ Elasticsearch sync failed (${label}):`, error);
  }
}

async function listFromPostgres(query: ListProductsQuery) {
  const { page, limit, search, category } = query;
  const skip = (page - 1) * limit;

  const where: Record<string, unknown> = {};

  if (search?.trim()) {
    where.OR = [
      {
        name: {
          contains: search.trim(),
          mode: "insensitive",
        },
      },
      {
        shortDescription: {
          contains: search.trim(),
          mode: "insensitive",
        },
      },
    ];
  }

  if (category?.trim() && category.trim() !== "all") {
    where.category = {
      equals: category.trim(),
      mode: "insensitive",
    };
  }

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: {
        createdAt: "desc",
      },
      skip,
      take: limit,
    }),
    

    prisma.product.count({
      where,
    }),
  ]);

  return {
    data: items.map(toProductDto),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

async function listFromElasticsearch(query: ListProductsQuery) {
  const { page, limit } = query;
  const { ids, total } = await searchProductIds(query);
  const rows = await prisma.product.findMany({ where: { id: { in: ids } } });
  const rowsById = new Map(rows.map((row) => [row.id, row] as const));

  // Keep Elasticsearch's relevance order, and skip IDs that Postgres no longer has
  const data = ids.flatMap((id) => {
    const row = rowsById.get(id);
    return row ? [toProductDto(row)] : [];
  });

  return {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function listProducts(query: ListProductsQuery) {
  const cacheKey = `products:${JSON.stringify(query)}`;

  // Try Redis first
  const cached = await redis.get(cacheKey);

  if (cached) {
    return JSON.parse(cached);
  }

  // Text search goes to Elasticsearch; if it's unavailable, fall back to Postgres
  const result = query.search?.trim()
    ? await listFromElasticsearch(query).catch((error) => {
        const code = (error as { code?: unknown })?.code;
        console.error(
          typeof code === "string"
            ? `Elasticsearch search failed (${code}); falling back to PostgreSQL`
            : "Elasticsearch search failed; falling back to PostgreSQL"
        );
        return listFromPostgres(query);
      })
    : await listFromPostgres(query);

  await redis.set(cacheKey, JSON.stringify(result), {
    EX: 300, // 5 minutes
  });

  return result;
}



export async function getProductById(id: string) {
  const productid= await searchProductIds({search:id,page:1,limit:1});
  if(productid.ids.length===0) return null;
  console.log("productid", productid);
  const product = await prisma.product.findUnique({ where: { id: productid.ids[0] } });
  console.log("product", product);
  if (!product) return null;
  return toProductDto(product);
}

export async function createProduct(input: CreateProductInput) {
 
  try{
   await clearProductCache()
 
      const product = await prisma.product.create({
      data: {
      name: input.name,
      shortDescription: input.shortDescription,
      description: input.description,
      price: input.price,
      category: input.category,
      sizes: input.sizes,
      colors: input.colors,
      images: input.images as object,
    },
  });
  await syncSearchIndex("create", () => indexProduct(product));
  return toProductDto(product);
  }
  catch(error){
    console.error("Error creating product:", error);
    throw error;
  }

}

export async function updateProduct(id: string, input: UpdateProductInput) {
  await clearProductCache()
  const product = await prisma.product.update({
    where: { id },
    data: {
      ...(input.name !== undefined && { name: input.name }),
      ...(input.shortDescription !== undefined && { shortDescription: input.shortDescription }),
      ...(input.description !== undefined && { description: input.description }),
      ...(input.price !== undefined && { price: input.price }),
      ...(input.category !== undefined && { category: input.category }),
      ...(input.sizes !== undefined && { sizes: input.sizes }),
      ...(input.colors !== undefined && { colors: input.colors }),
      ...(input.images !== undefined && { images: input.images as object }),
    },
  });
  await syncSearchIndex("update", () => indexProduct(product));
  return toProductDto(product);
}

export async function deleteProduct(id: string) {
  await clearProductCache()
  await prisma.product.delete({ where: { id } });
  await syncSearchIndex("delete", () => removeProductFromIndex(id));
}

export async function deleteProducts(ids: string[]) {
  await clearProductCache()
  await prisma.product.deleteMany({ where: { id: { in: ids } } });
  await syncSearchIndex("bulk delete", () => Promise.all(ids.map((id) => removeProductFromIndex(id))));
  return { deleted: ids.length };
}


export async function getProductByCategory(category:string){
  try{

const productsId= await findProductByCategory(category)

if(productsId.length===0) return [];
const products = await prisma.product.findMany({ where: { id: { in: productsId } } });
return products.map(toProductDto);
  }
  catch(error){
console.error("Error fetching products by category:", error);
  }
}

export async function getProductByProductId(id:string){
  try{
const product = await prisma.product.findUnique({ where: { id } });
if (!product) return null;
return toProductDto(product);
  }
  catch(error){
console.error("Error fetching product by id:", error);
  }
 }

