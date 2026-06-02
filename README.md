# 数学家教辅助软件 (Math Tutor)

面向中国 K-12（小学到高中）的数学家教辅助移动应用。

## 核心功能

1. **诊断性测评**：自适应测验（CAT），精准测算学生水平
2. **个性化辅导策略**：基于测评结果生成针对性辅导计划
3. **教学 PPT**：模板驱动生成教学课件，支持移动端查看
4. **试题分步讲解**：渐进式展示解题步骤
5. **整卷练习**：真题 + AI 生成的模拟试卷

## 技术栈

| 层 | 技术 |
|---|---|
| 移动端 | React Native + Expo (Expo Router) |
| 后端 | Node.js + Fastify + TypeScript |
| 数据库 | PostgreSQL + Drizzle ORM |
| 缓存/队列 | Redis + BullMQ |
| 本地存储 | expo-sqlite |
| AI | Vercel AI SDK (DeepSeek/Qwen) |

## 项目结构

```
math-tutor/
├── packages/
│   ├── shared/      # 共享类型、Zod Schema、常量
│   ├── backend/     # Fastify 后端 API
│   └── mobile/      # Expo React Native 移动端
├── scripts/         # 工具脚本
├── docs/            # 文档
└── turbo.json       # Turborepo 配置
```

## 快速开始

### 前置要求

- Node.js >= 22
- pnpm >= 9
- PostgreSQL >= 16
- Redis (可选，Phase 3+)

### 安装依赖

```bash
pnpm install
```

### 配置环境变量

```bash
cp packages/backend/.env.example packages/backend/.env
# 编辑 .env 修改数据库连接等信息
```

### 数据库迁移和种子数据

```bash
# 生成迁移文件
pnpm db:generate

# 执行迁移
pnpm db:migrate

# 导入知识点种子数据
pnpm db:seed
```

### 启动开发服务器

```bash
# 启动后端 (http://localhost:3000)
pnpm --filter @math-tutor/backend dev

# 启动移动端 (Expo Go)
pnpm --filter @math-tutor/mobile dev
```

## API 端点

| 模块 | 端点 |
|---|---|
| 健康检查 | `GET /api/v1/health` |
| 认证 | `POST /api/v1/auth/register`, `/login`, `/refresh` |
| 学生管理 | `CRUD /api/v1/students` |

## 实施阶段

- **第 1 阶段** ✅ 基础搭建（Monorepo、数据库、认证、学生管理）
- **第 2 阶段** 🚧 测评引擎（CAT 自适应测评、结果分析）
- **第 3 阶段** 📋 辅导内容（PPT 模板、题目讲解）
- **第 4 阶段** 🤖 试卷与 AI（试卷组装、AI 辅导对话）
- **第 5 阶段** ✨ 打磨发布（离线优化、性能、发布）

## 许可证

MIT
