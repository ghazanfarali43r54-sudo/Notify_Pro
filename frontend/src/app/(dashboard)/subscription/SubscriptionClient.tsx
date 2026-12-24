
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowDown,
  ArrowUpRight,
  Check,
  Clock3,
  CreditCard,
  Crown,
  Gauge,
  Layers3,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import {
  getSubscription,
  createRecurringCheckout,
} from "@/services/subscriptionService";

import type {
  PlanKey,
  SubscriptionData,
  SubscriptionPlan,
} from "@/types/subscription";

const numberFormat = new Intl.NumberFormat("en-US");

const planRank: Record<PlanKey, number> = {
  free: 0,
  starter: 1,
  pro: 2,
};

function formatNumber(value: number) {
  return numberFormat.format(value || 0);
}

function formatDate(value: string | null | undefined) {
  if (!value) return "Not scheduled";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function getUsageColor(percentage: number) {
  if (percentage >= 100) return "danger";
  if (percentage >= 80) return "warning";
  return "normal";
}

const planDescriptions: Record<PlanKey, string> = {
  free: "For getting started with notification delivery.",
  starter: "For growing applications and larger audiences.",
  pro: "For businesses with higher API demand.",
};

const planFeatures = [
  {
    label: "Monthly API requests",
    value: (plan: SubscriptionPlan) =>
      `${formatNumber(plan.monthlyRequests)} requests`,
  },
  {
    label: "Requests per minute",
    value: (plan: SubscriptionPlan) =>
      `${formatNumber(plan.requestsPerMinute)} RPM`,
  },
  {
    label: "Applications",
    value: (plan: SubscriptionPlan) => `${plan.maxApplications} applications`,
  },
  {
    label: "Analytics",
    value: (plan: SubscriptionPlan) =>
      plan.analytics === "advanced" ? "Advanced" : "Basic",
  },
  {
    label: "Quota warning",
    value: (plan: SubscriptionPlan) => `${plan.warningThreshold}% usage`,
  },
];

export default function SubscriptionClient() {
  const [subscription, setSubscription] = useState<SubscriptionData | null>(
    null,
  );

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [checkoutPlan, setCheckoutPlan] = useState<PlanKey | null>(null);
  const [checkoutError, setCheckoutError] = useState("");

  // Load subscription and support manual refresh.
  const loadSubscription = useCallback(async (refresh = false) => {
    if (refresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      setError("");

      const response = await getSubscription();

      setSubscription(response.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load subscription information.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Start paid plan checkout.
  const handlePlanUpgrade = async (planKey: PlanKey) => {
    if (checkoutPlan) return;

    try {
      setCheckoutError("");
      setCheckoutPlan(planKey);

      const checkoutUrl = await createRecurringCheckout(planKey);

      if (!checkoutUrl) {
        throw new Error("Checkout URL was not returned by the server.");
      }

      window.location.assign(checkoutUrl);
    } catch (err) {
      setCheckoutError(
        err instanceof Error
          ? err.message
          : "Unable to initialize checkout.",
      );

      setCheckoutPlan(null);
    }
  };

  // Initial subscription request.
  useEffect(() => {
    let cancelled = false;

    getSubscription()
      .then((response) => {
        if (cancelled) return;

        setSubscription(response.data);
        setError("");
      })
      .catch((err: unknown) => {
        if (cancelled) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load subscription information.",
        );
      })
      .finally(() => {
        if (cancelled) return;

        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Loading state.
  if (loading) {
    return (
      <div className="sub-page">
        <div className="sub-page-heading">
          <div>
            <div className="sub-skeleton sub-skeleton-title" />
            <div className="sub-skeleton sub-skeleton-description" />
          </div>
        </div>

        <div className="sub-skeleton sub-skeleton-hero" />

        <div className="sub-overview-grid">
          {[1, 2, 3].map((item) => (
            <div className="sub-skeleton sub-skeleton-card" key={item} />
          ))}
        </div>

        <div className="sub-skeleton sub-skeleton-section" />
      </div>
    );
  }

  // Error state.
  if (error || !subscription) {
    return (
      <div className="sub-page">
        <div className="sub-page-heading">
          <div>
            <span className="sub-eyebrow">ACCOUNT MANAGEMENT</span>
            <h1>Subscription &amp; Plans</h1>
            <p>Manage your plan and monitor account usage.</p>
          </div>
        </div>

        <div className="sub-error">
          <AlertCircle size={22} />

          <div>
            <strong>Unable to load subscription</strong>
            <p>{error || "Subscription information is unavailable."}</p>
          </div>

          <button
            type="button"
            onClick={() => void loadSubscription()}
            className="sub-button sub-button-secondary"
          >
            <RefreshCw size={16} />
            Try again
          </button>
        </div>
      </div>
    );
  }

  const {
    subscription: current,
    limits,
    usage,
    applications,
    availablePlans,
  } = subscription;

  const percentage = Math.min(100, Math.max(0, usage.percentage || 0));
  const usageColor = getUsageColor(percentage);
  const currentPlan = current.plan;

  return (
    <div className="sub-page">
      {/* Page heading */}
      <div className="sub-page-heading">
        <div>
          <span className="sub-eyebrow">ACCOUNT MANAGEMENT</span>
          <h1>Subscription &amp; Plans</h1>
          <p>Monitor your account limits, API usage and available plans.</p>
        </div>

        <button
          type="button"
          className="sub-button sub-button-secondary"
          onClick={() => void loadSubscription(true)}
          disabled={refreshing}
        >
          <RefreshCw size={16} className={refreshing ? "sub-spin" : ""} />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* Current plan */}
      <section className="sub-current-plan">
        <div className="sub-current-content">
          <div className="sub-plan-icon">
            <Crown size={24} />
          </div>

          <div>
            <span className="sub-eyebrow sub-eyebrow-light">
              CURRENT SUBSCRIPTION
            </span>

            <div className="sub-current-title-row">
              <h2>{current.name} Plan</h2>

              <span className={`sub-status sub-status-${current.status}`}>
                <span />
                {current.status.replace("_", " ")}
              </span>
            </div>

            <p>
              {planDescriptions[currentPlan] ||
                "Your current Notify Pro subscription."}
            </p>
          </div>
        </div>

        <div className="sub-current-meta">
          <div>
            <span>Started on</span>
            <strong>{formatDate(current.startedAt)}</strong>
          </div>

          <div>
            <span>Next renewal</span>
            <strong>{formatDate(current.renewalDate)}</strong>
          </div>
        </div>
      </section>

      {/* Usage overview heading */}
      <div className="sub-section-heading">
        <div>
          <h2>Usage overview</h2>
          <p>Your account-level limits for the current billing period.</p>
        </div>

        <span className="sub-period">
          <Clock3 size={14} />
          {usage.period}
        </span>
      </div>

      {/* Usage overview cards */}
      <section className="sub-overview-grid">
        <article className="sub-card sub-usage-card">
          <div className="sub-card-heading">
            <div className="sub-card-icon purple">
              <Activity size={19} />
            </div>
            <span>Monthly API requests</span>
          </div>

          <div className="sub-usage-numbers">
            <strong>{formatNumber(usage.used)}</strong>
            <span> / {formatNumber(limits.monthlyRequests)}</span>
          </div>

          <div className="sub-progress-track">
            <div
              className={`sub-progress-fill ${usageColor}`}
              style={{ width: `${percentage}%` }}
            />
          </div>

          <div className="sub-progress-footer">
            <strong>{percentage}% used</strong>
            <span>{formatNumber(usage.remaining)} remaining</span>
          </div>

          {usage.warning && (
            <div className="sub-warning-note">
              <AlertCircle size={15} />
              You have reached your plan&apos;s usage warning threshold.
            </div>
          )}
        </article>

        <article className="sub-card">
          <div className="sub-card-heading">
            <div className="sub-card-icon blue">
              <Gauge size={19} />
            </div>
            <span>Requests per minute</span>
          </div>

          <div className="sub-stat-value">
            {formatNumber(limits.requestsPerMinute)}
            <small>RPM</small>
          </div>

          <p className="sub-card-description">
            Maximum API requests allowed per minute across your plan.
          </p>

          <div className="sub-card-bottom">
            <ShieldCheck size={15} />
            Plan-based rate limit
          </div>
        </article>

        <article className="sub-card">
          <div className="sub-card-heading">
            <div className="sub-card-icon green">
              <Layers3 size={19} />
            </div>
            <span>Applications</span>
          </div>

          <div className="sub-stat-value">
            {applications.current}
            <small> / {applications.limit}</small>
          </div>

          <div className="sub-progress-track sub-app-progress">
            <div
              className="sub-progress-fill normal"
              style={{
                width: `${
                  applications.limit > 0
                    ? Math.min(
                        100,
                        (applications.current / applications.limit) * 100,
                      )
                    : 0
                }%`,
              }}
            />
          </div>

          <p className="sub-card-description">
            {applications.remaining > 0
              ? `${applications.remaining} application slot${
                  applications.remaining === 1 ? "" : "s"
                } remaining`
              : "You have reached your application limit."}
          </p>
        </article>
      </section>

      {/* Monthly quota reset */}
      <section className="sub-reset-card">
        <div className="sub-reset-icon">
          <Clock3 size={19} />
        </div>

        <div>
          <strong>Monthly quota reset</strong>
          <p>
            Your account usage counter resets automatically at the beginning
            of the next UTC month.
          </p>
        </div>

        <div className="sub-reset-date">
          <span>Next reset</span>
          <strong>{formatDate(usage.resetAt)}</strong>
        </div>
      </section>

      {/* Plan comparison heading */}
      <div className="sub-section-heading sub-plans-heading">
        <div>
          <h2>Available plans</h2>
          <p>Compare plan limits and choose the level that fits your needs.</p>
        </div>
      </div>

      {/* Checkout error */}
      {checkoutError && (
        <div className="sub-error">
          <AlertCircle size={20} />
          <div>
            <strong>Checkout could not be started</strong>
            <p>{checkoutError}</p>
          </div>
        </div>
      )}

      {/* Plan comparison cards */}
      <section className="sub-plans-grid">
        {availablePlans.map((plan) => {
          const isCurrent = plan.key === currentPlan;
          const isPro = plan.key === "pro";

          const isUpgrade =
            planRank[plan.key] > planRank[currentPlan] &&
            plan.key !== "free";

          const isCheckingOut = checkoutPlan === plan.key;
          const checkoutInProgress = checkoutPlan !== null;

          return (
            <article
              key={plan.key}
              className={`sub-plan-card ${
                isCurrent ? "sub-plan-current" : ""
              } ${isPro ? "sub-plan-featured" : ""}`}
            >
              {isPro && (
                <div className="sub-popular-label">
                  <Sparkles size={13} />
                  Higher capacity
                </div>
              )}

              <div className="sub-plan-card-heading">
                <div>
                  <span className="sub-plan-label">
                    {plan.key.toUpperCase()}
                  </span>
                  <h3>{plan.name}</h3>
                </div>

                {isCurrent && (
                  <span className="sub-current-label">
                    <Check size={13} />
                    Current
                  </span>
                )}
              </div>

              <p className="sub-plan-description">
                {planDescriptions[plan.key]}
              </p>

              <div className="sub-plan-capacity">
                <strong>{formatNumber(plan.monthlyRequests)}</strong>
                <span>requests / month</span>
              </div>

              <div className="sub-plan-features">
                {planFeatures.map((feature) => (
                  <div key={feature.label}>
                    <Check size={16} />
                    <span>{feature.label}</span>
                    <strong>{feature.value(plan)}</strong>
                  </div>
                ))}
              </div>

              <button
                type="button"
                className={`sub-plan-action ${
                  isCurrent ? "sub-plan-action-current" : ""
                }`}
                disabled={!isUpgrade || checkoutInProgress}
                onClick={() => void handlePlanUpgrade(plan.key)}
                title={
                  isCurrent
                    ? "This is your current plan"
                    : isUpgrade
                      ? `Upgrade to ${plan.name}`
                      : "This plan is not an upgrade"
                }
              >
                {isCurrent ? (
                  <>
                    <Check size={16} />
                    Current plan
                  </>
                ) : isCheckingOut ? (
                  <>
                    <RefreshCw size={16} className="sub-spin" />
                    Redirecting...
                  </>
                ) : isUpgrade ? (
                  <>
                    <ArrowUpRight size={16} />
                    Upgrade to {plan.name}
                  </>
                ) : (
                  <>
                    <ArrowDown size={16} />
                    {plan.key === "free" ? "Free plan" : "Not available"}
                  </>
                )}
              </button>
            </article>
          );
        })}
      </section>

      {/* Billing information */}
      <div className="sub-billing-note">
        <CreditCard size={18} />

        <div>
          <strong>Secure payment processing</strong>
          <p>
            You will be redirected to Safepay to complete your subscription
            payment. Your paid plan will activate only after the payment is
            verified by our server.
          </p>
        </div>
      </div>
    </div>
  );
}
