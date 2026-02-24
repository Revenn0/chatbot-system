import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { MessageSquare, Settings, LogOut, ShieldAlert, Smartphone, Wifi, QrCode } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useWhatsApp } from "@/hooks/use-whatsapp";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const { status } = useWhatsApp();

  const navItems = [
    { href: "/", label: "Chat", icon: MessageSquare },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden">
      {/* Sidebar Navigation */}
      <aside className="w-64 border-r border-border bg-card flex flex-col z-20 shadow-sm">
        <div className="p-6">
          <div className="flex items-center gap-3 text-primary">
            <div className="p-2 bg-primary/10 rounded-xl">
              <Smartphone className="w-6 h-6" />
            </div>
            <span className="font-display font-bold text-xl tracking-tight">ChatPanel</span>
          </div>
        </div>

        <div className="px-4 py-2 flex-1 space-y-1">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href}>
              <button
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 font-medium text-sm",
                  location === item.href
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <item.icon className="w-5 h-5" />
                {item.label}
              </button>
            </Link>
          ))}
        </div>

        {/* Status Area */}
        <div className="p-4 mt-auto">
          <div className="p-4 rounded-xl bg-muted/50 border border-border/50 mb-4 flex flex-col gap-3">
            <span className="text-xs font-semibold uppercase text-muted-foreground tracking-wider">Connection</span>
            <div className="flex items-center gap-2">
              <div
                className={cn(
                  "w-2.5 h-2.5 rounded-full animate-pulse",
                  status === "connected" && "bg-status-online",
                  status === "disconnected" && "bg-status-busy",
                  status === "qr" && "bg-status-away"
                )}
              />
              <span className="text-sm font-medium capitalize">
                {status}
              </span>
            </div>
          </div>
          
          <div className="flex items-center justify-between px-2">
            <div className="flex flex-col">
              <span className="text-sm font-semibold">{user?.username}</span>
              <span className="text-xs text-muted-foreground">Admin</span>
            </div>
            <Button variant="ghost" size="icon" onClick={() => logout()} title="Logout" className="hover:bg-destructive/10 hover:text-destructive">
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full overflow-hidden bg-background">
        {children}
      </main>
    </div>
  );
}
