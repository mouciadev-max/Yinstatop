"use client";

import { useState } from "react";
import Image from "next/image";
import { UserRound } from "lucide-react";
import { isMetaCdnAvatarUrl, isTrustedAvatarUrl } from "@/lib/images/trusted-avatar-url";

type SafeAvatarProps = {
  src?: string | null;
  alt: string;
  width: number;
  height: number;
  className?: string;
  priority?: boolean;
};

/** Show only HTTPS avatars from the configured Meta/Instagram CDN or UI Avatars. */
export default function SafeAvatar({ src, alt, width, height, className = "", priority = false }: SafeAvatarProps) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const failed = failedSource === src;
  if (!isTrustedAvatarUrl(src) || failed) {
    return <span role="img" aria-label={alt} className={`inline-flex shrink-0 items-center justify-center rounded-full bg-[var(--color-paper-2)] text-[var(--color-muted)] ${className}`}>
      <UserRound aria-hidden="true" className="h-1/2 w-1/2" />
    </span>;
  }
  return <Image src={src} alt={alt} width={width} height={height} className={className} priority={priority} unoptimized={isMetaCdnAvatarUrl(src)} onError={() => setFailedSource(src ?? "")} />;
}
