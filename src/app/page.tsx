import { LoginStatus } from "@/components/auth/LoginStatus";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4">
      <p className="text-muted-foreground">習慣化ダッシュボード</p>
      <LoginStatus />
    </div>
  );
}
