import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import dayjs from 'dayjs'
import type { ParkingSpot, Coupon, CouponRecord, BillingOrder, DailyStats, DashboardData } from '@/types'
import { mockParkingSpots, mockCoupons, mockOrders, mockCouponRecords, mockDailyStats, mockMerchants } from '@/mock/data'
import { generateId, randomPlate, calculateParkingFee } from '@/utils/helpers'

export const useParkingStore = defineStore('parking', () => {
  const parkingSpots = ref<ParkingSpot[]>([...mockParkingSpots])
  const coupons = ref<Coupon[]>([...mockCoupons])
  const orders = ref<BillingOrder[]>([...mockOrders])
  const couponRecords = ref<CouponRecord[]>([...mockCouponRecords])
  const dailyStats = ref<DailyStats[]>([...mockDailyStats])
  const merchants = ref(mockMerchants)

  const totalSpots = computed(() => parkingSpots.value.length)
  const occupiedSpots = computed(() => parkingSpots.value.filter(s => s.status === 'occupied').length)
  const vacantSpots = computed(() => parkingSpots.value.filter(s => s.status === 'vacant').length)
  const maintenanceSpots = computed(() => parkingSpots.value.filter(s => s.status === 'maintenance').length)
  const occupancyRate = computed(() => totalSpots.value > 0 ? Math.round((occupiedSpots.value / totalSpots.value) * 100) : 0)

  const activeCoupons = computed(() => coupons.value.filter(c => c.status === 'active').length)
  const todayOrders = computed(() => {
    const today = dayjs().format('YYYY-MM-DD')
    return orders.value.filter(o => dayjs(o.entryTime).format('YYYY-MM-DD') === today)
  })
  const todayPaidOrders = computed(() => todayOrders.value.filter(o => o.status === 'paid' || o.status === 'exempt'))
  const pendingOrders = computed(() => orders.value.filter(o => o.status === 'pending').length)
  const todayCouponUsed = computed(() => {
    const today = dayjs().format('YYYY-MM-DD')
    return couponRecords.value.filter(r => dayjs(r.usedAt).format('YYYY-MM-DD') === today).length
  })

  const dashboardData = computed<DashboardData>(() => {
    const todayPaid = todayPaidOrders.value
    const todayRevenue = todayPaid.reduce((sum, o) => sum + o.actualAmount, 0)
    const todayDiscount = todayPaid.reduce((sum, o) => sum + o.discountAmount, 0)
    const avgDuration = todayPaid.length > 0 
      ? Math.round(todayPaid.reduce((sum, o) => sum + (o.duration || 0), 0) / todayPaid.length)
      : 0

    return {
      todayEntries: todayOrders.value.length,
      todayExits: todayPaid.length,
      todayRevenue: Math.round(todayRevenue * 100) / 100,
      todayDiscount: Math.round(todayDiscount * 100) / 100,
      occupiedSpots: occupiedSpots.value,
      totalSpots: totalSpots.value,
      vacantSpots: vacantSpots.value,
      activeCoupons: activeCoupons.value,
      todayCouponUsed: todayCouponUsed.value,
      pendingOrders: pendingOrders.value,
      occupancyRate: occupancyRate.value,
      avgDuration,
    }
  })

  function getSpotById(id: string) {
    return parkingSpots.value.find(s => s.id === id)
  }

  function getCouponById(id: string) {
    return coupons.value.find(c => c.id === id)
  }

  function getOrderById(id: string) {
    return orders.value.find(o => o.id === id)
  }

  function getOrdersBySpotId(spotId: string) {
    return orders.value.filter(o => o.spotId === spotId)
  }

  function getCouponRecordsByCouponId(couponId: string) {
    return couponRecords.value.filter(r => r.couponId === couponId)
  }

  function getOrdersByCouponId(couponId: string) {
    return orders.value.filter(o => o.couponId === couponId)
  }

  function updateSpotStatus(spotId: string, status: ParkingSpot['status']) {
    const spot = parkingSpots.value.find(s => s.id === spotId)
    if (spot) {
      spot.status = status
      spot.lastUpdated = dayjs().format('YYYY-MM-DD HH:mm:ss')
      if (status === 'vacant') {
        spot.plateNumber = undefined
        spot.entryTime = undefined
        spot.duration = undefined
      }
    }
  }

  function createCoupon(data: Omit<Coupon, 'id' | 'code' | 'createdAt' | 'usedQuantity'>) {
    const newCoupon: Coupon = {
      ...data,
      id: generateId(),
      code: `YW${Math.random().toString(36).substr(2, 8).toUpperCase()}`,
      usedQuantity: 0,
      createdAt: dayjs().format('YYYY-MM-DD HH:mm:ss'),
    }
    coupons.value.unshift(newCoupon)
    return newCoupon
  }

  function updateCouponStatus(couponId: string, status: Coupon['status']) {
    const coupon = coupons.value.find(c => c.id === couponId)
    if (coupon) {
      coupon.status = status
    }
  }

  function useCoupon(couponId: string, orderId: string, plateNumber: string, originalAmount: number): number {
    const coupon = coupons.value.find(c => c.id === couponId)
    if (!coupon || coupon.status !== 'active' || coupon.usedQuantity >= coupon.totalQuantity) {
      return 0
    }

    let discountAmount = 0
    if (coupon.type === 'discount') {
      discountAmount = Math.min(originalAmount * (1 - coupon.value / 100), coupon.maxDiscount || 999)
    } else if (coupon.type === 'amount') {
      discountAmount = originalAmount >= coupon.minAmount ? coupon.value : 0
    } else if (coupon.type === 'free') {
      discountAmount = Math.min(originalAmount, coupon.value * 5)
    }
    discountAmount = Math.min(Math.round(discountAmount * 100) / 100, originalAmount)

    coupon.usedQuantity++
    
    const order = orders.value.find(o => o.id === orderId)
    if (order) {
      order.couponId = couponId
      order.couponCode = coupon.code
      order.discountAmount = discountAmount
      order.actualAmount = Math.round((order.originalAmount - discountAmount) * 100) / 100
    }

    couponRecords.value.unshift({
      id: generateId(),
      couponId,
      couponCode: coupon.code,
      merchantName: coupon.merchantName,
      plateNumber,
      orderId,
      originalAmount,
      discountAmount,
      usedAt: dayjs().format('YYYY-MM-DD HH:mm:ss'),
      operator: 'system',
    })

    return discountAmount
  }

  function createOrder(spotId: string, plateNumber: string, entryTime: string): BillingOrder {
    const spot = parkingSpots.value.find(s => s.id === spotId)
    const order: BillingOrder = {
      id: generateId(),
      orderNo: `YW${dayjs().format('YYYYMMDD')}${String(orders.value.length + 1).padStart(6, '0')}`,
      plateNumber,
      spotId,
      spotCode: spot?.code || '',
      entryTime,
      originalAmount: 0,
      discountAmount: 0,
      actualAmount: 0,
      paymentMethod: 'none',
      status: 'pending',
      operator: 'admin',
    }
    orders.value.unshift(order)
    return order
  }

  function completeOrder(orderId: string, exitTime: string, paymentMethod: BillingOrder['paymentMethod'], couponId?: string): BillingOrder | undefined {
    const order = orders.value.find(o => o.id === orderId)
    if (!order) return undefined

    const duration = dayjs(exitTime).diff(dayjs(order.entryTime), 'minute')
    const originalAmount = calculateParkingFee(order.entryTime, exitTime)

    order.exitTime = exitTime
    order.duration = duration
    order.originalAmount = originalAmount

    if (couponId) {
      useCoupon(couponId, orderId, order.plateNumber, originalAmount)
    }

    const actualAmount = Math.round((originalAmount - order.discountAmount) * 100) / 100
    order.actualAmount = actualAmount
    order.paymentMethod = paymentMethod
    order.status = actualAmount === 0 ? 'exempt' : 'paid'
    order.paidAt = dayjs().format('YYYY-MM-DD HH:mm:ss')

    updateSpotStatus(order.spotId, 'vacant')

    return order
  }

  function simulateEntry(spotId: string) {
    const spot = parkingSpots.value.find(s => s.id === spotId)
    if (!spot || spot.status !== 'vacant') return

    const plate = randomPlate()
    const entryTime = dayjs().format('YYYY-MM-DD HH:mm:ss')
    
    spot.status = 'occupied'
    spot.plateNumber = plate
    spot.entryTime = entryTime
    spot.lastUpdated = entryTime

    createOrder(spotId, plate, entryTime)
  }

  function simulateExit(spotId: string, couponId?: string) {
    const spot = parkingSpots.value.find(s => s.id === spotId)
    if (!spot || spot.status !== 'occupied') return

    const exitTime = dayjs().format('YYYY-MM-DD HH:mm:ss')
    const pendingOrder = orders.value.find(o => o.spotId === spotId && o.status === 'pending')
    
    if (pendingOrder) {
      completeOrder(pendingOrder.id, exitTime, 'alipay', couponId)
    } else {
      updateSpotStatus(spotId, 'vacant')
    }
  }

  return {
    parkingSpots,
    coupons,
    orders,
    couponRecords,
    dailyStats,
    merchants,
    totalSpots,
    occupiedSpots,
    vacantSpots,
    maintenanceSpots,
    occupancyRate,
    activeCoupons,
    todayOrders,
    todayPaidOrders,
    pendingOrders,
    todayCouponUsed,
    dashboardData,
    getSpotById,
    getCouponById,
    getOrderById,
    getOrdersBySpotId,
    getCouponRecordsByCouponId,
    getOrdersByCouponId,
    updateSpotStatus,
    createCoupon,
    updateCouponStatus,
    useCoupon,
    createOrder,
    completeOrder,
    simulateEntry,
    simulateExit,
  }
})
