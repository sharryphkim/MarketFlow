import { Outlet, NavLink } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import {
  ShoppingCart,
  LayoutDashboard,
  Package,
  FileText,
  LogOut,
  User,
} from "lucide-react";

export const Layout = () => {
  const { user, logout } = useAuth();

  const navItems = [
    { to: "/pos", icon: ShoppingCart, label: "POS", roles: ["cashier", "admin"] },
    { to: "/dashboard", icon: LayoutDashboard, label: "Dashboard", roles: ["admin"] },
    { to: "/products", icon: Package, label: "Products", roles: ["admin"] },
    { to: "/reports", icon: FileText, label: "Reports", roles: ["admin"] },
  ];

  return (
    <div className="flex h-screen bg-zinc-50">
      {/* Sidebar */}
      <div className="w-64 bg-zinc-900 text-white flex flex-col">
        <div className="p-6 border-b border-zinc-700">
          <h1 className="text-2xl font-bold" data-testid="app-title">
            MarketFlow
          </h1>
          <p className="text-sm text-zinc-400 mt-1">Supermarket POS</p>
        </div>

        <nav className="flex-1 p-4" data-testid="sidebar-nav">
          <ul className="space-y-2">
            {navItems.map((item) => {
              if (!item.roles.includes(user?.role)) return null;
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-4 py-3 rounded-md transition-all duration-200 ${
                        isActive
                          ? "bg-zinc-700 text-white"
                          : "text-zinc-400 hover:bg-zinc-800 hover:text-white"
                      }`
                    }
                    data-testid={`nav-${item.label.toLowerCase()}`}
                  >
                    <item.icon className="w-5 h-5" />
                    <span className="font-medium">{item.label}</span>
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="p-4 border-t border-zinc-700">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-zinc-700 flex items-center justify-center">
              <User className="w-5 h-5" />
            </div>
            <div>
              <p className="font-medium text-sm" data-testid="user-name">
                {user?.name}
              </p>
              <p className="text-xs text-zinc-400 capitalize" data-testid="user-role">
                {user?.role}
              </p>
            </div>
          </div>
          <Button
            onClick={logout}
            variant="outline"
            className="w-full border-zinc-700 hover:bg-zinc-800"
            data-testid="logout-button"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
        <Outlet />
      </div>
    </div>
  );
};

export default Layout;
