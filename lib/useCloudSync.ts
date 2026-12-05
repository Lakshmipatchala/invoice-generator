"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { Invoice, loadHistory, saveHistory } from "./invoice";

type SetHistory = (fn: (h: Invoice[]) => Invoice[]) => void;

export function useCloudSync(setHistory: SetHistory) {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    if (!supabase) return;
    const sb = supabase;

    const sync = async (u: User) => {
      const { data, error } = await sb.from("invoices").select("data");
      if (error) return console.error("Cloud load failed:", error.message);
      const cloud = (data ?? []).map((r) => r.data as Invoice);
      const local = loadHistory();

      // Merge: newest version of each invoice wins
      const byId = new Map<string, Invoice>();
      for (const inv of [...cloud, ...local]) {
        const cur = byId.get(inv.id);
        if (!cur || inv.updatedAt > cur.updatedAt) byId.set(inv.id, inv);
      }
      const merged = [...byId.values()].sort((a, b) => b.updatedAt - a.updatedAt);
      saveHistory(merged);
      setHistory(() => merged);

      // Upload anything the cloud doesn't have (or has older)
      const cloudIds = new Map(cloud.map((c) => [c.id, c.updatedAt]));
      const toUpload = merged.filter((m) => !cloudIds.has(m.id) || cloudIds.get(m.id)! < m.updatedAt);
      if (toUpload.length) {
        await sb.from("invoices").upsert(
          toUpload.map((i) => ({ user_id: u.id, id: i.id, data: i, updated_at: new Date(i.updatedAt).toISOString() })),
          { onConflict: "user_id,id" },
        );
      }
    };

    sb.auth.getSession().then(({ data }) => {
      const u = data.session?.user ?? null;
      setUser(u);
      if (u) sync(u);
    });
    const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
      const u = session?.user ?? null;
      setUser(u);
      if (u && event === "SIGNED_IN") sync(u);
    });
    return () => sub.subscription.unsubscribe();
  }, [setHistory]);

  const push = (inv: Invoice) => {
    if (!supabase || !user) return;
    supabase.from("invoices")
      .upsert({ user_id: user.id, id: inv.id, data: inv, updated_at: new Date(inv.updatedAt).toISOString() }, { onConflict: "user_id,id" })
      .then(({ error }) => error && console.error("Cloud save failed:", error.message));
  };

  const remove = (id: string) => {
    if (!supabase || !user) return;
    supabase.from("invoices").delete().eq("id", id)
      .then(({ error }) => error && console.error("Cloud delete failed:", error.message));
  };

  return { user, enabled: !!supabase, push, remove };
}
