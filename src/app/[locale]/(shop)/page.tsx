import { prisma } from '@/lib/prisma';
import { HeroSection, type ProductCardItem } from '@/components/shop/HeroSection';

export const dynamic = 'force-dynamic';

let lastCatalog: {
  products: ProductCardItem[];
  categories: { id: string; slug: string; nameFr: string; nameAr: string; nameEn: string }[];
} | null = null;

async function fetchCatalog() {
  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      where: { isActive: true },
      orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
      include: { images: { orderBy: { displayOrder: 'asc' } }, variants: true, category: true },
    }),
    prisma.category.findMany({ orderBy: { createdAt: 'asc' } }),
  ]);

  const formatted: ProductCardItem[] = products.map((p) => ({
    id: p.id,
    slug: p.slug,
    titleFr: p.titleFr,
    titleAr: p.titleAr,
    titleEn: p.titleEn,
    priceDzd: p.priceDzd,
    compareAtPriceDzd: p.compareAtPriceDzd,
    categoryId: p.categoryId,
    categoryNameFr: p.category?.nameFr,
    categoryNameAr: p.category?.nameAr,
    categoryNameEn: p.category?.nameEn,
    isFeatured: p.isFeatured,
    sizes: Array.from(new Set(p.variants.map((v) => v.size))),
    colors: Array.from(
      new Map(p.variants.map((v) => [v.colorName, { colorName: v.colorName, colorHex: v.colorHex }])).values()
    ),
    totalStock: p.variants.reduce((s, v) => s + v.stockQuantity, 0),
    img: p.images[0]?.url || 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=900&q=80',
  }));

  lastCatalog = { products: formatted, categories };
  return lastCatalog;
}

export default async function HomePage() {
  try {
    const data = await fetchCatalog();
    return <HeroSection products={data.products} categories={data.categories} />;
  } catch {
    try {
      const data = await fetchCatalog();
      return <HeroSection products={data.products} categories={data.categories} />;
    } catch {
      return (
        <HeroSection
          products={lastCatalog?.products || []}
          categories={lastCatalog?.categories || []}
        />
      );
    }
  }
}