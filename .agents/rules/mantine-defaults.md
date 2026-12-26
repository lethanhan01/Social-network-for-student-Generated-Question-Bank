# Mantine v9 Default Props Standard (`SEM-DEFAULT-001`)

> **Phạm vi áp dụng:** Toàn bộ mã nguồn JSX/TSX trong `src/` và các khối mã dương tính trong `docs/`.  
> **Nguồn cấu hình:** [`src/theme.ts`](../../src/theme.ts) (`defaultRadius: 'md'`, `primaryColor: 'brand'`).  
> **Công cụ kiểm tra tự động:** `npm run ui:lint` ([`scripts/check-ui-rules.mjs`](../../scripts/check-ui-rules.mjs)).

---

## 1. Nguyên tắc cốt lõi

Không ghi đè hoặc lặp lại các prop mặc định của Mantine UI và `src/theme.ts` nếu không thật sự cần thiết. Chỉ truyền `radius` hoặc `variant` khi có yêu cầu hình dáng hoặc ngữ nghĩa khác mặc định.

## 2. Bảng prop mặc định không truyền thừa hoặc tự ghi đè (`SEM-DEFAULT-001`)

| Component | Prop bị chặn (`ERROR`) | Mặc định sẵn có |
| :--- | :--- | :--- |
| Mọi Mantine component | `radius="md"` | Kế thừa `defaultRadius: 'md'` từ `src/theme.ts` |
| Mọi Mantine component | `radius="xl"` | Không ép sang dạng pill/tròn khác chuẩn `md` (`Badge` vốn mặc định pill) |
| `Paper`, `Card` | `radius="lg"` | Kế thừa `defaultRadius: 'md'` để đồng nhất bề mặt |
| `Avatar` | Mọi prop `radius` (`"xl"`, `"md"`, `{84}`, `{96}`, ...) | Mặc định Mantine v9 là `1000px` (tròn 100%) |
| `Button`, `ActionIcon` | `variant="filled"` | Mặc định Mantine v9 là `filled` |
| `TextInput`, `Textarea`, `Select`, `PasswordInput`, `NumberInput` | `variant="default"` | Mặc định Mantine v9 là `default` |

## 3. Ngoại lệ hợp lệ (Không bị báo lỗi)

- `color="brand"`: vẫn được phép ghi tường minh.
- `Paper radius={0}`: thanh full-width sát mép (ví dụ `BottomNavBar`).
- `Paper radius="sm"`: khung preview media nhỏ.
- `Skeleton` (`radius="sm"`, `radius="lg"`) và `Image` (`radius="sm"`): hình dáng khung tải và ảnh thu nhỏ.
- `Button variant="default"` / `ActionIcon variant="default"`: khác mặc định `filled` nên hợp lệ.
- Trường hợp đặc biệt thực sự cần ghi đè: gắn chú thích miễn trừ có thời hạn ngay dòng thẻ mở hoặc dòng prop:

```tsx
// rogym-convention-exempt: SEM-DEFAULT-001 Pill trigger required by design spec until: 2027-06-30
<Button radius="xl">Special CTA</Button>
```

## 4. Ví dụ chuẩn

```tsx
// Incorrect: ghi đè radius="xl" và lặp lại mặc định radius="md" / variant="filled"
<TextInput radius="xl" variant="default" placeholder="Search" />
<Paper withBorder radius="md" p="md">
  <Avatar radius="xl" name="SQB" />
  <Button variant="filled" color="brand">Save</Button>
</Paper>
```

```tsx
// Correct: kế thừa mặc định từ src/theme.ts và Mantine v9
<TextInput placeholder="Search" />
<Paper withBorder p="md">
  <Avatar name="SQB" />
  <Button color="brand">Save</Button>
</Paper>
```
