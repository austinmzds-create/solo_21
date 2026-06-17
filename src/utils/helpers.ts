import dayjs from 'dayjs'

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2)
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) {
    return `${minutes}分钟`
  }
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  return mins > 0 ? `${hours}小时${mins}分钟` : `${hours}小时`
}

export function formatAmount(amount: number): string {
  return `¥${amount.toFixed(2)}`
}

export function getStatusText(status: string, type: 'parking' | 'coupon' | 'order'): string {
  const maps = {
    parking: {
      vacant: '空闲',
      occupied: '已占用',
      reserved: '已预约',
      maintenance: '维护中',
    },
    coupon: {
      active: '生效中',
      inactive: '未启用',
      expired: '已过期',
    },
    order: {
      pending: '待支付',
      paid: '已支付',
      refunded: '已退款',
      exempt: '已减免',
    },
  }
  return maps[type][status as keyof typeof maps[typeof type]] || status
}

export function getStatusColor(status: string, type: 'parking' | 'coupon' | 'order'): string {
  const maps = {
    parking: {
      vacant: 'success',
      occupied: 'danger',
      reserved: 'warning',
      maintenance: 'info',
    },
    coupon: {
      active: 'success',
      inactive: 'info',
      expired: 'danger',
    },
    order: {
      pending: 'warning',
      paid: 'success',
      refunded: 'info',
      exempt: 'primary',
    },
  }
  return maps[type][status as keyof typeof maps[typeof type]] || ''
}

export function getTypeText(type: string, category: 'spot' | 'coupon' | 'payment'): string {
  const maps = {
    spot: {
      standard: '标准车位',
      reserved: '预留车位',
      disabled: '无障碍车位',
      charging: '充电车位',
    },
    coupon: {
      discount: '折扣券',
      amount: '满减券',
      free: '免费券',
    },
    payment: {
      wechat: '微信支付',
      alipay: '支付宝',
      cash: '现金',
      card: '银行卡',
      none: '未支付',
    },
  }
  return maps[category][type as keyof typeof maps[typeof category]] || type
}

export function calculateParkingFee(entryTime: string, exitTime?: string): number {
  const entry = dayjs(entryTime)
  const exit = exitTime ? dayjs(exitTime) : dayjs()
  const minutes = exit.diff(entry, 'minute')
  if (minutes <= 30) return 0
  const hours = Math.ceil((minutes - 30) / 60)
  return Math.min(hours * 5, 60)
}

export function randomPlate(): string {
  const provinces = ['京', '沪', '粤', '浙', '苏', '川', '鄂', '豫', '鲁', '闽']
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
  const province = provinces[Math.floor(Math.random() * provinces.length)]
  const letter = letters[Math.floor(Math.random() * letters.length)]
  const numbers = Math.floor(Math.random() * 100000).toString().padStart(5, '0')
  return `${province}${letter}${numbers}`
}
