import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { signUpAction } from "@/lib/auth/actions";
import { AuthForm } from "../auth-form";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function SignUpPage() {
  const session = await auth();
  if (session?.user) redirect("/");

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-10">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Create your ArticleOS account</CardTitle>
          <CardDescription>
            Save articles and keep your reading history.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AuthForm action={signUpAction} mode="signup" />
        </CardContent>
        <CardFooter className="text-sm text-muted-foreground">
          Already have an account?&nbsp;
          <Link href="/signin" className="text-primary underline-offset-4 hover:underline">
            Sign in
          </Link>
        </CardFooter>
      </Card>
    </main>
  );
}
