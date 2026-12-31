import { apiRequest, ApiError } from './apiClient';

export interface AuthUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  roles: string[];
}

export interface LoginResponse {
  accessToken: string;
  user: AuthUser;
}

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:7001';

export async function loginUser(
  email: string,
  password: string
): Promise<LoginResponse> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: email.trim(),
        password,
      }),
    });
  } catch {
    throw new Error(
      'Unable to connect to the server. Please try again.'
    );
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.message ||
      Object.values(data?.errors || {}).flat()[0] ||
      data?.title ||
      'Login failed. Please try again.'
    );
  }

  return data as LoginResponse;
}


export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export async function registerUser(
    request: RegisterRequest
): Promise<void> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        firstName: request.firstName.trim(),
        lastName: request.lastName.trim(),
        email: request.email.trim(),
        password: request.password,
      }),
    });
  } catch {
    throw new Error(
        'Unable to connect to the server. Please try again.'
    );
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const validationErrors = data?.errors
        ? Object.values(data.errors).flat()
        : [];

    const firstError = validationErrors.find(
        (error): error is string => typeof error === 'string'
    );

    throw new Error(
        data?.message ||
        firstError ||
        data?.title ||
        'Registration failed. Please try again.'
    );
  }
}


export interface CurrentUserResponse {
  userId: string;
  email: string;
  roles: string[];
}


export async function getCurrentUser(
    accessToken: string
): Promise<CurrentUserResponse> {
  try {
    return await apiRequest<CurrentUserResponse>(
        '/api/auth/me',
        {
          method: 'GET',
          token: accessToken,
        }
    );
  } catch (error) {
    if (
        error instanceof ApiError &&
        error.status === 401
    ) {
      throw new Error(
          'Your session has expired. Please sign in again.',
          { cause: error }
      );
    }

    throw error;
  }
}

export async function changePassword(
  accessToken: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const result = await apiRequest<{ passwordChanged: boolean }>('/api/auth/change-password', {
    method: 'POST',
    token: accessToken,
    json: { currentPassword, newPassword },
    redirect: 'error',
  });
  if (result?.passwordChanged !== true) {
    throw new Error('The server did not confirm the password change.');
  }
}
