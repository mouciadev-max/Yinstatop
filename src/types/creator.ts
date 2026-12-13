export interface Creator {
  id: string;
  rank: number | null;
  rankingState?: "COMPARATIVE" | "PROVISIONAL" | "DISCOVERY_ORDER" | "UNAVAILABLE";
  username: string;
  displayName?: string;
  name: string;
  niche: string;
  followers: number | null;
  metricsFresh?: boolean;
  metricsUpdatedAt?: string | null;
  profileImage?: string;
  growthPercentage?: number | null;
  isVerified?: boolean;
  engagementRate?: number | null;
  reach?: number | null;
  views?: number | null;
  averageLikes?: number | null;
  averageComments?: number | null;
  score?: number | null;
  instagramConnected?: boolean;
  rankingPosition?: number | null;
  dataCompleteness?: number | null;
}

export interface CreatorRankingsResponse {
  creators: Creator[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  sort: string;
  niche: string;
  search: string;
  pendingCount?: number;
  rankingPending?: boolean;
  rankingMessage?: string;
}

export interface CreatorProfile {
  id: string;
  username: string | null;
  displayName: string | null;
  name: string;
  email: string;
  bio: string | null;
  niche: string | null;
  location: string | null;
  avatarUrl: string | null;
  instagramUrl: string | null;
  youtubeUrl: string | null;
  tiktokUrl: string | null;
  followers: number;
  engagementRate: number;
  averageLikes: number;
  averageComments: number;
  totalReach: number;
  isVerified: boolean;
  growthPercentage: number | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface DashboardStats {
  totalFollowers: number;
  applicationsSent: number | null;
  collaborationRate: number | null;
  totalReach: number | null;
  engagementRate: number | null;
}
