import React, { useEffect, useState } from "react";
import Card from "../ui/Card";

function useCountUp(target, duration = 900) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    const end = Number(target) || 0;
    let startTs = null;

    const step = (ts) => {
      if (!startTs) startTs = ts;
      const progress = Math.min((ts - startTs) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(end * eased);
      if (progress < 1) requestAnimationFrame(step);
    };

    requestAnimationFrame(step);
  }, [target, duration]);

  return value;
}

export default function CountUpStat({ title, value, suffix = "", subtitle = "" }) {
  const animated = useCountUp(value);

  const display =
    Number.isInteger(Number(value))
      ? Math.round(animated)
      : animated.toFixed(2);

  return (
    <Card className="statCard premiumStat">
      <div className="statTitle">{title}</div>
      <div className="statValue">
        {display}
        {suffix}
      </div>
      {subtitle ? <div className="statSub">{subtitle}</div> : null}
    </Card>
  );
}