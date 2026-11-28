import { Card } from "../ui/card";

export default function AuthCard({ children, className = "" }) {
  return (
    <Card
      className={`w-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl transition-all duration-300 ${className}`}
    >
      {children}
    </Card>
  );
}
