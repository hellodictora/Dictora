import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cursorPage } from "@/lib/app/list-cursor";
import { useLocale } from "@/lib/app/locale";
export function CursorList<T>({
  rows,
  rowKey,
  children,
  size = 20,
}: {
  rows: T[];
  rowKey: (row: T) => string;
  children: (row: T) => ReactNode;
  size?: number;
}) {
  const [cursors, setCursors] = useState<(string | null)[]>([null]);
  const { t } = useLocale();
  const page = cursorPage(rows, rowKey, cursors.at(-1) ?? null, size);
  return (
    <>
      {page.items.map((row) => (
        <div key={rowKey(row)}>{children(row)}</div>
      ))}
      {(cursors.length > 1 || page.next) && (
        <nav aria-label={t("Results pages")} className="my-6 flex gap-3">
          <Button
            variant="outline"
            disabled={cursors.length === 1}
            onClick={() => setCursors((old) => old.slice(0, -1))}
          >
            {t("Previous")}
          </Button>
          <Button
            variant="outline"
            disabled={!page.next}
            onClick={() => {
              if (page.next) setCursors((old) => [...old, page.next]);
            }}
          >
            {t("Next")}
          </Button>
        </nav>
      )}
    </>
  );
}
