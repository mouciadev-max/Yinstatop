
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { creators, campaigns } from "@/data/collaborations";
import SafeAvatar from "@/components/shared/SafeAvatar";

export default function DiscoveryPanel() {
  const router = useRouter();
  const { isLoggedIn } = useAuth();
  const [mode, setMode] = useState<"creators" | "campaigns">(
    "creators"
  );

  return (
    <div className="rounded-2xl border border-purple-100 bg-white p-5 shadow-[0_15px_40px_-25px_rgba(117,69,237,0.3)]">
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setMode("creators")}
          className={`rounded-full px-4 py-2 text-sm font-medium ${
            mode === "creators"
              ? "bg-[#7545ED] text-white"
              : "bg-purple-50 text-[#7545ED]"
          }`}
        >
          Find creators
        </button>

        <button
          onClick={() => setMode("campaigns")}
          className={`rounded-full px-4 py-2 text-sm font-medium ${
            mode === "campaigns"
              ? "bg-[#7545ED] text-white"
              : "bg-purple-50 text-[#7545ED]"
          }`}
        >
          Find campaigns
        </button>
      </div>

      {mode === "creators" ? (
        <div className="mt-5 space-y-3">
          {creators.map((creator) => (
            <div
              key={creator.id}
              className="flex items-center gap-3 rounded-xl border border-purple-50 p-3"
            >
              <SafeAvatar
                src={creator.avatar}
                alt={creator.name}
                width={44}
                height={44}
                className="h-11 w-11 rounded-full object-cover"
              />

              <div className="min-w-0 flex-1">
                <p className="font-semibold text-[#171326]">
                  {creator.name}
                </p>
                <p className="text-xs text-gray-500">
                  {creator.niche} ·{" "}
                  {creator.followers.toLocaleString()} followers
                </p>
              </div>

              <button
                onClick={() => {
                  if (!isLoggedIn) {
                    router.push(
                      `/login?callbackUrl=${encodeURIComponent("/#explore")}`
                    );
                    return;
                  }
                  alert(`Invitation UI for ${creator.name}`);
                }}
                className="rounded-lg bg-[#7545ED] px-3 py-2 text-xs font-semibold text-white hover:bg-[#6535DD]"
              >
                Invite
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {campaigns
            .filter((campaign) => campaign.status === "published")
            .map((campaign) => (
              <div
                key={campaign.id}
                className="rounded-xl border border-purple-50 p-4"
              >
                <p className="font-semibold text-[#171326]">
                  {campaign.title}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  {campaign.brandName} · {campaign.category}
                </p>
                <p className="mt-2 text-sm text-[#7545ED]">
                  ₹{campaign.budgetMin.toLocaleString()} – ₹
                  {campaign.budgetMax.toLocaleString()}
                </p>
                <button
                  onClick={() => {
                    if (!isLoggedIn) {
                      router.push(
                        `/login?callbackUrl=${encodeURIComponent("/#explore")}`
                      );
                      return;
                    }
                    alert(`Application UI for ${campaign.title}`);
                  }}
                  className="mt-3 w-full rounded-lg border border-purple-200 py-2 text-sm font-semibold text-[#7545ED] hover:bg-purple-50"
                >
                  Apply to campaign
                </button>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
