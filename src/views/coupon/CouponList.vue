<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useParkingStore } from '@/stores/parking'
import { getStatusText, getStatusColor, getTypeText } from '@/utils/helpers'
import type { Coupon } from '@/types'

const router = useRouter()
const store = useParkingStore()

const dialogVisible = ref(false)
const searchForm = ref({
  code: '',
  merchantName: '',
  type: '',
  status: '',
})

const formData = ref<Omit<Coupon, 'id' | 'code' | 'createdAt' | 'usedQuantity'>>({
  merchantId: '',
  merchantName: '',
  type: 'amount',
  value: 10,
  minAmount: 20,
  maxDiscount: undefined,
  totalQuantity: 100,
  status: 'active',
  validFrom: '',
  validTo: '',
  description: '',
})

const types: { label: string; value: Coupon['type'] }[] = [
  { label: '折扣券', value: 'discount' },
  { label: '满减券', value: 'amount' },
  { label: '免费券', value: 'free' },
]

const statuses: { label: string; value: Coupon['status'] }[] = [
  { label: '生效中', value: 'active' },
  { label: '未启用', value: 'inactive' },
  { label: '已过期', value: 'expired' },
]

const filteredCoupons = computed(() => {
  return store.coupons.filter(coupon => {
    if (searchForm.value.code && !coupon.code.toLowerCase().includes(searchForm.value.code.toLowerCase())) return false
    if (searchForm.value.merchantName && !coupon.merchantName.includes(searchForm.value.merchantName)) return false
    if (searchForm.value.type && coupon.type !== searchForm.value.type) return false
    if (searchForm.value.status && coupon.status !== searchForm.value.status) return false
    return true
  })
})

function resetSearch() {
  searchForm.value = { code: '', merchantName: '', type: '', status: '' }
}

function openCreateDialog() {
  formData.value = {
    merchantId: '',
    merchantName: '',
    type: 'amount',
    value: 10,
    minAmount: 20,
    maxDiscount: undefined,
    totalQuantity: 100,
    status: 'active',
    validFrom: new Date().toISOString().split('T')[0],
    validTo: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    description: '',
  }
  dialogVisible.value = true
}

function handleMerchantChange(merchantId: string) {
  const merchant = store.merchants.find(m => m.id === merchantId)
  if (merchant) {
    formData.value.merchantName = merchant.name
  }
}

function handleSubmit() {
  if (!formData.value.merchantId) {
    ElMessage.warning('请选择商户')
    return
  }
  store.createCoupon(formData.value)
  ElMessage.success('减免券创建成功')
  dialogVisible.value = false
}

function goToDetail(id: string) {
  router.push(`/coupon/detail/${id}`)
}

function goToStats() {
  router.push('/coupon/stats')
}

function handleToggleStatus(coupon: Coupon) {
  const newStatus = coupon.status === 'active' ? 'inactive' : 'active'
  const actionText = newStatus === 'active' ? '启用' : '停用'
  ElMessageBox.confirm(
    `确定要${actionText}该减免券吗？`,
    '确认操作',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    }
  ).then(() => {
    store.updateCouponStatus(coupon.id, newStatus)
    ElMessage.success(`${actionText}成功`)
  }).catch(() => {})
}

function getCouponValueText(coupon: Coupon): string {
  if (coupon.type === 'discount') {
    return `${coupon.value / 10}折`
  } else if (coupon.type === 'amount') {
    return `减${coupon.value}元`
  } else {
    return `免费${coupon.value}小时`
  }
}
</script>

<template>
  <div class="coupon-list">
    <el-card class="filter-card">
      <el-form :model="searchForm" inline>
        <el-form-item label="券码">
          <el-input v-model="searchForm.code" placeholder="请输入券码" clearable style="width: 150px" />
        </el-form-item>
        <el-form-item label="商户">
          <el-input v-model="searchForm.merchantName" placeholder="商户名称" clearable style="width: 150px" />
        </el-form-item>
        <el-form-item label="类型">
          <el-select v-model="searchForm.type" placeholder="全部" clearable style="width: 120px">
            <el-option v-for="t in types" :key="t.value" :label="t.label" :value="t.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="全部" clearable style="width: 120px">
            <el-option v-for="s in statuses" :key="s.value" :label="s.label" :value="s.value" />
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
            <span>减免券列表</span>
            <el-tag type="info" effect="light">共 {{ filteredCoupons.length }} 张</el-tag>
          </div>
          <div class="header-right">
            <el-button type="primary" @click="goToStats">
              <el-icon><DataAnalysis /></el-icon>
              使用统计
            </el-button>
            <el-button type="success" @click="openCreateDialog">
              <el-icon><Plus /></el-icon>
              新增减免券
            </el-button>
          </div>
        </div>
      </template>

      <el-table :data="filteredCoupons" stripe>
        <el-table-column prop="code" label="券码" width="140" fixed="left" />
        <el-table-column prop="merchantName" label="商户" width="120" />
        <el-table-column label="类型" width="100">
          <template #default="{ row }">
            <el-tag size="small">{{ getTypeText(row.type, 'coupon') }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="面值" width="120">
          <template #default="{ row }">
            <span class="coupon-value">{{ getCouponValueText(row) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="使用门槛" width="100">
          <template #default="{ row }">
            {{ row.minAmount > 0 ? `满${row.minAmount}元` : '无门槛' }}
          </template>
        </el-table-column>
        <el-table-column label="数量" width="140">
          <template #default="{ row }">
            <el-progress 
              :percentage="Math.round((row.usedQuantity / row.totalQuantity) * 100)" 
              :stroke-width="8"
            />
            <div class="quantity-text">
              {{ row.usedQuantity }} / {{ row.totalQuantity }}
            </div>
          </template>
        </el-table-column>
        <el-table-column label="有效期" width="200">
          <template #default="{ row }">
            {{ row.validFrom }} ~ {{ row.validTo }}
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusColor(row.status, 'coupon')" size="small">
              {{ getStatusText(row.status, 'coupon') }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="goToDetail(row.id)">详情</el-button>
            <el-button
              v-if="row.status !== 'expired'"
              :type="row.status === 'active' ? 'warning' : 'success'"
              link
              size="small"
              @click="handleToggleStatus(row)"
            >
              {{ row.status === 'active' ? '停用' : '启用' }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" title="新增减免券" width="500px">
      <el-form :model="formData" label-width="100px">
        <el-form-item label="选择商户" required>
          <el-select v-model="formData.merchantId" placeholder="请选择商户" style="width: 100%" @change="handleMerchantChange">
            <el-option v-for="m in store.merchants" :key="m.id" :label="m.name" :value="m.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="券类型">
          <el-radio-group v-model="formData.type">
            <el-radio v-for="t in types" :key="t.value" :value="t.value">{{ t.label }}</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="formData.type === 'discount'" label="折扣(%)">
          <el-input-number v-model="formData.value" :min="50" :max="95" :step="5" style="width: 100%" />
        </el-form-item>
        <el-form-item v-else-if="formData.type === 'amount'" label="减免金额(元)">
          <el-input-number v-model="formData.value" :min="5" :max="100" :step="5" style="width: 100%" />
        </el-form-item>
        <el-form-item v-else label="免费时长(小时)">
          <el-input-number v-model="formData.value" :min="1" :max="24" style="width: 100%" />
        </el-form-item>
        <el-form-item label="最低消费(元)">
          <el-input-number v-model="formData.minAmount" :min="0" :max="500" style="width: 100%" />
        </el-form-item>
        <el-form-item v-if="formData.type === 'discount'" label="最高减免(元)">
          <el-input-number v-model="formData.maxDiscount" :min="0" :max="200" clearable style="width: 100%" />
        </el-form-item>
        <el-form-item label="发放数量">
          <el-input-number v-model="formData.totalQuantity" :min="1" :max="10000" style="width: 100%" />
        </el-form-item>
        <el-form-item label="有效期从">
          <el-date-picker v-model="formData.validFrom" type="date" style="width: 100%" />
        </el-form-item>
        <el-form-item label="有效期至">
          <el-date-picker v-model="formData.validTo" type="date" style="width: 100%" />
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="formData.status">
            <el-radio value="active">立即生效</el-radio>
            <el-radio value="inactive">暂不启用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定创建</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.coupon-list {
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

.coupon-value {
  color: #f56c6c;
  font-weight: 600;
}

.quantity-text {
  font-size: 12px;
  color: #909399;
  text-align: center;
  margin-top: 4px;
}
</style>
