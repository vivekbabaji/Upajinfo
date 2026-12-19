
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import "./Login.css";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

function getPostLoginPath(user) {
  return user?.occupation?.trim().toLowerCase() === "admin" ? "/admin" : "/";
}

async function readLoginResponse(response, fallbackMessage) {
  const responseText = await response.text();
  let result;

  try {
    result = responseText ? JSON.parse(responseText) : null;
  } catch {
    throw new Error(`Server returned an invalid response (HTTP ${response.status}).`);
  }

  if (!response.ok) {
    throw new Error(
      result?.detail || result?.message || `${fallbackMessage} (HTTP ${response.status})`
    );
  }

  if (!result) {
    throw new Error(`Server returned an empty response (HTTP ${response.status}).`);
  }

  return result;
}

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [hasError, setHasError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Existing email/password login
  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");
    setHasError(false);
    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const result = await readLoginResponse(response, "Login failed.");

      if (!result.access_token) {
        throw new Error("Access token missing.");
      }

      localStorage.setItem("access_token", result.access_token);
      localStorage.setItem("user", JSON.stringify(result.user));

      navigate(getPostLoginPath(result.user), { replace: true });

    } catch (error) {
      setHasError(true);
      setMessage(error.message || "Login failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Google login
  const handleGoogleSuccess = async (credentialResponse) => {
    setMessage("");
    setHasError(false);
    setIsSubmitting(true);

    try {
      const googleToken = credentialResponse.credential;

      const response = await fetch(`${API_BASE_URL}/api/auth/google`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          credential: googleToken,
        }),
      });

      const result = await readLoginResponse(response, "Google login failed.");

      if (!result.access_token) {
        throw new Error("Access token missing.");
      }

      localStorage.setItem("access_token", result.access_token);
      localStorage.setItem("user", JSON.stringify(result.user));

      navigate(getPostLoginPath(result.user), { replace: true });

    } catch (error) {
      setHasError(true);
      setMessage(error.message || "Google login failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleError = () => {
    setHasError(true);
    setMessage("Google login unsuccessful. Please try again.");
  };

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="login-title">

        <Link className="login-brand" to="/">
          Upaj Info
        </Link>

        <h1 id="login-title">अपने खाते में लॉग इन करें</h1>

        <p className="login-subtitle">
          अपनी मंडी से जुड़ने के लिए विवरण भरें।
        </p>

        {/* Existing email/password login */}

        <form className="login-form" onSubmit={handleSubmit}>
          <label htmlFor="login-email">ईमेल</label>

          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label htmlFor="login-password">पासवर्ड</label>

          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="अपना पासवर्ड दर्ज करें"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Login हो रहा है..." : "Login"}
          </button>
        </form>

        {/* Divider */}

        <div className="login-divider">
          <span>या</span>
        </div>

        {/* Google login */}

        <div className="google-login">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={handleGoogleError}
            text="continue_with"
            shape="rectangular"
            theme="outline"
            size="large"
            width="300"
          />
        </div>

        {message && (
          <p
            className="login-message"
            role={hasError ? "alert" : "status"}
          >
            {message}
          </p>
        )}

        <p className="login-register">
          नया खाता चाहिए? <Link to="/register">Register करें</Link>
        </p>

        <Link className="login-home" to="/">
          ← Home पर वापस जाएँ
        </Link>

      </section>
    </main>
  );
}
