import { formatTokens } from "@/lib/format";
import { useUI } from "@/stores/ui";

export function ProviderQuota({ providerId }: { providerId: string }) {
  const quota = useUI((s) => s.credits[providerId]?.remainingTokens);
  if (quota == null) return null;
  return <span className="ml-1 shrink-0 text-caption text-segment-off">· {formatTokens(quota)}</span>;
}
