<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useParkingStore } from '@/stores/parking'
import Chart from '@/components/Chart.vue'
import type { EChartsOption } from 'echarts'
import { formatAmount, formatDuration } from '@/utils/helpers'

const router = useRouter()
const store = useParkingStore()
const dateRange = ref<[string, string] | null>(null)

const summary = computed(() => {
  const paidOrders = store.orders.filter(o => o.status === 'paid' || o.status === 'exempt')
  const totalRevenue = paidOrders.reduce((sum, o) => sum + o.actualAmount, 0)
  const totalDiscount = paidOrders.reduce((sum, o) => sum + o.discountAmount, 0)
  const totalOriginal = paidOrders.reduce((sum, o) => sum + o.originalAmount, 0)
  const avgDuration = paidOrders.length > 0 
    ? Math.round(paidOrders.reduce((sum, o) => sum + (o.duration || 0), 0) / paidOrders.length)
    : 0
  const todayRevenue = store.dashboardData.todayRevenue
  const todayOrders = store.todayOrders.length

  return {
    totalOrders: store.orders.length,
    paidOrders: paidOrders.length,
    pendingOrders: store.pendingOrders,
    totalRevenue,
    totalDiscount,
    totalOriginal,
    avgDuration,
    todayRevenue,
    todayOrders,
    discountRate: totalOriginal > 0 ? Math.round((totalDiscount / totalOriginal) * 100) : 0,
  }
})

const paymentStats = computed(() => {
  const methods = [
    { key: 'wechat', name: '微信支付', color: '#07c160' },
    { key: 'alipay', name: '支付宝', color: '#1677ff' },
    { key: 'cash', name: '现金', color: '#faad14' },
    { key: 'card', name: '银行卡', color: '#722ed1' },
  ]
  return methods.map(m => {
    const methodOrders = store.orders.filter(o => o.paymentMethod === m.key)
    return {
      ...m,
      count: methodOrders.length,
      amount: methodOrders.reduce((sum, o) => sum + o.actualAmount, 0),
    }
  })
})

const revenueTrendOption = computed<EChartsOption>(() => {
  const data = store.dailyStats.slice(-30)
  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'cross' },
    },
    legend: {
      data: ['营收', '优惠', '入场车次', '出场车次'],
      top: 0,
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: '12%',
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: data.map(d => d.date.slice(5)),
    },
    yAxis: [
      {
        type: 'value',
        name: '金额(元)',
        position: 'left',
      },
      {
        type: 'value',
        name: '车次',
        position: 'right',
      },
    ],
    series: [
      {
        name: '营收',
        type: 'line',
        smooth: true,
        data: data.map(d => d.totalRevenue),
        itemStyle: { color: '#67c23a' },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(103, 194, 58, 0.3)' },
              { offset: 1, color: 'rgba(103, 194, 58, 0.05)' },
            ],
          },
        },
      },
      {
        name: '优惠',
        type: 'line',
        smooth: true,
        data: data.map(d => d.discountAmount),
        itemStyle: { color: '#f56c6c' },
      },
      {
        name: '入场车次',
        type: 'bar',
        yAxisIndex: 1,
        data: data.map(d => d.totalEntries),
        itemStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(64, 158, 255, 0.8)' },
              { offset: 1, color: 'rgba(64, 158, 255, 0.3)' },
            ],
          },
          borderRadius: [4, 4, 0, 0],
        },
      },
      {
        name: '出场车次',
        type: 'line',
        yAxisIndex: 1,
        smooth: true,
        data: data.map(d => d.totalExits),
        itemStyle: { color: '#e6a23c' },
      },
    ],
  }
})

const paymentChartOption = computed<EChartsOption>(() => ({
  tooltip: {
    trigger: 'item',
    formatter: '{b}: ¥{c} ({d}%)',
  },
  legend: {
    orient: 'vertical',
    right: '5%',
    top: 'center',
  },
  series: [
    {
      type: 'pie',
      radius: ['45%', '70%'],
      center: ['35%', '50%'],
      avoidLabelOverlap: false,
      itemStyle: {
        borderRadius: 6,
        borderColor: '#fff',
        borderWidth: 2,
      },
      label: {
        show: false,
      },
      emphasis: {
        label: {
          show: true,
          fontSize: 14,
          fontWeight: 'bold',
        },
      },
      data: paymentStats.value.map(p => ({
        value: Math.round(p.amount * 100) / 100,
        name: p.name,
        itemStyle: { color: p.color },
      })),
    },
  ],
}))

const hourStats = computed(() => {
  const hours = Array.from({ length: 24 }, (_, i) => i)
  return hours.map(hour => {
    const hourOrders = store.orders.filter(o => {
      const orderHour = parseInt(o.entryTime.split(' ')[1].split(':')[0])
      return orderHour === hour
    })
    return {
      hour: `${hour.toString().padStart(2, '0')}:00`,
      count: hourOrders.length,
      revenue: hourOrders.reduce((sum, o) => sum + o.actualAmount, 0),
    }
  })
})

const hourlyChartOption = computed<EChartsOption>(() => ({
  tooltip: {
    trigger: 'axis',
    axisPointer: { type: 'shadow' },
  },
  grid: {
    left: '3%',
    right: '4%',
    bottom: '3%',
    top: '10%',
    containLabel: true,
  },
  xAxis: {
    type: 'category',
    data: hourStats.value.map(h => h.hour),
    axisLabel: {
      interval: 2,
    },
  },
  yAxis: {
    type: 'value',
    name: '订单数',
  },
  series: [
    {
      type: 'bar',
      data: hourStats.value.map(h => h.count),
      itemStyle: {
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(64, 158, 255, 0.9)' },
            { offset: 1, color: 'rgba(64, 158, 255, 0.3)' },
          ],
        },
        borderRadius: [4, 4, 0, 0],
      },
    },
  ],
}))

function goBack() {
  router.push('/billing/list')
}

function goToOrderDetail(id: string) {
  router.push(`/billing/detail/${id}`)
}
</script>

<template>
  <div class="billing-stats">
    <el-card class="summary-card">
      <template #header>
        <div class="card-header">
          <div class="header-left">
            <el-button type="primary" link @click="goBack">
              <el-icon><ArrowLeft /></el-icon>
              返回列表
            </el-button>
            <span class="title">收费对账统计</span>
          </div>
          <el-date-picker
            v-model="dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            size="small"
          />
        </div>
      </template>

      <div class="summary-grid">
        <div class="summary-item">
          <div class="item-label">总订单数</div>
          <div class="item-value">{{ summary.totalOrders }}</div>
        </div>
        <div class="summary-item">
          <div class="item-label">已支付</div>
          <div class="item-value success">{{ summary.paidOrders }}</div>
        </div>
        <div class="summary-item">
          <div class="item-label">待支付</div>
          <div class="item-value warning">{{ summary.pendingOrders }}</div>
        </div>
        <div class="summary-item">
          <div class="item-label">累计营收</div>
          <div class="item-value primary">{{ formatAmount(summary.totalRevenue) }}</div>
        </div>
        <div class="summary-item">
          <div class="item-label">累计优惠</div>
          <div class="item-value danger">{{ formatAmount(summary.totalDiscount) }}</div>
        </div>
        <div class="summary-item">
          <div class="item-label">优惠占比</div>
          <div class="item-value info">{{ summary.discountRate }}%</div>
        </div>
        <div class="summary-item">
          <div class="item-label">今日营收</div>
          <div class="item-value success">{{ formatAmount(summary.todayRevenue) }}</div>
        </div>
        <div class="summary-item">
          <div class="item-label">平均停车时长</div>
          <div class="item-value">{{ formatDuration(summary.avgDuration) }}</div>
        </div>
      </div>
    </el-card>

    <el-card class="chart-card">
      <template #header>
        <span class="card-title">近30天营收趋势</span>
      </template>
      <Chart :option="revenueTrendOption" height="350px" />
    </el-card>

    <div class="chart-row">
      <el-card class="chart-card">
        <template #header>
          <span class="card-title">支付方式占比</span>
        </template>
        <div class="chart-with-table">
          <Chart :option="paymentChartOption" height="280px" />
          <el-table :data="paymentStats" size="small" class="payment-table">
            <el-table-column prop="name" label="方式" width="100" />
            <el-table-column prop="count" label="笔数" width="80" align="center" />
            <el-table-column label="金额" width="120">
              <template #default="{ row }">
                <span class="amount">{{ formatAmount(row.amount) }}</span>
              </template>
            </el-table-column>
            <el-table-column label="占比" width="100">
              <template #default="{ row }">
                <el-progress 
                  :percentage="summary.totalRevenue > 0 ? Math.round((row.amount / summary.totalRevenue) * 100) : 0" 
                  :stroke-width="8"
                  :color="row.color"
                />
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-card>

      <el-card class="chart-card">
        <template #header>
          <span class="card-title">24小时订单分布</span>
        </template>
        <Chart :option="hourlyChartOption" height="280px" />
      </el-card>
    </div>

    <el-card class="table-card">
      <template #header>
        <div class="card-header">
          <span class="card-title">每日对账明细</span>
        </div>
      </template>

      <el-table :data="store.dailyStats.slice().reverse()" stripe>
        <el-table-column prop="date" label="日期" width="120" />
        <el-table-column prop="totalEntries" label="入场" width="80" align="center" />
        <el-table-column prop="totalExits" label="出场" width="80" align="center" />
        <el-table-column label="周转率" width="120">
          <template #default="{ row }">
            <el-progress 
              :percentage="Math.round((row.totalExits / store.totalSpots) * 100)" 
              :stroke-width="8"
            />
          </template>
        </el-table-column>
        <el-table-column label="营收(元)" width="120">
          <template #default="{ row }">
            <span class="revenue">{{ formatAmount(row.totalRevenue) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="优惠(元)" width="120">
          <template #default="{ row }">
            <span class="discount">{{ formatAmount(row.discountAmount) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="平均时长" width="120">
          <template #default="{ row }">
            {{ formatDuration(row.avgParkingDuration) }}
          </template>
        </el-table-column>
        <el-table-column prop="peakHourEntries" label="高峰车次" width="100" align="center" />
      </el-table>
    </el-card>

    <el-card class="table-card">
      <template #header>
        <div class="card-header">
          <span class="card-title">最近订单</span>
          <el-button type="primary" link @click="goBack">查看全部</el-button>
        </div>
      </template>

      <el-table :data="store.orders.slice(0, 10)" stripe>
        <el-table-column prop="orderNo" label="订单号" width="160" show-overflow-tooltip />
        <el-table-column prop="plateNumber" label="车牌号" width="120" />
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
        <el-table-column label="状态" width="100">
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
</template>

<style scoped>
.billing-stats {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.summary-card,
.chart-card,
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
  gap: 16px;
}

.title {
  font-weight: 500;
  font-size: 16px;
}

.card-title {
  font-weight: 500;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: 12px;
}

.summary-item {
  text-align: center;
  padding: 14px;
  background: #f5f7fa;
  border-radius: 8px;
}

.item-label {
  font-size: 13px;
  color: #909399;
  margin-bottom: 6px;
}

.item-value {
  font-size: 20px;
  font-weight: 600;
  color: #303133;
}

.item-value.success { color: #67c23a; }
.item-value.primary { color: #409eff; }
.item-value.warning { color: #e6a23c; }
.item-value.danger { color: #f56c6c; }
.item-value.info { color: #909399; }

.chart-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.chart-with-table {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  align-items: center;
}

.amount {
  color: #303133;
  font-weight: 500;
}

.revenue {
  color: #67c23a;
  font-weight: 600;
}

.discount {
  color: #67c23a;
  font-weight: 500;
}

.actual {
  color: #f56c6c;
  font-weight: 600;
}

.payment-table {
  margin-top: 10px;
}
</style>
