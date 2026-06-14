import { cn } from "@/lib/utils/cn";
import type { MockProduct } from "@/lib/mockProducts";

interface ProductCardProps {
  product: MockProduct;
  className?: string;
  preview?: boolean;
}

export function ProductCard({ product, className, preview = false }: ProductCardProps) {
  return (
    <article className={cn("group", className)}>
      {/* Image — full bleed, no border, no radius */}
      <div className={cn("relative overflow-hidden bg-zinc-100", preview ? "aspect-[4/3]" : "aspect-[3/4]")}>
        {product.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.image_url}
            alt={product.name}
            className={cn(
              "w-full h-full object-cover transition-transform duration-1000",
              !preview && "group-hover:scale-105",
            )}
            draggable={false}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-zinc-100">
            <span className="font-serif text-6xl text-zinc-300 font-normal">
              {product.name.charAt(0)}
            </span>
          </div>
        )}
      </div>

      {/* Text — below image, no card wrapper */}
      <div className="pt-4 pb-2">
        <p className="label-section mb-2">{product.category}</p>
        <h3 className="font-serif text-lg font-normal leading-snug mb-1.5">
          {product.name || "Product Name"}
        </h3>
        <p className="text-sm text-zinc-500 leading-relaxed">
          {product.tagline || "Your tagline goes here."}
        </p>
        {product.website_url && !preview && (
          <a
            href={product.website_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block mt-3 text-[10px] tracking-editorial uppercase border-b border-zinc-400 pb-px text-zinc-500 hover:text-black hover:border-black transition-colors duration-400"
          >
            Visit site ↗
          </a>
        )}
      </div>
    </article>
  );
}
