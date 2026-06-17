<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useParkingStore } from '@/stores/parking'
import { getStatusText, getStatusColor, getTypeText, formatDuration } from '@/utils/helpers'
import type { ParkingSpot } from '@/types'

const router = useRouter()
const store = useParkingStore()

const searchForm = ref({
  code: '',
  area: '',
  floor: '',
  status: '',
  type: '',
})

const areas = ['A区', 'B区', 'C区', 'D区', 'E区']
const floors = [1, 2, 3]
const statuses: { label: string; value: ParkingSpot['status'] }[] = [
  { label: '空闲', value: 'vacant' },
  { label: '已占用', value: 'occupied' },
  { label: '已预约', value: 'reserved' },
  { label: '维护中', value: 'maintenance' },
]
const types: { label: string; value: ParkingSpot['type'] }[] = [
  { label: '标准车位', value: 'standard' },
  { label: '预留车位', value: 'reserved' },
  { label: '无障碍车位', value: 'disabled' },
  { label: '充电车位', value: 'charging' },
]

const filteredSpots = computed(() => {
  return store.parkingSpots.filter(spot => {
    if (searchForm.value.code && !spot.code.toLowerCase().includes(searchForm.value.code.toLowerCase())) return false
    if (searchForm.value.area && spot.area !== searchForm.value.area) return false
    if (searchForm.value.floor && spot.floor !== Number(searchForm.value.floor)) return false
    if (searchForm.value.status && spot.status !== searchForm.value.status) return false
    if (searchForm.value.type && spot.type !== searchForm.value.type) return false
    return true
  })
})

function resetSearch() {
  searchForm.value = { code: '', area: '', floor: '', status: '', type: '' }
}

function goToDetail(id: string) {
  router.push(`/parking/detail/${id}`)
}

function goToStats() {
  router.push('/parking/stats')
}

function handleSimulateEntry(spot: ParkingSpot) {
  store.simulateEntry(spot.id)
}

function handleSimulateExit(spot: ParkingSpot) {
  store.simulateExit(spot.id)
}

function handleSetMaintenance(spot: ParkingSpot) {
  store.updateSpotStatus(spot.id, 'maintenance')
}

function handleRelease(spot: ParkingSpot) {
  store.updateSpotStatus(spot.id, 'vacant')
}
</script>

<template>
  <div class="parking-list">
    <el-card class="filter-card">
      <el-form :model="searchForm" inline>
        <el-form-item label="车位号">
          <el-input v-model="searchForm.code" placeholder="请输入车位号" clearable style="width: 150px" />
        </el-form-item>
        <el-form-item label="区域">
          <el-select v-model="searchForm.area" placeholder="全部" clearable style="width: 120px">
            <el-option v-for="area in areas" :key="area" :label="area" :value="area" />
          </el-select>
        </el-form-item>
        <el-form-item label="楼层">
          <el-select v-model="searchForm.floor" placeholder="全部" clearable style="width: 120px">
            <el-option v-for="floor in floors" :key="floor" :label="`B${floor}层`" :value="floor" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="全部" clearable style="width: 120px">
            <el-option v-for="s in statuses" :key="s.value" :label="s.label" :value="s.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="类型">
          <el-select v-model="searchForm.type" placeholder="全部" clearable style="width: 120px">
            <el-option v-for="t in types" :key="t.value" :label="t.label" :value="t.value" />
          </el-select>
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
            <span>车位列表</span>
            <el-tag type="info" effect="light">共 {{ filteredSpots.length }} 个车位</el-tag>
          </div>
          <div class="header-right">
            <el-button type="primary" @click="goToStats">
              <el-icon><DataAnalysis /></el-icon>
              统计分析
            </el-button>
          </div>
        </div>
      </template>

      <el-table :data="filteredSpots" stripe v-loading="false">
        <el-table-column prop="code" label="车位号" width="120" fixed="left" />
        <el-table-column prop="area" label="区域" width="80" />
        <el-table-column label="楼层" width="80">
          <template #default="{ row }">B{{ row.floor }}层</template>
        </el-table-column>
        <el-table-column label="类型" width="100">
          <template #default="{ row }">
            <el-tag size="small">{{ getTypeText(row.type, 'spot') }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusColor(row.status, 'parking')" size="small">
              {{ getStatusText(row.status, 'parking') }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="plateNumber" label="车牌号" width="120" />
        <el-table-column prop="entryTime" label="入场时间" show-overflow-tooltip />
        <el-table-column label="停车时长" width="110">
          <template #default="{ row }">
            {{ row.duration ? formatDuration(row.duration) : '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="lastUpdated" label="更新时间" show-overflow-tooltip />
        <el-table-column label="操作" width="280" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="goToDetail(row.id)">详情</el-button>
            <el-button
              v-if="row.status === 'vacant'"
              type="success"
              link
              size="small"
              @click="handleSimulateEntry(row)"
            >
              模拟入场
            </el-button>
            <el-button
              v-if="row.status === 'occupied'"
              type="warning"
              link
              size="small"
              @click="handleSimulateExit(row)"
            >
              模拟出场
            </el-button>
            <el-button
              v-if="row.status !== 'maintenance'"
              type="info"
              link
              size="small"
              @click="handleSetMaintenance(row)"
            >
              设为维护
            </el-button>
            <el-button
              v-if="row.status === 'maintenance'"
              type="success"
              link
              size="small"
              @click="handleRelease(row)"
            >
              解除维护
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<style scoped>
.parking-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.filter-card {
  border-radius: 8px;
}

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
</style>
