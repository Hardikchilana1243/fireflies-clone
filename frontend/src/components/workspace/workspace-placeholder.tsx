import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge, Button } from "@/components/ui";

export interface WorkspacePlaceholderProps {
  title: string;
  description: string;
  badgeText?: string;
  details?: string[];
  primaryCtaHref?: string;
  primaryCtaLabel?: string;
}

/** Honest, compact placeholder state for non-mandatory Fireflies navigation routes or upcoming UI phases. */
export function WorkspacePlaceholder({
  title,
  description,
  badgeText = "Permitted Placeholder",
  details = [],
  primaryCtaHref = "/meetings",
  primaryCtaLabel = "Go to Meetings Library",
}: WorkspacePlaceholderProps) {
  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <div className="rounded-ff-md border border-ff-border bg-ff-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="ff-heading-page text-[18px]">{title}</h2>
          <Badge variant="neutral">{badgeText}</Badge>
        </div>
        <p className="mt-2 ff-body text-ff-ink-secondary">{description}</p>

        {details.length > 0 ? (
          <ul className="mt-4 space-y-1.5 rounded-ff-sm border border-ff-border-subtle bg-ff-rail p-3.5">
            {details.map((item) => (
              <li key={item} className="flex items-start gap-2 ff-meta text-ff-ink">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ff-brand" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="mt-5 flex items-center gap-2 border-t border-ff-border-subtle pt-4">
          <Link href={primaryCtaHref}>
            <Button
              variant="primary"
              size="sm"
              trailingIcon={<ArrowRight className="h-3.5 w-3.5" />}
            >
              {primaryCtaLabel}
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
