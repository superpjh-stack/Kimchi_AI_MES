# 꽃순이김치 AI MES — 디자인 시스템

> 버전: 1.0.0 | 작성일: 2026-04-24 | 작성자: Frontend Architect Agent

---

## 목차

1. [디자인 컨셉 & 브랜딩](#1-디자인-컨셉--브랜딩)
2. [디자인 토큰 (Tailwind 커스텀)](#2-디자인-토큰-tailwind-커스텀)
3. [컴포넌트 목록 (Atomic Design)](#3-컴포넌트-목록-atomic-design)
4. [레이아웃 시스템](#4-레이아웃-시스템)
5. [공통 UI 패턴](#5-공통-ui-패턴)
6. [접근성 & 현장 UX](#6-접근성--현장-ux)

---

## 1. 디자인 컨셉 & 브랜딩

### 1.1 UI 무드보드 — 개념 설명

**키워드:** 신뢰 · 정밀 · 현장감 · 한국 전통

꽃순이김치의 빨간 브랜드 색상을 유지하면서, MES 소프트웨어에 요구되는 **전문성과 데이터 가독성**을 중심으로 설계한다. 과도한 장식 없이 정보 밀도가 높은 대시보드 스타일이지만, 공장 현장 사용자가 한눈에 상태를 파악할 수 있도록 **색상 코딩과 계층 구조**를 명확히 한다.

- **주조 분위기:** Light Mode 기본 (공장 PC 밝은 환경). 다크 모드는 야간 모니터링 대시보드용으로 선택 제공
- **레이아웃 밀도:** Comfortable — 데이터 밀도는 높되 줄간격과 여백으로 피로감 최소화
- **시각 언어:** 직선과 약한 곡률(border-radius 6-8px), 그림자 최소화, 색상으로 상태 전달
- **아이콘 스타일:** Lucide Icons (outline style) — 선명도가 높고 한국어 레이블과 자연스럽게 병기

### 1.2 컬러 팔레트

#### Primary — Kimchi Red

김치 빨강에서 착안하되, 채도를 낮춰 업무용 소프트웨어에 적합한 톤으로 조정.

| Token | Hex | HSL | 용도 |
|-------|-----|-----|------|
| `kimchi-50` | `#FFF1F0` | `3 100% 97%` | 배경 하이라이트 |
| `kimchi-100` | `#FFE1DE` | `5 100% 93%` | 호버 배경 |
| `kimchi-200` | `#FFC3BC` | `5 100% 87%` | 테두리 강조 |
| `kimchi-300` | `#FF9488` | `5 100% 77%` | 비활성 상태 |
| `kimchi-400` | `#FF6055` | `3 100% 67%` | 보조 액션 |
| `kimchi-500` | `#E8352A` | `3 79% 54%` | **Primary 기본** |
| `kimchi-600` | `#C42A20` | `4 71% 45%` | 호버 상태 |
| `kimchi-700` | `#9E1F16` | `4 69% 36%` | 프레스 상태 |
| `kimchi-800` | `#791710` | `4 71% 27%` | 텍스트 강조 |
| `kimchi-900` | `#52100B` | `5 70% 18%` | 다크 배경용 |

#### Neutral — Cool Gray

데이터 테이블, 텍스트, 배경 전반에 사용. 약간 차가운 톤으로 정밀도 느낌.

| Token | Hex | 용도 |
|-------|-----|------|
| `neutral-50` | `#F8FAFC` | 페이지 배경 |
| `neutral-100` | `#F1F5F9` | 카드/섹션 배경 |
| `neutral-200` | `#E2E8F0` | 테두리, 구분선 |
| `neutral-300` | `#CBD5E1` | 비활성 테두리 |
| `neutral-400` | `#94A3B8` | Placeholder 텍스트 |
| `neutral-500` | `#64748B` | 보조 텍스트 |
| `neutral-600` | `#475569` | 본문 텍스트 |
| `neutral-700` | `#334155` | 제목 텍스트 |
| `neutral-800` | `#1E293B` | 강조 텍스트 |
| `neutral-900` | `#0F172A` | 사이드바 배경 |

#### Semantic Colors — 상태 표현

색각 이상 사용자를 위해 색상 단독이 아닌 **아이콘 + 텍스트를 반드시 병기**.

| Token | Hex | 의미 | 색각 보완 |
|-------|-----|------|----------|
| `status-pass` | `#16A34A` | 합격 / 정상 | 체크 아이콘 병기 |
| `status-pass-bg` | `#F0FDF4` | 합격 배경 | — |
| `status-fail` | `#DC2626` | 불합격 / 위험 | X 아이콘 + 볼드 텍스트 |
| `status-fail-bg` | `#FEF2F2` | 불합격 배경 | — |
| `status-warn` | `#D97706` | 경고 / 주의 | 삼각 경고 아이콘 |
| `status-warn-bg` | `#FFFBEB` | 경고 배경 | — |
| `status-info` | `#2563EB` | 검사중 / 정보 | 시계 아이콘 |
| `status-info-bg` | `#EFF6FF` | 검사중 배경 | — |
| `status-neutral` | `#64748B` | 대기 / 미확인 | 빼기(-) 아이콘 |
| `status-neutral-bg` | `#F8FAFC` | 대기 배경 | — |

#### AI 전용 색상

| Token | Hex | 용도 |
|-------|-----|------|
| `ai-purple` | `#7C3AED` | AI 분석 결과, AI 배지 |
| `ai-purple-bg` | `#F5F3FF` | AI 추천 카드 배경 |

---

### 1.3 타이포그래피 시스템 (한국어 최적화)

#### 폰트 패밀리

```css
/* globals.css */
@import url('https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css');

:root {
  --font-sans: 'Pretendard Variable', 'Pretendard', -apple-system,
    BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif;
  --font-mono: 'JetBrains Mono', 'D2Coding', 'Courier New', monospace;
}
```

**Pretendard를 선택한 이유:**
- 한글/영문 혼용 시 자간·행간 균형이 우수
- Variable Font로 번들 크기 최소화
- 가독성 높은 고령 사용자 친화적 자형

#### 타이포그래피 스케일

| Token | Size | Line-height | Weight | 용도 |
|-------|------|-------------|--------|------|
| `text-display` | 30px / 1.875rem | 1.2 | 700 | 대시보드 핵심 KPI 숫자 |
| `text-h1` | 24px / 1.5rem | 1.3 | 700 | 페이지 제목 |
| `text-h2` | 20px / 1.25rem | 1.35 | 600 | 섹션 제목 |
| `text-h3` | 17px / 1.0625rem | 1.4 | 600 | 카드 제목, 테이블 헤더 |
| `text-body-lg` | 16px / 1rem | 1.6 | 400 | 주요 본문, 폼 레이블 |
| `text-body` | 15px / 0.9375rem | 1.6 | 400 | 일반 본문 |
| `text-body-sm` | 14px / 0.875rem | 1.5 | 400 | 보조 텍스트, 캡션 |
| `text-caption` | 12px / 0.75rem | 1.4 | 400 | 타임스탬프, 단위 표기 |
| `text-badge` | 12px / 0.75rem | 1 | 600 | 배지, 태그 |

**최소 폰트 크기 정책:** 본문 14px 미만 사용 금지. 고령 사용자(40-55세)는 12px 이하를 식별하기 어려우므로 캡션 영역도 12px 이상 유지.

---

## 2. 디자인 토큰 (Tailwind 커스텀)

### 2.1 tailwind.config.ts

```typescript
// tailwind.config.ts
import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Brand
        kimchi: {
          50:  '#FFF1F0',
          100: '#FFE1DE',
          200: '#FFC3BC',
          300: '#FF9488',
          400: '#FF6055',
          500: '#E8352A',  // primary
          600: '#C42A20',
          700: '#9E1F16',
          800: '#791710',
          900: '#52100B',
        },
        // Semantic Status
        status: {
          pass:        '#16A34A',
          'pass-bg':   '#F0FDF4',
          fail:        '#DC2626',
          'fail-bg':   '#FEF2F2',
          warn:        '#D97706',
          'warn-bg':   '#FFFBEB',
          info:        '#2563EB',
          'info-bg':   '#EFF6FF',
          neutral:     '#64748B',
          'neutral-bg':'#F8FAFC',
        },
        // AI
        ai: {
          purple:    '#7C3AED',
          'purple-bg': '#F5F3FF',
        },
        // Override Tailwind slate for neutral
        neutral: {
          50:  '#F8FAFC',
          100: '#F1F5F9',
          200: '#E2E8F0',
          300: '#CBD5E1',
          400: '#94A3B8',
          500: '#64748B',
          600: '#475569',
          700: '#334155',
          800: '#1E293B',
          900: '#0F172A',
        },
      },
      fontFamily: {
        sans: [
          'Pretendard Variable',
          'Pretendard',
          '-apple-system',
          'BlinkMacSystemFont',
          'Apple SD Gothic Neo',
          'Noto Sans KR',
          'sans-serif',
        ],
        mono: ['JetBrains Mono', 'D2Coding', 'monospace'],
      },
      fontSize: {
        'display': ['1.875rem', { lineHeight: '1.2', fontWeight: '700' }],
        'h1':      ['1.5rem',   { lineHeight: '1.3', fontWeight: '700' }],
        'h2':      ['1.25rem',  { lineHeight: '1.35', fontWeight: '600' }],
        'h3':      ['1.0625rem',{ lineHeight: '1.4', fontWeight: '600' }],
        'body-lg': ['1rem',     { lineHeight: '1.6', fontWeight: '400' }],
        'body':    ['0.9375rem',{ lineHeight: '1.6', fontWeight: '400' }],
        'body-sm': ['0.875rem', { lineHeight: '1.5', fontWeight: '400' }],
        'caption': ['0.75rem',  { lineHeight: '1.4', fontWeight: '400' }],
        'badge':   ['0.75rem',  { lineHeight: '1',   fontWeight: '600' }],
      },
      spacing: {
        // 4px grid 기반
        '0.5': '2px',
        '1':   '4px',
        '2':   '8px',
        '3':   '12px',
        '4':   '16px',
        '5':   '20px',
        '6':   '24px',
        '8':   '32px',
        '10':  '40px',
        '12':  '48px',
        '16':  '64px',
        '20':  '80px',
        // 레이아웃 전용
        'sidebar':        '240px',
        'sidebar-collapsed': '64px',
        'header':         '60px',
        'content-max':    '1440px',
      },
      borderRadius: {
        'none': '0',
        'sm':   '4px',
        'DEFAULT': '6px',
        'md':   '8px',
        'lg':   '12px',
        'xl':   '16px',
        'full': '9999px',
      },
      boxShadow: {
        'card':   '0 1px 3px 0 rgb(0 0 0 / 0.08), 0 1px 2px -1px rgb(0 0 0 / 0.05)',
        'panel':  '0 4px 6px -1px rgb(0 0 0 / 0.07), 0 2px 4px -2px rgb(0 0 0 / 0.05)',
        'modal':  '0 20px 25px -5px rgb(0 0 0 / 0.12), 0 8px 10px -6px rgb(0 0 0 / 0.08)',
        'toast':  '0 10px 15px -3px rgb(0 0 0 / 0.10), 0 4px 6px -4px rgb(0 0 0 / 0.08)',
      },
      screens: {
        'mobile':  '375px',
        'tablet':  '768px',
        'desktop': '1280px',
        'wide':    '1920px',
      },
      // 터치 타겟 최소 크기 (현장 UX)
      minHeight: {
        'touch':    '44px',
        'touch-lg': '52px',
      },
      minWidth: {
        'touch':    '44px',
        'touch-lg': '52px',
      },
    },
  },
  plugins: [],
};

export default config;
```

### 2.2 globals.css (CSS 변수)

```css
/* src/app/globals.css */
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    /* shadcn/ui 호환 CSS 변수 */
    --background: 248 250 252;        /* neutral-50 */
    --foreground: 51 65 85;           /* neutral-700 */
    --card: 255 255 255;
    --card-foreground: 30 41 59;      /* neutral-800 */
    --primary: 232 53 42;             /* kimchi-500 */
    --primary-foreground: 255 241 240;/* kimchi-50 */
    --secondary: 241 245 249;         /* neutral-100 */
    --secondary-foreground: 71 85 105;/* neutral-600 */
    --muted: 241 245 249;
    --muted-foreground: 148 163 184;  /* neutral-400 */
    --accent: 255 225 222;            /* kimchi-100 */
    --accent-foreground: 158 31 22;   /* kimchi-700 */
    --destructive: 220 38 38;
    --border: 226 232 240;            /* neutral-200 */
    --input: 226 232 240;
    --ring: 232 53 42;                /* kimchi-500 */
    --radius: 0.375rem;               /* 6px */
  }

  /* 기본 요소 스타일 */
  body {
    @apply bg-neutral-50 text-neutral-700 font-sans text-body antialiased;
  }

  /* 포커스 링 — 현장 사용자 가시성 */
  *:focus-visible {
    @apply outline-2 outline-offset-2 outline-kimchi-500;
  }

  /* 스크롤바 커스텀 */
  ::-webkit-scrollbar { @apply w-1.5 h-1.5; }
  ::-webkit-scrollbar-track { @apply bg-neutral-100; }
  ::-webkit-scrollbar-thumb { @apply bg-neutral-300 rounded-full; }
  ::-webkit-scrollbar-thumb:hover { @apply bg-neutral-400; }
}
```

---

## 3. 컴포넌트 목록 (Atomic Design)

### 3.1 Atoms — 기본 단위

#### Button

```tsx
// src/components/ui/Button.tsx
// Variants: primary | secondary | outline | ghost | destructive | ai
// Sizes: sm | md | lg | xl (현장 터치 고려)
// States: default | hover | active | disabled | loading

interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'ai';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
}
```

| Variant | 배경 | 텍스트 | 용도 |
|---------|------|--------|------|
| `primary` | `kimchi-500` | white | 주요 액션 (저장, 확인) |
| `secondary` | `neutral-100` | `neutral-700` | 보조 액션 |
| `outline` | transparent | `kimchi-500` | 취소, 뒤로가기 |
| `ghost` | transparent | `neutral-600` | 테이블 인라인 액션 |
| `destructive` | `status-fail` | white | 삭제, 불합격 처리 |
| `ai` | `ai-purple` | white | AI 분석 실행 |

| Size | Height | Padding | Font | 용도 |
|------|--------|---------|------|------|
| `sm` | 32px | px-3 | 13px | 테이블 내 인라인 버튼 |
| `md` | 40px | px-4 | 14px | 일반 폼 버튼 |
| `lg` | 48px | px-6 | 15px | 주요 CTA, 현장 태블릿 |
| `xl` | 56px | px-8 | 16px | 모바일 긴급 버튼 |

#### Input / Textarea

```tsx
// Variants: default | error | success | disabled
// Sizes: sm | md | lg
// 특이사항: 한국어 IME 조합 중 유효성 검사 지연 처리 필요

interface InputProps {
  size?: 'sm' | 'md' | 'lg';
  state?: 'default' | 'error' | 'success';
  errorMessage?: string;
  helperText?: string;
  unit?: string;          // "kg", "℃", "%" 등 단위 표기
  prefix?: React.ReactNode;
  suffix?: React.ReactNode;
}
```

| Size | Height | Font | 용도 |
|------|--------|------|------|
| `sm` | 32px | 13px | 테이블 인라인 편집 |
| `md` | 40px | 15px | 일반 폼 |
| `lg` | 48px | 16px | 현장 태블릿 입력 |

#### Badge / StatusBadge

```tsx
// StatusBadge: 합격|불합격|검사중|출하완료|대기|취소|AI분석중
// 색상 + 아이콘 + 텍스트 3요소 조합 (색각 이상 대응)

type InspectionStatus =
  | 'pass'      // 합격 — 초록 체크
  | 'fail'      // 불합격 — 빨강 X
  | 'inspecting'// 검사중 — 파랑 시계
  | 'shipped'   // 출하완료 — 중립 화살표
  | 'pending'   // 대기 — 회색 마이너스
  | 'cancelled' // 취소 — 회색 X
  | 'ai-analyzing'; // AI분석중 — 보라 스피너
```

#### Icon

- 라이브러리: Lucide React (v0.400+)
- 크기: 16px (sm), 20px (md, 기본), 24px (lg), 32px (xl)
- 공장 현장 전용 아이콘 매핑:

| 의미 | Lucide 아이콘 |
|------|--------------|
| 입고검사 | `PackageCheck` |
| 재고 | `Warehouse` |
| 생산 | `Factory` |
| 품질 | `ClipboardCheck` |
| 출하 | `Truck` |
| AI 분석 | `BrainCircuit` |
| 알림 | `BellRing` |
| 위험/불합격 | `AlertTriangle` |
| 합격 | `CheckCircle2` |

#### Skeleton

```tsx
// Variants: text | rect | circle | table-row | card
// 애니메이션: pulse (shimmer보다 접근성 높음)
// 사용: 데이터 로딩 시 레이아웃 시프트 방지

interface SkeletonProps {
  variant?: 'text' | 'rect' | 'circle' | 'table-row' | 'card';
  width?: string | number;
  height?: string | number;
  rows?: number; // variant="text" 일 때
}
```

#### Spinner

- 크기: sm(16px), md(24px), lg(40px)
- 색상: `kimchi-500` (기본), `white` (버튼 내부), `ai-purple` (AI 작업)
- `prefers-reduced-motion` 설정 시 정적 아이콘으로 대체

---

### 3.2 Molecules — 복합 단위

#### FormField

```tsx
// Label + Input + ErrorMessage + HelperText 조합
// 레이블은 항상 위쪽 배치 (한국어 가독성)

interface FormFieldProps {
  label: string;
  required?: boolean;
  htmlFor: string;
  errorMessage?: string;
  helperText?: string;
  children: React.ReactNode;
}
```

#### SearchBar

```tsx
// Input + 검색 아이콘 + 클리어 버튼
// Debounce: 300ms (한국어 IME 완성 후 검색)
// 현장 환경: 바코드 스캐너 입력 지원 (onKeyDown Enter 즉시 검색)
```

#### Pagination

```tsx
// 대량 데이터 테이블 전용
// 페이지 선택: [이전] [1] [2] [3] [...] [n] [다음]
// 페이지당 행 수: 10 | 20 | 50 (드롭다운)
// 현재 위치 표시: "총 247건 중 1-20"
```

#### DateRangePicker

```tsx
// 생산 실적, 출하 이력 등 기간 조회
// 단축 버튼: 오늘 | 이번주 | 이번달 | 지난달 | 직접입력
// 한국어 로케일 (월요일 시작)
```

#### Toast

```tsx
// Variants: success | error | warning | info | ai
// 위치: top-right (기본), top-center (모바일)
// 지속 시간: success 3초, error 5초, warning 4초, ai 8초
// 스택 최대: 3개 (초과 시 오래된 것부터 제거)

interface ToastProps {
  variant: 'success' | 'error' | 'warning' | 'info' | 'ai';
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
  duration?: number;
}
```

#### ConfirmDialog

```tsx
// 파괴적 액션 (삭제, 불합격 확정) 전 이중 확인
// 필수 요소: 제목 + 상세 설명 + 취소버튼(outline) + 확인버튼(destructive)
// Enter 키로 확인 실행 방지 (실수 방지)
```

#### KPICard

```tsx
// 대시보드 핵심 지표 표시
interface KPICardProps {
  label: string;           // "오늘 생산량"
  value: string | number;  // "1,240"
  unit?: string;           // "kg"
  trend?: {
    value: number;         // +12.5
    direction: 'up' | 'down' | 'flat';
    label: string;         // "전일 대비"
  };
  status?: 'normal' | 'warn' | 'danger';
  icon?: React.ReactNode;
}
```

---

### 3.3 Organisms — 복합 UI 블록

#### DataTable

```tsx
// 핵심 컴포넌트: MES 전반 대량 데이터 표시
// 기능: 정렬 | 필터 | 페이지네이션 | 행 선택 | 인라인 편집
// 가상화: 1000행 이상 시 TanStack Virtual 사용

interface DataTableProps<T> {
  columns: ColumnDef<T>[];
  data: T[];
  isLoading?: boolean;
  pagination?: PaginationState;
  sorting?: SortingState;
  rowSelection?: boolean;
  onRowClick?: (row: T) => void;
  emptyState?: React.ReactNode;
  stickyHeader?: boolean;   // 긴 테이블 헤더 고정
}
```

#### InspectionForm

```tsx
// 입고검사 / 품질검사 데이터 입력 폼
// 섹션 구조: 기본정보 → 검사항목(pH/염도/중량 등) → 판정 → 비고
// 자동저장: 30초마다 localStorage 임시저장
// 네트워크 오프라인 시: 저장 버튼 비활성화 + 경고 배너 표시
```

#### SidebarNav

```tsx
// 전체 앱 좌측 네비게이션
// 접힘/펼침 토글 지원 (icon-only 모드)
// 현재 메뉴 강조: kimchi-500 배경 + 좌측 3px 인디케이터 바
```

#### Header

```tsx
// 상단 고정 헤더
// 구성: [햄버거/로고] [페이지 제목] [알림벨] [사용자 정보]
// 알림 벨: 읽지 않은 수 배지 (최대 99+)
```

#### AlertBanner

```tsx
// AI 이상감지, 시스템 오류 등 전역 알림
// 위치: Header 아래 고정 (sticky)
// Variants: critical(빨강) | warning(주황) | info(파랑) | ai(보라)
// 닫기 버튼 + 자세히 보기 링크
```

#### OfflineBanner

```tsx
// 네트워크 오프라인 시 항상 표시
// 위치: 최상단 (Header 위)
// 색상: 진한 주황 배경, 흰 텍스트
// 메시지: "오프라인 상태입니다. 데이터 저장이 불가합니다."
// 온라인 복구 시 자동 제거 + 성공 토스트
```

---

## 4. 레이아웃 시스템

### 4.1 전체 앱 레이아웃 구조

```
┌─────────────────────────────────────────────────────────────┐
│  OfflineBanner (네트워크 오프라인 시에만 표시, h-10)          │
├──────────┬──────────────────────────────────────────────────┤
│          │  Header (h-[60px], sticky top-0, z-40)          │
│          │  [햄버거] [페이지제목]     [알림] [사용자]        │
│ Sidebar  ├──────────────────────────────────────────────────┤
│ (w-60)   │  AlertBanner (조건부, sticky, z-30)              │
│          ├──────────────────────────────────────────────────┤
│          │                                                  │
│  [로고]  │  <main> Content Area                             │
│          │  max-w-[1440px] mx-auto                         │
│  [메뉴]  │  px-6 py-6                                       │
│          │                                                  │
│  [하단]  │                                                  │
│          │                                                  │
└──────────┴──────────────────────────────────────────────────┘
```

### 4.2 사이드바 네비게이션

```tsx
// src/components/layout/SidebarNav.tsx

const navigationItems = [
  {
    section: null,  // 최상위
    items: [
      { label: '대시보드', icon: 'LayoutDashboard', href: '/' },
    ]
  },
  {
    section: '생산관리',
    items: [
      { label: '입고검사',   icon: 'PackageCheck', href: '/incoming' },
      { label: '재고관리',   icon: 'Warehouse',    href: '/inventory' },
      { label: '생산실적',   icon: 'Factory',      href: '/production' },
    ]
  },
  {
    section: '품질관리',
    items: [
      { label: '품질검사',   icon: 'ClipboardCheck', href: '/quality' },
      { label: '출하관리',   icon: 'Truck',          href: '/shipment' },
    ]
  },
  {
    section: 'AI 분석',
    items: [
      { label: 'AI 이상감지', icon: 'BrainCircuit', href: '/ai/anomaly',
        badge: { text: 'NEW', variant: 'ai' } },
      { label: 'AI 리포트',   icon: 'BarChart3',   href: '/ai/report' },
    ]
  },
  {
    section: '설정',
    items: [
      { label: '기준정보',   icon: 'Settings2',   href: '/master' },
      { label: '사용자관리', icon: 'Users',        href: '/users',
        requiredRole: 'admin' },
    ]
  },
];
```

**사이드바 상태:**
- 펼침(기본): `w-[240px]`, 아이콘 + 텍스트
- 접힘: `w-[64px]`, 아이콘만 (툴팁으로 레이블 표시)
- 모바일: Sheet(오버레이 드로어) 방식

**현재 메뉴 스타일:**
```css
/* 활성 메뉴 아이템 */
.nav-item-active {
  @apply bg-kimchi-50 text-kimchi-700 font-semibold
         border-l-[3px] border-kimchi-500;
}
/* 비활성 메뉴 아이템 */
.nav-item-default {
  @apply text-neutral-500 hover:bg-neutral-100 hover:text-neutral-700
         border-l-[3px] border-transparent;
}
```

### 4.3 반응형 브레이크포인트 전략

| 구간 | 너비 | 환경 | 레이아웃 변화 |
|------|------|------|--------------|
| `mobile` | 375px~ | 스마트폰 (긴급 알림) | 사이드바 → 하단 Sheet 토글, 콘텐츠 단일 컬럼 |
| `tablet` | 768px~ | 태블릿 (현장 확인) | 사이드바 아이콘 전용(64px), 터치 타겟 강화 |
| `desktop` | 1280px~ | 공장 PC (주 업무) | 사이드바 펼침(240px), 2-3 컬럼 그리드 |
| `wide` | 1920px~ | 대형 모니터 | 콘텐츠 max-w 제한, 여백 확대 |

```tsx
// 반응형 레이아웃 컴포넌트 예시
// src/components/layout/AppLayout.tsx

export function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen overflow-hidden bg-neutral-50">
      {/* 데스크탑: 고정 사이드바 */}
      <aside className="hidden desktop:flex flex-col w-sidebar shrink-0
                        bg-neutral-900 border-r border-neutral-800">
        <SidebarNav />
      </aside>

      {/* 모바일/태블릿: 오버레이 드로어 */}
      <MobileSidebarSheet />

      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <OfflineBanner />
        <Header />
        <AlertBanner />
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-content-max mx-auto px-4 tablet:px-6 py-4 tablet:py-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
```

---

## 5. 공통 UI 패턴

### 5.1 DataTable 패턴

```tsx
// 컬럼 정의 예시: 입고검사 목록
const incomingColumns: ColumnDef<IncomingInspection>[] = [
  {
    id: 'select',
    header: ({ table }) => <Checkbox ... />,
    cell: ({ row }) => <Checkbox ... />,
    size: 48,
    enableSorting: false,
  },
  {
    accessorKey: 'inspectionNo',
    header: '검사번호',
    size: 120,
  },
  {
    accessorKey: 'materialName',
    header: '원부자재명',
    size: 200,
    cell: ({ row }) => (
      <span className="font-medium text-neutral-800">
        {row.original.materialName}
      </span>
    ),
  },
  {
    accessorKey: 'receivedAt',
    header: '입고일시',
    size: 160,
    cell: ({ row }) => (
      <span className="text-body-sm text-neutral-500 font-mono">
        {formatDateTime(row.original.receivedAt)}
      </span>
    ),
  },
  {
    accessorKey: 'status',
    header: '판정',
    size: 110,
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
  {
    id: 'actions',
    header: '',
    size: 80,
    cell: ({ row }) => (
      <Button variant="ghost" size="sm" onClick={() => openDetail(row.original.id)}>
        상세
      </Button>
    ),
  },
];
```

**테이블 빈 상태:**
```tsx
// 데이터 없음
<div className="flex flex-col items-center justify-center py-16 gap-3">
  <PackageOpen className="w-12 h-12 text-neutral-300" />
  <p className="text-body text-neutral-400">검색 결과가 없습니다.</p>
</div>

// 로딩 스켈레톤 (5행)
{isLoading && Array.from({ length: 5 }).map((_, i) => (
  <TableRow key={i}>
    {columns.map((col) => (
      <TableCell key={col.id}>
        <Skeleton variant="text" />
      </TableCell>
    ))}
  </TableRow>
))}
```

### 5.2 입고검사 폼 패턴

```tsx
// 섹션 분리 + 진행 표시
// 긴 폼은 스텝 방식 또는 섹션 어코디언

// 레이아웃 그리드
<div className="grid grid-cols-1 tablet:grid-cols-2 desktop:grid-cols-3 gap-4">
  <FormField label="원부자재명" required htmlFor="materialName">
    <Input id="materialName" size="lg" placeholder="원부자재명 입력" />
  </FormField>

  <FormField label="입고 중량 (kg)" required htmlFor="weight">
    <Input id="weight" size="lg" type="number" unit="kg" />
  </FormField>

  <FormField label="입고 온도 (℃)" htmlFor="temperature">
    <Input id="temperature" size="lg" type="number" unit="℃" />
  </FormField>
</div>

// 판정 버튼 — 크고 명확하게
<div className="flex gap-3 mt-8">
  <Button variant="destructive" size="xl" leftIcon={<XCircle />} className="flex-1">
    불합격
  </Button>
  <Button variant="primary" size="xl" leftIcon={<CheckCircle2 />} className="flex-1">
    합격
  </Button>
</div>
```

**폼 유효성 검사 규칙:**
- 실시간 검사: blur 이벤트 시 (입력 중 방해 금지)
- 한국어 IME: `compositionend` 이벤트 후 검사
- 숫자 필드: 범위 벗어날 시 경고 색상 + 허용 범위 텍스트

### 5.3 상태 배지 (StatusBadge) 구현

```tsx
// src/components/ui/StatusBadge.tsx

const STATUS_CONFIG = {
  pass: {
    label: '합격',
    bg: 'bg-status-pass-bg',
    text: 'text-status-pass',
    border: 'border-status-pass/30',
    icon: CheckCircle2,
  },
  fail: {
    label: '불합격',
    bg: 'bg-status-fail-bg',
    text: 'text-status-fail',
    border: 'border-status-fail/30',
    icon: XCircle,
  },
  inspecting: {
    label: '검사중',
    bg: 'bg-status-info-bg',
    text: 'text-status-info',
    border: 'border-status-info/30',
    icon: Clock,
  },
  shipped: {
    label: '출하완료',
    bg: 'bg-neutral-100',
    text: 'text-neutral-600',
    border: 'border-neutral-300',
    icon: ArrowUpRight,
  },
  pending: {
    label: '대기',
    bg: 'bg-status-neutral-bg',
    text: 'text-status-neutral',
    border: 'border-neutral-200',
    icon: Minus,
  },
  'ai-analyzing': {
    label: 'AI 분석중',
    bg: 'bg-ai-purple-bg',
    text: 'text-ai-purple',
    border: 'border-ai-purple/30',
    icon: BrainCircuit, // 스피너 애니메이션 추가
  },
} as const;

export function StatusBadge({ status }: { status: keyof typeof STATUS_CONFIG }) {
  const config = STATUS_CONFIG[status];
  const Icon = config.icon;

  return (
    <span className={cn(
      'inline-flex items-center gap-1 px-2 py-0.5 rounded-full',
      'text-badge border',
      config.bg, config.text, config.border
    )}>
      <Icon className="w-3 h-3" aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
}
```

### 5.4 알림/토스트 패턴

```tsx
// 라이브러리: sonner (Next.js App Router 호환)
// src/app/layout.tsx
import { Toaster } from 'sonner';

<Toaster
  position="top-right"
  richColors
  closeButton
  toastOptions={{
    classNames: {
      toast: 'font-sans text-body',
      title: 'font-semibold',
    },
  }}
/>

// 사용 예시
import { toast } from 'sonner';

// 합격 처리 성공
toast.success('입고검사 완료', {
  description: '배추 500kg — 합격 처리되었습니다.',
  duration: 3000,
});

// AI 이상감지 알림
toast.warning('AI 이상감지', {
  description: '3호 라인 pH 수치 이상 감지 (6.2 → 4.1)',
  duration: 8000,
  action: { label: '상세 확인', onClick: () => router.push('/ai/anomaly') },
});

// 오프라인 오류
toast.error('저장 실패', {
  description: '네트워크 연결을 확인해주세요.',
  duration: 5000,
});
```

### 5.5 로딩 스켈레톤 패턴

```tsx
// src/components/ui/Skeleton.tsx

// 테이블 스켈레톤
export function TableSkeleton({ rows = 5, cols = 5 }) {
  return (
    <div className="space-y-0">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4 px-4 py-3 border-b border-neutral-100">
          {Array.from({ length: cols }).map((_, j) => (
            <Skeleton
              key={j}
              className={cn('h-4 rounded', j === 0 ? 'w-24' : 'flex-1')}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

// KPI 카드 스켈레톤
export function KPICardSkeleton() {
  return (
    <div className="bg-white rounded-lg p-5 shadow-card space-y-3">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-8 w-32" />
      <Skeleton className="h-3 w-20" />
    </div>
  );
}

// 폼 스켈레톤
export function FormSkeleton({ fields = 6 }) {
  return (
    <div className="grid grid-cols-1 tablet:grid-cols-2 gap-4">
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i} className="space-y-1.5">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-10 w-full" />
        </div>
      ))}
    </div>
  );
}
```

---

## 6. 접근성 & 현장 UX

### 6.1 터치 타겟 정책

WCAG 2.5.5 (Target Size) 및 현장 환경(장갑 착용 가능성) 고려:

| 컴포넌트 | 최소 크기 | 권장 크기 |
|----------|----------|----------|
| 버튼 (PC) | 36×36px | 40×40px 이상 |
| 버튼 (태블릿) | 44×44px | 52×52px 이상 |
| 체크박스/라디오 | 44×44px 클릭 영역 | 시각 크기 20px + 패딩 |
| 테이블 행 | height: 48px | height: 56px |
| 네비게이션 아이템 | height: 44px | height: 48px |
| 모바일 버튼 | 48×48px | 56px 이상 |

```tsx
// 체크박스 터치 영역 확장 예시
<label className="flex items-center gap-2 min-h-touch cursor-pointer p-2 -m-2">
  <input type="checkbox" className="w-5 h-5" />
  <span className="text-body">선택</span>
</label>
```

### 6.2 고령 사용자 폰트 정책

공장장(40-55세) 사용자 대상:

| 정책 | 내용 |
|------|------|
| 기본 폰트 크기 | 15px (표준 14px 대비 +1px) |
| 최소 허용 크기 | 12px (캡션, 타임스탬프 한정) |
| 줄간격 | 1.5 이상 (본문), 1.6 (장문 설명) |
| 굵기 활용 | 중요 수치는 font-semibold(600) 이상 |
| 색상 대비 | 본문: 최소 4.5:1, 헤더: 3:1 이상 (WCAG AA) |
| 기본 줌 지원 | 200% 줌까지 가로 스크롤 없이 표시 |

```css
/* 사용자 글꼴 크기 설정 존중 */
html {
  font-size: 100%; /* rem 기반으로 브라우저 설정 존중 */
}
```

### 6.3 색각 이상 대응 전략

**핵심 원칙:** 색상만으로 정보를 전달하지 않는다.

| 상황 | 색상만 사용 (금지) | 권장 패턴 |
|------|--------------------|----------|
| 합격/불합격 | 초록/빨강 텍스트 | 아이콘(✓/✗) + 텍스트("합격"/"불합격") + 색상 |
| 재고 임박 | 빨간 숫자 | 경고 아이콘 + "재고부족" 레이블 + 빨간 배경 |
| 그래프 | 색상 구분선 | 패턴 + 색상 + 범례 텍스트 |
| 필수 폼 필드 | 빨간 별(*) 색상 | 빨간 별(*) + "필수" 텍스트 |

**색각 이상 시뮬레이션 체크 포인트:**
- 적녹색맹(Deuteranopia): 합격(초록) ↔ 불합격(빨강) 구분 확인
- 황청색맹(Tritanopia): 경고(주황) ↔ 정보(파랑) 구분 확인
- 단색형(Achromatopsia): 명도 대비만으로 상태 구분 가능한지 확인

### 6.4 오프라인 상태 UX

```tsx
// src/hooks/useNetworkStatus.ts
export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      toast.success('네트워크 연결이 복구되었습니다.');
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return { isOnline };
}
```

**오프라인 UX 처리 규칙:**

| 상황 | 처리 방법 |
|------|----------|
| 페이지 진입 시 오프라인 | OfflineBanner 표시 + 읽기 전용 모드 |
| 저장/제출 버튼 | disabled 처리 + "오프라인 상태" 툴팁 |
| 데이터 조회 | 캐시된 데이터 표시 + "오프라인 데이터" 워터마크 |
| API 요청 실패 | Retry 버튼 + "네트워크 오류" 에러 스테이트 |
| 복구 감지 | 자동 재시도 + 성공 토스트 |

```tsx
// 오프라인 배너
export function OfflineBanner() {
  const { isOnline } = useNetworkStatus();
  if (isOnline) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="w-full bg-status-warn text-white px-4 py-2
                 flex items-center justify-center gap-2 text-body-sm font-medium z-50"
    >
      <WifiOff className="w-4 h-4" aria-hidden="true" />
      <span>오프라인 상태입니다. 데이터 저장이 불가합니다.</span>
    </div>
  );
}
```

### 6.5 키보드 & ARIA 접근성

```tsx
// 필수 ARIA 패턴
// 1. 페이지 제목
<h1 className="sr-only">입고검사 목록</h1>

// 2. 테이블 캡션
<table aria-label="입고검사 목록 테이블">
  <caption className="sr-only">총 {total}건의 입고검사 기록</caption>

// 3. 상태 배지 (스크린 리더용)
<span aria-label={`판정: ${STATUS_CONFIG[status].label}`}>
  <StatusBadge status={status} />
</span>

// 4. 로딩 상태
<div aria-busy="true" aria-label="데이터를 불러오는 중입니다">
  <TableSkeleton />
</div>

// 5. 모달 포커스 트랩
<Dialog>
  <DialogContent>
    {/* 첫 번째 포커스 가능 요소로 자동 이동 */}
    <DialogTitle>불합격 처리 확인</DialogTitle>
    ...
  </DialogContent>
</Dialog>
```

---

## 부록: 컴포넌트 → Next.js 파일 매핑

| 컴포넌트 | 파일 경로 | shadcn 기반 여부 |
|---------|----------|----------------|
| Button | `src/components/ui/Button.tsx` | O (커스텀 확장) |
| Input | `src/components/ui/Input.tsx` | O |
| Checkbox | `src/components/ui/Checkbox.tsx` | O |
| StatusBadge | `src/components/ui/StatusBadge.tsx` | X (커스텀) |
| KPICard | `src/components/ui/KPICard.tsx` | X |
| DataTable | `src/components/ui/DataTable.tsx` | X (TanStack Table) |
| FormField | `src/components/ui/FormField.tsx` | X |
| Toast/Toaster | `src/components/ui/Toaster.tsx` | sonner 래퍼 |
| Skeleton | `src/components/ui/Skeleton.tsx` | O |
| Dialog | `src/components/ui/Dialog.tsx` | O |
| AppLayout | `src/components/layout/AppLayout.tsx` | X |
| SidebarNav | `src/components/layout/SidebarNav.tsx` | X |
| Header | `src/components/layout/Header.tsx` | X |
| OfflineBanner | `src/components/layout/OfflineBanner.tsx` | X |
| AlertBanner | `src/components/layout/AlertBanner.tsx` | X |

---

*이 문서는 Phase 5 Design System 산출물입니다. Phase 6 UI 구현 시 본 문서를 기준으로 컴포넌트를 개발하세요.*
