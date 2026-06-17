<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useParkingStore } from '@/stores/parking'
import { getStatusText, getStatusColor, getTypeText, formatAmount, formatDuration } from '@/utils/helpers'
import type { Coupon } from '@/types'

const route = useRoute()
const router = useRouter()
const store = useParkingStore()

const couponId = computed(() => route.params.id as string)
const coupon = computed(() => store.getCouponById(couponId.value))
const couponRecords = computed(() => store.getCouponRecordsByCouponId(couponId.value))
const couponOrders = computed(() => store.getOrdersByCouponId(couponId.value))

function goBack() {
  router.push('/coupon/list')
}

function goToStats() {
  router.push('/coupon/stats')
}

function goToOrderDetail(orderId: string) {
  router.push(`/billing/detail/${orderId}`)
}

function getCouponValueText(c: Coupon): string {
  if (c.type === 'discount') {
    return `${c.value / 10}折`
  } else if (c.type === 'amount') {
    return `减${c.value}元`
  } else {
    return `免费${c.value}小时`
  }
}

const totalDiscount = computed(() => 
  couponRecords.value.reduce((sum, r) => sum + r.discountAmount, 0)
)
</script>

<template>
  <div class="coupon-detail" v-if="coupon">
    <el-card class="info-card">
      <template #header>
        <div class="card-header">
          <div class="header-left">
            <el-button type="primary" link @click="goBack">
              <el-icon><ArrowLeft /></el-icon>
              返回列表
            </el-button>
            <span class="title">减免券详情</span>
          </div>
          <div class="header-right">
            <el-button type="primary" @click="goToStats">
              <el-icon><DataAnalysis /></el-icon>
              使用统计
            </el-button>
          </div>
        </div>
      </template>

      <div class="coupon-card">
        <div class="coupon-left">
          <div class="coupon-type">{{ getTypeText(coupon.type, 'coupon') }}</div>
          <div class="coupon-value">{{ getCouponValueText(coupon) }}</div>
          <div class="coupon-condition">
            {{ coupon.minAmount > 0 ? `满${coupon.minAmount}元可用` : '无门槛使用' }}
          </div>
        </div>
        <div class="coupon-divider">
          <div class="coupon-circle top"></div>
          <div class="coupon-dashed"></div>
          <div class="coupon-circle bottom"></div>
        </div>
        <div class="coupon-right">
          <div class="coupon-merchant">{{ coupon.merchantName }}</div>
          <div class="coupon-code">券码: {{ coupon.code }}</div>
          <el-tag :type="getStatusColor(coupon.status, 'coupon')" size="large">
            {{ getStatusText(coupon.status, 'coupon') }}
          </el-tag>
        </div>
      </div>

      <el-descriptions :column="2" border class="detail-desc">
        <el-descriptions-item label="创建时间">{{ coupon.createdAt }}</el-descriptions-item>
        <el-descriptions-item label="有效期">{{ coupon.validFrom }} ~ {{ coupon.validTo }}</el-descriptions-item>
        <el-descriptions-item label="发放数量">{{ coupon.totalQuantity }} 张</el-descriptions-item>
        <el-descriptions-item label="已使用">{{ coupon.usedQuantity }} 张</el-descriptions-item>
        <el-descriptions-item label="剩余数量">
          <span class="highlight">{{ coupon.totalQuantity - coupon.usedQuantity }} 张</span>
        </el-descriptions-item>
        <el-descriptions-item label="使用率">
          <el-progress 
            :percentage="Math.round((coupon.usedQuantity / coupon.totalQuantity) * 100)" 
            :stroke-width="10"
          />
        </el-descriptions-item>
        <el-descriptions-item label="累计优惠">
          <span class="discount">-{{ formatAmount(totalDiscount) }}</span>
        </el-descriptions-item>
        <el-descriptions-item label="使用次数">{{ couponRecords.length }} 次</el-descriptions-item>
      </el-descriptions>
    </el-card>

    <el-card class="records-card">
      <template #header>
        <div class="card-header">
          <span class="title">使用记录</span>
          <el-tag type="info" effect="light">共 {{ couponRecords.length }} 条记录</el-tag>
        </div>
      </template>

      <el-table :data="couponRecords" stripe empty-text="暂无使用记录">
        <el-table-column prop="usedAt" label="使用时间" width="170" />
        <el-table-column prop="plateNumber" label="车牌号" width="120" />
        <el-table-column prop="originalAmount" label="原金额" width="100">
          <template #default="{ row }">
            {{ formatAmount(row.originalAmount) }}
          </template>
        </el-table-column>
        <el-table-column prop="discountAmount" label="优惠金额" width="100">
          <template #default="{ row }">
            <span class="discount">-{{ formatAmount(row.discountAmount) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="operator" label="操作人" width="100" />
        <el-table-column label="关联订单" width="100">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="goToOrderDetail(row.orderId)">
              查看订单
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-card class="orders-card">
      <template #header>
        <div class="card-header">
          <span class="title">关联订单</span>
          <el-tag type="info" effect="light">共 {{ couponOrders.length }} 笔订单</el-tag>
        </div>
      </template>

      <el-table :data="couponOrders" stripe empty-text="暂无关联订单">
        <el-table-column prop="orderNo" label="订单号" width="160" show-overflow-tooltip />
        <el-table-column prop="plateNumber" label="车牌号" width="120" />
        <el-table-column prop="spotCode" label="车位" width="100" />
        <el-table-column label="停车时长" width="100">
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
            <span class="discount">-{{ formatAmount(row.discountAmount) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="实收" width="100">
          <template #default="{ row }">
            <span class="actual">{{ formatAmount(row.actualAmount) }}</span>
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

  <el-empty v-else description="未找到减免券信息">
    <el-button type="primary" @click="goBack">返回列表</el-button>
  </el-empty>
</template>

<style scoped>
.coupon-detail {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.info-card,
.records-card,
.orders-card {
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

.coupon-card {
  display: flex;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 12px;
  padding: 24px;
  margin-bottom: 20px;
  color: #fff;
  position: relative;
  overflow: hidden;
}

.coupon-card::before {
  content: '';
  position: absolute;
  top: -50%;
  right: -20%;
  width: 300px;
  height: 300px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 50%;
}

.coupon-left {
  flex: 1;
  position: relative;
  z-index: 1;
}

.coupon-type {
  font-size: 14px;
  opacity: 0.9;
  margin-bottom: 8px;
}

.coupon-value {
  font-size: 42px;
  font-weight: 700;
  line-height: 1.2;
  margin-bottom: 8px;
}

.coupon-condition {
  font-size: 13px;
  opacity: 0.85;
}

.coupon-divider {
  width: 40px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  margin: 0 16px;
  position: relative;
  z-index: 1;
}

.coupon-circle {
  width: 24px;
  height: 24px;
  background: #f0f2f5;
  border-radius: 50%;
}

.coupon-circle.top {
  margin-bottom: auto;
  margin-top: -24px;
}

.coupon-circle.bottom {
  margin-top: auto;
  margin-bottom: -24px;
}

.coupon-dashed {
  flex: 1;
  width: 2px;
  border-left: 2px dashed rgba(255, 255, 255, 0.5);
}

.coupon-right {
  width: 180px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  gap: 12px;
  position: relative;
  z-index: 1;
}

.coupon-merchant {
  font-size: 18px;
  font-weight: 600;
}

.coupon-code {
  font-size: 13px;
  opacity: 0.9;
  font-family: monospace;
}

.detail-desc {
  margin-top: 20px;
}

.highlight {
  color: #67c23a;
  font-weight: 600;
}

.discount {
  color: #67c23a;
  font-weight: 600;
}

.actual {
  color: #f56c6c;
  font-weight: 600;
}
</style>
