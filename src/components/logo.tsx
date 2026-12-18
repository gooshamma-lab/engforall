import Link from "next/link";
import { APP } from "@/lib/config";

export function Logo({ href = "/", light = false }: { href?: string; light?: boolean }) {
  return (
    <Link href={href} className="flex items-center gap-2">
      <svg viewBox="0 0 64 64" className="h-8 w-8" aria-hidden>
        <rect width="64" height="64" rx="14" fill={light ? "#ffffff" : "#0f1d40"} />
        <path d="M17 18h20v5H23v6.5h12v5H23V41h14v5H17z" fill={light ? "#0f1d40" : "#fff"} />
        <circle cx="44.5" cy="38.5" r="7.5" fill="none" stroke="#628ef4" strokeWidth="4" />
        <path d="M48 43l5 5" stroke="#628ef4" strokeWidth="4" strokeLinecap="round" />
      </svg>
      <span className={`text-lg font-extrabold tracking-tight ${light ? "text-white" : "text-navy"}`}>{APP.name}</span>
    </Link>
  );
}
