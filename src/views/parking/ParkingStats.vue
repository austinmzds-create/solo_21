<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useParkingStore } from '@/stores/parking'
import Chart from '@/components/Chart.vue'
import type { EChartsOption } from 'echarts'

const router = useRouter()
const store = useParkingStore()

const areaStats = computed(() => {
  const areas = ['A区', 'B区', 'C区', 'D区', 'E区']
  return areas.map(area => {
    const areaSpots = store.parkingSpots.filter(s => s.area === area)
    return {
      area,
      total: areaSpots.length,
      occupied: areaSpots.filter(s => s.status === 'occupied').length,
      vacant: areaSpots.filter(s => s.status === 'vacant').length,
      maintenance: areaSpots.filter(s => s.status === 'maintenance').length,
      rate: areaSpots.length > 0 
        ? Math.round((areaSpots.filter(s => s.status === 'occupied').length / areaSpots.length) * 100) 
        : 0,
    }
  })
})

const floorStats = computed(() => {
  return [1, 2, 3].map(floor => {
    const floorSpots = store.parkingSpots.filter(s => s.floor === floor)
    return {
      floor: `B${floor}层`,
      total: floorSpots.length,
      occupied: floorSpots.filter(s => s.status === 'occupied').length,
      rate: floorSpots.length > 0 
        ? Math.round((floorSpots.filter(s => s.status === 'occupied').length / floorSpots.length) * 100) 
        : 0,
    }
  })
})

const typeStats = computed(() => {
  const types = [
    { key: 'standard', name: '标准车位', color: '#409eff' },
    { key: 'reserved', name: '预留车位', color: '#e6a23c' },
    { key: 'disabled', name: '无障碍车位', color: '#67c23a' },
    { key: 'charging', name: '充电车位', color: '#f56c6c' },
  ]
  return types.map(t => ({
    ...t,
    total: store.parkingSpots.filter(s => s.type === t.key).length,
    occupied: store.parkingSpots.filter(s => s.type === t.key && s.status === 'occupied').length,
  }))
})

const areaChartOption = computed<EChartsOption>(() => ({
  tooltip: {
    trigger: 'axis',
    axisPointer: { type: 'shadow' },
  },
  legend: {
    data: ['已占用', '空闲', '维护中'],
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
    data: areaStats.value.map(a => a.area),
  },
  yAxis: {
    type: 'value',
    name: '车位数量',
  },
  series: [
    {
      name: '已占用',
      type: 'bar',
      stack: 'total',
      data: areaStats.value.map(a => a.occupied),
      itemStyle: { color: '#f56c6c' },
    },
    {
      name: '空闲',
      type: 'bar',
      stack: 'total',
      data: areaStats.value.map(a => a.vacant),
      itemStyle: { color: '#67c23a' },
    },
    {
      name: '维护中',
      type: 'bar',
      stack: 'total',
      data: areaStats.value.map(a => a.maintenance),
      itemStyle: { color: '#909399' },
    },
  ],
}))

const typeChartOption = computed<EChartsOption>(() => ({
  tooltip: {
    trigger: 'item',
    formatter: '{b}: {c}个 ({d}%)',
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

const trendChartOption = computed<EChartsOption>(() => {
  const data = store.dailyStats.slice(-14)
  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'cross' },
    },
    legend: {
      data: ['入场车次', '出场车次', '周转率'],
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
        name: '车次',
        position: 'left',
      },
      {
        type: 'value',
        name: '周转率(%)',
        position: 'right',
        min: 0,
        max: 100,
      },
    ],
    series: [
      {
        name: '入场车次',
        type: 'line',
        smooth: true,
        data: data.map(d => d.totalEntries),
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
        name: '出场车次',
        type: 'line',
        smooth: true,
        data: data.map(d => d.totalExits),
        itemStyle: { color: '#e6a23c' },
      },
      {
        name: '周转率',
        type: 'bar',
        yAxisIndex: 1,
        data: data.map(d => Math.round((d.totalExits / store.totalSpots) * 100)),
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

function goBack() {
  router.push('/parking/list')
}

function goToDetail(area: string) {
  router.push({ path: '/parking/list', query: { area } })
}
</script>

<template>
  <div class="parking-stats">
    <el-card class="summary-card">
      <template #header>
        <div class="card-header">
          <div class="header-left">
            <el-button type="primary" link @click="goBack">
              <el-icon><ArrowLeft /></el-icon>
              返回列表
            </el-button>
            <span class="title">车位统计分析</span>
          </div>
        </div>
      </template>

      <div class="summary-grid">
        <div class="summary-item">
          <div class="item-label">总车位</div>
          <div class="item-value">{{ store.totalSpots }}</div>
        </div>
        <div class="summary-item">
          <div class="item-label">已占用</div>
          <div class="item-value danger">{{ store.occupiedSpots }}</div>
        </div>
        <div class="summary-item">
          <div class="item-label">空闲</div>
          <div class="item-value success">{{ store.vacantSpots }}</div>
        </div>
        <div class="summary-item">
          <div class="item-label">维护中</div>
          <div class="item-value info">{{ store.maintenanceSpots }}</div>
        </div>
        <div class="summary-item">
          <div class="item-label">占用率</div>
          <div class="item-value warning">{{ store.occupancyRate }}%</div>
        </div>
        <div class="summary-item">
          <div class="item-label">今日周转率</div>
          <div class="item-value primary">
            {{ Math.round((store.dashboardData.todayExits / store.totalSpots) * 100) }}%
          </div>
        </div>
      </div>
    </el-card>

    <div class="chart-row">
      <el-card class="chart-card">
        <template #header>
          <span class="card-title">各区域车位分布</span>
        </template>
        <Chart :option="areaChartOption" height="300px" />
      </el-card>

      <el-card class="chart-card">
        <template #header>
          <span class="card-title">车位类型占比</span>
        </template>
        <Chart :option="typeChartOption" height="300px" />
      </el-card>
    </div>

    <el-card class="table-card">
      <template #header>
        <span class="card-title">各区域详细数据</span>
      </template>

      <el-table :data="areaStats" stripe>
        <el-table-column prop="area" label="区域" width="100" />
        <el-table-column prop="total" label="总车位" width="100" align="center" />
        <el-table-column prop="occupied" label="已占用" width="100" align="center">
          <template #default="{ row }">
            <span class="danger">{{ row.occupied }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="vacant" label="空闲" width="100" align="center">
          <template #default="{ row }">
            <span class="success">{{ row.vacant }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="maintenance" label="维护中" width="100" align="center">
          <template #default="{ row }">
            <span class="info">{{ row.maintenance }}</span>
          </template>
        </el-table-column>
        <el-table-column label="占用率" width="150">
          <template #default="{ row }">
            <el-progress :percentage="row.rate" :color="row.rate > 80 ? '#f56c6c' : row.rate > 60 ? '#e6a23c' : '#67c23a'" />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="goToDetail(row.area)">
              查看车位
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-card class="chart-card">
      <template #header>
        <span class="card-title">近14天车位使用趋势</span>
      </template>
      <Chart :option="trendChartOption" height="350px" />
    </el-card>

    <el-card class="table-card">
      <template #header>
        <span class="card-title">各楼层统计</span>
      </template>

      <el-row :gutter="20">
        <el-col :span="8" v-for="floor in floorStats" :key="floor.floor">
          <div class="floor-card">
            <div class="floor-name">{{ floor.floor }}</div>
            <div class="floor-stats">
              <span class="floor-value">{{ floor.occupied }}</span>
              <span class="floor-sep">/</span>
              <span>{{ floor.total }}</span>
            </div>
            <el-progress 
              :percentage="floor.rate" 
              :color="floor.rate > 80 ? '#f56c6c' : floor.rate > 60 ? '#e6a23c' : '#67c23a'"
              :stroke-width="12"
            />
          </div>
        </el-col>
      </el-row>
    </el-card>
  </div>
</template>

<style scoped>
.parking-stats {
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
  font-size: 28px;
  font-weight: 600;
  color: #303133;
}

.item-value.danger { color: #f56c6c; }
.item-value.success { color: #67c23a; }
.item-value.info { color: #909399; }
.item-value.warning { color: #e6a23c; }
.item-value.primary { color: #409eff; }

.chart-row {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 16px;
}

.danger { color: #f56c6c; font-weight: 500; }
.success { color: #67c23a; font-weight: 500; }
.info { color: #909399; font-weight: 500; }

.floor-card {
  background: #f5f7fa;
  padding: 20px;
  border-radius: 8px;
  text-align: center;
}

.floor-name {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 12px;
}

.floor-stats {
  font-size: 24px;
  margin-bottom: 12px;
}

.floor-value {
  color: #f56c6c;
  font-weight: 600;
}

.floor-sep {
  color: #c0c4cc;
  margin: 0 4px;
}
</style>
