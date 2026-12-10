
export interface User {
  id: string;
  name: string;
  email: string;
  companyName?: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  token: string;
  user: User;
}

export interface MeResponse {
  success: boolean;
  user: User;
}
