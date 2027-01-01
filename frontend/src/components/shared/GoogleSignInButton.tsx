
"use client";

import { useCallback, useRef, useState } from "react";
import Script from "next/script";
import { useRouter } from "next/navigation";

import { loginWithGoogle, saveSession } from "@/lib/auth";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: {
            client_id: string;
            callback: (response: { credential: string }) => void;
          }) => void;

          renderButton: (
            element: HTMLElement,
            options: {
              theme: "outline";
              size: "large";
              text: "continue_with";
              shape: "rectangular";
              width: number;
            }
          ) => void;
        };
      };
    };
  }
}

const GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

export default function GoogleSignInButton() {
  const router = useRouter();

  const buttonRef = useRef<HTMLDivElement>(null);
  const initializedRef = useRef(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const initializeGoogle = useCallback(() => {
    if (
      !window.google ||
      !buttonRef.current ||
      initializedRef.current
    ) {
      return;
    }

    if (!GOOGLE_CLIENT_ID) {
      setError("Google authentication is not configured.");
      return;
    }

    initializedRef.current = true;

    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,

      callback: async (response) => {
        if (!response.credential) {
          setError("Google authentication failed.");
          return;
        }

        setLoading(true);
        setError("");

        try {
          const result = await loginWithGoogle(
            response.credential
          );

          saveSession(result.token, result.user);

          router.replace("/dashboard");
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to sign in with Google"
          );
        } finally {
          setLoading(false);
        }
      },
    });

    window.google.accounts.id.renderButton(
      buttonRef.current,
      {
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        width: 360,
      }
    );
  }, [router]);

  return (
    <div className="google-auth-container">
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onReady={initializeGoogle}
      />

      <div
        ref={buttonRef}
        className="google-auth-button"
      />

      {loading && (
        <p className="google-auth-status">
          Signing in with Google...
        </p>
      )}

      {error && (
        <p className="auth-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
