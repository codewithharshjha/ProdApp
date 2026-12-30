import { Client } from "@elastic/elasticsearch";
import { prisma } from "@repo/product-db";

export const es = new Client({ node: process.env.ELASTIC_URL ?? "http://localhost:9200" });
export const PRODUCT_INDEX = "products";

// The product fields that go into the search index
type ProductForIndex = {
  id: string;
  name: string;
  shortDescription: string;
  description: string;
  category: string | null;
  sizes: string[];
  colors: string[];
  price: unknown; // Prisma Decimal, converted with Number()
  createdAt: Date;
};

type SearchParams = {
  search?: string;
  category?: string;
  page: number;
  limit: number;
};

export async function ensureProductIndex() {
   console.log("🔎 Created Elasticsearch product index1");
  const exists = await es.indices.exists({ index: PRODUCT_INDEX });
  console.log("🔎 Created Elasticsearch product index2");
  if (exists) return;
  await es.indices.create({
    index: PRODUCT_INDEX,
    mappings: {
      properties: {
        name: { type: "text", fields: { raw: { type: "keyword" } } },
        shortDescription: { type: "text" },
        description: { type: "text" },
        category: { type: "keyword" },
        sizes: { type: "keyword" },
        colors: { type: "keyword" },
        price: { type: "double" },
        createdAt: { type: "date" },
      },
    },
  });
  console.log("🔎 Created Elasticsearch product index3");
}

function toSearchDoc(row: ProductForIndex) {
  return {
    name: row.name,
    shortDescription: row.shortDescription,
    description: row.description,
    category: row.category,
    sizes: row.sizes,
    colors: row.colors,
    price: Number(row.price),
    createdAt: row.createdAt,
  };
}

export async function indexProduct(row: ProductForIndex) {
  // refresh: "wait_for" makes the product searchable as soon as this call returns
  await es.index({
    index: PRODUCT_INDEX,
    id: row.id,
    document: toSearchDoc(row),
    refresh: "wait_for",
  });
}

export async function removeProductFromIndex(id: string) {
  try {
    await es.delete({ index: PRODUCT_INDEX, id, refresh: "wait_for" });
  } catch (error) {
    // 404 means the product was never indexed or is already gone, which is fine
    if ((error as { meta?: { statusCode?: number } })?.meta?.statusCode !== 404) {
      throw error;
    }
  }
}

// Returns the matching product IDs in relevance order, plus the total match count
export async function searchProductIds({ search, category, page, limit }: SearchParams) {
  console.log("searchProductIds called with params:", { search, category, page, limit });
  const term = search?.trim();

  const res = await es.search({
    index: PRODUCT_INDEX,
    from: (page - 1) * limit,
    size: limit,
    track_total_hits: true,
    query: {
      bool: {
        must: term
          ? [
              {
                multi_match: {
                  query: term,
                  fields: ["name^3", "shortDescription", "description"], // name matches count more
                  fuzziness: "AUTO", // tolerates typos like "shrit"
                },
              },
            ]
          : [{ match_all: {} }],
        filter: category && category !== "all" ? [{ term: { category } }] : [],
      },
    },
    sort: term ? ["_score", { createdAt: { order: "desc" } }] : [{ createdAt: { order: "desc" } }],
  });

  const total = typeof res.hits.total === "number" ? res.hits.total : (res.hits.total?.value ?? 0);
  return { ids: res.hits.hits.map((hit) => String(hit._id)), total };
}

export async function reindexAllProducts() {
  const rows = await prisma.product.findMany();
  if (rows.length === 0) return 0;

  const operations = rows.flatMap((row) => [
    { index: { _index: PRODUCT_INDEX, _id: row.id } },
    toSearchDoc(row),
  ]);

  const res = await es.bulk({ operations, refresh: "wait_for" });
  if (res.errors) {
    console.error("⚠️ Some products failed to index during reindex");
  }
  return rows.length;
}

// Creates the index if needed and fills it from Postgres when it's empty
export async function initSearchIndex() {
  console.log("🔎 Initializing Elasticsearch product index...");
  await ensureProductIndex();

  const { count } = await es.count({ index: PRODUCT_INDEX });
  if (count === 0) {
    const indexed = await reindexAllProducts();
    console.log(`🔎 Indexed ${indexed} existing products into Elasticsearch`);
  }
}


export  async function  findProductByCategory(category:string){
   console.log("findProductByCategory called with category:", category);
  try{
    const res= await es.search({
      index: PRODUCT_INDEX,
      query:{
        term:{
          category:category
        }
      }
    });
    const ids=res.hits.hits.map((hit)=>String(hit._id));
    return ids;
  }catch(error){
    console.error("Error searching products by category:", error);
    return [];
  }
}



