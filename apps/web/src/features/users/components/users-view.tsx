import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { UserAdd01Icon, UserMultipleIcon } from "@hugeicons/core-free-icons"
import {
  type CreateUserDto,
  type GetUsersQueryDto,
  type PaginationMeta,
  RoleAccess,
  type RoleAccessDto,
  type UpdateUserDto,
  type UserDto,
} from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"

import { ConfirmDeleteDialog } from "@/components/confirm-delete-dialog"
import { UserFormModal } from "@/features/users/components/user-form-modal"
import { UsersFilters } from "@/features/users/components/users-filters"
import { UsersTable } from "@/features/users/components/users-table"

interface UsersViewProps {
  users: UserDto[]
  roles: RoleAccessDto[]
  meta: PaginationMeta
  isLoading: boolean
  error: string | null
  onQueryChange: (updater: (prev: GetUsersQueryDto) => GetUsersQueryDto) => void
  onAddUser: (user: CreateUserDto) => Promise<void>
  onUpdateUser: (id: string, user: UpdateUserDto) => Promise<void>
  onToggleStatus: (id: string) => Promise<void>
  onDeleteUser: (id: string) => Promise<void>
}

const DEFAULT_ROLES: Array<{ id: number; name: string }> = [
  { id: RoleAccess.SUPER_ADMIN, name: "Super Admin" },
  { id: RoleAccess.ADMIN, name: "Admin" },
  { id: RoleAccess.USER, name: "User" },
]

export function UsersView({
  users,
  roles,
  meta,
  isLoading,
  error,
  onQueryChange,
  onAddUser,
  onUpdateUser,
  onToggleStatus,
  onDeleteUser,
}: UsersViewProps) {
  const roleOptions = React.useMemo(
    () => (roles.length > 0 ? roles : DEFAULT_ROLES),
    [roles]
  )

  const roleMap = React.useMemo(() => {
    const map = new Map<number, string>()
    for (const r of roleOptions) {
      map.set(r.id, r.name)
    }
    return map
  }, [roleOptions])

  const [searchInput, setSearchInput] = React.useState("")
  const [roleFilter, setRoleFilter] = React.useState<number | "All">("All")
  const [statusFilter, setStatusFilter] = React.useState<number | "All">("All")

  const [isModalOpen, setIsModalOpen] = React.useState(false)
  const [editingUser, setEditingUser] = React.useState<UserDto | null>(null)
  const [deletingUser, setDeletingUser] = React.useState<UserDto | null>(null)
  const [isDeleting, setIsDeleting] = React.useState(false)
  const [actionError, setActionError] = React.useState<string | null>(null)
  const [busyUserId, setBusyUserId] = React.useState<string | null>(null)

  const handleSearch = () => {
    onQueryChange((prev) => ({
      ...prev,
      page: 1,
      search: searchInput.trim() || undefined,
    }))
  }

  const handleRoleFilter = (value: number | "All") => {
    setRoleFilter(value)
    onQueryChange((prev) => ({
      ...prev,
      page: 1,
      role_access: value === "All" ? undefined : value,
    }))
  }

  const handleStatusFilter = (value: number | "All") => {
    setStatusFilter(value)
    onQueryChange((prev) => ({
      ...prev,
      page: 1,
      status: value === "All" ? undefined : value,
    }))
  }

  const handlePageChange = (nextPage: number) => {
    onQueryChange((prev) => ({ ...prev, page: nextPage }))
  }

  const handleToggle = async (id: string) => {
    setActionError(null)
    setBusyUserId(id)
    try {
      await onToggleStatus(id)
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to update user status"
      )
    } finally {
      setBusyUserId(null)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingUser || isDeleting) return
    setActionError(null)
    setIsDeleting(true)
    setBusyUserId(deletingUser.id)
    try {
      await onDeleteUser(deletingUser.id)
      setDeletingUser(null)
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to delete user"
      )
      setDeletingUser(null)
    } finally {
      setIsDeleting(false)
      setBusyUserId(null)
    }
  }

  const displayError = actionError ?? error

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <div className="bg-primary/12 text-primary flex size-10 shrink-0 items-center justify-center rounded-2xl dark:text-sky-300">
            <HugeiconsIcon icon={UserMultipleIcon} className="size-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold tracking-tight sm:text-xl">
              User Management
            </h2>
            <p className="text-muted-foreground mt-0.5 text-sm">
              Manage team members, assign roles, and control account status.
            </p>
          </div>
        </div>

        <Button
          size="lg"
          className="shrink-0 self-start sm:self-center"
          onPress={() => {
            setEditingUser(null)
            setIsModalOpen(true)
          }}
        >
          <HugeiconsIcon icon={UserAdd01Icon} className="size-4" />
          <span>Add User</span>
        </Button>
      </div>

      {displayError ? (
        <div className="bg-destructive/12 text-destructive rounded-2xl px-4 py-3 text-xs font-medium">
          {displayError}
        </div>
      ) : null}

      <UsersFilters
        searchInput={searchInput}
        onSearchInputChange={setSearchInput}
        onSearchSubmit={handleSearch}
        statusFilter={statusFilter}
        onStatusFilterChange={handleStatusFilter}
        roleFilter={roleFilter}
        onRoleFilterChange={handleRoleFilter}
        roleOptions={roleOptions}
      />

      <UsersTable
        users={users}
        meta={meta}
        roleMap={roleMap}
        isLoading={isLoading}
        busyUserId={busyUserId}
        onEdit={(user) => {
          setEditingUser(user)
          setIsModalOpen(true)
        }}
        onToggleStatus={(id) => void handleToggle(id)}
        onDelete={setDeletingUser}
        onPageChange={handlePageChange}
      />

      <UserFormModal
        isOpen={isModalOpen}
        editingUser={editingUser}
        roleOptions={roleOptions}
        onClose={() => setIsModalOpen(false)}
        onCreate={onAddUser}
        onUpdate={onUpdateUser}
      />

      <ConfirmDeleteDialog
        isOpen={Boolean(deletingUser)}
        title="Delete User"
        description={
          deletingUser ? (
            <>
              Are you sure you want to delete{" "}
              <span className="text-foreground font-medium">
                {deletingUser.name}
              </span>{" "}
              ({deletingUser.email})?
            </>
          ) : null
        }
        confirmLabel="Delete User"
        isDeleting={isDeleting}
        onClose={() => setDeletingUser(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  )
}
