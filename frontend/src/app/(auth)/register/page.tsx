"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, Eye, EyeOff, Lock, Mail, User, Building2 } from "lucide-react";

import { registerUser, saveSession } from "@/lib/auth";
import GoogleSignInButton from "@/components/shared/GoogleSignInButton";

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await registerUser({
        name: name.trim(),
        email: email.trim(),
        password,
        companyName: companyName.trim(),
      });

      saveSession(result.token, result.user);
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to register");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link href="/" className="auth-brand">
          <span className="auth-brand-icon">
            <Bell size={23} />
          </span>
          <span>Notify Pro</span>
        </Link>

        <div className="auth-heading">
          <h1>Create your account</h1>
          <p>Start managing your notifications with Notify Pro.</p>
        </div>
        <div className="auth-social-login">
          <GoogleSignInButton />

          <div className="auth-divider">
            <span>OR CONTINUE WITH EMAIL</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <label htmlFor="name">Full name</label>

          <div className="auth-input-wrapper">
            <User size={18} />
            <input
              id="name"
              type="text"
              placeholder="Your full name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="name"
              required
            />
          </div>

          <label htmlFor="companyName">Company name</label>

          <div className="auth-input-wrapper">
            <Building2 size={18} />
            <input
              id="companyName"
              type="text"
              placeholder="Your company name"
              value={companyName}
              onChange={(event) => setCompanyName(event.target.value)}
              autoComplete="organization"
            />
          </div>

          <label htmlFor="email">Email address</label>

          <div className="auth-input-wrapper">
            <Mail size={18} />
            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <label htmlFor="password">Password</label>

          <div className="auth-input-wrapper">
            <Lock size={18} />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="At least 8 characters"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
            />

            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          {error && <p className="auth-error">{error}</p>}

          <button type="submit" className="auth-submit" disabled={loading}>
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link href="/login">Sign in</Link>
        </p>

        <p className="auth-terms">
          By creating an account, you agree to use Notify Pro responsibly.
        </p>
      </section>
    </main>
  );
}
