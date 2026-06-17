<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { type FormInstance, type FormRules } from 'element-plus'
import { User, Lock, Tools } from '@element-plus/icons-vue'
import { validateLogin } from '../utils/auth'
import { mockUsers } from '../mock/accounts'

const router = useRouter()
const REMEMBERED_USERNAME_KEY = 'yunwan_parking_remembered_username'
const AUTH_TOKEN_KEY = 'yunwan_parking_token'

const loginFormRef = ref<FormInstance>()
const loading = ref(false)
const errorMessage = ref('')
const rememberMe = ref(false)

const loginForm = reactive({
  username: '',
  password: ''
})

const loginRules: FormRules = {
  username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
}

onMounted(() => {
  const rememberedUsername = localStorage.getItem(REMEMBERED_USERNAME_KEY)
  if (rememberedUsername) {
    loginForm.username = rememberedUsername
    rememberMe.value = true
  }
  const token = localStorage.getItem(AUTH_TOKEN_KEY)
  if (token) {
    router.push('/dashboard')
  }
})

const handleRememberMeChange = (val: boolean) => {
  if (!val) {
    localStorage.removeItem(REMEMBERED_USERNAME_KEY)
  }
}

const handleLogin = async () => {
  if (!loginFormRef.value) return

  await loginFormRef.value.validate((valid) => {
    if (!valid) return

    errorMessage.value = ''
    loading.value = true
    setTimeout(() => {
      const result = validateLogin(loginForm.username, loginForm.password)
      if (result.success && result.user) {
        if (rememberMe.value) {
          localStorage.setItem(REMEMBERED_USERNAME_KEY, loginForm.username)
        } else {
          localStorage.removeItem(REMEMBERED_USERNAME_KEY)
        }
        localStorage.setItem(AUTH_TOKEN_KEY, `token_${Date.now()}`)
        localStorage.setItem('userInfo', JSON.stringify(result.user))
        router.push('/dashboard')
      } else {
        errorMessage.value = result.message
      }
      loading.value = false
    }, 500)
  })
}
</script>

<template>
  <div class="login-container">
    <div class="login-card">
      <div class="logo-section">
        <el-icon :size="48" class="logo-icon"><Tools /></el-icon>
        <h1 class="system-title">云湾智慧停车场</h1>
        <h2 class="system-subtitle">智慧停车运营管理平台</h2>
      </div>

      <el-alert
        v-if="errorMessage"
        :title="errorMessage"
        type="error"
        :closable="false"
        show-icon
        class="error-alert"
      />

      <el-form
        ref="loginFormRef"
        :model="loginForm"
        :rules="loginRules"
        class="login-form"
        size="large"
      >
        <el-form-item prop="username">
          <el-input
            v-model="loginForm.username"
            placeholder="请输入账号"
            :prefix-icon="User"
            clearable
          />
        </el-form-item>

        <el-form-item prop="password">
          <el-input
            v-model="loginForm.password"
            type="password"
            placeholder="请输入密码"
            :prefix-icon="Lock"
            show-password
            @keyup.enter="handleLogin"
          />
        </el-form-item>

        <el-form-item>
          <el-checkbox v-model="rememberMe" @change="handleRememberMeChange">
            记住账号
          </el-checkbox>
        </el-form-item>

        <el-form-item>
          <el-button
            type="primary"
            class="login-btn"
            :loading="loading"
            @click="handleLogin"
          >
            登 录
          </el-button>
        </el-form-item>
      </el-form>

      <el-divider>测试账号</el-divider>

      <div class="test-accounts">
        <el-alert
          v-for="user in mockUsers"
          :key="user.role"
          :title="`${user.roleLabel}：${user.username} / ${user.password}`"
          type="info"
          :closable="false"
          show-icon
          class="account-item"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.login-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  position: relative;
  overflow: hidden;
}

.login-container::before {
  content: '';
  position: absolute;
  width: 500px;
  height: 500px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 50%;
  top: -100px;
  right: -100px;
}

.login-container::after {
  content: '';
  position: absolute;
  width: 300px;
  height: 300px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 50%;
  bottom: -50px;
  left: -50px;
}

.login-card {
  width: 420px;
  padding: 40px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  position: relative;
  z-index: 1;
}

.logo-section {
  text-align: center;
  margin-bottom: 32px;
}

.logo-icon {
  color: #667eea;
  margin-bottom: 12px;
}

.system-title {
  text-align: center;
  margin: 0 0 8px;
  font-size: 26px;
  font-weight: 700;
  color: #303133;
}

.system-subtitle {
  text-align: center;
  margin: 0;
  font-size: 14px;
  font-weight: 400;
  color: #909399;
  letter-spacing: 1px;
}

.error-alert {
  margin-bottom: 20px;
}

.login-form {
  margin-bottom: 0;
}

.login-btn {
  width: 100%;
  height: 44px;
  font-size: 16px;
  letter-spacing: 8px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
}

.login-btn:hover {
  opacity: 0.9;
}

.test-accounts {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.account-item :deep(.el-alert__content) {
  width: 100%;
}
</style>
