"use client";
export default function PrintButton({ children = "Print invoice", className = "" }) {
  return <button type="button" onClick={() => window.print()} className={className}>{children}</button>;
}
