import { useState } from "react";

import { ThemeProvider } from "next-themes";
import { useTheme } from "next-themes";


import { Button } from "./components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./components/ui/card";
import { Input } from "./components/ui/input";
import { Routes, Route } from "react-router-dom";

import Sidebar from "./pages/Sidebar";
import AccountPage from "./pages/Account";
import Auth from "./pages/Auth";
import CreateVPS from "./pages/CreateVPS";
import MyVPS from "./pages/MyVPS";
import NewsPanel from "./pages/News";
import GetUser from "./pages/GetUser";
import Stats from "./pages/Stats";
import DomainsPage from "./pages/Domains";
import { Link } from "react-router-dom";
import { Navigate, Outlet } from 'react-router-dom';
import { useEffect } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import type { ReactNode } from 'react';
import { createContext, useContext } from "react";

import { SunMoon, CircleUser, User } from "lucide-react";
import { useNavigate } from "react-router-dom";

import type { UserStruct } from "@/services/user"


export const AuthContext = createContext<{
  user: UserStruct | null;
  setUser: React.Dispatch<React.SetStateAction<UserStruct | null>>;
  updateUser: () => Promise<void>;
} | null>(null);

interface ProtectedRouteProps {
  redirectPath?: string;
  children?: ReactNode;
}

const ProtectedRoute = ({ redirectPath = '/', children }: ProtectedRouteProps) => {
  
  const {user} = useAuth()
  
  if (user?.role!="ADMIN") {
    return <Navigate to={redirectPath} replace />;
  }

  return children ? children : <Outlet />;
};

export default function App() {


  const domains = [
    "example.com",
    "my-cloud.dev",
    "test.org",
  ];



  return (
    <ThemeProvider attribute="class"
      defaultTheme="system"
      enableSystem>
      <div className="flex h-screen">
        <AuthProvider>
          <Routes>

            <Route path="/auth/*" element={<Auth />} />

            <Route
              path="/*"
              element={
                <div className="flex w-full">
                  <Sidebar />

                  <div className="flex-1">

                    <Header />

                    <main className="p-6">

                      <Routes>

                        <Route
                          path="/"
                          element={<NewsPanel />}
                        />

                        <Route
                          path="/domains"
                          element={<DomainsPage/>}
                        />

                    
                        <Route
                          path="/account"
                          element={<AccountPage />}
                        />
                        <Route
                          path="/new-vps"
                          element={<CreateVPS />}
                        />
                        <Route
                          path="/my-vps"
                          element={<MyVPS />}
                        />
                        <Route
                          path="/admin/users"
                          element={<ProtectedRoute>
                            <GetUser />
                          </ProtectedRoute>}
                        />
                       
                        <Route
                          path="/admin/stats"
                          element={<ProtectedRoute>
                            <Stats />
                          </ProtectedRoute>}
                        />

                      </Routes>

                    </main>

                  </div>
                </div>
              } />
          </Routes>
        </AuthProvider>
      </div>
    </ThemeProvider>
  );
}

function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserStruct | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetch("/api/me", {
      credentials: "include"
    })
      .then(r => {
        if (r.ok) return r.json();
        return null;
      })
      .then((data) => {
        setUser(data);
        if (data == null) {
          navigate("/auth/login");
        }
      });
  }, []);
  const updateUser = async () => {
    const res = await fetch("/api/me", {
      credentials: "include"
    });

    if (!res.ok) {
      setUser(null);
      return;
    }

    setUser(await res.json());
  };
  return (
    <AuthContext.Provider value={{ user, setUser, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("No AuthProvider");
  return ctx;
}



function Header() {
  return (
    <header className="border-b p-4 flex justify-between">

      <h1 className="text-xl font-bold">
        My Cloud Dashboard
      </h1>

      <div className="flex gap-3">

        <ThemeButton />



        <Link to="/account">
          <Button variant={"outline"}>
            <CircleUser />
          </Button>
        </Link>

      </div>
    </header>
  );
}




type DomainsCardProps = {
  domains: string[];
};

function DomainsCard({
  domains,
}: DomainsCardProps) {
  return (
    <Card>

      <CardHeader>
        <CardTitle>
          Мои домены
        </CardTitle>
      </CardHeader>

      <CardContent>

        <Accordion >
          {domains.map((domain) => (
            <AccordionItem key={domain} value={domain}>
              <AccordionTrigger>
                {domain}
              </AccordionTrigger>

              <AccordionContent>
                <p>Срок действия: 2027-01-15</p>

                <div className="flex gap-2 mt-2">
                  <div className="flex flex-row gap-4">
                    <Input placeholder="ns1.example.com"></Input>
                    <Input placeholder="ns2.example.com"></Input>
                  </div>
                  <Button>Изменить NS</Button>
                  <Button disabled >Продлить</Button>
                  <Button variant="destructive">Удалить</Button>
                </div>
                <p className="text-l opacity-40 mt-2">Продление возможно за 60 дней до истечения срока.</p>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </CardContent>

    </Card>
  );
}






function ThemeButton() {
  const { theme, setTheme } = useTheme();

  return (
    <Button variant={"outline"}
      onClick={() =>
        setTheme(
          theme === "dark"
            ? "light"
            : "dark"
        )
      }
    >
      <SunMoon />
    </Button>
  );
}


