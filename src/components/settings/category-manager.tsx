"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { DynamicIcon } from "@/components/dynamic-icon";
import { createCategory, deleteCategory } from "@/actions/category";

interface CategoryView {
  id: string;
  name: string;
  icon: string;
  color: string;
  isDefault: boolean;
}

const COLORS = ["#6366f1", "#f97316", "#06b6d4", "#ec4899", "#a855f7", "#ef4444", "#14b8a6", "#eab308", "#10b981", "#22c55e"];

export function CategoryManager({ categories }: { categories: CategoryView[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [color, setColor] = useState(COLORS[0]);
  const [isPending, startTransition] = useTransition();

  function add() {
    if (!name.trim()) return;
    startTransition(async () => {
      const res = await createCategory({ name, color, icon: "Tag" });
      if (res.success) {
        toast.success("Category added");
        setName("");
        router.refresh();
      } else toast.error(res.message ?? "Couldn't add");
    });
  }

  function remove(id: string) {
    startTransition(async () => {
      const res = await deleteCategory(id);
      if (res.success) {
        toast.success("Category deleted");
        router.refresh();
      } else toast.error(res.message ?? "Couldn't delete");
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New category name"
          className="max-w-xs"
          onKeyDown={(e) => e.key === "Enter" && add()}
        />
        <div className="flex items-center gap-1">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              className="h-6 w-6 rounded-full border-2 transition-transform hover:scale-110"
              style={{ backgroundColor: c, borderColor: color === c ? "white" : "transparent" }}
              aria-label={`Color ${c}`}
            />
          ))}
        </div>
        <Button onClick={add} disabled={isPending}>
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Add
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {categories.map((c) => (
          <div
            key={c.id}
            className="flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm"
            style={{ borderColor: `${c.color}55` }}
          >
            <span
              className="flex h-6 w-6 items-center justify-center rounded-md"
              style={{ backgroundColor: `${c.color}1a`, color: c.color }}
            >
              <DynamicIcon name={c.icon} className="h-3.5 w-3.5" />
            </span>
            {c.name}
            {c.isDefault ? (
              <Badge variant="secondary" className="ml-1">
                default
              </Badge>
            ) : (
              <button onClick={() => remove(c.id)} className="text-muted-foreground hover:text-destructive">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
