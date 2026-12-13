"use client";

export const dynamic = "force-dynamic";

export default function Error() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FCFAFF] p-4">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-[#171326]">Something went wrong</h1>
        <p className="mt-2 text-[#777187]">Please try again later.</p>
      </div>
    </div>
  );
}
