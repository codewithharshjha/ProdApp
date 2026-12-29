import { SignIn } from "@clerk/nextjs";

// Admin sign-in. There is intentionally no sign-up page: admin accounts are created in the Clerk dashboard.
export default function Page() {
  return (
    <div className="flex justify-center items-center mt-16">
      <SignIn forceRedirectUrl="/" />
    </div>
  );
}
