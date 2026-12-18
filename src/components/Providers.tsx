"use client";
import { SessionProvider } from "next-auth/react";
import { createContext, useState } from "react";
import { usePathname } from "next/navigation";
export const Search = createContext<{
  query: string;
  setQuery: (value: string) => void;
}>({ query: "", setQuery: () => {} });
function SearchProvider({ children }: { children: React.ReactNode }) {
  const [query, setQuery] = useState("");
  return (
    <Search.Provider value={{ query, setQuery }}>{children}</Search.Provider>
  );
}
export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <SearchProvider key={usePathname()}>{children}</SearchProvider>
    </SessionProvider>
  );
}
