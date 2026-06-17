<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useParkingStore } from '@/stores/parking'
import { getStatusText, getStatusColor, getTypeText, formatDuration, formatAmount } from '@/utils/helpers'

const route = useRoute()
const router = useRouter()
const store = useParkingStore()

const spotId = computed(() => route.params.id as string)
const spot = computed(() => store.getSpotById(spotId.value))
const spotOrders = computed(() => store.getOrdersBySpotId(spotId.value))

function goBack() {
  router.push('/parking/list')
}

function goToStats() {
  router.push('/parking/stats')
}

function goToOrderDetail(orderId: string) {
  router.push(`/billing/detail/${orderId}`)
}

function handleSimulateEntry() {
  if (spot.value) {
    store.simulateEntry(spot.value.id)
  }
}

function handleSimulateExit() {
  if (spot.value) {
    store.simulateExit(spot.value.id)
  }
}

function handleSetMaintenance() {
  if (spot.value) {
    store.updateSpotStatus(spot.value.id, 'maintenance')
  }
}

function handleRelease() {
  if (spot.value) {
    store.updateSpotStatus(spot.value.id, 'vacant')
  }
}
</script>

<template>
  <div class="parking-detail" v-if="spot">
    <el-card class="info-card">
      <template #header>
        <div class="card-header">
          <div class="header-left">
            <el-button type="primary" link @click="goBack">
              <el-icon><ArrowLeft /></el-icon>
              返回列表
            </el-button>
            <span class="title">车位详情 - {{ spot.code }}</span>
          </div>
          <div class="header-right">
            <el-button type="primary" @click="goToStats">
              <el-icon><DataAnalysis /></el-icon>
              查看统计
            </el-button>
          </div>
        </div>
      </template>

      <el-descriptions :column="3" border>
        <el-descriptions-item label="车位编号">
          <span class="highlight">{{ spot.code }}</span>
        </el-descriptions-item>
        <el-descriptions-item label="所在区域">{{ spot.area }}</el-descriptions-item>
        <el-descriptions-item label="所在楼层">B{{ spot.floor }}层</el-descriptions-item>
        <el-descriptions-item label="车位类型">
          <el-tag size="small">{{ getTypeText(spot.type, 'spot') }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="当前状态">
          <el-tag :type="getStatusColor(spot.status, 'parking')" size="small">
            {{ getStatusText(spot.status, 'parking') }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="最后更新">{{ spot.lastUpdated }}</el-descriptions-item>
        <el-descriptions-item v-if="spot.plateNumber" label="当前车辆">
          <span class="plate">{{ spot.plateNumber }}</span>
        </el-descriptions-item>
        <el-descriptions-item v-if="spot.entryTime" label="入场时间">
          {{ spot.entryTime }}
        </el-descriptions-item>
        <el-descriptions-item v-if="spot.duration" label="已停时长">
          <span class="duration">{{ formatDuration(spot.duration) }}</span>
        </el-descriptions-item>
      </el-descriptions>

      <div class="action-bar">
        <el-button
          v-if="spot.status === 'vacant'"
          type="success"
          @click="handleSimulateEntry"
        >
          <el-icon><Right /></el-icon>
          模拟车辆入场
        </el-button>
        <el-button
          v-if="spot.status === 'occupied'"
          type="warning"
          @click="handleSimulateExit"
        >
          <el-icon><Left /></el-icon>
          模拟车辆出场
        </el-button>
        <el-button
          v-if="spot.status !== 'maintenance'"
          type="info"
          @click="handleSetMaintenance"
        >
          <el-icon><Setting /></el-icon>
          设为维护中
        </el-button>
        <el-button
          v-if="spot.status === 'maintenance'"
          type="success"
          @click="handleRelease"
        >
          <el-icon><Check /></el-icon>
          解除维护
        </el-button>
      </div>
    </el-card>

    <el-card class="orders-card">
      <template #header>
        <div class="card-header">
          <span class="title">历史订单</span>
          <el-tag type="info" effect="light">共 {{ spotOrders.length }} 条记录</el-tag>
        </div>
      </template>

      <el-table :data="spotOrders" stripe empty-text="暂无历史订单">
        <el-table-column prop="orderNo" label="订单号" width="160" show-overflow-tooltip />
        <el-table-column prop="plateNumber" label="车牌号" width="120" />
        <el-table-column prop="entryTime" label="入场时间" show-overflow-tooltip />
        <el-table-column prop="exitTime" label="出场时间" show-overflow-tooltip />
        <el-table-column label="停车时长" width="100">
          <template #default="{ row }">
            {{ row.duration ? formatDuration(row.duration) : '-' }}
          </template>
        </el-table-column>
        <el-table-column label="应收金额" width="100">
          <template #default="{ row }">
            <span class="amount">{{ formatAmount(row.originalAmount) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="优惠金额" width="100">
          <template #default="{ row }">
            <span class="discount">-{{ formatAmount(row.discountAmount) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="实收金额" width="100">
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

  <el-empty v-else description="未找到车位信息">
    <el-button type="primary" @click="goBack">返回列表</el-button>
  </el-empty>
</template>

<style scoped>
.parking-detail {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.info-card,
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

.duration {
  color: #e6a23c;
  font-weight: 600;
}

.action-bar {
  margin-top: 20px;
  display: flex;
  gap: 12px;
  justify-content: center;
}

.amount {
  color: #606266;
}

.discount {
  color: #67c23a;
}

.actual {
  color: #f56c6c;
  font-weight: 600;
}
</style>
