import { predictionApi } from "./api";

export const predictRefund = (payload) => {
  return predictionApi.predict(payload);
};

export const setAdminDecision = (predictionId, status, note = "") => {
  return predictionApi.updateDecision(predictionId, status, note);
};