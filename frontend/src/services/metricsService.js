import { predictionApi } from "./api";

export const getMetrics = () => {
  return predictionApi.getMetrics();
};