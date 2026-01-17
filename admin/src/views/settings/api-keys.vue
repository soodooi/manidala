<template>
  <div class="space-y-6">
    <div class="glass-card rounded-lg p-4 flex items-center justify-between">
      <div class="text-sm text-slate-600">
        <span class="font-semibold text-slate-800">{{ list.length }}</span> API Keys
      </div>
      <div class="flex gap-2">
        <button class="btn btn-outline btn-sm" @click="addNewKey">+ Add Key</button>
        <button class="btn btn-primary btn-sm" @click="saveAll" :disabled="saving">
          <span v-if="saving">Saving...</span>
          <span v-else>Save All</span>
        </button>
      </div>
    </div>

    <DataGrid :data="list" :columns="columns" :loading="loading" storage-key="api-keys"
      empty-icon="key" empty-title="No API Keys" empty-description="Click 'Add Key' to configure API keys">
    </DataGrid>

    <div class="glass-card rounded-lg p-4 bg-blue-50">
      <h3 class="text-sm font-medium text-blue-900 mb-2">📚 Configuration Guide</h3>
      <ul class="space-y-1 text-xs text-blue-800">
        <li><strong>SDS:</strong> Required for product sync and order fulfillment</li>
        <li><strong>Shoplazza:</strong> Required for store integration</li>
        <li><strong>Replicate:</strong> Required for background removal (Get token: <a href="https://replicate.com/account/api-tokens" target="_blank" class="underline">replicate.com</a>)</li>
        <li><strong>Custom Keys:</strong> Add any additional API keys your system needs</li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, h } from 'vue'
import api from '@/services/api'
import DataGrid from '@/components/common/DataGrid.vue'
import EditableCell from '@/components/common/EditableCell.vue'
import { createColumnHelper } from '@tanstack/vue-table'

interface ApiKey {
  id: string
  service: string
  key_name: string
  key_value: string
  required: boolean
  description: string
  link?: string
  is_custom?: boolean
  updated_at?: string
}

const columnHelper = createColumnHelper<ApiKey>()

const list = ref<ApiKey[]>([
  { id: 'sds_app_id', service: 'SDS', key_name: 'App ID', key_value: '', required: true, description: 'POD Factory App ID' },
  { id: 'sds_app_secret', service: 'SDS', key_name: 'App Secret', key_value: '', required: true, description: 'POD Factory Secret' },
  { id: 'sds_merchant_no', service: 'SDS', key_name: 'Merchant No', key_value: '', required: true, description: 'Merchant Number' },
  { id: 'shoplazza_shop_name', service: 'Shoplazza', key_name: 'Shop Name', key_value: '', required: true, description: 'Store Name' },
  { id: 'shoplazza_access_token', service: 'Shoplazza', key_name: 'Token', key_value: '', required: true, description: 'Access Token' },
  { id: 'shoplazza_app_uid', service: 'Shoplazza', key_name: 'App UID', key_value: '', required: true, description: 'Application UID' },
  { id: 'shoplazza_app_secret', service: 'Shoplazza', key_name: 'App Secret', key_value: '', required: true, description: 'Application Secret' },
  { id: 'shoplazza_webhook_secret', service: 'Shoplazza', key_name: 'WebHook', key_value: '', required: false, description: 'Webhook Secret Key' },
  { id: 'shoplazza_api_version', service: 'Shoplazza', key_name: 'API version', key_value: '2022-01', required: false, description: 'API Version (default: 2022-01)' },
  { id: 'replicate_api_token', service: 'Replicate', key_name: 'API Token', key_value: '', required: false, description: 'Remove Background', link: 'https://replicate.com/account/api-tokens' },
  { id: 'hf_api_token', service: 'HuggingFace', key_name: 'API Token', key_value: '', required: false, description: 'AI Models (Optional)' },
  { id: 'deepl_api_key', service: 'DeepL', key_name: 'API Key', key_value: '', required: false, description: 'Translation (Optional)' },
  { id: 'openai_api_key', service: 'OpenAI', key_name: 'API Key', key_value: '', required: false, description: 'GPT Models (Optional)' }
])

const loading = ref(false)
const saving = ref(false)

const columns = computed(() => [
  columnHelper.display({
    id: 'status',
    header: '',
    size: 40,
    cell: (info) => {
      const row = info.row.original
      const hasValue = !!row.key_value
      const color = row.required ? (hasValue ? 'bg-green-500' : 'bg-red-500') : (hasValue ? 'bg-green-500' : 'bg-slate-300')
      return h('div', { class: 'flex items-center justify-center' }, [
        h('div', { class: `w-2 h-2 rounded-full ${color}`, title: hasValue ? 'Configured' : (row.required ? 'Required' : 'Not configured') })
      ])
    }
  }),
  columnHelper.accessor('service', {
    header: 'Service',
    size: 100,
    cell: (info) => {
      const row = info.row.original
      if (row.is_custom) {
        return h('input', {
          type: 'text',
          value: row.service,
          placeholder: 'Service name',
          class: 'w-full px-2 py-1 text-sm border border-slate-300 rounded focus:outline-none focus:border-primary-500',
          onInput: (e: any) => { row.service = e.target.value }
        })
      }
      return h('span', { class: 'text-sm font-medium text-slate-800' }, info.getValue())
    }
  }),
  columnHelper.accessor('key_name', {
    header: 'Key Name',
    size: 120,
    cell: (info) => {
      const row = info.row.original
      if (row.is_custom) {
        return h('input', {
          type: 'text',
          value: row.key_name,
          placeholder: 'Key name',
          class: 'w-full px-2 py-1 text-sm border border-slate-300 rounded focus:outline-none focus:border-primary-500',
          onInput: (e: any) => { 
            row.key_name = e.target.value
            row.id = e.target.value.toLowerCase().replace(/\s+/g, '_')
          }
        })
      }
      return h('span', { class: 'text-sm text-slate-700' }, info.getValue())
    }
  }),
  columnHelper.accessor('key_value', {
    header: 'Value',
    size: 300,
    cell: (info) => {
      const row = info.row.original
      return h('input', {
        type: 'password',
        value: row.key_value || '',
        placeholder: row.required ? 'Required' : 'Optional',
        class: 'w-full px-2 py-1 text-sm font-mono border border-slate-300 rounded focus:outline-none focus:border-primary-500',
        onInput: (e: any) => { row.key_value = e.target.value }
      })
    }
  }),
  columnHelper.accessor('description', {
    header: 'Description',
    size: 150,
    cell: (info) => {
      const row = info.row.original
      if (row.is_custom) {
        return h('input', {
          type: 'text',
          value: row.description,
          placeholder: 'Description',
          class: 'w-full px-2 py-1 text-xs border border-slate-300 rounded focus:outline-none focus:border-primary-500',
          onInput: (e: any) => { row.description = e.target.value }
        })
      }
      return h('div', { class: 'flex flex-col' }, [
        h('span', { class: 'text-xs text-slate-600' }, info.getValue()),
        row.link ? h('a', { href: row.link, target: '_blank', class: 'text-xs text-blue-600 hover:underline' }, 'Get Token →') : null
      ])
    }
  }),
  columnHelper.display({
    id: 'link',
    header: 'Link',
    size: 200,
    cell: (info) => {
      const row = info.row.original
      if (row.is_custom) {
        return h('input', {
          type: 'text',
          value: row.link || '',
          placeholder: 'https://...',
          class: 'w-full px-2 py-1 text-xs border border-slate-300 rounded focus:outline-none focus:border-primary-500',
          onInput: (e: any) => { row.link = e.target.value }
        })
      }
      return row.link ? h('a', { href: row.link, target: '_blank', class: 'text-xs text-blue-600 hover:underline' }, 'Get Token →') : h('span', { class: 'text-xs text-slate-400' }, '-')
    }
  }),
  columnHelper.display({
    id: 'actions',
    header: '',
    size: 60,
    cell: (info) => {
      const row = info.row.original
      if (row.is_custom) {
        return h('button', {
          class: 'text-xs text-red-600 hover:text-red-800',
          onClick: () => deleteKey(row)
        }, 'Delete')
      }
      return h('span', { class: `text-xs px-2 py-1 rounded ${row.required ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-500'}` }, row.required ? 'Required' : 'Optional')
    }
  })
])

onMounted(() => {
  loadKeys()
})

async function loadKeys() {
  loading.value = true
  try {
    const response: any = await api.get('/v2/settings/api-keys')
    if (response.code === 200 && response.data) {
      const data = response.data
      
      // 更新预定义的 keys
      list.value.forEach(item => {
        if (data[item.id]) {
          item.key_value = data[item.id]
        }
      })
      
      // 加载自定义 keys
      if (data.custom_keys && Array.isArray(data.custom_keys)) {
        data.custom_keys.forEach((customKey: any) => {
          list.value.push({
            id: customKey.id,
            service: customKey.service,
            key_name: customKey.key_name,
            key_value: customKey.key_value,
            required: false,
            description: customKey.description || '',
            link: customKey.link || '',
            is_custom: true
          })
        })
      }
    }
  } catch (error: any) {
    console.error('Failed to load API keys:', error)
  } finally {
    loading.value = false
  }
}

function addNewKey() {
  const newKey: ApiKey = {
    id: 'custom_' + Date.now(),
    service: 'Custom Service',
    key_name: 'API Key',
    key_value: '',
    required: false,
    description: 'Custom API key',
    link: '',
    is_custom: true
  }
  list.value.push(newKey)
}

function deleteKey(row: ApiKey) {
  if (confirm(`Delete ${row.service} - ${row.key_name}?`)) {
    const index = list.value.findIndex(k => k.id === row.id)
    if (index > -1) {
      list.value.splice(index, 1)
    }
  }
}

function updateKey(row: ApiKey, value: string) {
  row.key_value = value
}

async function saveAll() {
  saving.value = true
  try {
    const data: Record<string, any> = {}
    const customKeys: any[] = []
    
    list.value.forEach(item => {
      if (item.is_custom) {
        customKeys.push({
          id: item.id,
          service: item.service,
          key_name: item.key_name,
          key_value: item.key_value,
          description: item.description,
          link: item.link || ''
        })
      } else {
        // 保存所有预定义的 keys，包括空值
        data[item.id] = item.key_value || ''
      }
    })
    
    if (customKeys.length > 0) {
      data.custom_keys = customKeys
    }
    
    const response: any = await api.post('/v2/settings/api-keys', data)
    
    // api 拦截器已经返回 response.data，所以直接访问 code
    if (response.code === 200) {
      alert('✅ API keys saved successfully!')
      loadKeys() // 重新加载
    } else {
      throw new Error(response.msg || 'Save failed')
    }
  } catch (error: any) {
    console.error('Failed to save API keys:', error)
    alert('❌ Failed to save API keys: ' + (error.message || 'Unknown error'))
  } finally {
    saving.value = false
  }
}
</script>
