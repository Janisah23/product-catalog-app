import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  Globe,
  Plus,
  ShoppingBag,
  Sparkles,
  Star,
} from "lucide-react";
import { Price } from "@/components/Price";
import { ProductGrid } from "@/components/ProductGrid";
import { Stars } from "@/components/Stars";
import { StateMessage } from "@/components/StateMessage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCartMutations } from "@/hooks/use-cart";
import { useAllProducts, useProduct } from "@/hooks/use-catalog";
import { usePageTitle } from "@/hooks/use-page-title";
import { ApiError, errorMessage } from "@/lib/api";
import { categoryPath } from "@/lib/categories";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import { MAX_LINE_QTY, type Product } from "@/types";

export default function ProductPage() {
  const { id } = useParams();
  const { data: product, isPending, isError, error, refetch } = useProduct(id);
  usePageTitle(product?.title);

  if (isPending) return <ProductSkeleton />;
  if (isError) {
    const missing = error instanceof ApiError && (error.status === 404 || error.status === 400);
    return (
      <StateMessage
        title={missing ? "We can't find that product" : "We couldn't load this product"}
        action={
          missing ? (
            <Link to="/" className="underline underline-offset-4">
              Back to the catalog
            </Link>
          ) : (
            <Button onClick={() => refetch()}>Try again</Button>
          )
        }
      >
        {missing ? "It may have been removed." : errorMessage(error)}
      </StateMessage>
    );
  }
  return <ProductView key={product.id} product={product} />;
}

function ProductView({ product }: { product: Product }) {
  const [active, setActive] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [specsOpen, setSpecsOpen] = useState(false);

  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const location = useLocation();
  const { add } = useCartMutations();
  const { data: allProducts } = useAllProducts();

  const images = useMemo(() => {
    if (product.images?.length) return product.images;
    if (product.thumbnail) return [product.thumbnail];
    return ["/placeholder.svg"];
  }, [product.images, product.thumbnail]);

  const related = useMemo(() => {
    const others = (allProducts?.data ?? []).filter((p) => p.id !== product.id);
    const same = others.filter((p) => p.category === product.category);
    return [...same, ...others.filter((p) => p.category !== product.category)].slice(0, 4);
  }, [allProducts, product.id, product.category]);

  const soldOut = product.stock === 0;
  const maxQty = Math.min(product.stock, MAX_LINE_QTY);
  const low = product.stock > 0 && product.stock <= 5;
  const qtyOptions = useMemo(() => {
    const cap = Math.min(4, Math.max(1, maxQty));
    return Array.from({ length: cap }, (_, i) => i + 1);
  }, [maxQty]);

  const rows = [
    { label: "Brand", value: product.brand },
    { label: "Category", value: product.categoryName || product.category },
    ...product.specs,
  ];

  function handlePrev() {
    setActive((prev) => (prev - 1 + images.length) % images.length);
  }

  function handleNext() {
    setActive((prev) => (prev + 1) % images.length);
  }

  function handleAddToCart() {
    if (soldOut || add.isPending) return;
    if (!user) {
      navigate("/login", { state: { from: location } });
      return;
    }
    add.mutate({ productId: product.id, quantity });
  }

  const secondaryPreview = images[1] ?? images[0];
  const tertiaryPreview = images[2] ?? images[0];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 pt-4 pb-16 md:px-6">
      {/* Top N07-style pill navigation strip */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link
            to="/"
            aria-label="Back to catalog"
            className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground ring-4 ring-primary/15 transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
          >
            <Sparkles className="size-4" />
          </Link>
          <Link
            to="/"
            className="inline-flex h-11 items-center gap-1.5 rounded-full bg-card px-5 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
          >
            <ChevronLeft className="size-4" /> Catalog
          </Link>
          <Link
            to={categoryPath(product.category)}
            className="hidden h-11 items-center rounded-full bg-card px-5 text-sm text-muted-foreground shadow-sm transition-colors hover:bg-muted hover:text-foreground sm:inline-flex"
          >
            {product.categoryName || product.category}
          </Link>
        </div>

        <Link
          to={categoryPath(product.category)}
          className="inline-flex h-11 items-center gap-3 rounded-full bg-card pr-2 pl-5 text-sm font-medium shadow-sm transition-colors hover:bg-muted"
        >
          <span>Explore {product.categoryName || product.category}</span>
          <span className="grid size-7 place-items-center rounded-full bg-primary text-primary-foreground">
            <ArrowRight className="size-3.5" />
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSpecsOpen((v) => !v)}
            className={cn(
              "inline-flex h-11 items-center rounded-full px-4 text-xs font-medium shadow-sm transition-colors",
              specsOpen ? "bg-primary text-primary-foreground" : "bg-card text-foreground hover:bg-muted",
            )}
          >
            {specsOpen ? "Hide specs" : "Specs"}
          </button>
          <Link
            to="/cart"
            aria-label="View cart"
            className="relative grid size-11 place-items-center rounded-full bg-card text-foreground shadow-sm ring-4 ring-border/40 transition-colors hover:bg-muted"
          >
            <ShoppingBag className="size-4" />
            {add.isSuccess && (
              <span className="absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full bg-primary px-1 text-[11px] font-semibold text-primary-foreground shadow">
                +{quantity}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* Main N07 Asymmetric Bento Grid (47.6% Left Stack / 52.4% Right Hero Showcase) */}
      <div className="grid gap-4 lg:grid-cols-[47.6fr_52.4fr] lg:items-stretch">
        {/* Left Column: Brand/Story Card + Two Square Feature Cards */}
        <div className="grid gap-3 lg:grid-rows-[42.3fr_57.7fr]">
          {/* Top Brand & Editorial Card */}
          <section className="relative flex flex-col justify-between rounded-[34px] bg-card p-6 shadow-sm ring-1 ring-border/60 md:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase">
                  Studio Edition
                </span>
                <h2 className="mt-2 font-serif text-3xl leading-none tracking-tight text-foreground md:text-5xl">
                  {product.brand}
                </h2>
              </div>

              {/* Overlapping "Details +" pill button */}
              <button
                type="button"
                onClick={() => setSpecsOpen((v) => !v)}
                className="group inline-flex items-center focus-visible:outline-none"
              >
                <span className="inline-flex h-11 items-center rounded-full bg-primary pr-7 pl-5 text-sm font-medium text-primary-foreground transition-opacity group-hover:opacity-90">
                  {specsOpen ? "Overview" : "Specs"}
                </span>
                <span className="-ml-3.5 grid size-11 place-items-center rounded-full bg-primary text-primary-foreground ring-4 ring-card transition-transform group-hover:scale-105">
                  <Plus className={cn("size-4 transition-transform duration-300", specsOpen && "rotate-45")} />
                </span>
              </button>
            </div>

            {specsOpen ? (
              <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-2.5 border-t border-border pt-4 text-xs sm:text-sm">
                {rows.map((row) => (
                  <div key={row.label} className="min-w-0">
                    <dt className="text-muted-foreground">{row.label}</dt>
                    <dd className="truncate font-medium text-foreground">{row.value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="mt-5 line-clamp-2 max-w-prose text-sm leading-relaxed text-muted-foreground">
                {product.description}
              </p>
            )}

            {/* Bottom Metas Row */}
            <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-border/70 pt-4 text-xs text-muted-foreground sm:text-sm">
              <div className="flex items-center gap-2.5">
                <Globe className="size-6 shrink-0 stroke-[1.3] text-foreground/80" aria-hidden="true" />
                <div className="leading-tight">
                  <p className="font-medium text-foreground">{product.brand}</p>
                  <p className="text-[11px] tracking-wider uppercase">Small Studio Maker</p>
                </div>
              </div>

              <span className="hidden h-7 w-px bg-border sm:inline-block" aria-hidden="true" />

              <div className="leading-tight">
                <p className="font-medium text-foreground">{product.categoryName || product.category}</p>
                <p className="text-[11px] tracking-wider uppercase">
                  {soldOut ? "Sold Out" : low ? `Only ${product.stock} Left` : "In Stock"}
                </p>
              </div>
            </div>
          </section>

          {/* Bottom Duo Square Cards */}
          <div className="grid grid-cols-2 gap-3">
            {/* Left Square Card: Alternate Angle / Collection View */}
            <div className="relative min-h-[260px] overflow-hidden rounded-[34px] bg-card p-3 shadow-sm ring-1 ring-border/60">
              <h3 className="px-3 pt-2 pb-2.5 text-base font-medium text-foreground md:text-lg">
                Studio detail
              </h3>
              <div className="relative h-[calc(100%-2.75rem)] overflow-hidden rounded-[26px] bg-muted">
                <img
                  src={secondaryPreview}
                  alt={`${product.title} alternate view`}
                  className="size-full object-cover transition-transform duration-500 hover:scale-105"
                />
                <button
                  type="button"
                  onClick={() => setActive(images.length > 1 ? 1 : 0)}
                  aria-label="Preview studio detail"
                  className="absolute right-3.5 bottom-3.5 grid size-11 place-items-center rounded-full bg-primary text-primary-foreground shadow-md transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                >
                  <Plus className="size-4" />
                </button>
              </div>
            </div>

            {/* Right Square Card: Category / Craft Showcase */}
            <div className="relative min-h-[260px] overflow-hidden rounded-[34px] bg-card p-3 shadow-sm ring-1 ring-border/60">
              <h3 className="truncate px-3 pt-2 pb-2.5 text-base font-medium text-foreground md:text-lg">
                {product.categoryName || product.category}
              </h3>
              <div className="relative h-[calc(100%-2.75rem)] overflow-hidden rounded-[26px] bg-muted">
                <img
                  src={tertiaryPreview}
                  alt={`${product.categoryName || product.category} craft view`}
                  className="size-full object-cover transition-transform duration-500 hover:scale-105"
                />
                <Link
                  to={categoryPath(product.category)}
                  aria-label={`Browse ${product.categoryName || product.category}`}
                  className="absolute right-3.5 bottom-3.5 grid size-11 place-items-center rounded-full bg-primary text-primary-foreground shadow-md transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                >
                  <ArrowUpRight className="size-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Tall Hero Product Panel */}
        <section
          aria-label="Product showcase"
          className="relative order-first flex min-h-[540px] flex-col justify-between overflow-hidden rounded-[38px] bg-secondary p-6 shadow-sm ring-1 ring-border/60 lg:order-none lg:min-h-[640px] lg:p-8"
        >
          {/* Centered / Right-weighted Hero Image Stage */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-8 lg:pl-24">
            <img
              key={images[active]}
              src={images[active]}
              alt={`${product.title}, view ${active + 1} of ${images.length}`}
              className="max-h-[82%] w-auto max-w-[82%] object-contain transition-all duration-500 ease-out"
            />
          </div>

          {/* Top-Left Status Badges */}
          <div className="relative z-10 flex flex-wrap items-center gap-2">
            <span className="inline-flex h-8 items-center rounded-full border border-foreground/25 bg-card/80 px-3.5 text-xs font-medium tracking-wide uppercase backdrop-blur">
              {soldOut ? "Sold out" : low ? `Only ${product.stock} left` : "In stock"}
            </span>
            {product.discountPercentage > 0 && (
              <Badge variant="sale" className="h-8 rounded-full px-3.5">
                Save {product.discountPercentage}%
              </Badge>
            )}
            <span className="inline-flex h-8 items-center gap-1 rounded-full bg-card/85 px-3 text-xs font-medium backdrop-blur">
              <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
              {product.rating.toFixed(1)}
            </span>
          </div>

          {/* Top-Right Vertical Thumbnail Strip (N07 capsule style) */}
          {images.length > 1 && (
            <div className="absolute top-3 right-4 z-10 flex w-20 flex-col items-center gap-2.5 rounded-[44px] bg-card/75 p-2 pb-8 shadow-sm backdrop-blur-md sm:w-24 sm:p-2.5 sm:pb-9">
              {images.slice(0, 3).map((src, i) => {
                const isSelected = i === active;
                return (
                  <button
                    key={`${src}-${i}`}
                    type="button"
                    onClick={() => setActive(i)}
                    aria-label={`Show image ${i + 1}`}
                    aria-pressed={isSelected}
                    className={cn(
                      "block h-24 w-full overflow-hidden rounded-[36px] border-2 p-1.5 transition-all duration-300 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none sm:h-28",
                      isSelected
                        ? "border-primary bg-card shadow-sm"
                        : "border-border/80 bg-muted/40 opacity-75 hover:bg-card/60 hover:opacity-100",
                    )}
                  >
                    <img src={src} alt="" className="size-full object-contain" />
                  </button>
                );
              })}
              {/* Bottom Strip Dot */}
              <span
                aria-hidden="true"
                className="absolute bottom-3 size-3.5 rounded-full bg-primary ring-4 ring-primary/20"
              />
            </div>
          )}

          {/* Mid-Left Product Title, Price & Quantity Chips */}
          <div className="relative z-10 my-auto max-w-[62%] py-8 sm:max-w-[55%]">
            <span className="inline-flex h-7 items-center rounded-full border border-foreground/35 bg-card/60 px-3 text-xs font-medium tracking-wide uppercase backdrop-blur-sm">
              {product.brand}
            </span>
            <h1 className="mt-3.5 font-serif text-4xl leading-[1.05] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              {product.title}
            </h1>
            <div className="mt-3">
              <Price price={product.price} originalPrice={product.originalPrice} size="lg" />
            </div>

            {/* Circular Quantity Chips (modeled on N07 M/L circular chips) */}
            {!soldOut && (
              <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Select quantity">
                {qtyOptions.map((qty) => {
                  const selected = quantity === qty;
                  return (
                    <button
                      key={qty}
                      type="button"
                      onClick={() => setQuantity(qty)}
                      aria-pressed={selected}
                      aria-label={`Quantity ${qty}`}
                      className={cn(
                        "grid size-9 place-items-center rounded-full border text-xs font-semibold transition-all focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none",
                        selected
                          ? "border-primary bg-primary text-primary-foreground shadow-sm"
                          : "border-foreground/30 bg-card/70 text-foreground backdrop-blur-sm hover:bg-card",
                      )}
                    >
                      {qty}
                    </button>
                  );
                })}
              </div>
            )}

            {add.isSuccess && (
              <p className="mt-3 text-xs font-medium">
                <Link
                  to="/cart"
                  className="inline-flex items-center gap-1 rounded-full bg-card/90 px-3 py-1 text-foreground shadow-sm backdrop-blur hover:bg-card"
                >
                  <Check className="size-3.5 text-primary" /> Added — View cart →
                </Link>
              </p>
            )}
          </div>

          {/* Bottom Controls: Left Flip Arrows + Right Big "+" Add-to-Cart Circle */}
          <div className="relative z-10 flex items-end justify-between gap-4">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrev}
                disabled={images.length <= 1}
                aria-label="Previous image"
                className="grid h-12 w-14 place-items-center rounded-full bg-card/80 text-foreground shadow-sm backdrop-blur transition-colors hover:bg-card disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
              >
                <ArrowLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                disabled={images.length <= 1}
                aria-label="Next image"
                className="grid h-12 w-14 place-items-center rounded-full bg-card/80 text-foreground shadow-sm backdrop-blur transition-colors hover:bg-card disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
              >
                <ArrowRight className="size-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={soldOut || add.isPending}
              aria-label={soldOut ? "Sold out" : user ? "Add to bag" : "Log in to add to bag"}
              title={soldOut ? "Sold out" : user ? `Add ${quantity} to cart` : "Log in to add to cart"}
              className={cn(
                "grid size-20 place-items-center rounded-full border-2 border-primary/30 bg-primary text-primary-foreground shadow-lg transition-all duration-300 hover:scale-105 active:scale-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none sm:size-24",
              )}
            >
              {add.isPending ? (
                <span className="text-xs font-medium">…</span>
              ) : soldOut ? (
                <span className="text-xs font-medium">Out</span>
              ) : (
                <Plus className="size-7 stroke-[1.75]" />
              )}
            </button>
          </div>
        </section>
      </div>

      {/* Full Specifications & Description Strip */}
      <section className="grid gap-4 rounded-[34px] bg-card p-6 shadow-sm ring-1 ring-border/60 md:grid-cols-[1.1fr_1fr] md:p-10">
        <div>
          <h2 className="font-serif text-2xl text-foreground md:text-3xl">About this piece</h2>
          <p className="mt-3 max-w-prose leading-relaxed text-muted-foreground">{product.description}</p>

          <div className="mt-6 flex items-center gap-4 rounded-2xl bg-muted/70 p-4">
            <p className="flex items-end gap-1.5">
              <span className="font-serif text-4xl leading-none text-foreground">
                {product.rating.toFixed(1)}
              </span>
              <span className="pb-0.5 text-xs text-muted-foreground">/ 5</span>
            </p>
            <div>
              <Stars rating={product.rating} />
              <p className="mt-1 text-xs text-muted-foreground">Customer rating for {product.title}</p>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-medium tracking-wider text-muted-foreground uppercase">
            Specifications
          </h3>
          <dl className="mt-3 divide-y divide-border rounded-2xl bg-muted/60 px-5 text-sm">
            {rows.map((row) => (
              <div key={row.label} className="grid grid-cols-[8rem_1fr] gap-4 py-3">
                <dt className="text-muted-foreground">{row.label}</dt>
                <dd className="font-medium text-foreground">{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="pt-8">
          <h2 id="related-heading" className="mb-8 text-center font-serif text-4xl md:text-5xl">
            You might also like
          </h2>
          <ProductGrid products={related} variant="minimal" columns={4} />
        </section>
      )}
    </div>
  );
}

function ProductSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 pt-4 md:px-6" aria-busy="true">
      <div className="flex items-center justify-between">
        <Skeleton className="h-11 w-40 rounded-full" />
        <Skeleton className="h-11 w-48 rounded-full" />
        <Skeleton className="h-11 w-24 rounded-full" />
      </div>
      <div className="grid gap-4 lg:grid-cols-[47.6fr_52.4fr]">
        <div className="grid gap-3 lg:grid-rows-[42.3fr_57.7fr]">
          <Skeleton className="h-64 rounded-[34px]" />
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-64 rounded-[34px]" />
            <Skeleton className="h-64 rounded-[34px]" />
          </div>
        </div>
        <Skeleton className="min-h-[540px] rounded-[38px] lg:min-h-[640px]" />
      </div>
    </div>
  );
}