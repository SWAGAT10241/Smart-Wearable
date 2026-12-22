import * as React from "react";

export function Card({ className = "", ...props }) {
  return (
    <div
      className={`rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--text-primary)] shadow-xl transition-[color,background-color,border-color,opacity,transform,box-shadow] ${className}`}
      {...props}
    />
  );
}

export function CardHeader({ className = "", ...props }) {
  return <div className={`flex flex-col space-y-1.5 p-6 ${className}`} {...props} />;
}

export function CardTitle({ className = "", children, ...props }) {
  return (
    <h3
      className={`text-xl font-bold leading-none tracking-tight text-[var(--text-primary)] ${className}`}
      {...props}
    >
      {children}
    </h3>
  );
}

export function CardDescription({ className = "", ...props }) {
  return (
    <p
      className={`text-sm text-[var(--text-secondary)] leading-relaxed ${className}`}
      {...props}
    />
  );
}

export function CardContent({ className = "", ...props }) {
  return <div className={`p-6 pt-0 ${className}`} {...props} />;
}

export function CardFooter({ className = "", ...props }) {
  return <div className={`flex items-center p-6 pt-0 ${className}`} {...props} />;
}
