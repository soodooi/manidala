# 阶段1	
验证 Node.js	node -v && npm -v	输出版本号，无报错	
2	装 wrangler	npm install -g wrangler	安装完成	
3	绑定 CF 账号	npx wrangler login	登录成功提示	
4	验证 wrangler	wrangler -v	输出版本号	
5	打开 VS Code	双击启动，关闭欢迎页	界面正常


# 阶段2
安装 6 个核心必备插件 | 左侧【扩展】栏，依次搜索安装：
1.GitHub Copilot（AI 编码核心）
2.Cloudflare Workers（官方语法提示）
3.Prettier（代码自动格式化）
4.DotENV（环境变量高亮）
5.REST Client（接口测试）
6.SQLite（D1 数据库语法） 
| 3 | 开启 VS Code 自动保存 | 顶部菜单 → 文件 → 勾选【自动保存】 | 修改代码无需手动 Ctrl+S，自动保存 | |
| 4 | 配置代码自动格式化 | 快捷键Ctrl+,打开设置 → 勾选【保存时格式化】 | 保存代码后自动对齐排版，无乱码 | |

# 阶段3

```mermaid
| 序号 | 任务内容（核心目标） | 操作指令（复制粘贴直接运行，无需修改） | 验收标准（完成标志） | 状态✅ |
| :---: | -------------------- | --------------------------------------- | -------------------- | :---: |
| 1 | 创建项目根目录并进入 | mkdir mnd-platform-v1 && cd mnd-platform-v1 | 终端路径显示 mnd-platform-v1 | |
| 2 | 一键生成所有标准化子目录 | mkdir -p workers/shared workers/manidala-admin/src workers/manidala-creator-hub/src workers/manidala-recommendation/src workers/manidala-image-processing/src workers/manidala-image-search/src | VS Code 左侧资源管理器，显示完整目录结构，无缺失文件夹 | |
| 3 | 一键创建根目录 4 个核心空文件 | type nul > deploy-all.bat && type nul > deploy-all.sh && type nul > .env && type nul > .gitignore | 项目根目录下，出现 4 个文件，文件名无误 | |
```

D:\code-space\manidala\manidala-v1\admin\DEVELOPMENT.md
评审一下这个admin开发文档，建立架构文档和配套空文件，基础的功能模块。包括index和其他弹窗页面，子页面等；
在开发文档上写一下开发计划，告诉他你是项目经理，有以下要求