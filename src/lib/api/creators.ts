
import type { Creator } from "@/types/creator";

interface CreatorsResponse {
  creators: Array<{
    id: string; rank: number | null; rankingState: Creator["rankingState"];
    username: string; name: string; niche: string; followers: number;
    profileImage?: string; growthPercentage: number | null; engagementRate: number | null;
  }>;
}

export async function fetchCreators(): Promise<Creator[]> {
  const response = await fetch("/api/creators/rankings?limit=8&sort=overall", {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Unable to load creators. Please try again.");
  }

  const result = await response.json() as CreatorsResponse;
  if (!Array.isArray(result.creators)) {
    throw new Error("Invalid creator data received from the server.");
  }
  return result.creators.map((creator) => ({
    ...creator,
    displayName: creator.name,
  }));
}
