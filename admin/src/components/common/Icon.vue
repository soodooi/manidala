<template>
  <component :is="icon" :class="[sizeClass, colorClass]" />
</template>

<script setup lang="ts">
import { computed } from 'vue';
import {
  Home, Package, ShoppingCart, Users, FileImage,
  Sparkles, Settings, LogOut, Search, Bell,
  Plus, Edit, Trash2, Eye, Upload, Download,
  RefreshCw, ChevronLeft, ChevronRight, Check, X,
  BarChart3, TrendingUp, DollarSign, Filter, MoreHorizontal,
  Database, Layers, FileText, Image, Clock, Box, List, Loader, CheckCircle, Percent
} from 'lucide-vue-next';

interface Props {
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  color?: 'primary' | 'secondary' | 'danger' | 'muted';
}

const props = withDefaults(defineProps<Props>(), {
  size: 'md',
  color: 'primary',
});

const iconMap: Record<string, any> = {
  home: Home,
  package: Package,
  'shopping-cart': ShoppingCart,
  users: Users,
  'folder-image': FileImage,
  sparkles: Sparkles,
  settings: Settings,
  'log-out': LogOut,
  search: Search,
  bell: Bell,
  plus: Plus,
  edit: Edit,
  'trash-2': Trash2,
  eye: Eye,
  upload: Upload,
  download: Download,
  'refresh-cw': RefreshCw,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  check: Check,
  x: X,
  'bar-chart-3': BarChart3,
  'trending-up': TrendingUp,
  'dollar-sign': DollarSign,
  filter: Filter,
  'more-horizontal': MoreHorizontal,
  database: Database,
  layers: Layers,
  'file-text': FileText,
  image: Image,
  clock: Clock,
  box: Box,
  list: List,
  loader: Loader,
  'check-circle': CheckCircle,
  percent: Percent,
};

const icon = computed(() => iconMap[props.name] || Home);

const sizeClass = computed(() => {
  const sizes = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
    xl: 'w-8 h-8',
  };
  return sizes[props.size];
});

const colorClass = computed(() => {
  const colors = {
    primary: 'text-primary-600',
    secondary: 'text-slate-500',
    danger: 'text-red-600',
    muted: 'text-slate-400',
  };
  return colors[props.color];
});
</script>
