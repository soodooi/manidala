import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import StateContainer from '@/components/common/StateContainer.vue';

describe('StateContainer', () => {
  it('renders loading state', () => {
    const wrapper = mount(StateContainer, {
      props: { loading: true, loadingText: '加载中...' },
    });
    expect(wrapper.text()).toContain('加载中...');
    expect(wrapper.find('.animate-spin').exists()).toBe(true);
  });

  it('renders error state with retry button', async () => {
    const wrapper = mount(StateContainer, {
      props: {
        error: true,
        errorTitle: '加载失败',
        errorMessage: '网络错误',
        showRetry: true,
      },
    });
    expect(wrapper.text()).toContain('加载失败');
    expect(wrapper.text()).toContain('网络错误');
    
    const retryBtn = wrapper.find('button');
    expect(retryBtn.exists()).toBe(true);
    
    await retryBtn.trigger('click');
    expect(wrapper.emitted('retry')).toBeTruthy();
  });

  it('renders empty state', () => {
    const wrapper = mount(StateContainer, {
      props: {
        empty: true,
        emptyTitle: '暂无数据',
        emptyDescription: '当前没有内容',
      },
    });
    expect(wrapper.text()).toContain('暂无数据');
    expect(wrapper.text()).toContain('当前没有内容');
  });

  it('renders slot content when not loading/error/empty', () => {
    const wrapper = mount(StateContainer, {
      props: { loading: false, error: false, empty: false },
      slots: { default: '<div class="test-content">内容</div>' },
    });
    expect(wrapper.find('.test-content').exists()).toBe(true);
    expect(wrapper.text()).toContain('内容');
  });

  it('hides retry button when showRetry is false', () => {
    const wrapper = mount(StateContainer, {
      props: { error: true, showRetry: false },
    });
    expect(wrapper.find('button').exists()).toBe(false);
  });
});
