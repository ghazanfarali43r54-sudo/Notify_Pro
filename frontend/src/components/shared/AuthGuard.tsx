
"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

import {
  clearSession,
  getToken,
  getCurrentUser,
} from "@/lib/auth";
import { ApiError } from "@/lib/api";

export default function AuthGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [verificationError, setVerificationError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;

    const verifySession = async () => {
      const token = getToken();

      if (!token) {
        if (active) setAuthorized(false);
        router.replace("/login");
        return;
      }

      // The token is already stored locally, so don't hide the dashboard while
      // the server validates it. A slow first API request must not block the UI.
      if (active) setAuthorized(true);
      setChecking(true);
      setVerificationError("");

      try {
        for (let attempt = 0; attempt < 4; attempt += 1) {
          try {
            await getCurrentUser(token);

            if (active) {
              setAuthorized(true);
            }
            return;
          } catch (error) {
            if (error instanceof ApiError && [401, 403].includes(error.status)) {
              clearSession();
              if (active) setAuthorized(false);
              router.replace("/login");
              return;
            }

            const isTemporaryFailure =
              !(error instanceof ApiError) || error.status >= 500;

            if (!isTemporaryFailure || attempt === 3) {
              if (active) {
                setVerificationError(
                  error instanceof DOMException && error.name === "TimeoutError"
                    ? "The server is taking too long to respond. Check that the backend is running, then try again."
                    : "Could not reach the server. Check that the backend is running, then try again."
                );
              }
              return;
            }

            await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
            if (!active) return;
          }
        }
      } finally {
        if (active) setChecking(false);
      }
    };

    verifySession();

    return () => {
      active = false;
    };
  }, [pathname, retryCount, router]);

  return (
    <>
      <div style={{ display: authorized ? undefined : "none" }}>
        {children}
      </div>
      {!authorized && checking && (
        <div className="auth-loading">
          <div className="loading-spinner" />
          <p>Verifying your account...</p>
        </div>
      )}
      {!authorized && verificationError && (
        <div className="auth-loading">
          <p>{verificationError}</p>
          <button type="button" onClick={() => setRetryCount((count) => count + 1)}>
            Try again
          </button>
        </div>
      )}
    </>
  );
}
