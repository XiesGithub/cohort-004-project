import { useEffect, useState } from "react";
import { useFetcher } from "react-router";
import { Star } from "lucide-react";

export function CourseRating({
  course,
}: {
  course: { averageRating: number | null; ratingCount: number };
}) {
  const { averageRating, ratingCount } = course;
  return (
    <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
      <Star
        aria-hidden
        className={
          averageRating === null
            ? "size-4"
            : "size-4 fill-amber-400 text-amber-500"
        }
      />
      {averageRating === null ? (
        "No ratings yet"
      ) : (
        <>
          <strong className="text-foreground">
            {averageRating.toFixed(1)}
          </strong>
          <span>
            ({ratingCount} {ratingCount === 1 ? "rating" : "ratings"})
          </span>
        </>
      )}
    </span>
  );
}

export function RatingForm({ value }: { value: number | null }) {
  const fetcher = useFetcher<{ success?: boolean; error?: string }>();
  const [preview, setPreview] = useState<number | null>(null);
  useEffect(() => {
    if (!fetcher.data?.success) return;
    try {
      // React Router refreshes this tab. Notify other tabs after the write succeeds.
      localStorage.setItem("cadence-rating-updated", String(Date.now()));
    } catch {
      // Storage may be disabled in private browsing.
    }
  }, [fetcher.data]);

  const saving = fetcher.state !== "idle";
  return (
    <fetcher.Form
      method="post"
      preventScrollReset
      className="flex items-center gap-2 text-sm"
    >
      <span>Your rating</span>
      <div className="flex" onMouseLeave={() => setPreview(null)}>
        {[1, 2, 3, 4, 5].map((stars) => (
          <button
            key={stars}
            type="submit"
            name="stars"
            value={stars}
            disabled={saving}
            aria-label={stars === 1 ? "1 star" : stars + " stars"}
            aria-pressed={value === stars}
            className="cursor-pointer rounded p-1 focus-visible:ring-2 focus-visible:ring-ring"
            onMouseEnter={() => setPreview(stars)}
            onFocus={() => setPreview(stars)}
            onBlur={() => setPreview(null)}
          >
            <Star
              aria-hidden
              className={
                stars <= (preview ?? value ?? 0)
                  ? "size-5 fill-amber-400 text-amber-500"
                  : "size-5 text-muted-foreground"
              }
            />
          </button>
        ))}
      </div>
      <span role="status" className="text-muted-foreground">
        {saving
          ? "Saving…"
          : (fetcher.data?.error ?? (value ? value + "/5" : ""))}
      </span>
    </fetcher.Form>
  );
}
