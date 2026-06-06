import Link from "next/link";
import type { Recommendations } from "@/lib/recommend/recommend";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { RefreshRecsButton } from "./refresh-recs-button";
import { RecFeedback } from "./rec-feedback";

function RecRow({
  rec,
  feedback = false,
}: {
  rec: Recommendations["recommended"][number];
  feedback?: boolean;
}) {
  return (
    <li>
      <Link href={`/read/${rec.id}`} className="block">
        <Card className="transition-colors hover:border-ring">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">{rec.source}</span>
              <span className="text-xs font-medium text-primary">
                {rec.reason}
              </span>
            </div>
            <CardTitle className="text-sm leading-snug">{rec.title}</CardTitle>
            {rec.excerpt && (
              <CardDescription className="line-clamp-1">
                {rec.excerpt}
              </CardDescription>
            )}
            {feedback && <RecFeedback articleId={rec.id} />}
          </CardHeader>
        </Card>
      </Link>
    </li>
  );
}

export function RecommendationsSection({ recs }: { recs: Recommendations }) {
  const { continueReading, recommended } = recs;
  const hasAny = continueReading.length > 0 || recommended.length > 0;
  if (!hasAny) return null;

  return (
    <section className="mb-10">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-sm font-medium text-muted-foreground">For you</h2>
        <RefreshRecsButton />
      </div>

      {continueReading.length > 0 && (
        <div className="mb-6">
          <h3 className="mb-2 text-xs font-medium text-muted-foreground">
            Continue reading
          </h3>
          <ul className="flex flex-col gap-2">
            {continueReading.map((rec) => (
              <RecRow key={rec.id} rec={rec} />
            ))}
          </ul>
        </div>
      )}

      {recommended.length > 0 && (
        <div>
          <h3 className="mb-2 text-xs font-medium text-muted-foreground">
            Recommended
          </h3>
          <ul className="flex flex-col gap-2">
            {recommended.map((rec) => (
              <RecRow key={rec.id} rec={rec} feedback />
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
