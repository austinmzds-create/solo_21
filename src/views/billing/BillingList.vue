<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useParkingStore } from '@/stores/parking'
import { getStatusText, getStatusColor, getTypeText, formatAmount, formatDuration } from '@/utils/helpers'
import type { BillingOrder } from '@/types'

const router = useRouter()
const store = useParkingStore()

const searchForm = ref({
  orderNo: '',
  plateNumber: '',
  status: '',
  paymentMethod: '',
  startDate: '',
  endDate: '',
})

const statuses: { label: string; value: BillingOrder['status'] }[] = [
  { label: '待支付', value: 'pending' },
  { label: '已支付', value: 'paid' },
  { label: '已退款', value: 'refunded' },
  { label: '已减免', value: 'exempt' },
]

const paymentMethods: { label: string; value: BillingOrder['paymentMethod'] }[] = [
  { label: '微信支付', value: 'wechat' },
  { label: '支付宝', value: 'alipay' },
  { label: '现金', value: 'cash' },
  { label: '银行卡', value: 'card' },
]

const filteredOrders = computed(() => {
  return store.orders.filter(order => {
    if (searchForm.value.orderNo && !order.orderNo.toLowerCase().includes(searchForm.value.orderNo.toLowerCase())) return false
    if (searchForm.value.plateNumber && !order.plateNumber.includes(searchForm.value.plateNumber)) return false
    if (searchForm.value.status && order.status !== searchForm.value.status) return false
    if (searchForm.value.paymentMethod && order.paymentMethod !== searchForm.value.paymentMethod) return false
    if (searchForm.value.startDate && order.entryTime < searchForm.value.startDate) return false
    if (searchForm.value.endDate && order.entryTime > searchForm.value.endDate + ' 23:59:59') return false
    return true
  })
})

const totalAmount = computed(() => 
  filteredOrders.value.reduce((sum, o) => sum + o.actualAmount, 0)
)

const totalDiscount = computed(() =>
  filteredOrders.value.reduce((sum, o) => sum + o.discountAmount, 0)
)

function resetSearch() {
  searchForm.value = {
    orderNo: '',
    plateNumber: '',
    status: '',
    paymentMethod: '',
    startDate: '',
    endDate: '',
  }
}

function goToDetail(id: string) {
  router.push(`/billing/detail/${id}`)
}

function goToStats() {
  router.push('/billing/stats')
}

function goToSpotDetail(spotId: string) {
  router.push(`/parking/detail/${spotId}`)
}

function goToCouponDetail(couponId?: string) {
  if (couponId) {
    router.push(`/coupon/detail/${couponId}`)
  }
}
</script>

<template>
  <div class="billing-list">
    <el-card class="filter-card">
      <el-form :model="searchForm" inline>
        <el-form-item label="订单号">
          <el-input v-model="searchForm.orderNo" placeholder="订单号" clearable style="width: 160px" />
        </el-form-item>
        <el-form-item label="车牌号">
          <el-input v-model="searchForm.plateNumber" placeholder="车牌号" clearable style="width: 120px" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="全部" clearable style="width: 120px">
            <el-option v-for="s in statuses" :key="s.value" :label="s.label" :value="s.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="支付方式">
          <el-select v-model="searchForm.paymentMethod" placeholder="全部" clearable style="width: 120px">
            <el-option v-for="p in paymentMethods" :key="p.value" :label="p.label" :value="p.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="入场日期">
          <el-date-picker
            v-model="searchForm.startDate"
            type="date"
            placeholder="开始日期"
            style="width: 130px"
          />
          <span style="margin: 0 8px">~</span>
          <el-date-picker
            v-model="searchForm.endDate"
            type="date"
            placeholder="结束日期"
            style="width: 130px"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="() => {}">搜索</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card class="table-card">
      <template #header>
        <div class="card-header">
          <div class="header-left">
            <span>订单列表</span>
            <el-tag type="info" effect="light">共 {{ filteredOrders.length }} 笔</el-tag>
            <el-tag type="success" effect="light">实收: {{ formatAmount(totalAmount) }}</el-tag>
            <el-tag type="warning" effect="light">优惠: {{ formatAmount(totalDiscount) }}</el-tag>
          </div>
          <div class="header-right">
            <el-button type="primary" @click="goToStats">
              <el-icon><DataAnalysis /></el-icon>
              对账统计
            </el-button>
          </div>
        </div>
      </template>

      <el-table :data="filteredOrders" stripe>
        <el-table-column prop="orderNo" label="订单号" width="160" fixed="left" show-overflow-tooltip />
        <el-table-column prop="plateNumber" label="车牌号" width="120">
          <template #default="{ row }">
            <span class="plate">{{ row.plateNumber }}</span>
          </template>
        </el-table-column>
        <el-table-column label="车位" width="100">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="goToSpotDetail(row.spotId)">
              {{ row.spotCode }}
            </el-button>
          </template>
        </el-table-column>
        <el-table-column label="时长" width="100">
          <template #default="{ row }">
            {{ row.duration ? formatDuration(row.duration) : '-' }}
          </template>
        </el-table-column>
        <el-table-column label="应收" width="100">
          <template #default="{ row }">
            {{ formatAmount(row.originalAmount) }}
          </template>
        </el-table-column>
        <el-table-column label="优惠" width="100">
          <template #default="{ row }">
            <span class="discount" v-if="row.discountAmount > 0">
              -{{ formatAmount(row.discountAmount) }}
            </span>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="实收" width="100">
          <template #default="{ row }">
            <span class="actual">{{ formatAmount(row.actualAmount) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="优惠券" width="100">
          <template #default="{ row }">
            <el-button
              v-if="row.couponCode"
              type="primary"
              link
              size="small"
              @click="goToCouponDetail(row.couponId)"
            >
              {{ row.couponCode }}
            </el-button>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="支付方式" width="100">
          <template #default="{ row }">
            {{ row.paymentMethod !== 'none' ? getTypeText(row.paymentMethod, 'payment') : '-' }}
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusColor(row.status, 'order')" size="small">
              {{ getStatusText(row.status, 'order') }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="paidAt" label="支付时间" width="170" show-overflow-tooltip />
        <el-table-column label="操作" width="80" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="goToDetail(row.id)">
              详情
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<style scoped>
.billing-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.filter-card,
.table-card {
  border-radius: 8px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
  font-weight: 500;
}

.header-right {
  display: flex;
  gap: 8px;
}

.plate {
  background: linear-gradient(135deg, #1e88e5, #1565c0);
  color: #fff;
  padding: 2px 8px;
  border-radius: 3px;
  font-size: 12px;
  font-weight: 500;
}

.discount {
  color: #67c23a;
  font-weight: 500;
}

.actual {
  color: #f56c6c;
  font-weight: 600;
}
</style>
