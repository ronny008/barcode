import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SignInForm } from "../_components/sign-in-form";

export const instant = false;

export default function SignInPage() {
  return (
    <>
      <Card className="w-80">
        <CardHeader>
          <CardTitle>Sign In</CardTitle>
          <CardDescription></CardDescription>
        </CardHeader>
        <CardContent>
          <SignInForm />
        </CardContent>
      </Card>
    </>
  );
}
