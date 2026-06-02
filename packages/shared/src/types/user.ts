export type UserRole = 'parent' | 'tutor' | 'admin';

export interface User {
  id: string;
  phone: string;
  displayName: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserCreateInput {
  phone: string;
  password: string;
  displayName: string;
  role: UserRole;
}

export interface UserLoginInput {
  phone: string;
  password: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}
