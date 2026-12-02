export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      ...options,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });
  } catch {
    throw new ApiError(
      "Cannot connect to Vaultify server. Make sure the backend is running on port 5000.",
      0
    );
  }

  const rawText = await res.text();
  let data: { message?: string } = {};
  if (rawText) {
    try {
      data = JSON.parse(rawText);
    } catch {
      // Vite proxy returns non-JSON 500/502 when Express is down
    }
  }

  if (!res.ok) {
    if (!data?.message && res.status >= 500) {
      throw new ApiError(
        "Vaultify backend server is not responding (port 5000). Check your .env MONGODB_URI and server terminal.",
        res.status
      );
    }
    throw new ApiError(
      data?.message || `Request failed (${res.status})`,
      res.status
    );
  }
  return data as T;
}
