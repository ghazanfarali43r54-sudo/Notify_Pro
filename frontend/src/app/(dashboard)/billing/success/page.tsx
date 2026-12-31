
"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function BillingSuccessPage() {
  useEffect(() => {
    document.title = "Payment Processing | Notify-Pro";
  }, []);

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-2xl border p-8 text-center shadow-sm">
        <div className="text-5xl mb-4">⏳</div>

        <h1 className="text-2xl font-bold mb-3">
          Payment Received
        </h1>

        <p className="text-gray-600 mb-6">
          Your checkout has completed. We are waiting for
          secure payment confirmation from Safepay.
          Your subscription will activate after server-side
          verification.
        </p>

        <Link
          href="/subscription"
          className="inline-block rounded-lg bg-blue-600 px-6 py-3 text-white font-medium"
        >
          View Subscription
        </Link>
      </div>
    </main>
  );
}
