# Components Architecture (`src/components/`)

> **Dự án:** SQB HUST Frontend (`@sqb/frontend`) | **Chuẩn mục tiêu:** Mantine UI v9 Zero-Hex (`brand: blue`)

---

## 1. Vai trò & cấu trúc thư mục thực tế

`src/components/` chứa toàn bộ UI primitives legacy, thành phần shell dùng chung và component theo từng miền nghiệp vụ (layout cấp trang như `AuthLayout`, `DashboardLayout`, `SocialLayout` nằm riêng tại `src/layouts/`).

```text
src/components/
├── ui/            # [Legacy Frozen] 8 category barrels:
│   ├── actions/       (Button, BackButton, SubmitButton, button-utils)
│   ├── data-display/  (Accordion, Avatar, Badge, Card, Chip, DescriptionList, Image, ResponsiveTable, StatCard, StatusBadge, Table, VirtualDataTable)
│   ├── feedback/      (Alert, EmptyState, ProgressBar, Skeleton)
│   ├── forms/         (Checkbox, Combobox, DatePickerInput, DateTimePickerInput, FileUpload, FilterBar, FilterDropdown, Form, FormField, Input, NumberInput, OtpInput, RadioGroup, SearchInput, SearchToolbar, Select, Switch, TagInput, Textarea, TimeSlotPicker)
│   ├── layout/        (Box, Container, Flex, Grid, PageUI, Separator)
│   ├── navigation/    (Breadcrumb, LanguageSwitcher, SegmentedControl, Stepper, Tabs, ThemeSegmentedControl, ThemeToggle)
│   ├── overlay/       (ConfirmDialog, DropdownMenu, Modal, Popover, Sheet, Tooltip)
│   └── typography/    (Heading, Icon, Label, SanitizedHTML, Text)
├── shared/        # Application shell dùng chung:
│   ├── BrandLogo.tsx, error-boundary/, navigation/ (BottomNavBar, FeatureShortcutsNav, MobileNavDrawer),
│   └── notification/ (NotificationUI), protected-route/, spinner/, topbar/ (Topbar, TopbarNav, TopbarSearch, TopbarAvatarDropdown, SuggestedSearch)
├── academic/      # AcademicFeedback.tsx, AcademicLayout.tsx
├── chat/          # ChatComposer, ChatConversationHeader, ChatConversationView, ChatMessageList, ChatSidebar, NewChatModal, StartConversationPanel
├── gamification/  # CheckInCard, CoinBalance, Game6Panel, Game6QuestionForm, GameCard, InventoryItemCard, InventoryPanel, LeaderboardTable, MyRankCard, NumberPredictionModal, PredictionGameModals, PredictionHistoryList, ShopItemCard, ShopItemsPanel, cosmetic-utils, index.ts
├── portal/        # Zone 2 (ChatPortalActions, GroupAvatarForm, GroupMembers, GroupSettingsModal, PortalDialog, QueryFeedback, UserPicker, portal.schemas.ts, group.types.ts) -> xem ./portal/README.md
└── social/        # ActivityFeedEntry, CommentForm, CommentItem, CreatePostBox, CreatePostModal, EditPostModal, LecturerNoteModal, LoadMore, PostAttachments, PostCard, PostCardActions, PostCardHeader, PostCommentSection, PostMediaGrid, QueryFeedback, ReportPostModal, SocialFeedLayout, SocialLeftSidebar, SocialRightSidebar
```

---

## 2. Trạng thái chuyển đổi Legacy -> Mantine v9 Zero-Hex

| Phân hệ | Trạng thái hiện tại | Hướng chuyển đổi Pha 2 (Boy Scout) |
| :--- | :--- | :--- |
| `src/components/ui/` | `[Legacy - Frozen]` Radix UI + CVA + Tailwind v4 | Đóng băng hoàn toàn, không thêm thin wrapper mới; chuyển dần call site sang import trực tiếp `@mantine/core`, `@mantine/hooks`, `@mantine/form` |
| `src/components/shared/` | `[Legacy -> Migrating]` Tích hợp `ui/` và `--rogym-*` | Chuyển shell & điều hướng sang `AppShell.*`, `UnstyledButton`, `Drawer`, `Menu` chuẩn Mantine v9 Zero-Hex (`brand: blue`) |
| `academic/`, `chat/`, `gamification/`, `portal/`, `social/` | `[Active Domain]` Chứa component nghiệp vụ + unit test co-located | Giữ co-location theo domain; component mới viết 100% bằng Mantine v9 Zero-Hex + 2-Tier CSS Modules (`src/components/<domain>/<domain>.module.css`) |

---

## 3. Quy tắc trọng tâm

- **Đóng băng `src/components/ui/` (`[Frozen]`):** Không tạo thêm wrapper mỏng trong `src/components/ui/`. Khi tạo mới hoặc refactor theo quy tắc Boy Scout, import trực tiếp `@mantine/core`, `@mantine/hooks`, `@mantine/form`, `@tabler/icons-react`, và `Link` từ `react-router-dom`.
- **Mantine-First, Zero Raw HTML & Zero-Hex:** Trong code Mantine v9 mới/migrate, cấm thẻ HTML thô (`<div>`, `<span>`, `<p>`, `<h1>`–`<h6>`, `<button>`, `<a>`, `<form>`, `<input>`, `<table>`, `<svg>`), cấm gắn `onClick` vào `<Box>`/`<Paper>`/`<Card>`/`<Text>`, cấm `style={{...}}`, `bd=`, `bdrs=`, `cn()`, Tailwind, mã HEX/RGB/HSL hoặc màu vật lý. Chỉ dùng 5 vai trò ngữ nghĩa (`brand`, `success`, `warning`, `danger`, `neutral`) và `c="dimmed"`.
- **Compound & Polymorphic Composition:** Dựng widget tùy biến trên Mantine primitives (`Box`, `Paper`, `UnstyledButton`, `Group`, `Stack`, `createPolymorphicComponent`) thay cho boolean prop proliferation (`hasHeader`, `isCompact`, `showFooter`).
- **Biên giới kích thước & domain:** Giữ file `.tsx` <= 250 dòng; không import CSS Module chéo giữa các domain khác nhau; component chỉ dùng cho một trang phải co-locate tại `src/pages/` (chỉ đưa vào `shared/` khi đạt Rule of Three).
- **Biên giới dữ liệu & kiểm thử:** Cấm gọi `axios` trực tiếp trong UI; dùng query/mutation hooks từ `src/hooks/queries/`. Unit test Mantine phải import `{ render, screen, userEvent }` từ `@test-utils`.
- **Chuyển tiếp legacy có kiểm soát:** Không sửa đổi hành vi ngoài phạm vi trên component legacy đang hoạt động; mọi ngoại lệ DOM ref hiếm gặp phải gắn chú thích `// rogym-convention-exempt: <RULE_ID> <reason> until: YYYY-MM-DD`.

---

## 4. Liên kết SSOT

- [Master Hub Tài liệu Frontend](../../docs/README.md)
- [Quick Reference & Ma trận 131 Rule IDs](../../docs/QUICK_REFERENCE.md)
- [Cẩm nang thực chiến Mantine v9](../../docs/mantine/README.md)
- [Architecture & Structure](../../docs/01-foundations/architecture-and-structure.md)
- [Component Patterns](../../docs/02-ui-and-design-system/component-patterns.md)
- [Forms & Validation](../../docs/02-ui-and-design-system/forms-and-validation.md)
- [Design System & Styling (Zero-Hex `SEM-*`)](../../docs/02-ui-and-design-system/design-system-and-styling.md)
- [Accessibility (`A11Y-*`)](../../docs/02-ui-and-design-system/accessibility.md)
- [Testing & QA (`@test-utils`)](../../docs/03-quality-and-security/testing-and-qa.md)
- [Zone 2 Portal Notes](./portal/README.md)
