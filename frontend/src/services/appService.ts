import { apiRequest } from "@/lib/api";
import { getToken } from "@/lib/auth";
import type {
  Application,
  ApplicationResponse,
  Platform,
  RegenerateApiKeyResponse,
  ApplicationStatusResponse,
  DeleteApplicationResponse,
} from "@/types/app";

function requireToken(): string {
  const token = getToken();

  if (!token) {
    throw new Error("Your session has expired. Please log in again.");
  }

  return token;
}

export async function getApplications() {
  const result = await apiRequest<{
    success: boolean;
    count: number;
    apps: (Omit<Application, "id"> & {
      id?: string;
      _id?: string;
    })[];
  }>("/api/apps", {
    method: "GET",
    token: requireToken(),
  });

  return {
    ...result,
    apps: result.apps.map((app) => ({
      ...app,
      id: app.id || app._id || "",
    })),
  };
}

export async function createApplication(data: {
  name: string;
  websiteUrl: string;
  platforms: Platform[];
}) {
  return apiRequest<ApplicationResponse>("/api/apps", {
    method: "POST",
    token: requireToken(),
    body: JSON.stringify(data),
  });
}

export async function updateApplication(
  id: string,
  data: {
    name: string;
    websiteUrl: string;
    platforms: Platform[];
  }
) {
  return apiRequest<ApplicationResponse>(`/api/apps/${id}`, {
    method: "PUT",
    token: requireToken(),
    body: JSON.stringify(data),
  });
}
export async function regenerateApplicationApiKey(
  id: string
): Promise<RegenerateApiKeyResponse> {
  return apiRequest<RegenerateApiKeyResponse>(
    `/api/apps/${id}/regenerate-api-key`,
    {
      method: "POST",
      token: requireToken(),
    }
  );
}

export async function updateApplicationStatus(
  id: string,
  status: "active" | "suspended"
) {
  return apiRequest<ApplicationStatusResponse>(
    `/api/apps/${id}/status`,
    {
      method: "PATCH",
      token: requireToken(),
      body: JSON.stringify({ status }),
    }
  );
}

export async function deleteApplication(
  id: string
) {
  return apiRequest<DeleteApplicationResponse>(
    `/api/apps/${id}`,
    {
      method: "DELETE",
      token: requireToken(),
    }
  );
}