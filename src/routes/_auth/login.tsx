import { createFileRoute } from "@tanstack/react-router";
import { LoginForm } from "@/components/auth/login-form";
export const Route = createFileRoute("/_auth/login")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <div className="h-screen grid place-items-center bg-gray-100">
      <div className="bg-white/30 backdrop-blur-md border border-white/30 rounded-xl shadow-lg p-8 ">
        <LoginForm />
      </div>
    </div>
  );
}
