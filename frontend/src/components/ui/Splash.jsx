import { motion } from "framer-motion";
import splashVideo from "../../assets/brand-splash.mp4";

export default function Splash() {
  return (
    <div className="splashRoot">
      <motion.div
        className="splashCard"
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35 }}
      >
        <video
          className="splashVideo"
          src={splashVideo}
          autoPlay
          muted
          playsInline
        />
        <motion.div
          className="splashText"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.35 }}
        >
          <div className="splashTitle">RefundGuard AI</div>
          <div className="splashSub">Refund Abuse Detection in E-Commerce</div>
        </motion.div>
      </motion.div>
    </div>
  );
}