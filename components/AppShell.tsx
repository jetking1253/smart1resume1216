import React from 'react';
import {
  FileText,
  MessagesSquare,
  Moon,
  Sparkles,
  Sun,
  Target,
  Wand2,
} from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { APP_ROUTES } from '../appRoutes';

interface AppShellProps {
  themeMode: 'light' | 'dark';
  onToggleTheme: () => void;
}

const navItems = [
  { path: APP_ROUTES.resume, label: '简历', icon: FileText },
  { path: APP_ROUTES.import, label: '智能导入', icon: Sparkles },
  { path: APP_ROUTES.jdAnalysis, label: 'JD 分析', icon: Target },
  { path: APP_ROUTES.optimization, label: '简历优化', icon: Wand2 },
  { path: APP_ROUTES.interview, label: '模拟面试', icon: MessagesSquare },
] as const;

export const AppShell: React.FC<AppShellProps> = ({ themeMode, onToggleTheme }) => (
  <div className="flex h-screen min-h-0 flex-col overflow-hidden bg-slate-100 font-sans text-gray-900">
    <header className="no-print z-20 flex h-16 shrink-0 items-center gap-3 border-b border-gray-200 bg-white px-3 shadow-sm md:px-5">
      <NavLink
        to={APP_ROUTES.resume}
        className="flex shrink-0 items-center gap-2 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        aria-label="SmartResume 简历页"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded bg-blue-600 text-white">
          <FileText size={20} />
        </span>
        <span className="hidden text-lg font-bold text-gray-800 2xl:inline">SmartResume</span>
      </NavLink>

      <nav className="flex min-w-0 flex-1 items-center justify-center gap-1 overflow-x-auto" aria-label="主要功能">
        {navItems.map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            title={label}
            className={({ isActive }) =>
              `flex h-10 shrink-0 items-center gap-2 rounded-md px-3 text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'
              }`
            }
          >
            <Icon size={17} />
            <span className="hidden xl:inline">{label}</span>
          </NavLink>
        ))}
      </nav>

      <button
        type="button"
        onClick={onToggleTheme}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-gray-500 transition hover:bg-blue-50 hover:text-blue-600"
        title={themeMode === 'dark' ? '切换到浅色模式' : '切换到暗夜模式'}
        aria-label={themeMode === 'dark' ? '切换到浅色模式' : '切换到暗夜模式'}
      >
        {themeMode === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </button>
    </header>

    <main className="min-h-0 flex-1 overflow-hidden">
      <Outlet />
    </main>
  </div>
);
