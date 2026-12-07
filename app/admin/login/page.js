import { loginAction } from "@/lib/actions";
export default function Login({ searchParams }) {
  return (
    <form action={loginAction} className="max-w-sm mx-auto mt-10 bg-white border border-line rounded-xl p-6 space-y-3">
      <h1 className="font-head text-2xl text-plum">Admin login</h1>
      <input type="password" name="password" required placeholder="Admin password" className="w-full border border-line rounded-md px-3 py-2" />
      {searchParams.error && <p className="text-sm text-red-700">Wrong password. Try again.</p>}
      <button className="w-full bg-plum text-white rounded-md py-3 font-medium">Login</button>
    </form>
  );
}
