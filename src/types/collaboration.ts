
export type Campaign = {
  id: string;
  brandName: string;
  brandLogo: string;
  title: string;
  category: string;
  description?: string;
  budgetMin: number;
  budgetMax: number;
  deliverables: string[];
  status: "draft" | "published" | "closed";
  applicants?: number;
};

export type CreatorProfile = {
  id: string;
  name: string;
  username: string;
  avatar: string;
  niche: string;
  followers: number;
};

export type CollaborationRequest = {
  id: string;
  campaignId: string;
  creatorId: string;
  brandId: string;
  initiatedBy: "brand" | "creator";
  type: "invitation" | "application" | "pitch";
  status: "pending" | "accepted" | "declined";
  message: string;
};
