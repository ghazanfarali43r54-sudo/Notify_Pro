
"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

import {
  clearSession,
  getToken,
  getCurrentUser,
} from "@/lib/auth";

export default function AuthGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let active = true;

    const verifySession = async () => {
      const token = getToken();

      if (!token) {
        router.replace("/login");
        return;
      }

      try {
        await getCurrentUser(token);

        if (active) {
          setAuthorized(true);
        }
      } catch {
        clearSession();

        if (active) {
          router.replace("/login");
        }
      } finally {
        if (active) {
          setChecking(false);
        }
      }
    };

    verifySession();

    return () => {
      active = false;
    };
  }, [pathname, router]);

  return (
    <>
      <div style={{ display: checking || !authorized ? "none" : undefined }}>
        {children}
      </div>
      {(checking || !authorized) && (
        <div className="auth-loading">
          <div className="loading-spinner" />
          <p>Verifying your account...</p>
        </div>
      )}
    </>
  );
}
