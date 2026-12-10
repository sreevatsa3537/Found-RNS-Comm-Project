import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const schemaSql = readFileSync(
  path.resolve(__dirname, "../supabase/schema.sql"),
  "utf8"
);

describe("Authenticated Role Table Grants", () => {
  it("grants SELECT/INSERT/UPDATE on app tables to authenticated so RLS policies are evaluated", () => {
    expect(schemaSql).toContain("GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;");
    expect(schemaSql).toContain("GRANT SELECT, INSERT, UPDATE ON public.items TO authenticated;");
    expect(schemaSql).toContain("GRANT SELECT, UPDATE ON public.item_internal_records TO authenticated;");
    expect(schemaSql).toContain("GRANT SELECT, INSERT, UPDATE ON public.item_private_proofs TO authenticated;");
    expect(schemaSql).toContain("GRANT SELECT, INSERT, UPDATE ON public.claims TO authenticated;");
    expect(schemaSql).toContain("GRANT SELECT ON public.audit_log TO authenticated;");
    expect(schemaSql).toContain("GRANT SELECT, INSERT, UPDATE ON public.notifications TO authenticated;");
  });
});
