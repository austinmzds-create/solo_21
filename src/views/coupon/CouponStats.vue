<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useParkingStore } from '@/stores/parking'
import Chart from '@/components/Chart.vue'
import type { EChartsOption } from 'echarts'
import { formatAmount } from '@/utils/helpers'

const router = useRouter()
const store = useParkingStore()

const merchantStats = computed(() => {
  return store.merchants.map(m => {
    const merchantCoupons = store.coupons.filter(c => c.merchantId === m.id)
    const merchantRecords = store.couponRecords.filter(r => r.merchantName === m.name)
    return {
      merchant: m.name,
      coupons: merchantCoupons.length,
      usedCount: merchantRecords.length,
      totalDiscount: merchantRecords.reduce((sum, r) => sum + r.discountAmount, 0),
    }
  }).sort((a, b) => b.totalDiscount - a.totalDiscount)
})

const typeStats = computed(() => {
  const types = [
    { key: 'discount', name: '折扣券', color: '#409eff' },
    { key: 'amount', name: '满减券', color: '#e6a23c' },
    { key: 'free', name: '免费券', color: '#67c23a' },
  ]
  return types.map(t => {
    const typeCoupons = store.coupons.filter(c => c.type === t.key)
    const typeRecords = store.couponRecords.filter(r => {
      const coupon = store.coupons.find(c => c.id === r.couponId)
      return coupon?.type === t.key
    })
    return {
      ...t,
      total: typeCoupons.length,
      used: typeRecords.length,
      totalDiscount: typeRecords.reduce((sum, r) => sum + r.discountAmount, 0),
    }
  })
})

const summary = computed(() => {
  const totalCoupons = store.coupons.length
  const totalUsed = store.couponRecords.length
  const totalDiscount = store.couponRecords.reduce((sum, r) => sum + r.discountAmount, 0)
  const activeCoupons = store.coupons.filter(c => c.status === 'active').length
  const todayUsed = store.todayCouponUsed
  return { totalCoupons, totalUsed, totalDiscount, activeCoupons, todayUsed }
})

const typeChartOption = computed<EChartsOption>(() => ({
  tooltip: {
    trigger: 'item',
    formatter: '{b}: {c}张 ({d}%)',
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
      data: typeStats.value.map(t => ({
        value: t.total,
        name: t.name,
        itemStyle: { color: t.color },
      })),
    },
  ],
}))

const usageTrendOption = computed<EChartsOption>(() => {
  const last14Days = store.dailyStats.slice(-14)
  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'cross' },
    },
    legend: {
      data: ['使用次数', '优惠金额'],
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
      data: last14Days.map(d => d.date.slice(5)),
    },
    yAxis: [
      {
        type: 'value',
        name: '次数',
        position: 'left',
      },
      {
        type: 'value',
        name: '金额(元)',
        position: 'right',
      },
    ],
    series: [
      {
        name: '使用次数',
        type: 'line',
        smooth: true,
        data: last14Days.map(() => Math.floor(Math.random() * 20 + 5)),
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
        name: '优惠金额',
        type: 'bar',
        yAxisIndex: 1,
        data: last14Days.map(d => d.discountAmount),
        itemStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(245, 108, 108, 0.8)' },
              { offset: 1, color: 'rgba(245, 108, 108, 0.3)' },
            ],
          },
          borderRadius: [4, 4, 0, 0],
        },
      },
    ],
  }
})

function goBack() {
  router.push('/coupon/list')
}

function goToDetail(id: string) {
  router.push(`/coupon/detail/${id}`)
}

function goToMerchantCoupons(merchantName: string) {
  router.push({ path: '/coupon/list', query: { merchantName } })
}
</script>

<template>
  <div class="coupon-stats">
    <el-card class="summary-card">
      <template #header>
        <div class="card-header">
          <div class="header-left">
            <el-button type="primary" link @click="goBack">
              <el-icon><ArrowLeft /></el-icon>
              返回列表
            </el-button>
            <span class="title">减免券使用统计</span>
          </div>
        </div>
      </template>

      <div class="summary-grid">
        <div class="summary-item">
          <div class="item-label">累计发放</div>
          <div class="item-value">{{ summary.totalCoupons }} 张</div>
        </div>
        <div class="summary-item">
          <div class="item-label">累计使用</div>
          <div class="item-value success">{{ summary.totalUsed }} 张</div>
        </div>
        <div class="summary-item">
          <div class="item-label">今日使用</div>
          <div class="item-value primary">{{ summary.todayUsed }} 张</div>
        </div>
        <div class="summary-item">
          <div class="item-label">生效中</div>
          <div class="item-value warning">{{ summary.activeCoupons }} 张</div>
        </div>
        <div class="summary-item">
          <div class="item-label">累计优惠</div>
          <div class="item-value danger">{{ formatAmount(summary.totalDiscount) }}</div>
        </div>
        <div class="summary-item">
          <div class="item-label">使用率</div>
          <div class="item-value info">
            {{ summary.totalCoupons > 0 ? Math.round((summary.totalUsed / summary.totalCoupons) * 100) : 0 }}%
          </div>
        </div>
      </div>
    </el-card>

    <div class="chart-row">
      <el-card class="chart-card">
        <template #header>
          <span class="card-title">券类型分布</span>
        </template>
        <Chart :option="typeChartOption" height="300px" />
      </el-card>

      <el-card class="chart-card">
        <template #header>
          <span class="card-title">各类型使用情况</span>
        </template>
        <el-table :data="typeStats" size="small">
          <el-table-column prop="name" label="类型" width="100" />
          <el-table-column prop="total" label="发放数" align="center" width="80" />
          <el-table-column prop="used" label="使用数" align="center" width="80">
            <template #default="{ row }">
              <span class="success">{{ row.used }}</span>
            </template>
          </el-table-column>
          <el-table-column label="使用率" width="120">
            <template #default="{ row }">
              <el-progress 
                :percentage="row.total > 0 ? Math.round((row.used / row.total) * 100) : 0" 
                :stroke-width="8"
              />
            </template>
          </el-table-column>
          <el-table-column label="优惠总额" width="120">
            <template #default="{ row }">
              <span class="danger">{{ formatAmount(row.totalDiscount) }}</span>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </div>

    <el-card class="chart-card">
      <template #header>
        <span class="card-title">近14天使用趋势</span>
      </template>
      <Chart :option="usageTrendOption" height="350px" />
    </el-card>

    <el-card class="table-card">
      <template #header>
        <span class="card-title">各商户减免统计</span>
      </template>

      <el-table :data="merchantStats" stripe>
        <el-table-column prop="merchant" label="商户名称" width="150" />
        <el-table-column prop="coupons" label="发行券数" width="100" align="center" />
        <el-table-column prop="usedCount" label="使用次数" width="100" align="center">
          <template #default="{ row }">
            <span class="success">{{ row.usedCount }}</span>
          </template>
        </el-table-column>
        <el-table-column label="优惠总额" width="120">
          <template #default="{ row }">
            <span class="danger">{{ formatAmount(row.totalDiscount) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="占比" width="180">
          <template #default="{ row }">
            <el-progress 
              :percentage="summary.totalDiscount > 0 ? Math.round((row.totalDiscount / summary.totalDiscount) * 100) : 0" 
              :stroke-width="10"
            />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="goToMerchantCoupons(row.merchant)">
              查看券
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-card class="table-card">
      <template #header>
        <span class="card-title">最近使用记录</span>
        <el-button type="primary" link @click="goBack">查看全部</el-button>
      </template>

      <el-table :data="store.couponRecords.slice(0, 10)" stripe>
        <el-table-column prop="couponCode" label="券码" width="140" />
        <el-table-column prop="merchantName" label="商户" width="120" />
        <el-table-column prop="plateNumber" label="车牌号" width="120" />
        <el-table-column label="优惠金额" width="100">
          <template #default="{ row }">
            <span class="danger">-{{ formatAmount(row.discountAmount) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="usedAt" label="使用时间" show-overflow-tooltip />
        <el-table-column prop="operator" label="操作人" width="100" />
        <el-table-column label="操作" width="80">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="goToDetail(row.couponId)">
              详情
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<style scoped>
.coupon-stats {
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
  grid-template-columns: repeat(6, 1fr);
  gap: 16px;
}

.summary-item {
  text-align: center;
  padding: 16px;
  background: #f5f7fa;
  border-radius: 8px;
}

.item-label {
  font-size: 14px;
  color: #909399;
  margin-bottom: 8px;
}

.item-value {
  font-size: 24px;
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

.success { color: #67c23a; font-weight: 500; }
.danger { color: #f56c6c; font-weight: 600; }
</style>
