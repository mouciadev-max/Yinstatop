"use client";

export const dynamic = "force-dynamic";

import CollaborationInbox from "@/components/collaborations/CollaborationInbox";
import CampaignCard, {
  type Campaign,
} from "@/components/collaborations/CampaignCard";

const campaigns: Campaign[] = [
  {
    id: "campaign-1",
    title: "Summer Style Campaign",
    brandName: "Luma Apparel",
    niche: "Fashion & Lifestyle",
    budget: "₹50,000–₹1,00,000",
    description:
      "Partner with our brand to showcase the new summer collection through authentic social content.",
    deliverables: ["1 Reel", "3 Stories"],
    status: "Open",
    applicants: 24,
  },
  {
    id: "campaign-2",
    title: "New Skincare Launch",
    brandName: "Nova Skin",
    niche: "Beauty",
    budget: "₹25,000–₹60,000",
    description:
      "Introduce our latest skincare products to your audience with a genuine review and product demonstration.",
    deliverables: ["1 Reel", "2 Stories"],
    status: "Open",
    applicants: 16,
  },
];

export default function CollaborationsPage() {
  return (
    <main className="min-h-screen bg-[#FCFAFF] px-5 py-12 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#7545ED]">
            Brand × Creator
          </p>
          <h1 className="mt-3 text-4xl font-extrabold text-[#171326] sm:text-5xl">
            Let&apos;s create something
            <span className="block bg-gradient-to-r from-[#9368F5] to-[#6535DD] bg-clip-text text-transparent">
              amazing together.
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[#777187]">
            Discover campaigns, connect directly, and build partnerships that
            work for both brands and creators.
          </p>
        </div>

        <section>
          <h2 className="mb-5 text-2xl font-bold text-[#171326]">
            Open campaigns
          </h2>
          <div className="grid gap-5 md:grid-cols-2">
            {campaigns.map((campaign) => (
              <CampaignCard
                key={campaign.id}
                campaign={campaign}
                onApply={(item) => console.log("Apply to:", item.id)}
                onMessageBrand={(item) => console.log("Message brand:", item.id)}
              />
            ))}
          </div>
        </section>

        <section className="mt-14">
          <CollaborationInbox
            currentUserId="current-user"
            onSendMessage={async (conversationId, message) => {
              console.log("Message ready for backend:", {
                conversationId,
                message,
              });
            }}
          />
        </section>
      </div>
    </main>
  );
}