import React from "react";
import { motion } from "framer-motion";
import logoVideo from "./assets/logo.mp4";

export default function SplashScreen() {
  return (
    <div style={styles.page}>
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45 }}
        style={styles.card}
      >
        <div style={styles.videoWrap}>
          <video
            src={logoVideo}
            autoPlay
            muted
            playsInline
            preload="auto"
            style={styles.video}
          />
        </div>

        <div style={styles.text}>Loading RefundGuard Admin...</div>
      </motion.div>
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
    maxWidth: "490px",
    background: "#ffffff",
    borderRadius: "30px",
    padding: "20px 20px 24px",
    boxShadow: "0 14px 36px rgba(15, 23, 42, 0.10)",
    border: "1px solid rgba(148, 163, 184, 0.14)",
    textAlign: "center",
  },
  videoWrap: {
    borderRadius: "24px",
    overflow: "hidden",
    background: "#07153a",
  },
  video: {
    width: "100%",
    display: "block",
    borderRadius: "24px",
  },
  text: {
    marginTop: "14px",
    fontSize: "14px",
    color: "#64748b",
    fontWeight: "500",
    letterSpacing: "0.1px",
  },
};