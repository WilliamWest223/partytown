import path from "node:path";

import type { NextConfig } from "next";

/** Monorepo root (`partytown/`) so shared `supabase/` TypeScript resolves in Turbopack. */
const monorepoRoot = path.resolve(process.cwd(), "..", "..");

const nextConfig: NextConfig = {
  turbopack: {
    root: monorepoRoot,
  },
};

export default nextConfig;
