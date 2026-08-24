'use client'

import { ReactNode, useEffect, useState } from "react";

import { IAuth } from "@/domain/models";

import { Storage } from "@/domain/gateways";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthContext, defaultContextData } from "./AuthContext";

interface IAuthContextProviderProps {
  children: ReactNode;
  storage: Storage<IAuth>;
}

const AuthContextProvider = ({
  children,
  storage,
}: IAuthContextProviderProps) => {
  const [auth, setAuth] = useState<IAuth>(defaultContextData);
  const [isLoading, setIsLoading] = useState(true);
  const searchParams = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    const accessToken = searchParams.get("auth");

    if (accessToken) {
      setAuth({ accessToken });
      // setSearchParams((prev) => {
      //   prev.delete('auth')
      //   return prev
      // })
      storage.set({ accessToken });
    } else if (process.env.NODE_ENV !== 'development') {
      router.push("/unauthorized");
    } else {
      storage.remove();
    }

    setIsLoading(false);
  }, []);

  return (
    <AuthContext.Provider value={{ ...auth, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export { AuthContextProvider };
