
import Link from "next/link";

export default function BillingCancelPage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-2xl border p-8 text-center shadow-sm">
        <div className="text-5xl mb-4">↩️</div>

        <h1 className="text-2xl font-bold mb-3">
          Checkout Cancelled
        </h1>

        <p className="text-gray-600 mb-6">
          Your checkout was cancelled. No subscription
          upgrade has been confirmed.
        </p>

        <Link
          href="/subscription"
          className="inline-block rounded-lg bg-blue-600 px-6 py-3 text-white font-medium"
        >
          Return to Subscription
        </Link>
      </div>
    </main>
  );
}
