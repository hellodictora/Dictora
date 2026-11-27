import { CursorList } from "./cursor-list";
import { useState, Suspense } from "react";
import { useSuspenseQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { Plus, Save, Trash2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { accountQuery } from "@/lib/app/queries";
import { journalWorkspaceQuery } from "@/lib/app/phase-four.queries";
import {
  saveJournalArticle,
  deleteJournalArticle,
  grantJournalAuthor,
} from "@/lib/app/phase-four.functions";
import { journalNodeSchema, type JournalNode } from "@/lib/app/phase-four";
import { JournalEditor } from "./journal-editor";
import { uploadJournalImage } from "@/lib/app/journal-upload";
import { supabase } from "@/integrations/supabase/client";
type Form = {
  id?: string | undefined;
  title: string;
  slug: string;
  excerpt: string;
  content: JournalNode;
  content_type: "neighborhood" | "event-planning" | "artist-spotlight";
  status: "draft" | "scheduled" | "published";
  publish_at: string | null;
  cover_path: string | null;
  cover_alt: string;
  artist_id: string | null;
};
const fresh = (): Form => ({
  title: "",
  slug: "",
  excerpt: "",
  content: { type: "doc", content: [{ type: "paragraph", content: [] }] },
  content_type: "event-planning",
  status: "draft",
  publish_at: null,
  cover_path: null,
  cover_alt: "",
  artist_id: null,
});
export function JournalWorkspace() {
  const { data: a } = useSuspenseQuery(accountQuery());
  const { data } = useSuspenseQuery(journalWorkspaceQuery(a.userId));
  const [form, setForm] = useState<Form | null>(null);
  const [revision, setRevision] = useState(0);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [newImage, setNewImage] = useState<string | null>(null);
  const cache = useQueryClient();
  const save = useServerFn(saveJournalArticle);
  const remove = useServerFn(deleteJournalArticle);
  const grant = useServerFn(grantJournalAuthor);
  const mutation = useMutation({
    mutationFn: (input: Form) => save({ data: input }),
    onSuccess: async (row) => {
      setNotice("Article saved.");
      setNewImage(null);
      setForm({
        ...row,
        content_type: row.content_type as Form["content_type"],
        status: row.status as Form["status"],
        content: journalNodeSchema.parse(row.content),
      });
      await cache.invalidateQueries({ queryKey: ["encore"] });
    },
  });
  const reset = async () => {
    if (newImage) await supabase.storage.from("encore-journal-media").remove([newImage]);
    setNewImage(null);
    setForm(null);
    setNotice("");
  };
  return (
    <>
      <p className="text-xs uppercase text-muted-foreground">Editorial desk</p>
      <h1 className="mt-3 font-serif text-4xl">Encore Journal</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        Draft examples stay private. Scheduled articles appear at their publication time.
      </p>
      {!form ? (
        <>
          <div className="my-6 flex flex-wrap gap-3">
            <Button
              onClick={() => {
                setForm(fresh());
                setRevision((v) => v + 1);
              }}
            >
              <Plus />
              New article
            </Button>
            <Button asChild variant="outline">
              <Link to="/app/journal">View Journal</Link>
            </Button>
          </div>
          <div className="divide-y divide-border">
            <CursorList rows={data.articles} rowKey={(row) => row.id}>
              {(row) => (
                <article
                  key={row.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-5"
                >
                  <div>
                    <h2 className="font-serif text-xl">{row.title}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {row.example ? "DRAFT EXAMPLE" : row.status.toUpperCase()} ·{" "}
                      {row.content_type}
                      {row.publish_at ? ` · ${new Date(row.publish_at).toLocaleString()}` : ""}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setForm({
                          ...row,
                          id: row.example ? undefined : row.id,
                          title: row.example ? "" : row.title,
                          slug: row.example ? "" : row.slug,
                          content: journalNodeSchema.parse(row.content),
                          content_type: row.content_type as Form["content_type"],
                          status: row.example ? "draft" : (row.status as Form["status"]),
                        });
                        setRevision((v) => v + 1);
                        setNotice(
                          row.example ? "Create a reviewed article from this private outline." : "",
                        );
                      }}
                    >
                      {row.example ? "Use outline" : "Edit"}
                    </Button>
                    {!row.example && (
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Delete article"
                        aria-label={`Delete ${row.title}`}
                        onClick={async () => {
                          if (window.confirm("Delete this article?")) {
                            try {
                              await remove({ data: { id: row.id } });
                              await cache.invalidateQueries({ queryKey: ["encore"] });
                              if (row.cover_path)
                                await supabase.storage
                                  .from("encore-journal-media")
                                  .remove([row.cover_path]);
                            } catch {
                              setError("Article could not delete.");
                            }
                          }
                        }}
                      >
                        <Trash2 />
                      </Button>
                    )}
                  </div>
                </article>
              )}
            </CursorList>
          </div>
          {data.ops && (
            <section className="mt-10 border-t border-border pt-7">
              <h2 className="font-serif text-2xl">Journal authors</h2>
              <form
                className="mt-4 flex flex-wrap gap-3"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  try {
                    await grant({
                      data: {
                        userId: String(f.get("user")),
                        enabled: f.get("access") === "enable",
                      },
                    });
                    await cache.invalidateQueries({ queryKey: ["encore"] });
                    setNotice("Author access updated.");
                  } catch {
                    setError("Author access could not update.");
                  }
                }}
              >
                <select
                  name="user"
                  aria-label="Journal author account"
                  required
                  className="h-11 max-w-full rounded-md border border-input bg-background px-3"
                >
                  <option value="">Choose account</option>
                  {data.profiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.display_name || p.id}
                      {data.authors.some((a) => a.user_id === p.id) ? " · author" : ""}
                    </option>
                  ))}
                </select>
                <select
                  name="access"
                  aria-label="Author access"
                  className="h-11 rounded-md border border-input bg-background px-3"
                >
                  <option value="enable">Grant author access</option>
                  <option value="disable">Remove author access</option>
                </select>
                <Button>Save access</Button>
              </form>
            </section>
          )}
        </>
      ) : (
        <form
          className="mt-7 max-w-4xl space-y-5"
          onSubmit={async (e) => {
            e.preventDefault();
            setError("");
            if (
              form.status !== "draft" &&
              !window.confirm(
                "Confirm this article has been reviewed and is ready for public readers?",
              )
            )
              return;
            try {
              await mutation.mutateAsync({
                ...form,
                publish_at:
                  form.status === "published"
                    ? form.publish_at || new Date().toISOString()
                    : form.publish_at,
              });
            } catch (err) {
              setError(err instanceof Error ? err.message : "Article could not save");
            }
          }}
        >
          <Button type="button" variant="ghost" onClick={() => void reset()}>
            <ArrowLeft />
            Editorial desk
          </Button>
          <label className="block text-sm">
            Title
            <Input
              aria-label="Article title"
              required
              maxLength={200}
              value={form.title}
              onChange={(e) => setForm((f) => (f ? { ...f, title: e.target.value } : f))}
            />
          </label>
          <label className="block text-sm">
            URL slug
            <Input
              aria-label="Article slug"
              required
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              value={form.slug}
              onChange={(e) => setForm((f) => (f ? { ...f, slug: e.target.value } : f))}
            />
          </label>
          <label className="block text-sm">
            Excerpt
            <textarea
              aria-label="Article excerpt"
              maxLength={600}
              value={form.excerpt}
              onChange={(e) => setForm((f) => (f ? { ...f, excerpt: e.target.value } : f))}
              className="mt-2 min-h-24 w-full rounded-md border border-input bg-background p-3"
            />
          </label>
          <div className="flex flex-wrap gap-3">
            <select
              aria-label="Article content type"
              value={form.content_type}
              onChange={(e) =>
                setForm((f) =>
                  f ? { ...f, content_type: e.target.value as Form["content_type"] } : f,
                )
              }
              className="h-11 rounded-md border border-input bg-background px-3"
            >
              <option value="neighborhood">Neighborhood guide</option>
              <option value="event-planning">Event planning guide</option>
              <option value="artist-spotlight">Artist spotlight</option>
            </select>
            <select
              aria-label="Spotlight artist"
              value={form.artist_id || ""}
              onChange={(e) =>
                setForm((f) => (f ? { ...f, artist_id: e.target.value || null } : f))
              }
              className="h-11 max-w-full rounded-md border border-input bg-background px-3"
            >
              <option value="">Artist link (optional)</option>
              {data.artists.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.stage_name}
                </option>
              ))}
            </select>
          </div>
          <Suspense fallback={<p>Loading editor…</p>}>
            <JournalEditor
              key={revision}
              content={form.content}
              onChange={(content) => setForm((f) => (f ? { ...f, content } : f))}
            />
          </Suspense>
          <label className="block text-sm">
            Cover image
            <input
              type="file"
              accept="image/*"
              aria-label="Journal cover image"
              className="mt-2 block w-full"
              disabled={uploading}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setUploading(true);
                try {
                  const path = await uploadJournalImage(file, a.userId);
                  if (newImage)
                    await supabase.storage.from("encore-journal-media").remove([newImage]);
                  setNewImage(path);
                  setForm((f) => (f ? { ...f, cover_path: path } : f));
                } catch (err) {
                  setError(err instanceof Error ? err.message : "Upload failed");
                } finally {
                  setUploading(false);
                }
              }}
            />
          </label>
          {form.cover_path && (
            <p className="text-sm text-muted-foreground">Cover image attached · optimized WebP</p>
          )}
          <label className="block text-sm">
            Image description
            <Input
              aria-label="Cover image description"
              value={form.cover_alt}
              onChange={(e) => setForm((f) => (f ? { ...f, cover_alt: e.target.value } : f))}
            />
          </label>
          <div className="flex flex-wrap items-end gap-4">
            <label className="text-sm">
              Publication
              <select
                aria-label="Article publication status"
                value={form.status}
                onChange={(e) =>
                  setForm((f) => (f ? { ...f, status: e.target.value as Form["status"] } : f))
                }
                className="mt-2 block h-11 rounded-md border border-input bg-background px-3"
              >
                <option value="draft">Draft</option>
                <option value="scheduled">Scheduled</option>
                <option value="published">Published</option>
              </select>
            </label>
            {form.status === "scheduled" && (
              <label className="text-sm">
                Publication date & time (your timezone)
                <Input
                  type="datetime-local"
                  aria-label="Article publication date"
                  required
                  onChange={(e) =>
                    setForm((f) =>
                      f
                        ? {
                            ...f,
                            publish_at: e.target.value
                              ? new Date(e.target.value).toISOString()
                              : null,
                          }
                        : f,
                    )
                  }
                />
              </label>
            )}
            <Button disabled={mutation.isPending || uploading}>
              <Save />
              Save article
            </Button>
          </div>
        </form>
      )}
      {notice && (
        <p role="status" className="mt-5 text-sm">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-5 text-destructive">
          {error}
        </p>
      )}
    </>
  );
}
