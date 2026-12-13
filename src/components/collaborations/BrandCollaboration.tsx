
import Link from "next/link";
import DiscoveryPanel from "@/components/collaborations/DiscoveryPanel";
import { campaigns } from "@/data/collaborations";

export default function BrandCollaboration() {
  const campaign = campaigns[0];

  return (
    <section
      id="collaborations"
      className="relative overflow-hidden bg-[#FCFAFF] px-5 py-20 sm:px-8 sm:py-24"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex rounded-full border border-purple-100 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#7545ED]">
            Brand × Creator Collaborations
          </span>

          <h2 className="mt-6 text-3xl font-extrabold tracking-tight text-[#171326] sm:text-5xl">
            Great brands. Amazing creators.
            <br />
            <span className="bg-gradient-to-r from-[#9368F5] to-[#6535DD] bg-clip-text text-transparent">
              Real collaborations.
            </span>
          </h2>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-[#777187] sm:text-lg">
            Brands find their perfect creators. Creators discover
            their next opportunity. Every great partnership starts
            with a connection.
          </p>
        </div>

        <div className="mt-12 grid items-stretch gap-5 lg:grid-cols-3">
          {/* Brand campaign card */}
          <div className="flex flex-col rounded-2xl border border-purple-100 bg-white p-5 shadow-sm">
            <p className="text-sm font-semibold text-[#7545ED]">
              01 · Brands create campaigns
            </p>

            <h3 className="mt-5 text-xl font-bold text-[#171326]">
              {campaign.title}
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              {campaign.category}
            </p>

            <p className="mt-5 text-sm text-gray-600">
              Budget
            </p>
            <p className="mt-1 font-bold text-[#171326]">
              ₹{campaign.budgetMin.toLocaleString()} – ₹
              {campaign.budgetMax.toLocaleString()}
            </p>

            <p className="mt-4 text-sm text-gray-600">
              Deliverables
            </p>
            <ul className="mt-2 space-y-2 text-sm text-[#625b73]">
              {campaign.deliverables.map((item) => (
                <li key={item}>✓ {item}</li>
              ))}
            </ul>

            <Link
              href="/sign-up?role=brand&next=%2Fcampaigns%2Fnew"
              className="mt-auto rounded-xl bg-[#7545ED] px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-[#6535DD] sm:mt-8"
            >
              Create a campaign ↗
            </Link>
          </div>

          {/* Shared discovery UI */}
          <div>
            <p className="mb-5 text-sm font-semibold text-[#7545ED]">
              02 · Discover and connect
            </p>
            <DiscoveryPanel />
          </div>

          {/* Collaboration outcomes */}
          <div className="flex flex-col rounded-2xl border border-purple-100 bg-white p-5 shadow-sm">
            <p className="text-sm font-semibold text-[#7545ED]">
              03 · Collaborate both ways
            </p>

            <h3 className="mt-5 text-xl font-bold text-[#171326]">
              One place for every partnership
            </h3>

            <div className="mt-5 space-y-3">
              {[
                "Brand invitations to creators",
                "Creator pitches to brands",
                "Direct messages and proposals",
                "Accept or decline requests",
              ].map((item) => (
                <div
                  key={item}
                  className="rounded-xl border border-purple-50 bg-[#FCFAFF] p-3 text-sm text-[#625b73]"
                >
                  <span className="mr-2 text-[#7545ED]">✓</span>
                  {item}
                </div>
              ))}
            </div>

            <Link
              href="/sign-up"
              className="mt-auto rounded-xl border border-purple-200 bg-purple-50 px-4 py-3 text-center text-sm font-semibold text-[#7545ED] transition hover:bg-purple-100 sm:mt-8"
            >
              Join the community ↗
            </Link>
          </div>
        </div>

        {/* Two-way workflow */}
        <div className="mt-8 rounded-2xl border border-purple-100 bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-center gap-3 text-sm">
            <span className="rounded-lg bg-purple-50 px-3 py-2 font-semibold text-[#7545ED]">
              Brand
            </span>
            <span className="text-[#9368F5]">→</span>
            <span>Publish campaign</span>
            <span className="text-[#9368F5]">→</span>
            <span>Invite creators</span>
            <span className="text-[#9368F5]">→</span>
            <span>Collaborate</span>
          </div>

          <div className="my-4 text-center text-sm font-medium text-[#7545ED]">
            ↕ Both sides can initiate a partnership
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 text-sm">
            <span className="rounded-lg bg-purple-50 px-3 py-2 font-semibold text-[#7545ED]">
              Creator
            </span>
            <span className="text-[#9368F5]">→</span>
            <span>Discover campaigns</span>
            <span className="text-[#9368F5]">→</span>
            <span>Pitch or message brands</span>
            <span className="text-[#9368F5]">→</span>
            <span>Collaborate</span>
          </div>
        </div>
      </div>
    </section>
  );
}
