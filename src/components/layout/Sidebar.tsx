import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { Button } from '@/components/ui/button';
import { 
  Users, 
  Money, 
  ChartBar, 
  FileText, 
  Gear, 
  SignOut,
  List,
  X,
  Briefcase,
  Translate
} from '@phosphor-icons/react';
import { cn } from '@/lib/utils';
import drcLogo from '@/assets/images/drc-logo.svg';

interface SidebarProps {
  activePage: string;
  onNavigate: (page: string) => void;
}

export function Sidebar({ activePage, onNavigate }: SidebarProps) {
  const { user, logout, hasRole } = useAuth();
  const { language, setLanguage, t, isRTL } = useLanguage();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const menuItems = [
    {
      id: 'dashboard',
      label: t('nav.dashboard'),
      icon: ChartBar,
      roles: ['ADMIN', 'HR', 'FINANCE', 'AUDITOR'],
    },
    {
      id: 'employees',
      label: t('nav.employees'),
      icon: Users,
      roles: ['ADMIN', 'HR', 'FINANCE'],
    },
    {
      id: 'payroll',
      label: t('nav.payroll'),
      icon: Money,
      roles: ['ADMIN', 'HR', 'FINANCE'],
    },
    {
      id: 'reports',
      label: t('nav.reports'),
      icon: FileText,
      roles: ['ADMIN', 'HR', 'FINANCE', 'AUDITOR'],
    },
    {
      id: 'support',
      label: t('nav.support'),
      icon: Briefcase,
      roles: ['ADMIN', 'HR', 'FINANCE'],
    },
    {
      id: 'users',
      label: t('nav.users'),
      icon: Users,
      roles: ['ADMIN'],
    },
    {
      id: 'settings',
      label: t('nav.settings'),
      icon: Gear,
      roles: ['ADMIN', 'HR'],
    },
  ];

  const filteredMenuItems = menuItems.filter(item => hasRole(item.roles));

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'ar' : 'en');
  };

  const SidebarContent = () => (
    <div className={cn(
      "flex flex-col h-full bg-card border-border",
      isRTL ? "border-l" : "border-r"
    )}>
      <div className="p-6 border-b border-border">
        <div className="w-32 mb-3">
          <img src={drcLogo} alt="DRC Logo" className="w-full h-auto" />
        </div>
        <h1 className="text-lg font-semibold text-foreground">Payroll Management</h1>
        <p className="text-xs text-muted-foreground mt-1">Sudan Operations</p>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {filteredMenuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;

          return (
            <button
              key={item.id}
              onClick={() => {
                onNavigate(item.id);
                setIsMobileOpen(false);
              }}
              className={cn(
                'w-full flex items-center gap-3 px-4 py-3 rounded-md text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-foreground hover:bg-muted',
                isRTL && 'flex-row-reverse text-right'
              )}
            >
              <Icon size={20} weight={isActive ? 'fill' : 'regular'} />
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-border space-y-3">
        <Button
          variant="outline"
          size="sm"
          className={cn("w-full", isRTL ? "justify-end flex-row-reverse" : "justify-start")}
          onClick={toggleLanguage}
        >
          <Translate className={cn(isRTL ? "ml-2" : "mr-2")} size={18} />
          {language === 'en' ? 'العربية' : 'English'}
        </Button>
        <div className={cn("px-2", isRTL && "text-right")}>
          <p className="text-sm font-medium text-foreground">{user?.name}</p>
          <p className="text-xs text-muted-foreground">{user?.role}</p>
        </div>
        <Button
          variant="outline"
          className={cn("w-full", isRTL ? "justify-end flex-row-reverse" : "justify-start")}
          onClick={logout}
        >
          <SignOut className={cn(isRTL ? "ml-2" : "mr-2")} size={18} />
          {t('auth.logout')}
        </Button>
      </div>
    </div>
  );

  return (
    <>
      <button
        onClick={() => setIsMobileOpen(true)}
        className={cn(
          "lg:hidden fixed top-4 z-50 p-2 bg-card border border-border rounded-md shadow-sm",
          isRTL ? "right-4" : "left-4"
        )}
      >
        <List size={24} />
      </button>

      <aside className="hidden lg:block w-64 h-screen sticky top-0">
        <SidebarContent />
      </aside>

      {isMobileOpen && (
        <>
          <div
            className="lg:hidden fixed inset-0 bg-black/50 z-40"
            onClick={() => setIsMobileOpen(false)}
          />
          <aside className={cn(
            "lg:hidden fixed top-0 bottom-0 w-64 z-50",
            isRTL ? "right-0" : "left-0"
          )}>
            <SidebarContent />
            <button
              onClick={() => setIsMobileOpen(false)}
              className={cn(
                "absolute top-4 p-2 bg-muted rounded-md",
                isRTL ? "left-4" : "right-4"
              )}
            >
              <X size={20} />
            </button>
          </aside>
        </>
      )}
    </>
  );
}
