import { connection } from "next/server";
import { Suspense } from "react";
import { AppShell } from "@/components/AppShell";
import { getAllKeyInfo } from "@/lib/server/env";

export default function Home() {
  return (
    <Suspense>
      <Shell />
    </Suspense>
  );
}

/** Env dibaca per request (bukan saat build) supaya perubahan .env.local terbaca setelah restart. */
async function Shell() {
  await connection();
  return <AppShell keys={getAllKeyInfo()} />;
}
