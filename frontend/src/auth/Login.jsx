import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { authApi } from "../services/api";
import { useAuth } from "./AuthContext";

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const clearFeedback = () => {
    setMessage("");
    setError("");
  };

  const resetFields = () => {
    setPassword("");
    setOtp("");
    setNewPassword("");
    setConfirmPassword("");
  };

  const switchMode = (nextMode) => {
    clearFeedback();
    resetFields();
    setMode(nextMode);
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    clearFeedback();
    setLoading(true);

    try {
      const data = await authApi.login(email, password);
      login(data);
      navigate("/dashboard");
    } catch (err) {
      setError(err?.response?.data?.detail || "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleRequestLoginOtp = async (e) => {
    e.preventDefault();
    clearFeedback();
    setLoading(true);

    try {
      const data = await authApi.requestLoginOtp(email);
      setMessage(data.message || "OTP sent successfully.");
      setMode("otpLoginVerify");
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to send OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyLoginOtp = async (e) => {
    e.preventDefault();
    clearFeedback();
    setLoading(true);

    try {
      const data = await authApi.verifyLoginOtp(email, otp);
      login(data);
      navigate("/dashboard");
    } catch (err) {
      setError(err?.response?.data?.detail || "OTP verification failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    clearFeedback();
    setLoading(true);

    try {
      const data = await authApi.forgotPassword(email);
      setMessage(data.message || "Reset OTP sent successfully.");
      setMode("resetPassword");
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to send reset OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    clearFeedback();

    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    setLoading(true);

    try {
      const data = await authApi.resetPassword(email, otp, newPassword);
      setMessage(data.message || "Password reset successful.");
      resetFields();
      setMode("login");
    } catch (err) {
      setError(err?.response?.data?.detail || "Password reset failed.");
    } finally {
      setLoading(false);
    }
  };

  const renderTitle = () => {
    if (mode === "login") return "Admin Login";
    if (mode === "otpLoginRequest") return "Login with OTP";
    if (mode === "otpLoginVerify") return "Verify OTP";
    if (mode === "forgotPassword") return "Forgot Password";
    if (mode === "resetPassword") return "Reset Password";
    return "Admin Login";
  };

  const renderSubtitle = () => {
    if (mode === "login") return "Secure access to refund abuse monitoring";
    if (mode === "otpLoginRequest") return "Receive a one-time password on your email";
    if (mode === "otpLoginVerify") return "Enter the OTP sent to your email";
    if (mode === "forgotPassword") return "Request a password reset OTP";
    if (mode === "resetPassword") return "Set your new admin password";
    return "Secure access to refund abuse monitoring";
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.brandRow}>
          <div style={styles.logoBox}>RG</div>
          <div style={styles.brandText}>RefundGuard</div>
        </div>

        <h1 style={styles.heading}>{renderTitle()}</h1>
        <p style={styles.subheading}>{renderSubtitle()}</p>

        <div style={styles.switchRow}>
          <button
            type="button"
            onClick={() => switchMode("login")}
            style={mode === "login" ? styles.activeLink : styles.linkBtn}
          >
            Sign In
          </button>

          <button
            type="button"
            onClick={() => switchMode("otpLoginRequest")}
            style={
              mode === "otpLoginRequest" || mode === "otpLoginVerify"
                ? styles.activeLink
                : styles.linkBtn
            }
          >
            OTP Login
          </button>

          <button
            type="button"
            onClick={() => switchMode("forgotPassword")}
            style={
              mode === "forgotPassword" || mode === "resetPassword"
                ? styles.activeLink
                : styles.linkBtn
            }
          >
            Forgot Password
          </button>
        </div>

        {message ? <div style={styles.successBox}>{message}</div> : null}
        {error ? <div style={styles.errorBox}>{error}</div> : null}

        {mode === "login" && (
          <form onSubmit={handlePasswordLogin}>
            <label style={styles.label}>Email</label>
            <input
              type="email"
              placeholder="Enter admin email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={styles.input}
              required
            />

            <label style={styles.label}>Password</label>
            <input
              type="password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={styles.input}
              required
            />

            <button type="submit" style={styles.primaryButton} disabled={loading}>
              {loading ? "Signing In..." : "Sign In"}
            </button>
          </form>
        )}

        {mode === "otpLoginRequest" && (
          <form onSubmit={handleRequestLoginOtp}>
            <label style={styles.label}>Email</label>
            <input
              type="email"
              placeholder="Enter registered email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={styles.input}
              required
            />

            <button type="submit" style={styles.primaryButton} disabled={loading}>
              {loading ? "Sending OTP..." : "Send OTP"}
            </button>
          </form>
        )}

        {mode === "otpLoginVerify" && (
          <form onSubmit={handleVerifyLoginOtp}>
            <label style={styles.label}>Email</label>
            <input
              type="email"
              placeholder="Enter registered email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={styles.input}
              required
            />

            <label style={styles.label}>OTP</label>
            <input
              type="text"
              placeholder="Enter OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              style={styles.input}
              required
            />

            <button type="submit" style={styles.primaryButton} disabled={loading}>
              {loading ? "Verifying..." : "Verify OTP"}
            </button>

            <button
              type="button"
              onClick={() => switchMode("otpLoginRequest")}
              style={styles.secondaryButton}
            >
              Resend OTP
            </button>
          </form>
        )}

        {mode === "forgotPassword" && (
          <form onSubmit={handleForgotPassword}>
            <label style={styles.label}>Email</label>
            <input
              type="email"
              placeholder="Enter registered email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={styles.input}
              required
            />

            <button type="submit" style={styles.primaryButton} disabled={loading}>
              {loading ? "Sending..." : "Send Reset OTP"}
            </button>
          </form>
        )}

        {mode === "resetPassword" && (
          <form onSubmit={handleResetPassword}>
            <label style={styles.label}>Email</label>
            <input
              type="email"
              placeholder="Enter registered email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={styles.input}
              required
            />

            <label style={styles.label}>Reset OTP</label>
            <input
              type="text"
              placeholder="Enter reset OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              style={styles.input}
              required
            />

            <label style={styles.label}>New Password</label>
            <input
              type="password"
              placeholder="Enter new password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              style={styles.input}
              required
            />

            <label style={styles.label}>Confirm Password</label>
            <input
              type="password"
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              style={styles.input}
              required
            />

            <button type="submit" style={styles.primaryButton} disabled={loading}>
              {loading ? "Resetting..." : "Reset Password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "linear-gradient(90deg, #eef1f7 0%, #f4f6fb 50%, #eef1f7 100%)",
    padding: "24px",
  },
  card: {
    width: "100%",
    maxWidth: "500px",
    background: "#ffffff",
    borderRadius: "28px",
    padding: "30px 28px 24px",
    boxShadow: "0 12px 40px rgba(15, 23, 42, 0.08)",
    border: "1px solid rgba(148, 163, 184, 0.16)",
  },
  brandRow: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    marginBottom: "18px",
  },
  logoBox: {
    width: "46px",
    height: "46px",
    borderRadius: "14px",
    background: "linear-gradient(135deg, #4f7cff 0%, #2563eb 100%)",
    color: "#ffffff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: "800",
    fontSize: "20px",
    boxShadow: "0 8px 18px rgba(37, 99, 235, 0.25)",
  },
  brandText: {
    fontSize: "22px",
    fontWeight: "700",
    color: "#0f172a",
  },
  heading: {
    margin: "0 0 8px",
    fontSize: "34px",
    lineHeight: 1.1,
    fontWeight: "800",
    color: "#0f172a",
  },
  subheading: {
    margin: "0 0 22px",
    fontSize: "15px",
    color: "#64748b",
  },
  switchRow: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
    marginBottom: "18px",
  },
  linkBtn: {
    background: "#f8fafc",
    color: "#475569",
    border: "1px solid #dbe4f0",
    borderRadius: "999px",
    padding: "8px 14px",
    fontSize: "13px",
    fontWeight: "700",
    cursor: "pointer",
  },
  activeLink: {
    background: "#eef2ff",
    color: "#2f3bcf",
    border: "1px solid #c7d2fe",
    borderRadius: "999px",
    padding: "8px 14px",
    fontSize: "13px",
    fontWeight: "700",
    cursor: "pointer",
  },
  label: {
    display: "block",
    marginBottom: "8px",
    marginTop: "14px",
    fontSize: "15px",
    fontWeight: "700",
    color: "#111827",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "14px 16px",
    borderRadius: "18px",
    border: "1px solid #d8e0ea",
    background: "#f8fbff",
    fontSize: "16px",
    color: "#0f172a",
    outline: "none",
  },
  primaryButton: {
    width: "100%",
    marginTop: "18px",
    padding: "14px 16px",
    borderRadius: "14px",
    border: "none",
    background: "linear-gradient(90deg, #4338ca 0%, #312ed8 100%)",
    color: "#ffffff",
    fontSize: "16px",
    fontWeight: "800",
    cursor: "pointer",
    boxShadow: "0 10px 20px rgba(67, 56, 202, 0.22)",
  },
  secondaryButton: {
    width: "100%",
    marginTop: "10px",
    padding: "13px 16px",
    borderRadius: "14px",
    border: "1px solid #d8e0ea",
    background: "#ffffff",
    color: "#0f172a",
    fontSize: "15px",
    fontWeight: "700",
    cursor: "pointer",
  },
  successBox: {
    marginBottom: "14px",
    padding: "12px 14px",
    background: "#ecfdf5",
    color: "#065f46",
    border: "1px solid #a7f3d0",
    borderRadius: "14px",
    fontSize: "14px",
  },
  errorBox: {
    marginBottom: "14px",
    padding: "12px 14px",
    background: "#fef2f2",
    color: "#991b1b",
    border: "1px solid #fecaca",
    borderRadius: "14px",
    fontSize: "14px",
  },
};