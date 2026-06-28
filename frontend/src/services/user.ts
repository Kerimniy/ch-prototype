import type { DeleteAccount } from "@/pages/Account";

export interface UserStruct {
  email: string;
  username: string;
  createdAt: string;
  role: string;
  id: string;
  status: string
  balance: number
}

const BASE_URL = "/api";



export interface RegisterData {
  email: string;
  username: string; 
  password: string;
  code: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface ChangePasswordData {
  currentPassword: string;
  newPassword: string;
}

export interface ResetPasswordData {
  email: string;
  code: string;
  newPassword: string;
}

export interface ChangeUserStatus{
  newstatus: string,
  email: string
}
function logout(on_finish: ()=>void) {
  fetch("/api/auth/logout").then(r=>{
    on_finish()
  })

  
}


export async function sendRequest<T>(url: string, data: T): Promise<any> {
  const response = await fetch(url, {
    credentials: "include",
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "Ошибка сервера");
    throw new Error(errorText || `Ошибка запроса: ${response.status}`);
  }

  if (response.headers.get("content-type")?.includes("application/json")) {
    return response.json();
  }
  return response.text();
}

export const authService = {
  register: (data: RegisterData) => sendRequest(`${BASE_URL}/auth/register`, data),
  login: (data: LoginData) => sendRequest(`${BASE_URL}/auth/login`, data),
  changePassword: (data: ChangePasswordData) => sendRequest(`${BASE_URL}/auth/change-password`, data),
  resetPassword: (data: ResetPasswordData) => sendRequest(`${BASE_URL}/auth/reset-password`, data),
  deleteAccount: () => { fetch("/api/auth/delete") },
  logout: (on_finish: () => void) => {logout(on_finish)},
};

