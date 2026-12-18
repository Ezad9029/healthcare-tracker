"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import {
  FaThLarge,
  FaHistory,
  FaCalendarAlt,
  FaClipboardList,
  FaChartBar,
  FaCog,
  FaSignOutAlt,
  FaUserShield,
  FaUserCircle,
  FaUserMd,
} from "react-icons/fa";
const general = [
  { label: "Dashboard", href: "/dashboard", Icon: FaThLarge },
  { label: "History", href: "/dashboard/history", Icon: FaHistory },
  { label: "Calendar", href: "/dashboard/calendar", Icon: FaCalendarAlt },
  {
    label: "Appointments",
    href: "/dashboard/appointments",
    Icon: FaClipboardList,
  },
  { label: "Statistics", href: "/dashboard/statistics", Icon: FaChartBar },
];
export default function Sidebar({
  isOpen,
  isCollapsed,
  onClose,
}: {
  isOpen: boolean;
  isCollapsed: boolean;
  onClose: () => void;
}) {
  const { data: session } = useSession();
  const path = usePathname();
  const account = [
    { label: "My Profile", href: "/profile", Icon: FaUserCircle },
  ];
  if (session?.user.role === "doctor")
    account.unshift({ label: "My Patients", href: "/doctor", Icon: FaUserMd });
  if (session?.user.role === "admin")
    account.unshift({
      label: "User Management",
      href: "/admin",
      Icon: FaUserShield,
    });
  return (
    <>
      {isOpen && (
        <button
          aria-label="Close navigation"
          className="sidebar_overlay active"
          onClick={onClose}
        />
      )}
      <nav
        aria-label="Main"
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
        }}
        className={
          "sidebar" +
          (isOpen ? " mobile_open" : "") +
          (isCollapsed ? " collapsed" : "")
        }
      >
        <Link className="logo" href="/dashboard" onClick={onClose}>
          <span className="text_cyan">Health</span>
          <span className="text_dark">care.</span>
        </Link>
        {[
          { title: "General", items: general },
          { title: "Account", items: account },
        ].map(({ title, items }) => (
          <div className="nav_section" key={title}>
            <p className="section_label">{title}</p>
            <ul className="nav_list">
              {items.map(({ label, href, Icon }) => (
                <li key={href}>
                  <Link
                    href={href}
                    aria-label={label}
                    title={label}
                    onClick={onClose}
                    aria-current={path === href ? "page" : undefined}
                    className={path === href ? "nav_item active" : "nav_item"}
                  >
                    <Icon />
                    <span>{label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="sidebar_footer">
          <Link href="/profile" onClick={onClose} aria-label="Settings">
            <FaCog /> <span>Settings</span>
          </Link>
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            title="Logout"
          >
            <FaSignOutAlt />
          </button>
        </div>
      </nav>
    </>
  );
}
