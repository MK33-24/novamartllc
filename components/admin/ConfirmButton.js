"use client";
export default function ConfirmButton({ msg, children, ...props }) {
  return <button {...props} onClick={(e) => { if (!confirm(msg)) e.preventDefault(); }}>{children}</button>;
}
