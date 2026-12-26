import { Label } from "@/components/ui/label";

/** A label wrapped around its control, so no ids are needed. */
export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <Label className="grid gap-2 leading-normal">
      <span>{label}</span>
      {children}
      {hint && <span className="text-xs font-normal text-muted-foreground">{hint}</span>}
    </Label>
  );
}
