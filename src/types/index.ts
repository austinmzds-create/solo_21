export interface ParkingSpot {
  id: string
  code: string
  area: string
  floor: number
  type: 'standard' | 'reserved' | 'disabled' | 'charging'
  status: 'vacant' | 'occupied' | 'reserved' | 'maintenance'
  plateNumber?: string
  entryTime?: string
  duration?: number
  lastUpdated: string
}

export interface Coupon {
  id: string
  code: string
  merchantId: string
  merchantName: string
  type: 'discount' | 'amount' | 'free'
  value: number
  minAmount: number
  maxDiscount?: number
  totalQuantity: number
  usedQuantity: number
  status: 'active' | 'inactive' | 'expired'
  validFrom: string
  validTo: string
  createdAt: string
  description?: string
}

export interface CouponRecord {
  id: string
  couponId: string
  couponCode: string
  merchantName: string
  plateNumber: string
  orderId: string
  originalAmount: number
  discountAmount: number
  usedAt: string
  operator: string
}

export interface BillingOrder {
  id: string
  orderNo: string
  plateNumber: string
  spotId: string
  spotCode: string
  entryTime: string
  exitTime?: string
  duration?: number
  originalAmount: number
  discountAmount: number
  couponId?: string
  couponCode?: string
  actualAmount: number
  paymentMethod: 'wechat' | 'alipay' | 'cash' | 'card' | 'none'
  status: 'pending' | 'paid' | 'refunded' | 'exempt'
  paidAt?: string
  operator?: string
}

export interface DailyStats {
  date: string
  totalEntries: number
  totalExits: number
  totalRevenue: number
  discountAmount: number
  avgParkingDuration: number
  peakHourEntries: number
}

export interface DashboardData {
  todayEntries: number
  todayExits: number
  todayRevenue: number
  todayDiscount: number
  occupiedSpots: number
  totalSpots: number
  vacantSpots: number
  activeCoupons: number
  todayCouponUsed: number
  pendingOrders: number
  occupancyRate: number
  avgDuration: number
}
