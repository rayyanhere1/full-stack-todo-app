"use client";

const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";

// Token storage - uses both localStorage for persistence and memory for fast access
let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
  if (token) {
    if (typeof window !== 'undefined') {
      localStorage.setItem('access_token', token);
    }
  } else {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('access_token');
    }
  }
}

export function getAccessToken(): string | null {
  if (accessToken) return accessToken;
  if (typeof window !== 'undefined') {
    accessToken = localStorage.getItem('access_token');
  }
  return accessToken;
}

// Initialize token from localStorage on load
if (typeof window !== 'undefined') {
  accessToken = localStorage.getItem('access_token');
}

/**
 * Simple fetch wrapper for the FastAPI backend
 * Automatically includes JWT token for authenticated requests
 */
export async function fetchWithAuth(endpoint: string, options: RequestInit = {}) {
  const token = getAccessToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((options.headers as any) || {}),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
      credentials: 'include',
      mode: 'cors',
    });

    // Handle 401 Unauthorized - clear token and throw
    if (response.status === 401) {
      setAccessToken(null);
      if (typeof window !== 'undefined') {
        window.location.href = '/signin';
      }
      throw new Error("Session expired. Please sign in again.");
    }

    if (response.status === 204) return null;

    const data = await response.json();
    return data;
  } catch (error: any) {
    console.error(`[API Client] Error for ${endpoint}:`, error);
    throw error;
  }
}

/**
 * Authentication API functions
 */
export const authApi = {
  async signup(name: string, email: string, password: string, confirmPassword: string) {
    const response = await fetch(`${API_URL}/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, confirm_password: confirmPassword }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || "Signup failed");
    }

    return response.json();
  },

  async signin(email: string, password: string) {
    const response = await fetch(`${API_URL}/auth/signin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || "Signin failed");
    }

    return response.json();
  },

  signout() {
    setAccessToken(null);
  },

  isAuthenticated(): boolean {
    return !!getAccessToken();
  },

  async getMe() {
    const token = getAccessToken();
    if (!token) {
      throw new Error("Not authenticated");
    }

    const response = await fetch(`${API_URL}/auth/me`, {
      headers: {
        "Authorization": `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || "Failed to get user info");
    }

    return response.json();
  }
};
