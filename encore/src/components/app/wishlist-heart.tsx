import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Heart, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useMarket } from "./market-hooks";
import { heartArtist, saveWishlist } from "@/lib/app/marketplace.functions";
import { marketQuery, type MarketData } from "@/lib/app/marketplace.queries";
import { usePublicBrowse } from "./browse-context";
import { SignInAction } from "./sign-in-action";
export function WishlistHeart({ artistId, name }: { artistId: string; name: string }) {
  return usePublicBrowse() ? (
    <SignInAction label={`Sign in to save ${name}`} heart />
  ) : (
    <PrivateWishlistHeart artistId={artistId} name={name} />
  );
}
function PrivateWishlistHeart({ artistId, name }: { artistId: string; name: string }) {
  const { data } = useMarket();
  const [open, setOpen] = useState(false);
  const [listName, setName] = useState("");
  const [error, setError] = useState("");
  const cache = useQueryClient();
  const call = useServerFn(heartArtist);
  const create = useServerFn(saveWishlist);
  const key = marketQuery(data.userId).queryKey;
  const mutation = useMutation({
    mutationFn: (input: { wishlistId: string; artistId: string; saved: boolean }) =>
      call({ data: input }),
    onMutate: async (input) => {
      await cache.cancelQueries({ queryKey: key });
      const previous = cache.getQueryData<MarketData>(key);
      cache.setQueryData<MarketData>(key, (old) =>
        old
          ? {
              ...old,
              items: input.saved
                ? [
                    ...old.items.filter(
                      (i) =>
                        !(i.wishlist_id === input.wishlistId && i.artist_id === input.artistId),
                    ),
                    {
                      wishlist_id: input.wishlistId,
                      artist_id: input.artistId,
                      created_at: new Date().toISOString(),
                    },
                  ]
                : old.items.filter(
                    (i) => !(i.wishlist_id === input.wishlistId && i.artist_id === input.artistId),
                  ),
            }
          : old,
      );
      return { previous };
    },
    onError: (_e, _v, context) => {
      if (context?.previous) cache.setQueryData(key, context.previous);
      setError("Could not save this artist. Please retry.");
    },
    onSettled: () => cache.invalidateQueries({ queryKey: key }),
  });
  const saved = data.items.some((i) => i.artist_id === artistId);
  return (
    <>
      <Button
        variant="secondary"
        size="icon"
        aria-label={`Save ${name}`}
        title={`Save ${name}`}
        aria-pressed={saved}
        className="size-11"
        onClick={() => setOpen(true)}
      >
        <Heart className={saved ? "fill-current" : ""} />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="encore-theme">
          <DialogTitle>Save {name}</DialogTitle>
          <DialogDescription>Choose a wishlist</DialogDescription>
          <div className="space-y-2">
            {data.wishlists.map((list) => {
              const checked = data.items.some(
                (i) => i.artist_id === artistId && i.wishlist_id === list.id,
              );
              return (
                <Button
                  key={list.id}
                  variant={checked ? "secondary" : "outline"}
                  className="w-full justify-between"
                  disabled={mutation.isPending}
                  onClick={() =>
                    mutation.mutate({ wishlistId: list.id, artistId, saved: !checked })
                  }
                >
                  {list.name}
                  <Heart className={checked ? "fill-current" : ""} />
                </Button>
              );
            })}
          </div>
          <form
            className="flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              setError("");
              try {
                const list = await create({ data: { name: listName } });
                await cache.invalidateQueries({ queryKey: key });
                mutation.mutate({ wishlistId: list.id, artistId, saved: true });
                setName("");
              } catch {
                setError("Your list could not be created.");
              }
            }}
          >
            <Input
              aria-label="New wishlist name"
              required
              maxLength={100}
              value={listName}
              onChange={(e) => setName(e.target.value)}
              placeholder="Wedding weekend"
            />
            <Button type="submit" size="icon" aria-label="Create wishlist">
              <Plus />
            </Button>
          </form>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
