import { apiRequest } from "@/lib/api";
import { getToken } from "@/lib/auth";
import type { DashboardResponse } from "@/types/dashboard";


export async function getDashboardOverview() {
  const token = getToken();

  if (!token) {
    throw new Error("Your session has expired. Please log in again.");
  }

  return apiRequest<DashboardResponse>("/api/dashboard/overview", {
    method: "GET",
    token,
  });
}