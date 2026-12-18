import {
  Outlet,
  createRootRoute,
  createRoute,
  createRouter,
  useNavigate,
} from "@tanstack/react-router"

import { DashboardLayout } from "@/components/dashboard-layout"
import { LoginView } from "@/features/auth/components/login-view"
import { AdminOverview } from "@/features/dashboard/components/admin-overview"
import {
  DashboardProvider,
  useDashboard,
} from "@/features/dashboard/context/dashboard-context"
import { RoleAccessView } from "@/features/roles/components/role-access-view"
import { UsersView } from "@/features/users/components/users-view"

function RootComponent() {
  return (
    <DashboardProvider>
      <Outlet />
    </DashboardProvider>
  )
}

function DashboardShell() {
  return (
    <DashboardLayout>
      <Outlet />
    </DashboardLayout>
  )
}

function AdminRoutePage() {
  const { users, auditEvents } = useDashboard()
  const navigate = useNavigate()

  return (
    <AdminOverview
      users={users}
      auditEvents={auditEvents}
      onNavigateToUsers={() => navigate({ to: "/users" })}
    />
  )
}

function UsersRoutePage() {
  const {
    rawUsers,
    roles,
    meta,
    isLoading,
    error,
    setQuery,
    addUser,
    updateUser,
    toggleStatus,
    deleteUser,
  } = useDashboard()

  return (
    <UsersView
      users={rawUsers}
      roles={roles}
      meta={meta}
      isLoading={isLoading}
      error={error}
      onQueryChange={setQuery}
      onAddUser={addUser}
      onUpdateUser={updateUser}
      onToggleStatus={toggleStatus}
      onDeleteUser={deleteUser}
    />
  )
}

const rootRoute = createRootRoute({
  component: RootComponent,
})

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  component: LoginView,
})

const dashboardLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "_dashboard",
  component: DashboardShell,
})

const adminRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: "/",
  component: AdminRoutePage,
})

const usersRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: "/users",
  component: UsersRoutePage,
})

const roleAccessRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: "/users/roles",
  component: RoleAccessView,
})

const routeTree = rootRoute.addChildren([
  loginRoute,
  dashboardLayoutRoute.addChildren([adminRoute, usersRoute, roleAccessRoute]),
])

export const router = createRouter({
  routeTree,
  defaultNotFoundComponent: AdminRoutePage,
})

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router
  }
}
