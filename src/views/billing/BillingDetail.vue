<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useParkingStore } from '@/stores/parking'
import { getStatusText, getStatusColor, getTypeText, formatAmount, formatDuration } from '@/utils/helpers'

const route = useRoute()
const router = useRouter()
const store = useParkingStore()

const orderId = computed(() => route.params.id as string)
const order = computed(() => store.getOrderById(orderId.value))
const spot = computed(() => order.value ? store.getSpotById(order.value.spotId) : null)
const coupon = computed(() => order.value?.couponId ? store.getCouponById(order.value.couponId) : null)
const spotOrders = computed(() => order.value ? store.getOrdersBySpotId(order.value.spotId).filter(o => o.id !== order.value!.id).slice(0, 5) : [])

function goBack() {
  router.push('/billing/list')
}

function goToStats() {
  router.push('/billing/stats')
}

function goToSpotDetail() {
  if (order.value) {
    router.push(`/parking/detail/${order.value.spotId}`)
  }
}

function goToCouponDetail() {
  if (order.value?.couponId) {
    router.push(`/coupon/detail/${order.value.couponId}`)
  }
}

function goToOrderDetail(id: string) {
  router.push(`/billing/detail/${id}`)
}
</script>

<template>
  <div class="billing-detail" v-if="order">
    <el-card class="info-card">
      <template #header>
        <div class="card-header">
          <div class="header-left">
            <el-button type="primary" link @click="goBack">
              <el-icon><ArrowLeft /></el-icon>
              返回列表
            </el-button>
            <span class="title">订单详情</span>
            <el-tag :type="getStatusColor(order.status, 'order')" size="large">
              {{ getStatusText(order.status, 'order') }}
            </el-tag>
          </div>
          <div class="header-right">
            <el-button type="primary" @click="goToStats">
              <el-icon><DataAnalysis /></el-icon>
              对账统计
            </el-button>
          </div>
        </div>
      </template>

      <el-descriptions :column="2" border>
        <el-descriptions-item label="订单号" span="2">
          <span class="highlight">{{ order.orderNo }}</span>
        </el-descriptions-item>
        <el-descriptions-item label="车牌号">
          <span class="plate">{{ order.plateNumber }}</span>
        </el-descriptions-item>
        <el-descriptions-item label="车位">
          <el-button type="primary" link @click="goToSpotDetail">
            {{ order.spotCode }}
          </el-button>
          <span v-if="spot" class="spot-area">
            ({{ spot.area }} B{{ spot.floor }}层)
          </span>
        </el-descriptions-item>
        <el-descriptions-item label="入场时间">{{ order.entryTime }}</el-descriptions-item>
        <el-descriptions-item label="出场时间">{{ order.exitTime || '-' }}</el-descriptions-item>
        <el-descriptions-item label="停车时长">
          <span class="duration">{{ order.duration ? formatDuration(order.duration) : '-' }}</span>
        </el-descriptions-item>
        <el-descriptions-item label="支付方式">
          {{ order.paymentMethod !== 'none' ? getTypeText(order.paymentMethod, 'payment') : '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="支付时间">{{ order.paidAt || '-' }}</el-descriptions-item>
        <el-descriptions-item label="操作人">{{ order.operator || '-' }}</el-descriptions-item>
        <el-descriptions-item label="优惠券" v-if="order.couponCode">
          <el-button type="primary" link @click="goToCouponDetail">
            {{ order.couponCode }}
          </el-button>
          <span v-if="coupon" class="coupon-info">
            ({{ coupon.merchantName }})
          </span>
        </el-descriptions-item>
      </el-descriptions>

      <div class="fee-section">
        <div class="fee-row">
          <span class="fee-label">应收金额</span>
          <span class="fee-value">{{ formatAmount(order.originalAmount) }}</span>
        </div>
        <div class="fee-row" v-if="order.discountAmount > 0">
          <span class="fee-label">优惠减免</span>
          <span class="fee-value discount">-{{ formatAmount(order.discountAmount) }}</span>
        </div>
        <div class="fee-row total">
          <span class="fee-label">实收金额</span>
          <span class="fee-value actual">{{ formatAmount(order.actualAmount) }}</span>
        </div>
      </div>
    </el-card>

    <el-card v-if="coupon" class="coupon-card">
      <template #header>
        <span class="card-title">使用的优惠券</span>
      </template>
      <div class="coupon-preview" @click="goToCouponDetail">
        <div class="coupon-left">
          <div class="coupon-type">{{ getTypeText(coupon.type, 'coupon') }}</div>
          <div class="coupon-merchant">{{ coupon.merchantName }}</div>
          <div class="coupon-code">券码: {{ coupon.code }}</div>
        </div>
        <div class="coupon-right">
          <div class="coupon-amount">
            -{{ formatAmount(order.discountAmount) }}
          </div>
        </div>
        <el-icon class="coupon-arrow"><ArrowRight /></el-icon>
      </div>
    </el-card>

    <el-card class="spot-history-card">
      <template #header>
        <div class="card-header">
          <span class="card-title">该车位历史订单</span>
          <el-button type="primary" link @click="goToSpotDetail">
            查看车位详情
          </el-button>
        </div>
      </template>
      <el-table :data="spotOrders" stripe empty-text="暂无历史订单">
        <el-table-column prop="orderNo" label="订单号" show-overflow-tooltip />
        <el-table-column prop="plateNumber" label="车牌号" width="120" />
        <el-table-column label="时长" width="100">
          <template #default="{ row }">
            {{ row.duration ? formatDuration(row.duration) : '-' }}
          </template>
        </el-table-column>
        <el-table-column label="金额" width="100">
          <template #default="{ row }">
            <span class="amount">{{ formatAmount(row.actualAmount) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusColor(row.status, 'order')" size="small">
              {{ getStatusText(row.status, 'order') }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="80">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="goToOrderDetail(row.id)">
              详情
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>

  <el-empty v-else description="未找到订单信息">
    <el-button type="primary" @click="goBack">返回列表</el-button>
  </el-empty>
</template>

<style scoped>
.billing-detail {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.info-card,
.coupon-card,
.spot-history-card {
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
  gap: 16px;
}

.title {
  font-weight: 500;
  font-size: 16px;
}

.card-title {
  font-weight: 500;
}

.highlight {
  font-weight: 600;
  color: #409eff;
  font-size: 16px;
}

.plate {
  background: linear-gradient(135deg, #1e88e5, #1565c0);
  color: #fff;
  padding: 4px 12px;
  border-radius: 4px;
  font-weight: 600;
  letter-spacing: 2px;
}

.spot-area {
  color: #909399;
  font-size: 13px;
  margin-left: 8px;
}

.duration {
  color: #e6a23c;
  font-weight: 600;
}

.coupon-info {
  color: #909399;
  font-size: 13px;
  margin-left: 8px;
}

.fee-section {
  margin-top: 24px;
  padding: 20px;
  background: #f5f7fa;
  border-radius: 8px;
}

.fee-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
}

.fee-row.total {
  border-top: 2px dashed #e4e7ed;
  margin-top: 8px;
  padding-top: 16px;
}

.fee-label {
  font-size: 14px;
  color: #606266;
}

.fee-value {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
}

.fee-value.discount {
  color: #67c23a;
}

.fee-value.actual {
  color: #f56c6c;
  font-size: 24px;
}

.coupon-preview {
  display: flex;
  align-items: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 12px;
  padding: 20px;
  color: #fff;
  cursor: pointer;
  transition: transform 0.2s;
  position: relative;
}

.coupon-preview:hover {
  transform: translateX(4px);
}

.coupon-left {
  flex: 1;
}

.coupon-type {
  font-size: 13px;
  opacity: 0.9;
  margin-bottom: 6px;
}

.coupon-merchant {
  font-size: 18px;
  font-weight: 600;
  margin-bottom: 4px;
}

.coupon-code {
  font-size: 12px;
  opacity: 0.85;
  font-family: monospace;
}

.coupon-right {
  padding: 0 20px;
}

.coupon-amount {
  font-size: 28px;
  font-weight: 700;
}

.coupon-arrow {
  opacity: 0.7;
}

.amount {
  color: #f56c6c;
  font-weight: 600;
}
</style>
