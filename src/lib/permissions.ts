export type Role = 'owner' | 'manager' | 'seller' | 'customer' | 'delivery' | 'admin'

export const CAPABILITIES = {
  BUSINESS_UPDATE: 'business.update',
  MEMBERS_MANAGE: 'members.manage',
  LOCATIONS_MANAGE: 'locations.manage',
  PRODUCTS_MANAGE: 'products.manage',
  INVENTORY_READ: 'inventory.read',
  INVENTORY_ADJUST: 'inventory.adjust',
  SALES_CREATE: 'sales.create',
  ORDERS_MANAGE: 'orders.manage',
  REPORTS_READ: 'reports.read',
} as const

export function hasPermission(userRole: Role, requiredRole: Role): boolean {
  const hierarchy: Role[] = ['customer', 'delivery', 'seller', 'manager', 'owner', 'admin']
  return hierarchy.indexOf(userRole) >= hierarchy.indexOf(requiredRole)
}

export function hasCapability(permissions: string[], capability: string): boolean {
  return permissions.includes(capability)
}

export function ownerCapabilities(): string[] {
  return Object.values(CAPABILITIES)
}

export function managerCapabilities(): string[] {
  return [
    CAPABILITIES.BUSINESS_UPDATE,
    CAPABILITIES.LOCATIONS_MANAGE,
    CAPABILITIES.PRODUCTS_MANAGE,
    CAPABILITIES.INVENTORY_READ,
    CAPABILITIES.INVENTORY_ADJUST,
    CAPABILITIES.SALES_CREATE,
    CAPABILITIES.ORDERS_MANAGE,
    CAPABILITIES.REPORTS_READ,
  ]
}
