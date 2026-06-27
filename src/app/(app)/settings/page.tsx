import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ProfileForm } from "@/components/settings/profile-form";
import { CategoryManager } from "@/components/settings/category-manager";
import { requireUser } from "@/lib/session";
import { getCategories } from "@/services/category-service";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  const categories = await getCategories(user.id);

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Manage your profile and preferences." />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Profile</CardTitle>
          <CardDescription>Your name, currency, and timezone.</CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm
            name={user.name ?? ""}
            currency={user.currency}
            timezone={user.timezone}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Categories</CardTitle>
          <CardDescription>Organize your transactions with custom categories.</CardDescription>
        </CardHeader>
        <CardContent>
          <CategoryManager
            categories={categories.map((c) => ({
              id: c.id,
              name: c.name,
              icon: c.icon,
              color: c.color,
              isDefault: c.isDefault,
            }))}
          />
        </CardContent>
      </Card>
    </div>
  );
}
