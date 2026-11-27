import { useLocale } from "@/lib/app/locale";
import { useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { categories } from "@/lib/app/marketplace";
export function SearchOmnibox() {
  const { t, locale } = useLocale();
  const navigate = useNavigate();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        void navigate({
          to: "/app/artists",
          search: {
            where: String(f.get("where") || ""),
            date: String(f.get("date") || ""),
            guests: Number(f.get("guests") || 1),
            category: String(f.get("category") || "all"),
          },
        });
      }}
      className="grid gap-3 border-y border-border py-5 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_.7fr_1fr_auto]"
    >
      {[
        ["Where", "where", "text", "New Orleans"],
        ["When", "date", "date", ""],
        ["Guests", "guests", "number", "1"],
      ].map(([label, name, type, placeholder]) => (
        <label key={name} className="min-w-0 text-xs font-medium uppercase">
          {t(label)}
          <input
            name={name}
            type={type}
            min={type === "number" ? 1 : undefined}
            max={type === "number" ? 10000 : undefined}
            placeholder={placeholder}
            className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3 text-sm normal-case"
          />
        </label>
      ))}
      <label className="text-xs font-medium uppercase">
        {t("Category")}
        <select
          name="category"
          className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3 text-sm normal-case"
        >
          <option value="all">{t("All artists")}</option>
          {Object.entries(categories).map(([k, v]) => (
            <option key={k} value={k}>
              {t(v)}
            </option>
          ))}
        </select>
      </label>
      <Button type="submit" className="h-11 self-end">
        <Search />
        {t("Search")}
      </Button>
    </form>
  );
}
