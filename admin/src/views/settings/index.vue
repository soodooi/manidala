<template>
  <div class="space-y-6 max-w-4xl">
    <!-- SDS Configuration -->
    <div class="card p-6">
      <h3 class="text-lg font-medium mb-4">SDS 配置</h3>
      <div class="space-y-4">
        <div>
          <label class="label">App ID</label>
          <input v-model="sdsConfig.appId" type="text" class="input" />
        </div>
        <div>
          <label class="label">App Secret</label>
          <input v-model="sdsConfig.appSecret" type="password" class="input" />
        </div>
        <div>
          <label class="label">商户号</label>
          <input v-model="sdsConfig.merchantNo" type="text" class="input" />
        </div>
        <div class="flex items-center justify-between pt-4">
          <div class="flex items-center">
            <span class="text-sm text-gray-500 mr-2">状态:</span>
            <span
              class="px-2 py-1 text-xs font-medium rounded-full"
              :class="sdsConfig.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'"
            >
              {{ sdsConfig.status === 'active' ? '已启用' : '已禁用' }}
            </span>
          </div>
          <button class="btn btn-primary" @click="saveSdsConfig">保存配置</button>
        </div>
      </div>
    </div>

    <!-- Shoplazza Configuration -->
    <div class="card p-6">
      <h3 class="text-lg font-medium mb-4">Shoplazza 配置</h3>
      <div class="space-y-4">
        <div>
          <label class="label">店铺名称</label>
          <input v-model="shoplazzaConfig.shopName" type="text" class="input" />
        </div>
        <div>
          <label class="label">API Key</label>
          <input v-model="shoplazzaConfig.apiKey" type="password" class="input" />
        </div>
        <div>
          <label class="label">API Secret</label>
          <input v-model="shoplazzaConfig.apiSecret" type="password" class="input" />
        </div>
        <div class="flex items-center justify-between pt-4">
          <div class="flex items-center">
            <span class="text-sm text-gray-500 mr-2">状态:</span>
            <span
              class="px-2 py-1 text-xs font-medium rounded-full"
              :class="shoplazzaConfig.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'"
            >
              {{ shoplazzaConfig.status === 'active' ? '已启用' : '已禁用' }}
            </span>
          </div>
          <button class="btn btn-primary" @click="saveShoplazzaConfig">保存配置</button>
        </div>
      </div>
    </div>

    <!-- Exchange Rate Configuration -->
    <div class="card p-6">
      <h3 class="text-lg font-medium mb-4">汇率配置</h3>
      <div class="space-y-4">
        <div>
          <label class="label">人民币对美元汇率 (CNY/USD)</label>
          <input v-model.number="exchangeRate.CNY_USD" type="number" step="0.0001" class="input" />
          <p class="text-xs text-gray-500 mt-1">1 CNY = ? USD</p>
        </div>
        <div>
          <label class="label">美元对人民币汇率 (USD/CNY)</label>
          <input v-model.number="exchangeRate.USD_CNY" type="number" step="0.01" class="input" />
          <p class="text-xs text-gray-500 mt-1">1 USD = ? CNY</p>
        </div>
        <div class="pt-4">
          <button class="btn btn-primary" @click="saveExchangeRate">保存汇率</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';

const sdsConfig = ref({
  appId: '',
  appSecret: '',
  merchantNo: 'Pandagooo',
  status: 'active',
});

const shoplazzaConfig = ref({
  shopName: 'mnd-app',
  apiKey: '',
  apiSecret: '',
  status: 'active',
});

const exchangeRate = ref({
  CNY_USD: 0.1386,
  USD_CNY: 7.21,
});

function saveSdsConfig() {
  console.log('Save SDS config:', sdsConfig.value);
}

function saveShoplazzaConfig() {
  console.log('Save Shoplazza config:', shoplazzaConfig.value);
}

function saveExchangeRate() {
  console.log('Save exchange rate:', exchangeRate.value);
}
</script>
