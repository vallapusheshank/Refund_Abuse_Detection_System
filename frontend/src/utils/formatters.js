export const formatNumber = (num) => {
  if (num === null || num === undefined) return "-";
  return new Intl.NumberFormat().format(num);
};

export const formatPercentage = (value) => {
  if (!value && value !== 0) return "-";
  return `${(value * 100).toFixed(2)}%`;
};
