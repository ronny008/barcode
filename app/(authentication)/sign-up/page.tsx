import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SignUpForm } from "../_components/sign-up-form";

export const instant = false;

export default function SignUpPage() {
  return (
    <>
      <Card className="w-80">
        <CardHeader>
          <CardTitle>Sign Up</CardTitle>
          <CardDescription></CardDescription>
        </CardHeader>
        <CardContent>
          <SignUpForm />
        </CardContent>
      </Card>
    </>
  );
}
