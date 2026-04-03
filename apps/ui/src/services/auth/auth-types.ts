export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  image: string | null;
  isGuest: boolean;
  isAdmin: boolean;
  defaultProjectId: string | null;
  lastCollectionId: string | null;
}

export interface GuestLoginResponse {
  user: {
    id: string;
    isGuest: boolean;
  };
}

export interface MeResponse {
  user: User;
}

export interface LoginResponse {
  message: string;
}

export interface RegisterResponse {
  message: string;
}
