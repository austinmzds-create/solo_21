<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useParkingStore } from '@/stores/parking'
import { formatAmount, formatDuration } from '@/utils/helpers'
import Chart from '@/components/Chart.vue'
import type { EChartsOption } from 'echarts'

const router = useRouter()
const store = useParkingStore()

const statsCards = computed(() => [
  {
    title: '今日入场',
    value: store.dashboardData.todayEntries,
    icon: 'Right',
    color: '#409eff',
    bgColor: '#ecf5ff',
    link: '/parking/list',
  },
  {
    title: '今日出场',
    value: store.dashboardData.todayExits,
    icon: 'Left',
    color: '#67c23a',
    bgColor: '#f0f9eb',
    link: '/billing/list',
  },
  {
    title: '今日营收',
    value: formatAmount(store.dashboardData.todayRevenue),
    icon: 'Money',
    color: '#e6a23c',
    bgColor: '#fdf6ec',
    link: '/billing/stats',
  },
  {
    title: '今日优惠',
    value: formatAmount(store.dashboardData.todayDiscount),
    icon: 'Discount',
    color: '#f56c6c',
    bgColor: '#fef0f0',
    link: '/coupon/stats',
  },
  {
    title: '占用车位',
    value: `${store.dashboardData.occupiedSpots}/${store.dashboardData.totalSpots}`,
    icon: 'Location',
    color: '#909399',
    bgColor: '#f4f4f5',
    link: '/parking/list',
  },
  {
    title: '空置率',
    value: `${100 - store.dashboardData.occupancyRate}%`,
    icon: 'Odometer',
    color: '#8e44ad',
    bgColor: '#f5eef8',
    link: '/parking/stats',
  },
  {
    title: '平均时长',
    value: formatDuration(store.dashboardData.avgDuration),
    icon: 'Timer',
    color: '#16a085',
    bgColor: '#e8f8f5',
    link: '/billing/stats',
  },
  {
    title: '待处理订单',
    value: store.dashboardData.pendingOrders,
    icon: 'Warning',
    color: '#d35400',
    bgColor: '#fdf2e9',
    link: '/billing/list',
  },
])

const occupancyChartOption = computed<EChartsOption>(() => ({
  tooltip: {
    trigger: 'item',
    formatter: '{b}: {c} ({d}%)',
  },
  legend: {
    orient: 'vertical',
    right: '5%',
    top: 'center',
  },
  series: [
    {
      type: 'pie',
      radius: ['50%', '75%'],
      center: ['35%', '50%'],
      avoidLabelOverlap: false,
      itemStyle: {
        borderRadius: 8,
        borderColor: '#fff',
        borderWidth: 2,
      },
      label: {
        show: false,
        position: 'center',
      },
      emphasis: {
        label: {
          show: true,
          fontSize: 20,
          fontWeight: 'bold',
          formatter: '{d}%\n占用率',
        },
      },
      labelLine: {
        show: false,
      },
      data: [
        { value: store.occupiedSpots, name: '已占用', itemStyle: { color: '#f56c6c' } },
        { value: store.vacantSpots, name: '空闲', itemStyle: { color: '#67c23a' } },
        { value: store.maintenanceSpots, name: '维护中', itemStyle: { color: '#909399' } },
      ],
    },
  ],
}))

const trendChartOption = computed<EChartsOption>(() => {
  const last7Days = store.dailyStats.slice(-7)
  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'cross',
      },
    },
    legend: {
      data: ['入场', '出场', '营收'],
      top: 0,
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: '15%',
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: last7Days.map(d => d.date.slice(5)),
    },
    yAxis: [
      {
        type: 'value',
        name: '车次',
        position: 'left',
        axisLine: {
          lineStyle: { color: '#409eff' },
        },
      },
      {
        type: 'value',
        name: '金额(元)',
        position: 'right',
        axisLine: {
          lineStyle: { color: '#67c23a' },
        },
      },
    ],
    series: [
      {
        name: '入场',
        type: 'line',
        smooth: true,
        data: last7Days.map(d => d.totalEntries),
        itemStyle: { color: '#409eff' },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(64, 158, 255, 0.3)' },
              { offset: 1, color: 'rgba(64, 158, 255, 0.05)' },
            ],
          },
        },
      },
      {
        name: '出场',
        type: 'line',
        smooth: true,
        data: last7Days.map(d => d.totalExits),
        itemStyle: { color: '#e6a23c' },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(230, 162, 60, 0.3)' },
              { offset: 1, color: 'rgba(230, 162, 60, 0.05)' },
            ],
          },
        },
      },
      {
        name: '营收',
        type: 'bar',
        yAxisIndex: 1,
        data: last7Days.map(d => d.totalRevenue),
        itemStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(103, 194, 58, 0.8)' },
              { offset: 1, color: 'rgba(103, 194, 58, 0.3)' },
            ],
          },
          borderRadius: [4, 4, 0, 0],
        },
      },
    ],
  }
})

const recentOrders = computed(() => store.orders.slice(0, 8))

function navigateTo(path: string) {
  router.push(path)
}

function goToOrderDetail(id: string) {
  router.push(`/billing/detail/${id}`)
}

function goToSpotDetail(id: string) {
  router.push(`/parking/detail/${id}`)
}
</script>

<template>
  <div class="dashboard">
    <div class="stats-grid">
      <div
        v-for="(card, idx) in statsCards"
        :key="idx"
        class="stats-card"
        :style="{ background: card.bgColor }"
        @click="navigateTo(card.link)"
      >
        <div class="card-icon" :style="{ background: card.color }">
          <el-icon :size="24"><component :is="card.icon" /></el-icon>
        </div>
        <div class="card-content">
          <div class="card-title">{{ card.title }}</div>
          <div class="card-value" :style="{ color: card.color }">{{ card.value }}</div>
        </div>
        <el-icon class="card-arrow" :size="16"><ArrowRight /></el-icon>
      </div>
    </div>

    <div class="chart-row">
      <el-card class="chart-card">
        <template #header>
          <div class="card-header">
            <span>实时车位状态</span>
            <el-button type="primary" link @click="navigateTo('/parking/stats')">
              查看详情 <el-icon><ArrowRight /></el-icon>
            </el-button>
          </div>
        </template>
        <Chart :option="occupancyChartOption" height="280px" />
      </el-card>

      <el-card class="chart-card">
        <template #header>
          <div class="card-header">
            <span>近7天趋势</span>
            <el-button type="primary" link @click="navigateTo('/billing/stats')">
              查看详情 <el-icon><ArrowRight /></el-icon>
            </el-button>
          </div>
        </template>
        <Chart :option="trendChartOption" height="280px" />
      </el-card>
    </div>

    <div class="table-row">
      <el-card class="table-card">
        <template #header>
          <div class="card-header">
            <span>实时占用车位</span>
            <el-button type="primary" link @click="navigateTo('/parking/list')">
              全部车位 <el-icon><ArrowRight /></el-icon>
            </el-button>
          </div>
        </template>
        <el-table :data="store.parkingSpots.filter(s => s.status === 'occupied').slice(0, 6)" size="small">
          <el-table-column prop="code" label="车位号" width="100" />
          <el-table-column prop="area" label="区域" width="80" />
          <el-table-column prop="plateNumber" label="车牌号" width="120" />
          <el-table-column prop="entryTime" label="入场时间" show-overflow-tooltip />
          <el-table-column label="停车时长" width="100">
            <template #default="{ row }">
              {{ formatDuration(row.duration || 0) }}
            </template>
          </el-table-column>
          <el-table-column label="操作" width="80">
            <template #default="{ row }">
              <el-button type="primary" link size="small" @click="goToSpotDetail(row.id)">
                详情
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>

      <el-card class="table-card">
        <template #header>
          <div class="card-header">
            <span>最近订单</span>
            <el-button type="primary" link @click="navigateTo('/billing/list')">
              全部订单 <el-icon><ArrowRight /></el-icon>
            </el-button>
          </div>
        </template>
        <el-table :data="recentOrders" size="small">
          <el-table-column prop="orderNo" label="订单号" width="140" show-overflow-tooltip />
          <el-table-column prop="plateNumber" label="车牌号" width="100" />
          <el-table-column label="金额" width="100">
            <template #default="{ row }">
              <span class="amount">¥{{ row.actualAmount.toFixed(2) }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="status" label="状态" width="80">
            <template #default="{ row }">
              <el-tag :type="row.status === 'paid' ? 'success' : row.status === 'pending' ? 'warning' : 'info'" size="small">
                {{ row.status === 'paid' ? '已支付' : row.status === 'pending' ? '待支付' : row.status === 'exempt' ? '已减免' : '已退款' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="paidAt" label="支付时间" show-overflow-tooltip />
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
  </div>
</template>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}

.stats-card {
  display: flex;
  align-items: center;
  padding: 20px;
  border-radius: 8px;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
  position: relative;
}

.stats-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.card-icon {
  width: 56px;
  height: 56px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  margin-right: 16px;
}

.card-content {
  flex: 1;
}

.card-title {
  font-size: 14px;
  color: #606266;
  margin-bottom: 6px;
}

.card-value {
  font-size: 24px;
  font-weight: 600;
}

.card-arrow {
  color: #c0c4cc;
}

.chart-row {
  display: grid;
  grid-template-columns: 1fr 2fr;
  gap: 20px;
}

.chart-card {
  border-radius: 8px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 500;
}

.table-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.table-card {
  border-radius: 8px;
}

.amount {
  color: #f56c6c;
  font-weight: 600;
}
</style>
