export interface MinistryRoleSummary {
  ministryId: string | null;
  ministryCode: string | null;
  ministryName: string | null;
  roleName: string;
}

export interface UserProfile {
  id: string;
  email: string;
  username?: string;
  fullName: string;
  isSuperAdmin: boolean;
  permissions: string[];
  ministries: MinistryRoleSummary[];
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ForgotPasswordResponse {
  message: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

export interface ResetPasswordResponse {
  message: string;
}

export interface AuthResponse {
  accessToken: string;
  accessTokenExpiresAtUtc: string;
  user: UserProfile;
}

export interface ProblemDetailsError {
  status: number;
  title: string;
  detail: string;
  instance?: string;
  traceId?: string;
}
