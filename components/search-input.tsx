"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useCallback } from "react";

export function SearchInput() {
  const router = useRouter();
  const params = useSearchParams();
  const [value, setValue] = useState(params.get("q") ?? "");

  const submit = useCallback(() => {
    const next = new URLSearchParams(params.toString());
    if (value.trim()) next.set("q", value.trim());
    else next.delete("q");
    router.push(`/?${next.toString()}`);
  }, [value, params, router]);

  return (
    <input
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") submit();
      }}
      placeholder="search sponsor, NCT, condition…"
      className="bg-slate-900 border border-slate-700 px-2 py-1 text-sm font-mono w-80 text-slate-200 placeholder:text-slate-600"
    />
  );
}
