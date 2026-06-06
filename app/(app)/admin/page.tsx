import { redirect } from "next/navigation";
import {
  deleteUserAdminAction,
  setUserDisabledAction,
  setUserRoleAction,
} from "@/lib/admin/actions";
import { requireAdmin } from "@/lib/admin/access";
import { getAdminStats, listAdminUsers } from "@/lib/admin/queries";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await requireAdmin();
  if (!session?.user?.id) redirect("/");

  const [stats, users] = await Promise.all([getAdminStats(), listAdminUsers()]);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10">
      <header className="mb-8">
        <p className="text-sm text-muted-foreground">Administration</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          Users and workspace control
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Review account activity, promote admins, disable sign-in, or remove
          accounts. Account deletion cascades through that user&apos;s saved data.
        </p>
      </header>

      <section className="mb-6 grid gap-3 sm:grid-cols-3">
        <Metric label="Users" value={stats.users} />
        <Metric label="Admins" value={stats.admins} />
        <Metric label="Disabled" value={stats.disabled} />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>User accounts</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead className="border-b text-xs text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3">User</th>
                  <th className="px-3 py-2">Role</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Data</th>
                  <th className="px-3 py-2">Joined</th>
                  <th className="py-2 pl-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => {
                  const self = user.id === session.user.id;
                  return (
                    <tr key={user.id} className="border-b last:border-0">
                      <td className="py-3 pr-3">
                        <span className="block font-medium">
                          {user.name || "Unnamed user"}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {user.email}
                        </span>
                      </td>
                      <td className="px-3 py-3">{user.role}</td>
                      <td className="px-3 py-3">
                        {user.disabledAt ? "Disabled" : "Active"}
                      </td>
                      <td className="px-3 py-3 text-xs text-muted-foreground">
                        {user.articleCount} articles · {user.highlightCount} highlights ·{" "}
                        {user.collectionCount} collections · {user.composeCount} docs
                      </td>
                      <td className="px-3 py-3 text-xs text-muted-foreground">
                        {user.createdAt.toLocaleDateString()}
                      </td>
                      <td className="py-3 pl-3">
                        <div className="flex flex-wrap gap-2">
                          <form action={setUserRoleAction}>
                            <input type="hidden" name="id" value={user.id} />
                            <input
                              type="hidden"
                              name="role"
                              value={user.role === "admin" ? "user" : "admin"}
                            />
                            <Button
                              type="submit"
                              size="xs"
                              variant="outline"
                              disabled={self && user.role === "admin"}
                            >
                              {user.role === "admin" ? "Demote" : "Promote"}
                            </Button>
                          </form>
                          <form action={setUserDisabledAction}>
                            <input type="hidden" name="id" value={user.id} />
                            <input
                              type="hidden"
                              name="disabled"
                              value={user.disabledAt ? "false" : "true"}
                            />
                            <Button
                              type="submit"
                              size="xs"
                              variant="outline"
                              disabled={self}
                            >
                              {user.disabledAt ? "Enable" : "Disable"}
                            </Button>
                          </form>
                          <form action={deleteUserAdminAction}>
                            <input type="hidden" name="id" value={user.id} />
                            <Button
                              type="submit"
                              size="xs"
                              variant="destructive"
                              disabled={self}
                            >
                              Delete
                            </Button>
                          </form>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <Card size="sm">
      <CardContent>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="mt-1 text-2xl font-semibold">{value}</p>
      </CardContent>
    </Card>
  );
}
