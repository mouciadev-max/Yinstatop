
import type {
  Campaign,
  CreatorProfile,
  CollaborationRequest,
} from "@/types/collaboration";

export const campaigns: Campaign[] = [
  {
    id: "campaign-1",
    brandName: "Luna Apparel",
    brandLogo: "L",
    title: "Summer Style Campaign",
    category: "Fashion & Lifestyle",
    description:
      "Partner with our brand to showcase the new summer collection through authentic social content and reels.",
    budgetMin: 50000,
    budgetMax: 100000,
    deliverables: ["1 Instagram Reel", "3 Stories"],
    status: "published",
    applicants: 24,
  },
  {
    id: "campaign-2",
    brandName: "Nova Skin",
    brandLogo: "N",
    title: "HydraGlow Skincare Launch",
    category: "Beauty & Wellness",
    description:
      "Introduce our latest clean skincare collection to your community with honest reviews and routine tutorials.",
    budgetMin: 35000,
    budgetMax: 75000,
    deliverables: ["1 Reel", "2 Stories", "1 Static Post"],
    status: "published",
    applicants: 19,
  },
  {
    id: "campaign-3",
    brandName: "Pulse Audio",
    brandLogo: "P",
    title: "Wireless ANC Earbuds Experience",
    category: "Tech & Audio",
    description:
      "Test and showcase our noise-cancelling wireless earbuds during your daily workflow, gaming, or commute.",
    budgetMin: 60000,
    budgetMax: 120000,
    deliverables: ["1 Dedicated Video/Reel", "Product Unboxing"],
    status: "published",
    applicants: 31,
  },
  {
    id: "campaign-4",
    brandName: "FitFuel Nutrition",
    brandLogo: "F",
    title: "Plant Protein Fuel Challenge",
    category: "Fitness & Nutrition",
    description:
      "Inspire your followers to achieve their fitness goals with high-protein plant nutrition recipes and workout tips.",
    budgetMin: 40000,
    budgetMax: 85000,
    deliverables: ["2 Workout Reels", "Discount Code Share"],
    status: "published",
    applicants: 15,
  },
];

export const creators: CreatorProfile[] = [
  {
    id: "creator-1",
    name: "Ananya Kapoor",
    username: "@ananyakapoor",
    avatar: "https://i.pravatar.cc/120?img=47",
    niche: "Fashion",
    followers: 248000,
  },
  {
    id: "creator-2",
    name: "Rohan Verma",
    username: "@rohanverma",
    avatar: "https://i.pravatar.cc/120?img=12",
    niche: "Lifestyle",
    followers: 182000,
  },
];

export const collaborationRequests: CollaborationRequest[] = [
  {
    id: "request-1",
    campaignId: "campaign-1",
    creatorId: "creator-1",
    brandId: "brand-1",
    initiatedBy: "brand",
    type: "invitation",
    status: "pending",
    message: "We would love to collaborate on our summer campaign.",
  },
];
