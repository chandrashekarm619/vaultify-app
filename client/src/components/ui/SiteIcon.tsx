import { Globe } from "lucide-react";
import type { VaultCategory } from "@/types/vault";

const CATEGORY_TINTS: Record<VaultCategory, string> = {
  Work: "#cdeedb",
  Banking: "#cfd6f7",
  Social: "#fbe9f2",
  Developer: "#e5d3f5",
  Shopping: "#f5dfb5",
  Personal: "#c9ebf0",
};

export function SiteIcon({
  name,
  category,
  size = 40,
}: {
  name: string;
  category: VaultCategory;
  size?: number;
}) {
  const letters =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("") || "";

  const bg = CATEGORY_TINTS[category] ?? "#cdeedb";

  return (
    <span
      aria-hidden="true"
      className="grid flex-none place-items-center rounded-[12px] font-semibold tracking-[0.02em] text-[rgb(19_26_21/0.82)] shadow-[inset_0_0_0_1px_rgb(19_26_21/0.06)]"
      style={{
        width: size,
        height: size,
        background: bg,
        fontSize: Math.round(size * 0.35),
      }}
    >
      {letters || <Globe className="h-4 w-4" />}
    </span>
  );
}

export function CategoryBadge({ category }: { category: VaultCategory }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-[3px] text-[11.5px] font-semibold vf-cat-${category.toLowerCase()}`}
    >
      {category}
    </span>
  );
}
