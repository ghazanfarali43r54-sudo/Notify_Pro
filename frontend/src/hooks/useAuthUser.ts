"use client";

import { useEffect, useState } from "react";
import { getStoredUser } from "@/lib/auth";
import type { User } from "@/types/auth";

export function useAuthUser() {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const syncUser = () => {
      setUser(getStoredUser());
    };

    syncUser();

    window.addEventListener("auth-user-updated", syncUser);
    window.addEventListener("storage", syncUser);

    return () => {
      window.removeEventListener("auth-user-updated", syncUser);
      window.removeEventListener("storage", syncUser);
    };
  }, []);

  return {
    user,
    companyName: user?.companyName?.trim() || "Notify Pro",
  };
}