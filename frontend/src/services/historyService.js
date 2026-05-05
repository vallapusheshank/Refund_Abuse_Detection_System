import { predictionApi } from "./api";

export const getHistory = (limit = 20) => {
  return predictionApi.getHistory(limit);
};