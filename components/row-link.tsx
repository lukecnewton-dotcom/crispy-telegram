"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

export function RowSponsorLink({
  nctId,
  label,
}: {
  nctId: string;
  label: string;
}) {
  const params = useSearchParams();
  const next = new URLSearchParams(params.toString());
  next.set("open", nctId);
  return (
    <Link href={`/?${next.toString()}`} className="hover:underline">
      {label}
    </Link>
  );
}
