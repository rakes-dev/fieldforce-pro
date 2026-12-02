/**
 * API Client Helper - Centralized functions for PostgreSQL backend calls
 */

export interface UserData {
  id: string;
  name: string;
  mobile?: string;
  email: string;
  role: 'admin' | 'employee';
  requiresPasswordChange: boolean;
  homeLat?: number;
  homeLng?: number;
  territory?: string;
  status: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  checkInTime: string;
  checkOutTime?: string;
  checkInLat?: number;
  checkInLng?: number;
  routeData?: Array<{ lat: number; lng: number; timestamp: number }>;
}

// ============================================================
// AUTH API
// ============================================================

export async function login(identifier: string, pass: string): Promise<{ user: UserData }> {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier, password: pass }),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Login failed');
  }
  return response.json();
}

export async function changePassword(userId: string, currentPass: string, newPass: string): Promise<void> {
  const response = await fetch('/api/auth/change-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, currentPassword: currentPass, newPassword: newPass }),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to change password');
  }
}

// ============================================================
// USERS API
// ============================================================

export async function getUser(userId: string): Promise<UserData> {
  const response = await fetch(`/api/users/${userId}`);
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to fetch user');
  }
  return response.json();
}

export async function getAllUsers(role?: string): Promise<UserData[]> {
  const url = role ? `/api/users?role=${role}` : '/api/users';
  const response = await fetch(url);
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to fetch users');
  }
  return response.json();
}

export async function createOrUpdateUser(userData: Partial<UserData>): Promise<UserData> {
  const response = await fetch('/api/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(userData),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to create/update user');
  }
  return response.json();
}

export async function updateUser(userId: string, updates: Partial<UserData>): Promise<UserData> {
  const response = await fetch(`/api/users/${userId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to update user');
  }
  return response.json();
}

export async function deleteUser(userId: string): Promise<{ message: string; user: UserData }> {
  const response = await fetch(`/api/users/${userId}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to delete user');
  }
  return response.json();
}

// ============================================================
// ATTENDANCE API
// ============================================================

export async function checkIn(employeeId: string, lat: number, lng: number): Promise<AttendanceRecord> {
  const response = await fetch('/api/attendance/check-in', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ employeeId, checkInLat: lat, checkInLng: lng }),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to check in');
  }
  return response.json();
}

export async function checkOut(attendanceId: string): Promise<AttendanceRecord> {
  const response = await fetch(`/api/attendance/${attendanceId}/check-out`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to check out');
  }
  return response.json();
}

export async function getTodayAttendance(employeeId: string): Promise<AttendanceRecord | null> {
  try {
    const response = await fetch(`/api/attendance/employee/${employeeId}/today`);
    if (!response.ok) return null;
    return response.json();
  } catch {
    return null;
  }
}

export async function getAttendanceForPeriod(startDate: string, endDate: string): Promise<AttendanceRecord[]> {
  const response = await fetch(`/api/attendance?startDate=${startDate}&endDate=${endDate}`);
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to fetch attendance');
  }
  return response.json();
}

export async function updateAttendanceRoute(attendanceId: string, lat: number, lng: number): Promise<void> {
  const response = await fetch(`/api/attendance/${attendanceId}/route`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lat, lng, timestamp: Date.now() }),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to update route');
  }
}

// ============================================================
// AUDIT LOG API
// ============================================================

export interface AuditLogEntry {
  action: string;
  entity: string;
  entityId: string;
  details?: Record<string, any>;
}

export async function logAudit(entry: AuditLogEntry): Promise<void> {
  const response = await fetch('/api/audit-logs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(entry),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to log audit');
  }
}

// ============================================================
// SHOPS API
// ============================================================

export interface ShopData {
  id?: string;
  employeeId: string;
  shopName: string;
  ownerName: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  latitude: number;
  longitude: number;
  selfieWithShopImage?: string;
  status: 'approved' | 'inactive';
  createdAt?: string;
}

export async function getEmployeeShopsToday(employeeId: string): Promise<ShopData[]> {
  const response = await fetch(`/api/shops/employee/${employeeId}/today`);
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to fetch shops');
  }
  return response.json();
}

// ============================================================
// ORDERS API
// ============================================================

export interface OrderData {
  id?: string;
  employeeId: string;
  shopId?: number;
  shopName: string;
  orderTotal: number;
  geoLat?: number;
  geoLng?: number;
  visitSelfieUrl?: string;
  timestamp?: string;
  status: 'pending' | 'approved' | 'rejected';
  items?: Array<{ productName: string; quantity: number; price: number }>;
  distributor?: string;
}

export async function getEmployeeOrdersToday(employeeId: string): Promise<OrderData[]> {
  const response = await fetch(`/api/orders/employee/${employeeId}/today`);
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to fetch orders');
  }
  return response.json();
}

export async function getShops(employeeId?: string, status?: string): Promise<ShopData[]> {
  const params = new URLSearchParams();
  if (employeeId) params.append('employeeId', employeeId);
  if (status) params.append('status', status);
  const response = await fetch(`/api/shops?${params.toString()}`);
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to fetch shops');
  }
  return response.json();
}

export async function getShopById(shopId: string): Promise<ShopData> {
  const response = await fetch(`/api/shops/${shopId}`);
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to fetch shop');
  }
  return response.json();
}

export async function createShop(shopData: Partial<ShopData>): Promise<ShopData> {
  const response = await fetch('/api/shops', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(shopData),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to create shop');
  }
  return response.json();
}

export async function updateShop(shopId: string, updates: Partial<ShopData>): Promise<ShopData> {
  const response = await fetch(`/api/shops/${shopId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to update shop');
  }
  return response.json();
}

export async function getOrders(employeeId?: string, shopId?: string, status?: string): Promise<OrderData[]> {
  const params = new URLSearchParams();
  if (employeeId) params.append('employeeId', employeeId);
  if (shopId) params.append('shopId', shopId);
  if (status) params.append('status', status);
  const response = await fetch(`/api/orders?${params.toString()}`);
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to fetch orders');
  }
  return response.json();
}

export async function updateOrderStatus(orderId: string, status: string): Promise<OrderData> {
  const response = await fetch(`/api/orders/${orderId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to update order status');
  }
  return response.json();
}

export async function updateOrder(orderId: string, updates: Partial<OrderData>): Promise<OrderData> {
  const response = await fetch(`/api/orders/${orderId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to update order');
  }
  return response.json();
}

export async function deleteOrder(orderId: string): Promise<void> {
  const response = await fetch(`/api/orders/${orderId}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to delete order');
  }
}

export async function createOrder(orderData: Partial<OrderData>): Promise<OrderData> {
  const response = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(orderData),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to create order');
  }
  return response.json();
}

export async function getAuditLogs(): Promise<any[]> {
  const response = await fetch('/api/audit-logs');
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to fetch audit logs');
  }
  return response.json();
}

export async function getTodayStats(employeeId: string): Promise<{ visits: number; orders: number; totalAmount: number }> {
  try {
    const [shops, orders] = await Promise.all([
      getEmployeeShopsToday(employeeId),
      getEmployeeOrdersToday(employeeId),
    ]);
    
    let total = 0;
    orders.forEach(o => total += Number(o.orderTotal || 0));

    return {
      visits: shops.length,
      orders: orders.length,
      totalAmount: total,
    };
  } catch (error) {
    console.error('Failed to fetch today stats:', error);
    return { visits: 0, orders: 0, totalAmount: 0 };
  }
}