"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { userService } from "@/services";

export default function SyncPage() {
  const router = useRouter();
  console.log("SyncPage rendered, starting sync...");

  useEffect(() => {
    const sync = async () => {
      try {
        await userService.syncUser();
      } catch (error) {
        console.error("User sync failed:", error);
      }

      router.replace("/");
    };

    sync();
  }, []);

  return <p>Setting up your account...</p>;
}