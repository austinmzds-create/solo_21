import dayjs from 'dayjs'
import type { ParkingSpot, Coupon, CouponRecord, BillingOrder, DailyStats } from '@/types'
import { randomPlate, calculateParkingFee } from '@/utils/helpers'

const areas = ['A区', 'B区', 'C区', 'D区', 'E区']
const spotTypes: ParkingSpot['type'][] = ['standard', 'reserved', 'disabled', 'charging']
const spotStatuses: ParkingSpot['status'][] = ['vacant', 'occupied', 'occupied', 'occupied', 'vacant', 'maintenance']

function generateParkingSpots(): ParkingSpot[] {
  const spots: ParkingSpot[] = []
  let id = 1
  for (let floor = 1; floor <= 3; floor++) {
    for (const area of areas) {
      for (let i = 1; i <= 20; i++) {
        const status = spotStatuses[Math.floor(Math.random() * spotStatuses.length)]
        const type = spotTypes[Math.floor(Math.random() * spotTypes.length)]
        const spot: ParkingSpot = {
          id: `spot-${id}`,
          code: `${area.replace('区', '')}${floor}-${String(i).padStart(3, '0')}`,
          area,
          floor,
          type,
          status,
          lastUpdated: dayjs().subtract(Math.random() * 30, 'minute').format('YYYY-MM-DD HH:mm:ss'),
        }
        if (status === 'occupied') {
          const entryTime = dayjs().subtract(Math.random() * 180 + 10, 'minute')
          spot.plateNumber = randomPlate()
          spot.entryTime = entryTime.format('YYYY-MM-DD HH:mm:ss')
          spot.duration = dayjs().diff(entryTime, 'minute')
        }
        spots.push(spot)
        id++
      }
    }
  }
  return spots
}

const merchants = [
  { id: 'm1', name: '万达广场' },
  { id: 'm2', name: '永辉超市' },
  { id: 'm3', name: '海底捞火锅' },
  { id: 'm4', name: '星巴克咖啡' },
  { id: 'm5', name: '优衣库' },
  { id: 'm6', name: '万达影城' },
  { id: 'm7', name: '小米之家' },
  { id: 'm8', name: '华为体验店' },
]

const couponTypes: Coupon['type'][] = ['discount', 'amount', 'free']

function generateCoupons(): Coupon[] {
  const coupons: Coupon[] = []
  for (let i = 0; i < 24; i++) {
    const merchant = merchants[Math.floor(Math.random() * merchants.length)]
    const type = couponTypes[Math.floor(Math.random() * couponTypes.length)]
    const totalQuantity = Math.floor(Math.random() * 500) + 100
    const usedQuantity = Math.floor(Math.random() * totalQuantity * 0.7)
    const now = dayjs()
    const validFrom = now.subtract(Math.random() * 30, 'day').format('YYYY-MM-DD')
    const validTo = now.add(Math.random() * 60 + 10, 'day').format('YYYY-MM-DD')
    
    let status: Coupon['status'] = 'active'
    if (Math.random() > 0.8) status = 'inactive'
    if (dayjs(validTo).isBefore(now)) status = 'expired'
    
    let value = 0
    let minAmount = 0
    let maxDiscount: number | undefined
    
    if (type === 'discount') {
      value = [8, 85, 9, 95][Math.floor(Math.random() * 4)]
      minAmount = Math.floor(Math.random() * 50) + 10
      maxDiscount = Math.floor(Math.random() * 30) + 20
    } else if (type === 'amount') {
      value = [10, 20, 30, 50][Math.floor(Math.random() * 4)]
      minAmount = value * 2
    } else {
      value = Math.floor(Math.random() * 4) + 1
      minAmount = 0
    }
    
    coupons.push({
      id: `coupon-${i + 1}`,
      code: `YW${Math.random().toString(36).substr(2, 8).toUpperCase()}`,
      merchantId: merchant.id,
      merchantName: merchant.name,
      type,
      value,
      minAmount,
      maxDiscount,
      totalQuantity,
      usedQuantity,
      status,
      validFrom,
      validTo,
      createdAt: now.subtract(Math.random() * 60, 'day').format('YYYY-MM-DD HH:mm:ss'),
      description: type === 'free' ? `免费停车${value}小时` : undefined,
    })
  }
  return coupons
}

function generateOrders(spots: ParkingSpot[], coupons: Coupon[]): BillingOrder[] {
  const orders: BillingOrder[] = []
  const paymentMethods: BillingOrder['paymentMethod'][] = ['wechat', 'alipay', 'cash', 'card']
  const occupiedSpots = spots.filter(s => s.status === 'occupied')
  
  for (let i = 0; i < 80; i++) {
    const spot = occupiedSpots[Math.floor(Math.random() * occupiedSpots.length)]
    const entryTime = dayjs().subtract(Math.random() * 360 + 30, 'minute')
    const exitTime = entryTime.add(Math.random() * 180 + 15, 'minute')
    const duration = exitTime.diff(entryTime, 'minute')
    const originalAmount = calculateParkingFee(entryTime.format('YYYY-MM-DD HH:mm:ss'), exitTime.format('YYYY-MM-DD HH:mm:ss'))
    
    let discountAmount = 0
    let couponId: string | undefined
    let couponCode: string | undefined
    
    if (Math.random() > 0.6) {
      const activeCoupons = coupons.filter(c => c.status === 'active' && c.usedQuantity < c.totalQuantity)
      if (activeCoupons.length > 0) {
        const coupon = activeCoupons[Math.floor(Math.random() * activeCoupons.length)]
        couponId = coupon.id
        couponCode = coupon.code
        
        if (coupon.type === 'discount') {
          discountAmount = Math.min(originalAmount * (1 - coupon.value / 100), coupon.maxDiscount || 999)
        } else if (coupon.type === 'amount') {
          discountAmount = originalAmount >= coupon.minAmount ? coupon.value : 0
        } else if (coupon.type === 'free') {
          const freeMinutes = coupon.value * 60
          const paidMinutes = Math.max(0, duration - freeMinutes - 30)
          const freeAmount = originalAmount
          discountAmount = Math.min(freeAmount, Math.ceil(paidMinutes / 60) * 5)
        }
        discountAmount = Math.min(discountAmount, originalAmount)
      }
    }
    
    const actualAmount = Math.max(0, originalAmount - discountAmount)
    const status = actualAmount === 0 ? 'exempt' : (Math.random() > 0.1 ? 'paid' : (Math.random() > 0.5 ? 'pending' : 'refunded'))
    
    orders.push({
      id: `order-${i + 1}`,
      orderNo: `YW${dayjs().format('YYYYMMDD')}${String(i + 1).padStart(6, '0')}`,
      plateNumber: spot.plateNumber || randomPlate(),
      spotId: spot.id,
      spotCode: spot.code,
      entryTime: entryTime.format('YYYY-MM-DD HH:mm:ss'),
      exitTime: exitTime.format('YYYY-MM-DD HH:mm:ss'),
      duration,
      originalAmount,
      discountAmount: Math.round(discountAmount * 100) / 100,
      couponId,
      couponCode,
      actualAmount: Math.round(actualAmount * 100) / 100,
      paymentMethod: status === 'paid' ? paymentMethods[Math.floor(Math.random() * paymentMethods.length)] : 'none',
      status,
      paidAt: status === 'paid' || status === 'exempt' ? exitTime.add(Math.random() * 5, 'minute').format('YYYY-MM-DD HH:mm:ss') : undefined,
      operator: ['admin', 'manager', 'operator'][Math.floor(Math.random() * 3)],
    })
  }
  
  return orders.sort((a, b) => dayjs(b.entryTime).valueOf() - dayjs(a.entryTime).valueOf())
}

function generateCouponRecords(orders: BillingOrder[], coupons: Coupon[]): CouponRecord[] {
  const records: CouponRecord[] = []
  orders.filter(o => o.couponId).forEach((order, idx) => {
    const coupon = coupons.find(c => c.id === order.couponId)
    if (coupon) {
      records.push({
        id: `record-${idx + 1}`,
        couponId: coupon.id,
        couponCode: coupon.code,
        merchantName: coupon.merchantName,
        plateNumber: order.plateNumber,
        orderId: order.id,
        originalAmount: order.originalAmount,
        discountAmount: order.discountAmount,
        usedAt: order.paidAt || order.exitTime || dayjs().format('YYYY-MM-DD HH:mm:ss'),
        operator: order.operator || 'system',
      })
    }
  })
  return records
}

function generateDailyStats(): DailyStats[] {
  const stats: DailyStats[] = []
  for (let i = 29; i >= 0; i--) {
    const date = dayjs().subtract(i, 'day')
    const isWeekend = date.day() === 0 || date.day() === 6
    const base = isWeekend ? 1.3 : 1
    
    stats.push({
      date: date.format('YYYY-MM-DD'),
      totalEntries: Math.floor((Math.random() * 200 + 400) * base),
      totalExits: Math.floor((Math.random() * 200 + 380) * base),
      totalRevenue: Math.floor((Math.random() * 2000 + 8000) * base),
      discountAmount: Math.floor((Math.random() * 500 + 1000) * base),
      avgParkingDuration: Math.floor(Math.random() * 60 + 45),
      peakHourEntries: Math.floor((Math.random() * 30 + 50) * base),
    })
  }
  return stats
}

export const mockParkingSpots = generateParkingSpots()
export const mockCoupons = generateCoupons()
export const mockOrders = generateOrders(mockParkingSpots, mockCoupons)
export const mockCouponRecords = generateCouponRecords(mockOrders, mockCoupons)
export const mockDailyStats = generateDailyStats()
export const mockMerchants = merchants
