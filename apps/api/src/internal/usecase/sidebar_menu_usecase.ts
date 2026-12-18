import { BadRequestError, NotFoundError } from '@/common/errors/app-error';
import {
  type CreateSidebarMenuInput,
  type ReorderSidebarMenuItemInput,
  SidebarMenuRepository,
  type SidebarMenuWithRoles,
  type UpdateSidebarMenuInput,
} from '@/internal/repository/mysql/sidebar_menu_repository';

export class SidebarMenuUseCase {
  constructor(private readonly repo = new SidebarMenuRepository()) {}

  async listAll(): Promise<SidebarMenuWithRoles[]> {
    return this.repo.findAllWithRoles();
  }

  async listForRole(roleAccessId: number): Promise<SidebarMenuWithRoles[]> {
    return this.repo.findActiveByRoleAccessId(roleAccessId);
  }

  async create(input: CreateSidebarMenuInput): Promise<SidebarMenuWithRoles> {
    if (input.parentId != null) {
      const parent = await this.repo.findById(input.parentId);
      if (!parent) {
        throw new BadRequestError('Parent menu not found');
      }
    }

    return this.repo.create({
      ...input,
      title: input.title.trim(),
      path: input.path?.trim() || null,
      icon: input.icon?.trim() || null,
    });
  }

  async update(
    id: number,
    input: UpdateSidebarMenuInput,
  ): Promise<SidebarMenuWithRoles> {
    const existing = await this.repo.findById(id);
    if (!existing) {
      throw new NotFoundError('Sidebar menu not found');
    }

    if (input.parentId !== undefined && input.parentId !== null) {
      if (input.parentId === id) {
        throw new BadRequestError('A menu cannot be its own parent');
      }
      const parent = await this.repo.findById(input.parentId);
      if (!parent) {
        throw new BadRequestError('Parent menu not found');
      }
    }

    const updated = await this.repo.update(id, {
      ...input,
      title: input.title !== undefined ? input.title.trim() : undefined,
      path: input.path !== undefined ? input.path?.trim() || null : undefined,
      icon: input.icon !== undefined ? input.icon?.trim() || null : undefined,
    });

    if (!updated) {
      throw new NotFoundError('Sidebar menu not found');
    }

    return updated;
  }

  async remove(id: number): Promise<void> {
    const existing = await this.repo.findById(id);
    if (!existing) {
      throw new NotFoundError('Sidebar menu not found');
    }
    await this.repo.delete(id);
  }

  async reorder(items: ReorderSidebarMenuItemInput[]): Promise<void> {
    if (items.length === 0) return;
    await this.repo.reorder(items);
  }
}
