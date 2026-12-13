
import type {
  Campaign,
  CreatorProfile,
  CollaborationRequest,
} from "@/types/collaboration";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

async function request<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export const collaborationApi = {
  getCampaigns: () =>
    request<Campaign[]>("/api/campaigns"),

  getCreators: () =>
    request<CreatorProfile[]>("/api/creators"),

  getRequests: () =>
    request<CollaborationRequest[]>("/api/collaborations"),

  inviteCreator: (creatorId: string, campaignId: string) =>
    request<CollaborationRequest>("/api/collaborations/invitations", {
      method: "POST",
      body: JSON.stringify({ creatorId, campaignId }),
    }),

  applyToCampaign: (campaignId: string, message: string) =>
    request<CollaborationRequest>("/api/collaborations/applications", {
      method: "POST",
      body: JSON.stringify({ campaignId, message }),
    }),
};
