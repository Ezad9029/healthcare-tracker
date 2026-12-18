"use client";
import { useContext } from "react";
import { FaBars, FaTimes } from "react-icons/fa";
import { FiSearch } from "react-icons/fi";
import { usePathname } from "next/navigation";
import { Search } from "./Providers";
export default function Header({
  isMenuOpen,
  isCollapsed,
  toggleMenu,
}: {
  isMenuOpen: boolean;
  isCollapsed: boolean;
  toggleMenu: () => void;
}) {
  const { query, setQuery } = useContext(Search);
  const path = usePathname();
  const label =
    path === "/admin"
      ? "Search users"
      : path === "/doctor"
        ? "Search patients and visits"
        : path.endsWith("/calendar") || path.endsWith("/appointments")
          ? "Search visits"
          : "Search records";
  return (
    <header className={isCollapsed ? "top_header shifted" : "top_header"}>
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <button
          className="hamburger"
          aria-label="Toggle navigation"
          onClick={toggleMenu}
        >
          {isMenuOpen ? <FaTimes /> : <FaBars />}
        </button>
        {path === "/profile" ? (
          <h1 style={{ fontSize: 22, letterSpacing: "-0.03em" }}>My Profile</h1>
        ) : (
          <label className="header_search">
            <FiSearch />
            <input
              type="search"
              aria-label={label}
              placeholder={label}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        )}
      </div>
    </header>
  );
}
